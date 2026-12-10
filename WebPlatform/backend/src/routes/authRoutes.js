const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const { body, validationResult } = require('express-validator');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const authMiddleware = require('../middlewares/authMiddleware');
const { verifyFirebaseToken } = require('../services/firebaseService');
const { sendEmail, emailTemplates } = require('../services/emailService');
const billingStore = require('../services/billingStore');

/**
 * Keeps the PostgreSQL billing mirror in sync with the Mongo user.
 * Non-blocking and self-contained: Mongo stays authoritative, and a Postgres
 * outage simply leaves the customer row to be created at first checkout.
 */
const mirrorCustomer = (user) => {
  if (!billingStore.isEnabled() || !user) return;
  billingStore.syncSubscription(user, { source: 'system' });
};

const JWT_SECRET = process.env.JWT_SECRET || 'jharia-watch-secret-key-2025';

const generateToken = (userId) => {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' });
};

// ---------------------------------------------------------------------------
// Password reset (email OTP)
// ---------------------------------------------------------------------------
const RESET_CODE_TTL_MINUTES = 15;
const RESET_MAX_ATTEMPTS = 5;

const hashResetCode = (code) =>
  crypto.createHash('sha256').update(String(code)).digest('hex');

// ---------------------------------------------------------------------------
// Google ID token verification (mobile app signs in with expo-auth-session and
// sends the raw Google id_token; the web app keeps sending Firebase id tokens)
// ---------------------------------------------------------------------------
const googleOAuthClient = new OAuth2Client();

const googleAudiences = (process.env.GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT_IDS || '')
  .split(',')
  .map((value) => value.trim())
  .filter(Boolean);

const verifyGoogleIdToken = async (idToken) => {
  const ticket = await googleOAuthClient.verifyIdToken(
    googleAudiences.length ? { idToken, audience: googleAudiences } : { idToken }
  );
  const payload = ticket.getPayload();
  if (!payload || !payload.email) {
    throw new Error('Google token did not contain an email address');
  }
  if (payload.email_verified === false) {
    throw new Error('Google account email is not verified');
  }
  return {
    uid: payload.sub,
    email: payload.email,
    name: payload.name,
    picture: payload.picture,
  };
};


router.post('/register', [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
  body('name').trim().notEmpty(),
  body('phone').trim().notEmpty().isMobilePhone('en-IN'),
  body('addressDetails.area').trim().notEmpty(),
  body('addressDetails.street').trim().notEmpty()
], async (req, res) => {
  try {
    console.log('📝 Register request received:', { email: req.body.email, name: req.body.name });
    
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('❌ Validation errors:', errors.array());
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: { en: 'Invalid input data', hi: 'अमान्य इनपुट डेटा' }, details: errors.array() }
      });
    }

    const { email, password, name, phone, preferredLanguage, addressDetails, homeLocation } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      console.log('❌ User already exists:', email);
      return res.status(409).json({
        success: false,
        error: {
          code: 'USER_EXISTS',
          field: 'email',
          message: {
            en: 'This email is already registered. Sign in instead, or use "Forgot password" to reset it.',
            hi: 'यह ईमेल पहले से पंजीकृत है। साइन इन करें, या "पासवर्ड भूल गए" से उसे रीसेट करें।'
          }
        }
      });
    }

    const userData = {
      email,
      password,
      name,
      phone,
      preferredLanguage: preferredLanguage || 'hi',
      addressDetails: {
        area: addressDetails.area,
        street: addressDetails.street,
        landmark: addressDetails.landmark || '',
        pincode: addressDetails.pincode || '',
        nearbyMiningSite: addressDetails.nearbyMiningSite || ''
      }
    };

    // Only add homeLocation if coordinates are provided
    if (homeLocation && homeLocation.coordinates && homeLocation.coordinates.length === 2) {
      userData.homeLocation = homeLocation;
    }

    const user = new User(userData);
    await user.save();

    // Mirror the new account into the PostgreSQL customer ledger (non-blocking).
    mirrorCustomer(user);

    console.log('✅ User saved:', user._id);

    const token = generateToken(user._id);
    const userJson = user.toJSON();
    
    console.log('✅ Registration successful for:', email);
    console.log('Token generated:', token ? 'Yes' : 'No');
    console.log('User data:', { id: userJson._id, email: userJson.email, name: userJson.name });

    // Ensure response is sent with proper headers
    const responseData = {
      success: true,
      message: { en: 'User registered successfully', hi: 'उपयोगकर्ता सफलतापूर्वक पंजीकृत हो गया' },
      data: {
        token,
        user: userJson
      }
    };
    
    console.log('Sending response:', JSON.stringify(responseData, null, 2));
    
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Length', Buffer.byteLength(JSON.stringify(responseData)));
    res.status(201).json(responseData);
    
    console.log('✅ Response sent successfully');
  } catch (error) {
    console.error('❌ Registration error:', error);
    console.error('Error stack:', error.stack);
    
    // Handle specific MongoDB errors
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        error: {
          code: 'USER_EXISTS',
          field: 'email',
          message: {
            en: 'This email is already registered. Sign in instead, or use "Forgot password" to reset it.',
            hi: 'यह ईमेल पहले से पंजीकृत है। साइन इन करें, या "पासवर्ड भूल गए" से उसे रीसेट करें।'
          }
        }
      });
    }
    
    const errorResponse = {
      success: false,
      error: { code: 'SERVER_ERROR', message: { en: 'Registration failed', hi: 'पंजीकरण विफल' } }
    };
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.status(500).json(errorResponse);
  }
});

