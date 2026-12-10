const User = require('../models/User');

/**
 * Admin-only guard for the billing console endpoints.
 *
 * A user is an admin when their MongoDB role is `admin`, or when their email is
 * listed in ADMIN_EMAILS (comma separated). Keep the env allowlist empty in
 * production and rely on the role — it is revocable in one Mongo update.
 */
const adminMiddleware = async (req, res, next) => {
  try {
    const user = await User.findById(req.userId).select('email name role');
    if (!user) {
      return res.status(404).json({
        success: false,
        error: { code: 'USER_NOT_FOUND', message: { en: 'Account not found', hi: 'खाता नहीं मिला' } }
      });
    }

    const allowlist = String(process.env.ADMIN_EMAILS || '')
      .split(',')
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean);

    const isAdmin = user.role === 'admin' || allowlist.includes(String(user.email || '').toLowerCase());

    if (!isAdmin) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'ADMIN_REQUIRED',
          message: { en: 'Admin access required', hi: 'व्यवस्थापक पहुँच आवश्यक है' }
        }
      });
    }

    req.adminUser = { id: String(user._id), email: user.email, name: user.name };
    return next();
  } catch (error) {
    console.error('Admin guard error:', error.message);
    return res.status(500).json({
      success: false,
      error: { code: 'SERVER_ERROR', message: { en: 'Could not verify access', hi: 'पहुँच सत्यापित नहीं हो सकी' } }
    });
  }
};

module.exports = adminMiddleware;
