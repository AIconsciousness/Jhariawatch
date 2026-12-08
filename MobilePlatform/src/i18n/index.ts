import { useCallback } from 'react';

import { useSettingsStore } from '@/src/stores/settingsStore';
import type { Language } from '@/src/stores/settingsStore';

/**
 * Flat, typed string catalogue. English is the source language; Hindi mirrors
 * the backend's localized copy. Technical warnings are kept verbatim rather
 * than machine-translated at runtime.
 */
const dictionary = {
  'tab.home': { en: 'Home', hi: 'होम' },
  'tab.map': { en: 'Map', hi: 'नक्शा' },
  'tab.alerts': { en: 'Alerts', hi: 'अलर्ट' },
  'tab.report': { en: 'Report', hi: 'रिपोर्ट' },
  'tab.profile': { en: 'Profile', hi: 'प्रोफ़ाइल' },

  'common.retry': { en: 'Try again', hi: 'फिर कोशिश करें' },
  'common.loading': { en: 'Loading', hi: 'लोड हो रहा है' },
  'common.unavailable': { en: 'Not available', hi: 'उपलब्ध नहीं' },
  'common.back': { en: 'Back', hi: 'वापस' },
  'common.viewAll': { en: 'View all', hi: 'सभी देखें' },
  'common.km': { en: 'km', hi: 'किमी' },
  'common.mmPerYear': { en: 'mm/yr', hi: 'मिमी/वर्ष' },

  'home.eyebrow': { en: 'JHARIA COALFIELD', hi: 'झरिया कोलफील्ड' },
  'home.greeting': { en: 'Hello', hi: 'नमस्ते' },
  'home.status': { en: 'Monitoring active', hi: 'निगरानी सक्रिय' },
  'home.activeAlert': { en: 'ACTIVE ALERT', hi: 'सक्रिय अलर्ट' },
  'home.areaClear': { en: 'No active alerts', hi: 'कोई सक्रिय अलर्ट नहीं' },
  'home.areaClearHint': {
    en: 'No regional safety notices are published right now.',
    hi: 'इस समय कोई क्षेत्रीय सुरक्षा सूचना प्रकाशित नहीं है।',
  },
  'home.overview': { en: 'Regional overview', hi: 'क्षेत्रीय अवलोकन' },
  'home.overviewHint': { en: 'Live backend values', hi: 'लाइव बैकएंड मान' },
  'home.criticalZones': { en: 'Critical zones', hi: 'गंभीर क्षेत्र' },
  'home.highZones': { en: 'High-risk zones', hi: 'उच्च जोखिम क्षेत्र' },
  'home.avgSubsidence': { en: 'Avg. subsidence', hi: 'औसत धंसाव' },
  'home.peopleAtRisk': { en: 'People at risk', hi: 'जोखिम में लोग' },
  'home.maxRate': { en: 'Highest recorded rate', hi: 'उच्चतम दर्ज दर' },
  'home.actions': { en: 'Safety actions', hi: 'सुरक्षा क्रियाएँ' },
  'home.checkRisk': { en: 'Check my location', hi: 'मेरा स्थान जाँचें' },
  'home.checkRiskHint': {
    en: 'Zone assessment for your position',
    hi: 'आपकी स्थिति के लिए ज़ोन मूल्यांकन',
  },
  'home.reportDamage': { en: 'Report ground damage', hi: 'भूमि क्षति की रिपोर्ट करें' },
  'home.reportDamageHint': {
    en: 'Photo evidence for field teams',
    hi: 'फील्ड टीम के लिए फोटो साक्ष्य',
  },
  'home.openMap': { en: 'Explore risk map', hi: 'जोखिम नक्शा देखें' },
  'home.openMapHint': { en: 'All monitored zones', hi: 'सभी निगरानी क्षेत्र' },
  'home.limitation': {
    en: 'Satellite-derived monitoring is an informational aid. It is not a substitute for an official geotechnical inspection or emergency direction.',
    hi: 'उपग्रह-आधारित निगरानी केवल सूचना सहायता है। यह आधिकारिक भू-तकनीकी निरीक्षण या आपातकालीन निर्देश का विकल्प नहीं है।',
  },

  'auth.tagline': {
    en: 'Satellite subsidence monitoring for the Jharia Coalfield',
    hi: 'झरिया कोलफील्ड के लिए उपग्रह आधारित धंसाव निगरानी',
  },
  'auth.signInEyebrow': { en: 'JHARIA COALFIELD · MONITORING', hi: 'झरिया कोलफील्ड · निगरानी' },
  'auth.signInTitle': { en: 'Sign in', hi: 'साइन इन' },
  'auth.signInSubtitle': {
    en: 'Use the same account as the JhariaWatch website.',
    hi: 'JhariaWatch वेबसाइट वाला ही खाता उपयोग करें।',
  },
  'auth.signInHeroText': {
    en: 'Check the ground under your feet, follow zone alerts and send damage reports straight to the field team.',
    hi: 'अपने नीचे की ज़मीन जाँचें, ज़ोन अलर्ट देखें और क्षति रिपोर्ट सीधे फील्ड टीम को भेजें।',
  },
  'auth.email': { en: 'Email address', hi: 'ईमेल पता' },
  'auth.password': { en: 'Password', hi: 'पासवर्ड' },
  'auth.forgot': { en: 'Forgot password?', hi: 'पासवर्ड भूल गए?' },
  'auth.signInCta': { en: 'Sign in securely', hi: 'सुरक्षित साइन इन' },
  'auth.orDivider': { en: 'or continue with email', hi: 'या ईमेल से जारी रखें' },
  'auth.google': { en: 'Continue with Google', hi: 'Google से जारी रखें' },
  'auth.googleSignUp': { en: 'Sign up with Google', hi: 'Google से साइन अप करें' },
  'auth.googleUnavailable': {
    en: 'Google Sign-In needs a Google Cloud OAuth client ID for this build.',
    hi: 'इस बिल्ड में Google साइन-इन के लिए Google Cloud OAuth क्लाइंट ID चाहिए।',
  },
  'auth.newHere': { en: 'New to JhariaWatch? Create an account', hi: 'JhariaWatch पर नए हैं? खाता बनाएँ' },
  'auth.registerEyebrow': { en: 'JOIN THE SAFETY NETWORK', hi: 'सुरक्षा नेटवर्क से जुड़ें' },
  'auth.registerTitle': { en: 'Create account', hi: 'खाता बनाएँ' },
  'auth.registerHeroText': {
    en: 'Your locality places you in the right zone feed, so warnings reach you before the ground moves.',
    hi: 'आपका क्षेत्र आपको सही ज़ोन फ़ीड में जोड़ता है, ताकि चेतावनी ज़मीन हिलने से पहले पहुँचे।',
  },
  'auth.registerSectionIdentity': { en: 'Who you are', hi: 'आप कौन हैं' },
  'auth.registerSectionAddress': { en: 'Where you live', hi: 'आप कहाँ रहते हैं' },
  'auth.name': { en: 'Full name', hi: 'पूरा नाम' },
  'auth.phone': { en: 'Mobile number', hi: 'मोबाइल नंबर' },
  'auth.area': { en: 'Area / locality', hi: 'क्षेत्र / मोहल्ला' },
  'auth.street': { en: 'Street / address', hi: 'गली / पता' },
  'auth.passwordRule': { en: 'Minimum 6 characters', hi: 'कम से कम 6 अक्षर' },
  'auth.createCta': { en: 'Create secure account', hi: 'सुरक्षित खाता बनाएँ' },
  'auth.haveAccount': { en: 'Already have an account? Sign in', hi: 'पहले से खाता है? साइन इन करें' },
  'auth.emailExistsTitle': { en: 'This email is already registered', hi: 'यह ईमेल पहले से पंजीकृत है' },
  'auth.signInInstead': { en: 'Sign in instead', hi: 'इसके बजाय साइन इन करें' },
  'auth.resetInstead': { en: 'Reset password', hi: 'पासवर्ड रीसेट करें' },
  'auth.privacyNote': {
    en: 'Your details are only used for safety notifications and are never shared.',
    hi: 'आपके विवरण केवल सुरक्षा सूचनाओं के लिए उपयोग होते हैं और साझा नहीं किए जाते।',
  },

  'reset.eyebrow': { en: 'ACCOUNT RECOVERY', hi: 'खाता रिकवरी' },
  'reset.title': { en: 'Forgot password', hi: 'पासवर्ड भूल गए' },
  'reset.heroText': {
    en: 'We email a six-digit verification code, so you can set a new password without losing your zone alerts.',
    hi: 'हम छह अंकों का सत्यापन कोड ईमेल करते हैं, ताकि ज़ोन अलर्ट बने रहें और आप नया पासवर्ड बना सकें।',
  },
  'reset.emailStep': { en: 'Send a code to my email', hi: 'मेरे ईमेल पर कोड भेजें' },
  'reset.codeLabel': { en: 'Six-digit code', hi: 'छह अंकों का कोड' },
  'reset.newPassword': { en: 'New password', hi: 'नया पासवर्ड' },
  'reset.confirmPassword': { en: 'Confirm new password', hi: 'नया पासवर्ड दोहराएँ' },
  'reset.submit': { en: 'Set new password', hi: 'नया पासवर्ड सेट करें' },
  'reset.resend': { en: 'Send a new code', hi: 'नया कोड भेजें' },
  'reset.sent': {
    en: 'If that email has an account, a code is on its way. It is valid for 15 minutes.',
    hi: 'यदि उस ईमेल पर खाता है तो कोड भेजा गया है। यह 15 मिनट तक मान्य है।',
  },
  'reset.success': {
    en: 'Password updated. Sign in with your new password.',
    hi: 'पासवर्ड बदल गया। नए पासवर्ड से साइन इन करें।',
  },
  'reset.mismatch': { en: 'Both passwords must match.', hi: 'दोनों पासवर्ड एक जैसे होने चाहिए।' },
  'reset.shortPassword': {
    en: 'Password must contain at least 6 characters.',
    hi: 'पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।',
  },
  'reset.backToLogin': { en: 'Back to sign in', hi: 'साइन इन पर वापस' },


  'map.title': { en: 'Risk map', hi: 'जोखिम नक्शा' },
  'map.subtitle': { en: 'Monitored subsidence zones', hi: 'निगरानी वाले धंसाव क्षेत्र' },
  'map.legend': { en: 'Risk legend', hi: 'जोखिम संकेत' },
  'map.selectZone': { en: 'Tap a zone to inspect it', hi: 'जाँच के लिए क्षेत्र चुनें' },
  'map.zoneDetails': { en: 'Zone details', hi: 'क्षेत्र विवरण' },
  'map.reportedRate': { en: 'Reported rate', hi: 'दर्ज दर' },
  'map.affectedArea': { en: 'Affected area', hi: 'प्रभावित क्षेत्र' },
  'map.population': { en: 'Estimated people', hi: 'अनुमानित लोग' },
  'map.riskScore': { en: 'Risk score', hi: 'जोखिम स्कोर' },
  'map.sqm': { en: 'sq km', hi: 'वर्ग किमी' },
  'map.trendTitle': { en: 'Subsidence trend', hi: 'धंसाव रुझान' },
  'map.trendMeasured': {
    en: 'Measured by Sentinel-1 processing runs',
    hi: 'Sentinel-1 प्रोसेसिंग रन से मापा गया',
  },
  'map.trendModelled': {
    en: 'Modelled projection from the current recorded rate — not a measurement series.',
    hi: 'मौजूदा दर्ज दर से अनुमानित प्रक्षेपण — यह मापी गई श्रृंखला नहीं है।',
  },
  'map.myArea': { en: 'My area', hi: 'मेरा क्षेत्र' },
  'map.wholeField': { en: 'Whole coalfield', hi: 'पूरा कोलफील्ड' },
  'map.youAreHere': { en: 'You are here', hi: 'आप यहाँ हैं' },
  'map.locate': { en: 'Show me on the map', hi: 'मुझे नक्शे पर दिखाएँ' },
  'map.insideZoneBanner': {
    en: 'You are inside this zone',
    hi: 'आप इसी क्षेत्र के अंदर हैं',
  },
  'map.openDetails': { en: 'View details and trend', hi: 'विवरण और रुझान देखें' },
  'map.detailsFor': { en: 'Selected zone', hi: 'चुना गया क्षेत्र' },


  'alerts.eyebrow': { en: 'SAFETY NOTICES', hi: 'सुरक्षा सूचनाएँ' },
  'alerts.title': { en: 'Alerts', hi: 'अलर्ट' },
  'alerts.active': { en: 'active notices', hi: 'सक्रिय सूचनाएँ' },
  'alerts.none': { en: 'No active alerts', hi: 'कोई सक्रिय अलर्ट नहीं' },
  'alerts.noneHint': {
    en: 'Check back periodically for new regional safety updates.',
    hi: 'नए क्षेत्रीय सुरक्षा अपडेट के लिए समय-समय पर देखें।',
  },
  'alerts.evacuation': { en: 'Evacuation advised', hi: 'निकासी की सलाह' },
  'alerts.instructions': { en: 'Instructions', hi: 'निर्देश' },
  'alerts.validUntil': { en: 'Valid until', hi: 'मान्य तक' },

  'report.title': { en: 'Report damage', hi: 'क्षति रिपोर्ट' },
  'report.subtitle': {
    en: 'Send cracks, sinkholes or ground movement to the JhariaWatch team.',
    hi: 'दरारें, गड्ढे या भूमि गति JhariaWatch टीम को भेजें।',
  },
  'report.type': { en: 'What did you notice?', hi: 'आपने क्या देखा?' },
  'report.description': { en: 'Description', hi: 'विवरण' },
  'report.descriptionPlaceholder': {
    en: 'Describe the damage, its size and when you noticed it.',
    hi: 'क्षति, उसका आकार और कब देखा, बताएं।',
  },
  'report.urgency': { en: 'Urgency', hi: 'तात्कालिकता' },
  'report.submit': { en: 'Submit report', hi: 'रिपोर्ट जमा करें' },
  'report.submitted': { en: 'Report submitted', hi: 'रिपोर्ट जमा हुई' },
  'report.submittedHint': {
    en: 'Our team will review this report and notify you when the status changes.',
    hi: 'हमारी टीम इसकी समीक्षा करेगी और स्थिति बदलने पर सूचित करेगी।',
  },
  'report.myReports': { en: 'My reports', hi: 'मेरी रिपोर्ट' },
  'report.none': { en: 'No reports yet', hi: 'अभी कोई रिपोर्ट नहीं' },
  'report.noneHint': {
    en: 'Reports you submit appear here with their review status.',
    hi: 'आपकी जमा रिपोर्ट उनकी समीक्षा स्थिति के साथ यहाँ दिखेंगी।',
  },
  'report.photoNote': {
    en: 'Photos are required by the backend. Camera attachment arrives in the next slice.',
    hi: 'बैकएंड फोटो आवश्यक मानता है। कैमरा जोड़ना अगले चरण में आएगा।',
  },

  'profile.title': { en: 'Profile', hi: 'प्रोफ़ाइल' },
  'profile.language': { en: 'Language', hi: 'भाषा' },
  'profile.account': { en: 'Account', hi: 'खाता' },
  'profile.signOut': { en: 'Sign out', hi: 'साइन आउट' },
  'profile.about': { en: 'About JhariaWatch', hi: 'JhariaWatch के बारे में' },
  'profile.version': { en: 'Version', hi: 'संस्करण' },
  'profile.area': { en: 'Area', hi: 'क्षेत्र' },
  'profile.email': { en: 'Email', hi: 'ईमेल' },
  'profile.phone': { en: 'Phone', hi: 'फ़ोन' },
  'profile.reports': { en: 'My reports', hi: 'मेरी रिपोर्ट' },

  'risk.checkTitle': { en: 'Where am I?', hi: 'मैं कहाँ हूँ?' },
  'risk.checkHint': {
    en: 'Read your position to find the monitored subsidence zone you are standing in.',
    hi: 'आप जिस धंसाव क्षेत्र में खड़े हैं उसे जानने के लिए अपनी स्थिति पढ़ें।',
  },
  'risk.check': { en: 'Use my location', hi: 'मेरा स्थान उपयोग करें' },
  'risk.checking': { en: 'Locating…', hi: 'स्थान खोज रहे हैं…' },
  'risk.refresh': { en: 'Update position', hi: 'स्थिति अपडेट करें' },
  'risk.permissionDenied': {
    en: 'Location permission was denied. Enable it in system settings to see your zone.',
    hi: 'स्थान अनुमति अस्वीकृत। अपना क्षेत्र देखने के लिए सिस्टम सेटिंग में अनुमति दें।',
  },
  'risk.gpsFailed': {
    en: 'Your position could not be read. Move to an open area and try again.',
    hi: 'आपकी स्थिति पढ़ी नहीं जा सकी। खुली जगह पर जाकर फिर कोशिश करें।',
  },
  'risk.insideZone': { en: 'Inside a monitored zone', hi: 'निगरानी क्षेत्र के अंदर' },
  'risk.outsideZone': { en: 'Outside monitored zones', hi: 'निगरानी क्षेत्रों से बाहर' },
  'risk.nearestZone': { en: 'Nearest monitored zone', hi: 'निकटतम निगरानी क्षेत्र' },
  'risk.distanceAway': { en: 'away', hi: 'दूर' },
  'risk.avgRate': { en: 'Average rate', hi: 'औसत दर' },
  'risk.maxRate': { en: 'Peak rate', hi: 'शिखर दर' },
  'risk.cumulative': { en: 'Cumulative', hi: 'संचयी' },
  'risk.recommendations': { en: 'Safety recommendations', hi: 'सुरक्षा सिफ़ारिशें' },
  'risk.yourPosition': { en: 'Your position', hi: 'आपकी स्थिति' },
  'risk.accuracy': { en: 'Accuracy', hi: 'सटीकता' },
  'home.fieldPulse': { en: 'FIELD PULSE', hi: 'फील्ड पल्स' },
  'home.quickActions': { en: 'Quick actions', hi: 'तुरंत क्रियाएँ' },
  'home.newsTitle': { en: 'Jharia in the news', hi: 'झरिया की ख़बरें' },
  'home.newsHint': { en: 'Coalfield, fire and rehabilitation updates', hi: 'कोलफील्ड, आग और पुनर्वास अपडेट' },
  'home.proTitle': { en: 'Go Pro', hi: 'प्रो लें' },
  'home.proHint': {
    en: 'Monthly subsidence report on email, zone history and safety sheets.',
    hi: 'ईमेल पर मासिक सबसिडेंस रिपोर्ट, ज़ोन इतिहास और सेफ्टी शीट।'
  },
  'home.proCta': { en: 'See plans', hi: 'प्लान देखें' },
  'home.movingZones': { en: 'Fastest-moving zones', hi: 'सबसे तेज़ धंसाव वाले ज़ोन' },
  'home.updated': { en: 'Updated', hi: 'अपडेट' },

  'news.eyebrow': { en: 'LOCAL UPDATES', hi: 'स्थानीय अपडेट' },
  'news.title': { en: 'Jharia news', hi: 'झरिया न्यूज़' },
  'news.subtitle': {
    en: 'Coalfield, mine fire, subsidence and rehabilitation stories from trusted outlets.',
    hi: 'भरोसेमंद मीडिया से कोलफील्ड, माइन फायर, धंसाव और पुनर्वास की ख़बरें।'
  },
  'news.empty': { en: 'No stories right now', hi: 'अभी कोई ख़बर नहीं' },
  'news.emptyHint': {
    en: 'The feed refreshes every few minutes. Pull down to try again.',
    hi: 'फ़ीड कुछ मिनट में रीफ़्रेश होती है। नीचे खींचकर फिर देखें।'
  },
  'news.readOn': { en: 'Read on', hi: 'यहाँ पढ़ें' },
  'news.openFailed': {
    en: 'This link could not be opened in the browser.',
    hi: 'यह लिंक ब्राउज़र में नहीं खुल सका।'
  },
  'news.cat.fire': { en: 'Mine fire', hi: 'माइन फायर' },
  'news.cat.subsidence': { en: 'Subsidence', hi: 'धंसाव' },
  'news.cat.rehabilitation': { en: 'Rehabilitation', hi: 'पुनर्वास' },
  'news.cat.policy': { en: 'Policy', hi: 'नीति' },
  'news.cat.coalfield': { en: 'Coalfield', hi: 'कोलफील्ड' },
  'news.cached': { en: 'Cached copy', hi: 'सहेजी प्रति' },

  'profile.edit': { en: 'Edit profile', hi: 'प्रोफ़ाइल बदलें' },
  'profile.changePhoto': { en: 'Change photo', hi: 'फ़ोटो बदलें' },
  'profile.removePhoto': { en: 'Remove photo', hi: 'फ़ोटो हटाएँ' },
  'profile.photoHint': {
    en: 'Pick a photo from your gallery. It is saved to your JhariaWatch account.',
    hi: 'गैलरी से फ़ोटो चुनें। यह आपके JhariaWatch खाते में सहेजी जाती है।'
  },
  'profile.photoPermission': {
    en: 'Photo access was denied. Enable it in system settings.',
    hi: 'फ़ोटो अनुमति अस्वीकृत। सिस्टम सेटिंग में अनुमति दें।'
  },
  'profile.saving': { en: 'Saving…', hi: 'सहेज रहे हैं…' },
  'profile.saved': { en: 'Saved', hi: 'सहेजा गया' },
  'profile.street': { en: 'Street / address', hi: 'गली / पता' },
  'profile.pincode': { en: 'Pincode', hi: 'पिन कोड' },
  'profile.occupation': { en: 'I am a…', hi: 'मैं हूँ…' },
  'profile.organization': { en: 'Company / institution', hi: 'कंपनी / संस्थान' },
  'profile.personal': { en: 'Personal details', hi: 'व्यक्तिगत विवरण' },
  'profile.notifications': { en: 'Notifications', hi: 'सूचनाएँ' },
  'profile.notifAlerts': { en: 'Emergency alerts', hi: 'आपातकालीन अलर्ट' },
  'profile.notifWeekly': { en: 'Weekly area update', hi: 'साप्ताहिक क्षेत्र अपडेट' },
  'profile.notifReports': { en: 'My report status', hi: 'मेरी रिपोर्ट की स्थिति' },
  'profile.plan': { en: 'Membership', hi: 'सदस्यता' },
  'profile.managePlan': { en: 'Manage plan', hi: 'प्लान प्रबंधित करें' },
  'profile.password': { en: 'Password', hi: 'पासवर्ड' },
  'profile.changePassword': { en: 'Change password', hi: 'पासवर्ड बदलें' },
  'profile.currentPassword': { en: 'Current password', hi: 'वर्तमान पासवर्ड' },
  'profile.newPassword': { en: 'New password', hi: 'नया पासवर्ड' },
  'profile.passwordChanged': { en: 'Password changed', hi: 'पासवर्ड बदल गया' },
  'profile.saveFailed': { en: 'Could not save. Try again.', hi: 'सहेजा नहीं जा सका। फिर कोशिश करें।' },
  'profile.save': { en: 'Save changes', hi: 'बदलाव सहेजें' },

  'occupation.resident': { en: 'Resident / homeowner', hi: 'निवासी / मकान मालिक' },
  'occupation.builder': { en: 'Builder / contractor', hi: 'बिल्डर / ठेकेदार' },
  'occupation.architect': { en: 'Architect / engineer', hi: 'आर्किटेक्ट / इंजीनियर' },
  'occupation.researcher': { en: 'Researcher / scientist', hi: 'शोधकर्ता / वैज्ञानिक' },
  'occupation.student': { en: 'Student', hi: 'छात्र' },
  'occupation.government': { en: 'Government official', hi: 'सरकारी अधिकारी' },
  'occupation.mining': { en: 'Mining professional', hi: 'माइनिंग पेशेवर' },
  'occupation.other': { en: 'Other', hi: 'अन्य' },

  'pro.eyebrow': { en: 'JHARIAWATCH MEMBERSHIP', hi: 'झरिया वॉच सदस्यता' },
  'pro.title': { en: 'Plans for every use', hi: 'हर ज़रूरत के लिए प्लान' },
  'pro.subtitle': {
    en: 'Free for every family. Pro and Builder plans fund the satellite processing that keeps this service alive.',
    hi: 'हर परिवार के लिए मुफ़्त। प्रो और बिल्डर प्लान उस सैटेलाइट प्रोसेसिंग का ख़र्च उठाते हैं जिससे यह सेवा चलती है।'
  },
  'pro.monthly': { en: 'Monthly', hi: 'मासिक' },
  'pro.yearly': { en: 'Yearly', hi: 'वार्षिक' },
  'pro.perMonth': { en: '/month', hi: '/महीना' },
  'pro.perYear': { en: '/year', hi: '/वर्ष' },
  'pro.yearlySave': { en: 'Save 33%', hi: '33% बचत' },
  'pro.currentPlan': { en: 'Your current plan', hi: 'आपका मौजूदा प्लान' },
  'pro.choose': { en: 'Choose plan', hi: 'प्लान चुनें' },
  'pro.bestFor': { en: 'Best for', hi: 'किसके लिए' },
  'pro.includes': { en: 'Includes', hi: 'इसमें शामिल' },
  'pro.securePay': { en: 'Pay securely with Razorpay', hi: 'Razorpay से सुरक्षित भुगतान' },
  'pro.opening': { en: 'Opening secure checkout…', hi: 'सुरक्षित चेकआउट खुल रहा है…' },
  'pro.verifying': { en: 'Confirming payment…', hi: 'भुगतान की पुष्टि हो रही है…' },
  'pro.success': {
    en: 'Payment confirmed. Your plan is active — receipt is on its way by email.',
    hi: 'भुगतान की पुष्टि हुई। आपका प्लान सक्रिय है — रसीद ईमेल पर आ रही है।'
  },
  'pro.pending': {
    en: 'Payment is not confirmed yet. If money was deducted, tap "I have paid".',
    hi: 'भुगतान की पुष्टि नहीं हुई। पैसे कटे हों तो "मैंने भुगतान किया" दबाएँ।'
  },
  'pro.iPaid': { en: 'I have paid', hi: 'मैंने भुगतान किया' },
  'pro.notConfigured': {
    en: 'Online payments are being activated. Write to support@chakravega.com and we will set up your plan manually.',
    hi: 'ऑनलाइन भुगतान सक्रिय हो रहा है। support@chakravega.com पर लिखें, हम आपका प्लान मैन्युअली सेट कर देंगे।'
  },
  'pro.emailReport': { en: 'Email me the report now', hi: 'अभी रिपोर्ट ईमेल करें' },
  'pro.emailReportHint': {
    en: 'Get this month\'s subsidence summary for the whole coalfield on your email.',
    hi: 'पूरे कोलफील्ड का इस महीने का सबसिडेंस सारांश अपने ईमेल पर पाएँ।'
  },
  'pro.emailSent': { en: 'Report sent to your email', hi: 'रिपोर्ट आपके ईमेल पर भेज दी गई' },
  'pro.receipts': { en: 'Invoices & receipts', hi: 'इनवॉइस और रसीदें' },
  'pro.receiptsHint': {
    en: 'Every payment receipt is also emailed to you. Tap a receipt to open or print it.',
    hi: 'हर भुगतान की रसीद ईमेल पर भी भेजी जाती है। रसीद खोलने या प्रिंट करने के लिए टैप करें।'
  },
  'pro.noReceipts': {
    en: 'Your receipts will appear here after the first payment.',
    hi: 'पहले भुगतान के बाद आपकी रसीदें यहाँ दिखेंगी।'
  },
  'pro.viewReceipt': { en: 'View receipt', hi: 'रसीद देखें' },
  'pro.receiptFailed': {
    en: 'Could not open the receipt. Check your internet connection and try again.',
    hi: 'रसीद नहीं खुल सकी। इंटरनेट कनेक्शन जाँचें और फिर कोशिश करें।'
  },
  'pro.proOnly': {
    en: 'Email reports are part of Pro and Builder plans.',
    hi: 'ईमेल रिपोर्ट प्रो और बिल्डर प्लान में शामिल हैं।'
  },
  'pro.cancelPlan': { en: 'Cancel membership', hi: 'सदस्यता रद्द करें' },
  'pro.cancelConfirm': {
    en: 'Cancel your membership? You keep access until the paid period ends, then move to the free plan.',
    hi: 'सदस्यता रद्द करें? भुगतान अवधि तक पहुँच रहेगी, उसके बाद मुफ़्त प्लान पर आ जाएँगे।'
  },
  'pro.cancelled': { en: 'Membership cancelled', hi: 'सदस्यता रद्द हो गई' },
  'pro.activeUntil': { en: 'Active until', hi: 'वैध तक' },
  'pro.faqTitle': { en: 'Common questions', hi: 'आम सवाल' },
  'pro.faqCancel': {
    en: 'Cancel anytime in one tap — no calls, no lock-in.',
    hi: 'कभी भी एक टैप में रद्द करें — कोई कॉल नहीं, कोई बंधन नहीं।'
  },
  'pro.faqInvoice': {
    en: 'A payment receipt with the invoice number is emailed after every successful payment — and it stays available in Plans → Invoices.',
    hi: 'हर सफल भुगतान के बाद इनवॉइस नंबर सहित रसीद ईमेल पर भेजी जाती है — और प्लान → इनवॉइस में हमेशा उपलब्ध रहती है।'
  },
  'pro.faqData': {
    en: 'Same satellite data for everyone. Paid plans add reports, history and exports.',
    hi: 'सैटेलाइट डेटा सबके लिए एक जैसा। पेड प्लान में रिपोर्ट, इतिहास और एक्सपोर्ट मिलते हैं।'
  },
  'pro.support': { en: 'Questions? support@chakravega.com', hi: 'सवाल? support@chakravega.com' },
} as const;

export type StringKey = keyof typeof dictionary;

export function translate(key: StringKey, language: Language): string {
  return dictionary[key]?.[language] ?? dictionary[key]?.en ?? key;
}

export function useT() {
  const language = useSettingsStore((state) => state.language);
  return useCallback((key: StringKey) => translate(key, language), [language]);
}

export function useLanguage(): Language {
  return useSettingsStore((state) => state.language);
}