router.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty()
], async (req, res) => {
  try {
    console.log('🔐 Login request received:', { email: req.body.email });
    
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('❌ Validation errors:', errors.array());
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: { en: 'Invalid credentials', hi: 'अमान्य क्रेडेंशियल' } }
      });
    }

    const { email, password } = req.body;

    const user = await User.findOne({ email, isActive: true });
    if (!user) {
      console.log('❌ User not found:', email);
      return res.status(401).json({
        success: false,
        error: { code: 'INVALID_CREDENTIALS', message: { en: 'Invalid email or password', hi: 'अमान्य ईमेल या पासवर्ड' } }
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      console.log('❌ Password mismatch for:', email);
      return res.status(401).json({
        success: false,
        error: { code: 'INVALID_CREDENTIALS', message: { en: 'Invalid email or password', hi: 'अमान्य ईमेल या पासवर्ड' } }
      });
    }

    user.lastActive = new Date();
    await user.save();

    const token = generateToken(user._id);
    const userData = user.toJSON();
    
    console.log('✅ Login successful for:', email);
    console.log('Token generated:', token ? 'Yes' : 'No');
    console.log('User data:', { id: userData._id, email: userData.email, name: userData.name });

    // Ensure response is sent with proper headers
    const responseData = {
      success: true,
      data: {
        token,
        user: userData
      }
    };
    
    console.log('Sending response:', JSON.stringify(responseData, null, 2));
    
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Length', Buffer.byteLength(JSON.stringify(responseData)));
    res.status(200).json(responseData);
    
    console.log('✅ Response sent successfully');
  } catch (error) {
    console.error('❌ Login error:', error);
    console.error('Error stack:', error.stack);
    const errorResponse = {
      success: false,
      error: { code: 'SERVER_ERROR', message: { en: 'Login failed', hi: 'लॉगिन विफल' } }
    };
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.status(500).json(errorResponse);
  }
});

