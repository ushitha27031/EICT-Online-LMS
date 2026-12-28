# Direct EICT Web Push

The student launcher is /app/ and the teacher launcher is /teacher/. Both use the production website and existing Firebase sign-in. Use one account per browser profile. No subscription requires ntfy. Previously configured legacy alerts remain independent and may duplicate notifications for existing subscribers.

## Deployment

1. Use a Cloudflare Free account and Node 24. From worker/ run npm ci and npm test. Authenticate with npx wrangler login. Run npx wrangler d1 create eict-alerts and put its database ID into wrangler.toml. Apply npx wrangler d1 execute eict-alerts --remote --file=schema.sql.
2. For the dashboard deployment, bind the dedicated D1 database as DB. The first request creates the signing keys in the private D1 settings table. Never export or publish that table. Teacher access requires a verified Firebase email matching the existing EICT classroom owner. Optionally pin TEACHER_UID to the confirmed owner UID in Worker secrets instead. Do not run configure.js on this deployment as it would replace the signing keys. The dashboard bundle is built with esbuild index.js --bundle --format=esm --minify and includes the bundled dependencies' licenses. Schedule the Worker every minute in UTC.
3. Run npx wrangler deploy. Put the resulting HTTPS endpoint in the api constant in app/push.js. Verify the deployment origin matches https://eictonline.com before publishing Pages. Verify live Firestore rules restrict profile edits, group changes and teacher writes. Worker identity uses signed Firebase ID tokens and a server-side teacher UID.
4. Install the correct launcher. Sign in to the class or admin dashboard, return to the launcher, enable notifications and test on a controlled account. On iOS, use a Home Screen installation. In Admin > Notifications, verify class groups and class times, enable reminders and save once. This syncs that weekly schedule to D1. Save again when the timetable changes. Class reminders are independent of the live room opening. Reopen the launcher after changing a student's class to refresh their subscription.
5. Test registration, class entry, Zoom tap, a weekly mark and a notice with consenting test accounts before rollout. Avoid using real students for tests. A Zoom tap is not attendance. Student activity events are client reports, not audit records. Mark alerts contain no scores. Notice text appears on lock screens, so keep it non-sensitive.

## Operations

Web Push endpoints, subscription keys, account IDs and class groups live in D1. Expired endpoints are cleared on 404/410. Scheduled jobs expire and are removed hourly. The Worker uses a minute cron and processes small batches. Free quotas, device settings and queueing can delay or prevent delivery. Check Worker errors and D1 usage before increasing volume. The website stays usable without push. Disable the endpoint in app/push.js and remove the Worker cron to stop new requests and reminders.
