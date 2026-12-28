# EICT student app

Serve the repository root over HTTPS at eictonline.com. Open /app/ on Android Chrome or iPhone Safari. Install from the menu or Share sheet. Only the launcher is cached. Class content and sign-in require internet.

## Enable optional public alerts

1. Verify the live Firestore rules allow only trusted admins to write site/config. The trigger compares the enabled announce object inside its json string. Do not replace production rules with a local copy.
2. In Firebase project eict-60955, check the Blaze billing plan and review charges before deploying. Verify FCM HTTP v1 and Registration APIs are enabled. Under Project settings → Cloud Messaging → Web Push certificates, use the public VAPID key in app/client.js. Never commit a private key. Bump the shell version in eict-sw.js when updating cached assets.
3. From push/ run npm --prefix functions install and firebase deploy --only functions:eictJoinPublic,functions:eictPublicAnnouncement --project eict-60955 with authorized Firebase CLI credentials. The functions use us-central1. Publish the updated client only after the functions are ready.
4. Test on a staging project first. Sign in as a student, return to /app/ and enable alerts. Close the app. Change the enabled announcement headline or body in Admin and publish. Tap the notification to open the website. Unrelated edits should send nothing. Turn off alerts and repeat. Avoid testing with real subscribers.
5. Alerts are public and device-wide, including after sign-out. Turning them off deletes the device token. No private student information, class-specific messages or scheduled reminders are sent.