// Step 1 of password recovery: email a six-digit code.
// The response never reveals whether the address is registered.
router.post('/forgot-password', [
  body('email').isEmail().normalizeEmail()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: { en: 'Enter a valid email address', hi: 'मान्य ईमेल पता दर्ज करें' }
      }
    });
  }

  const { email } = req.body;

  try {
    const user = await User.findOne({ email, isActive: true });

    if (!user) {
      return res.json({ success: true, data: { emailSent: true } });
    }

    const code = crypto.randomInt(100000, 1000000).toString();
    user.passwordReset = {
      otpHash: hashResetCode(code),
      expiresAt: new Date(Date.now() + RESET_CODE_TTL_MINUTES * 60 * 1000),
      attempts: 0,
      requestedAt: new Date()
    };
    await user.save();

    // Fire and forget: the client should not wait on the mail provider.
    sendEmail(
      email,
      emailTemplates.passwordReset(user, {
        otp: code,
        expiresInMinutes: RESET_CODE_TTL_MINUTES,
        requestedFrom: 'Password reset'
      })
    )
      .then((result) => {
        if (!result.success) {
          console.error('❌ Reset code email failed for', email, result.error);
        } else {
          console.log('✅ Reset code emailed to', email, 'via', result.provider || 'log');
        }
      })
      .catch((mailError) => console.error('❌ Reset email error:', mailError.message));

    console.log('🔑 Password reset code issued for', email);
    return res.json({ success: true, data: { emailSent: true } });
  } catch (error) {
    console.error('❌ Forgot password error:', error);
    return res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: { en: 'Could not start password recovery', hi: 'पासवर्ड रिकवरी शुरू नहीं हो सकी' }
      }
    });
  }
});

// Step 2 of password recovery: verify the code and store the new password.
router.post('/reset-password', [
  body('email').isEmail().normalizeEmail(),
  body('otp').isLength({ min: 6, max: 6 }),
  body('newPassword').isLength({ min: 6 })
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: {
          en: 'Enter the six-digit code and a password of at least 6 characters',
          hi: 'छह अंकों का कोड और कम से कम 6 अक्षरों का पासवर्ड दर्ज करें'
        }
      }
    });
  }

  const { email, otp, newPassword } = req.body;

  try {
    const user = await User.findOne({ email, isActive: true });

    if (!user || !user.passwordReset || !user.passwordReset.otpHash) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_CODE',
          message: {
            en: 'That code is no longer valid. Request a new one.',
            hi: 'यह कोड अब मान्य नहीं है। नया कोड माँगें।'
          }
        }
      });
    }

    if (user.passwordReset.expiresAt && user.passwordReset.expiresAt.getTime() < Date.now()) {
      user.passwordReset = { otpHash: null, expiresAt: null, attempts: 0, requestedAt: null };
      await user.save();
      return res.status(400).json({
        success: false,
        error: {
          code: 'CODE_EXPIRED',
          message: {
            en: 'That code expired. Request a new one.',
            hi: 'यह कोड समाप्त हो गया। नया कोड माँगें।'
          }
        }
      });
    }

    if ((user.passwordReset.attempts || 0) >= RESET_MAX_ATTEMPTS) {
      return res.status(429).json({
        success: false,
        error: {
          code: 'TOO_MANY_ATTEMPTS',
          message: {
            en: 'Too many wrong attempts. Request a new code.',
            hi: 'बहुत बार गलत कोड दर्ज हुआ। नया कोड माँगें।'
          }
        }
      });
    }

    if (hashResetCode(otp) !== user.passwordReset.otpHash) {
      user.passwordReset.attempts = (user.passwordReset.attempts || 0) + 1;
      await user.save();
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_CODE',
          message: { en: 'That code is not correct', hi: 'यह कोड सही नहीं है' }
        }
      });
    }

    user.password = newPassword;
    user.passwordReset = { otpHash: null, expiresAt: null, attempts: 0, requestedAt: null };
    await user.save();

    console.log('✅ Password reset completed for', email);

    return res.json({
      success: true,
      message: {
        en: 'Password updated successfully',
        hi: 'पासवर्ड सफलतापूर्वक बदला गया'
      }
    });
  } catch (error) {
    console.error('❌ Reset password error:', error);
    return res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: { en: 'Password could not be updated', hi: 'पासवर्ड बदला नहीं जा सका' }
      }
    });
  }
});

