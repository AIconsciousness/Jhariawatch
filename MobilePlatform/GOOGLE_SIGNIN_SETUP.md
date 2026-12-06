# Google Sign-In setup (JhariaWatch mobile)

The app is already wired for Google Sign-In:

- `src/services/googleAuth.ts` opens the Google consent screen with `expo-auth-session` and returns
  a Google **ID token**.
- `src/stores/authStore.ts` → `loginWithGoogle()` posts `{ token, provider: "google" }` to
  `POST /api/auth/google`.
- The backend (`WebPlatform/backend/src/routes/authRoutes.js`) verifies the token with
  `google-auth-library` (`OAuth2Client.verifyIdToken`), creates the user if needed and returns the
  normal JhariaWatch JWT.

The button is visible in the app today, but it can only complete once a Google Cloud **OAuth client
ID** is compiled into the build. Until then it shows: *"Google Sign-In needs a Google Cloud OAuth
client ID for this build."*

## 0. What the app needs (and what a Firebase service account is *not*)

| Thing | Needed for | Where it comes from |
| --- | --- | --- |
| **OAuth client ID** (`…apps.googleusercontent.com`) | Sign in with Google | Console → APIs & Services → Credentials → *Create credentials* → **OAuth client ID** |
| **Firebase service-account JSON** | Firebase Admin SDK on the server (FCM push, custom tokens, Firestore admin) | Console → IAM & Admin → Service accounts → *Keys* → **Add key → JSON** |

Google Sign-In **does not** use the service account, so a service-account JSON cannot make the
Google button work. The service account is only useful when the backend has to talk to Firebase as
an admin (for example sending **push notifications with FCM**), which JhariaWatch does not do yet.

> A service-account JSON contains a private key. Never commit it, never paste it in a chat, and only
> ever put it in Render's environment variables (e.g. `FIREBASE_SERVICE_ACCOUNT` as one line of
> JSON). If it has already been shared, delete that key in the console (Service accounts → Keys →
> delete) and generate a fresh one.

`116090856708520859716` (the `client_id` inside that JSON, and the `project_number` of the project)
is **not** an OAuth client ID. A usable client ID always ends with `.apps.googleusercontent.com`:

```
116090856708520859716-3h4k9m2p1q8v7s6t5r4u3w2x1y0z.apps.googleusercontent.com
```

## 1. Create the OAuth client (Google Cloud Console)

1. Open <https://console.cloud.google.com/apis/credentials> for the Firebase project
   **`jhariya-watch`** (`672507160674`).
2. *Create credentials* → **OAuth client ID** → **Android**.
   - Package name: `org.jhariawatch.app`
   - SHA-1: `5e8f16062ea3cd2c4a0d547876baa6f38cabf625` (the debug keystore the current APK is signed
     with - `android/app/debug.keystore`). When you switch to a real release keystore, add that
     SHA-1 too (`keytool -list -v -keystore your.keystore -alias youralias`).
3. Copy the generated client id (`1234...apps.googleusercontent.com`).
4. *Optional fallback*: also create a **Web application** client and add
   `jhariawatch://oauth2redirect` to its *Authorized redirect URIs*.

## 2. Build with the client id

```powershell
cd 'D:\JhariaWatch\MobilePlatform'
$env:EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID = '1234567890-xxxxxxxx.apps.googleusercontent.com'
# optional fallback
$env:EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID      = '1234567890-yyyyyyyy.apps.googleusercontent.com'
```

Then rebuild the APK exactly as described in `BUILD_ANDROID.md`. The value is inlined into the
bundle, so a rebuild is required (changing it later means another build).

`src/config/env.ts` reads, in order:

1. `process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` / `..._WEB_CLIENT_ID`
2. `expo.extra.googleAndroidClientId` / `googleWebClientId` (add them to `app.json` if you prefer
   keeping config out of the shell)

## 3. Backend

Redeploy `WebPlatform/backend` to Render so the updated `POST /api/auth/google` route is live (it
now accepts raw Google ID tokens in addition to Firebase ID tokens).

Optional: pin the accepted audiences.

```
GOOGLE_CLIENT_ID=1234567890-xxxxxxxx.apps.googleusercontent.com,1234567890-yyyyyyyy.apps.googleusercontent.com
```

When `GOOGLE_CLIENT_ID` is set, tokens issued for any other client are rejected. Leave it unset and
the route only checks the Google signature/expiry plus `email_verified`.

## 4. Verify

1. Install the APK, open **Sign in** → **Continue with Google**.
2. Pick an account; the consent screen should return to the app and land on the dashboard.
3. If it fails, check `adb logcat | Select-String -Pattern "Authentication service error"` and the
   Render logs (look for `❌ Google token verification failed`).


## 5. Optional: Firebase service account (only for push notifications)

The backend already ships `WebPlatform/backend/src/services/firebaseService.js`
(`initializeFirebaseAdmin`, `verifyFirebaseToken`, `sendPushNotification`,
`sendMulticastPushNotification`, `sendTopicNotification`, `subscribeToTopic`) and reads the account
from `FIREBASE_PROJECT_ID` / `FIREBASE_CLIENT_EMAIL` / `FIREBASE_PRIVATE_KEY`. Those variables are
already set in `WebPlatform/backend/.env` (and should be set the same way on Render), so the admin
SDK is live today and is used only for `verifyFirebaseToken` (Firebase ID tokens posted by the web
app).

What it does **not** do: it cannot make the mobile Google button work. `POST /api/auth/google`
verifies raw Google ID tokens with `google-auth-library`, which needs an **OAuth client ID**
(`GOOGLE_CLIENT_ID`), not a service account.

What it unlocks, if you want it later:

1. **Real push notifications.** The server side is already complete: `POST /api/auth/fcm-token`
   stores `user.fcmToken`, `notificationController.js` calls `sendMulticastPushNotification()` /
   `sendPushNotification()`, and `firebaseService.js` sends through the service account. Only the app
   side is missing - `expo-notifications` is in `package.json` but never imported, so no device token
   is sent yet. That is the whole remaining task (register the token after login, show the
   notification payload).
2. **Service account management.** Generate a new key with Console -> **IAM & Admin -> Service accounts**
   -> `firebase-adminsdk-...@jhariya-watch.iam.gserviceaccount.com` -> **Keys -> Add key -> JSON**, then
   paste the JSON into Render (single-line `FIREBASE_PRIVATE_KEY` with `\n` escapes, like `.env`
   already does). Never commit the JSON file - `.gitignore` covers `*firebase-adminsdk*.json`.

## 6. Missing pieces (checklist)

Nothing in this file can be replaced by a service-account JSON. To finish the two credential-gated
features, these values are still needed:

| Feature | Value needed | Set where |
| --- | --- | --- |
| Google button works | `…apps.googleusercontent.com` client IDs (**Web application** + **Android**) | build env / `app.json` (`EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID`, `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`) and `GOOGLE_CLIENT_ID` on Render |
| Pro / Builder checkout works | Razorpay **Key ID** + **Key Secret** (`rzp_test_…` / `rzp_live_…`) | Render env (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`), see `PRO_SUBSCRIPTION_SETUP.md` |
| Push notifications (optional) | Nothing new - `FIREBASE_*` is already configured | new key only if the current one is rotated |

After setting either pair: rebuild the APK for the client IDs (`build-apk.ps1`), and just redeploy
for the Razorpay keys. `GET /api/subscription/plans` returns `configured: true` once the Razorpay
keys are visible to the server.