router.get('/profile', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: { en: 'User not found', hi: 'उपयोगकर्ता नहीं मिला' } }
      });
    }

    res.json({
      success: true,
      data: { user: user.toJSON() }
    });
  } catch (error) {
    console.error('Profile error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'SERVER_ERROR', message: { en: 'Failed to get profile', hi: 'प्रोफ़ाइल प्राप्त करने में विफल' } }
    });
  }
});

router.post('/google', async (req, res) => {
  try {
    console.log('📱 Google Sign-in request received');
    const { token } = req.body;

    if (!token) {
      console.error('❌ No token provided in request');
      return res.status(400).json({
        success: false,
        error: 'Firebase token required'
      });
    }

    console.log('🔐 Firebase token received (length:', token.length, ')');

    // Verify the token: the web app sends a Firebase ID token, the mobile app
    // sends a raw Google ID token (it does not bundle the Firebase SDK).
    let firebaseUser = null;
    let firebaseError = null;

    try {
      const verificationPromise = verifyFirebaseToken(token);
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Firebase verification timeout')), 8000)
      );
      firebaseUser = await Promise.race([verificationPromise, timeoutPromise]);
    } catch (verifyError) {
      firebaseError = verifyError;
      console.warn('⚠️ Firebase token verification failed:', verifyError.message);
    }

    if (!firebaseUser) {
      try {
        firebaseUser = await verifyGoogleIdToken(token);
        console.log('✅ Google ID token verified:', firebaseUser.email);
      } catch (googleError) {
        console.error('❌ Google token verification failed:', googleError.message);
        return res.status(401).json({
          success: false,
          error: `Authentication service error: ${firebaseError?.message || googleError.message}`
        });
      }
    }

    if (!firebaseUser) {
      console.error('❌ Firebase verification returned no user data (likely initialization failed)');
      return res.status(401).json({
        success: false,
        error: 'Authentication service initialization failed. Check server logs for PEM/Credential errors.'
      });
    }

    if (!firebaseUser.email) {
      console.error('❌ Firebase verification successful but no email found');
      return res.status(401).json({
        success: false,
        error: 'No email associated with this Google account'
      });
    }

    console.log('✅ Firebase user verified successfully:', firebaseUser.email);

    // Find or create user
    let user = await User.findOne({ email: firebaseUser.email });

    if (!user) {
      user = new User({
        email: firebaseUser.email,
        name: firebaseUser.name || firebaseUser.email.split('@')[0],
        phone: '',
        preferredLanguage: 'hi',
        password: Math.random().toString(36).slice(-12),
        addressDetails: {
          area: 'Not specified',
          street: 'Not specified'
        },
        isActive: true
      });
      await user.save();
      console.log('✅ New Google user created:', user.email);
    }

    // Update last active
    user.lastActive = new Date();
    await user.save();

    const jwtToken = generateToken(user._id);

    res.json({
      success: true,
      data: {
        token: jwtToken,
        user: user.toJSON()
      }
    });
  } catch (error) {
    console.error('❌ Google auth error:', error);
    res.status(500).json({
      success: false,
      error: 'Google authentication failed. Please try again.'
    });
  }
});

router.put('/profile', authMiddleware, async (req, res) => {
  try {
    const {
      name,
      phone,
      preferredLanguage,
      addressDetails,
      homeLocation,
      notifications,
      avatar,
      occupation,
      organization,
      subscription
    } = req.body;

    const updateData = {};
    if (name) updateData.name = String(name).trim();
    if (phone !== undefined) updateData.phone = String(phone || '').trim();
    if (preferredLanguage) updateData.preferredLanguage = preferredLanguage;
    if (addressDetails) updateData.addressDetails = addressDetails;
    if (homeLocation) updateData.homeLocation = homeLocation;
    if (notifications) updateData.notifications = notifications;
    if (occupation) updateData.occupation = occupation;
    if (organization !== undefined) updateData.organization = String(organization || '').trim();

    // Avatar is posted as a compressed data URL from the app (~30-80 KB typical).
    if (avatar !== undefined) {
      if (avatar === null || avatar === '') {
        updateData.avatar = null;
      } else if (typeof avatar !== 'string' || !/^data:image\/(png|jpe?g|webp);base64,/.test(avatar)) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_AVATAR',
            message: { en: 'Profile photo must be a PNG, JPG or WEBP image.', hi: 'प्रोफ़ाइल फ़ोटो PNG, JPG या WEBP होनी चाहिए।' }
          }
        });
      } else if (avatar.length > 900000) {
        return res.status(413).json({
          success: false,
          error: {
            code: 'AVATAR_TOO_LARGE',
            message: { en: 'That photo is too large. Please pick a smaller one.', hi: 'यह फ़ोटो बहुत बड़ी है। छोटी फ़ोटो चुनें।' }
          }
        });
      } else {
        updateData.avatar = avatar;
      }
    }

    // Only the digest frequency is user-editable; plan/expiry are set by payment.
    if (subscription && subscription.reportFrequency) {
      updateData['subscription.reportFrequency'] = subscription.reportFrequency;
    }

    if (Object.keys(updateData).length === 0) {
      const current = await User.findById(req.userId);
      return res.json({ success: true, data: { user: current ? current.toJSON() : null } });
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        error: { code: 'USER_NOT_FOUND', message: { en: 'Account not found', hi: 'खाता नहीं मिला' } }
      });
    }

    // Refresh the billing-identity snapshot (name / phone / address may change).
    mirrorCustomer(user);

    res.json({
      success: true,
      message: { en: 'Profile updated successfully', hi: 'प्रोफ़ाइल सफलतापूर्वक अपडेट हो गई' },
      data: { user: user.toJSON() }
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'SERVER_ERROR', message: { en: 'Failed to update profile', hi: 'प्रोफ़ाइल अपडेट करने में विफल' } }
    });
  }
});

// Change password for a signed-in user
router.post('/change-password', authMiddleware, [
  body('currentPassword').notEmpty(),
  body('newPassword').isLength({ min: 6 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: { en: 'New password must be at least 6 characters', hi: 'नया पासवर्ड कम से कम 6 अक्षरों का होना चाहिए' }
        }
      });
    }

    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: { code: 'USER_NOT_FOUND', message: { en: 'Account not found', hi: 'खाता नहीं मिला' } }
      });
    }

    const matches = await user.comparePassword(currentPassword);
    if (!matches) {
      return res.status(401).json({
        success: false,
        error: { code: 'INVALID_PASSWORD', message: { en: 'Current password is incorrect', hi: 'वर्तमान पासवर्ड गलत है' } }
      });
    }

    user.password = newPassword;
    await user.save();

    res.json({
      success: true,
      message: { en: 'Password changed successfully', hi: 'पासवर्ड सफलतापूर्वक बदल दिया गया' }
    });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'SERVER_ERROR', message: { en: 'Failed to change password', hi: 'पासवर्ड बदलने में विफल' } }
    });
  }
});

// Update FCM token for push notifications
router.post('/fcm-token', authMiddleware, async (req, res) => {
  try {
    const { fcmToken } = req.body;

    if (!fcmToken) {
      return res.status(400).json({
        success: false,
        error: { code: 'MISSING_TOKEN', message: { en: 'FCM token required', hi: 'FCM टोकन आवश्यक है' } }
      });
    }

    await User.findByIdAndUpdate(req.userId, {
      fcmToken,
      fcmTokenUpdatedAt: new Date()
    });

    console.log('✅ FCM token updated for user:', req.userId);

    res.json({
      success: true,
      message: { en: 'Notification settings updated', hi: 'सूचना सेटिंग्स अपडेट की गई' }
    });
  } catch (error) {
    console.error('FCM token update error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'SERVER_ERROR', message: { en: 'Failed to update token', hi: 'टोकन अपडेट करने में विफल' } }
    });
  }
});

module.exports = router;
