# Yatra 24-7

This Next.js project is based on the public main branch of [divyadakshstory/Yatra24-7](https://github.com/divyadakshstory/Yatra24-7) at commit `5643a7a50c028ea614198cb211ae4b032d8dabc2`. The original website support paths, WhatsApp number, social profiles and support email are retained.

## Run locally

Use Node.js 24 and npm. No secrets are needed.

```sh
npm ci
npm test
npm run dev
```

For a production check, connect the staging database as described below, stop the development process and run the following commands.

```sh
npm run build
npm start
```

## Release from main

The booking website was released in commit 9f85ebb. Keep www.yatra24-7.com on the approved host. Never copy private preview data into the production database. Leave WA_ENABLED unset during template review.

The design, route prices and phone contact work without credentials. Online confirmation requires a persistent database and BOOKING_DESK_KEY. Production uses the Turso connection described below. Cloudflare D1 is supported as a separate alternative. Without them, checkout displays the estimate and the booking phone number. A failed write never issues a successful booking ID. The hosted private review desk and its saved token are separate from this deployment.

1. Push the release branch and check the Vercel preview. Configure a separate staging database to test confirmations. Leave the previous production deployment available.
2. Before accepting live reservations configure production database credentials, verify both tables, set the desk key and ensure staff can monitor /desk. The phone fallback does not need database credentials.
3. Review the branch diff and preview. Merge into the configured production branch once verified. Check /, /routes, /services, /book, /my-bookings, /contact and /desk on the public domain. During the initial launch, use the booking desk and browser alerts while Meta reviews the template.
4. If a rollout fails, restore the previous working Vercel deployment. Keep the database and manage reservations that were already accepted. Redeploy after changing server secrets.

## Review before public release

- Company name, registered office, incorporation date and CIN reflect the incorporation certificate. GSTIN is from the existing invoice. The three call links use the supplied business numbers. The first number is used for quick calls and the second for WhatsApp.
- Listed routes show indicative trip totals. Airport and railway transfers use one-way estimates. Local rentals and custom pickup points go to the business WhatsApp for a quote.
- Confirm the cancellation, refund, waiting, advance and tax terms with the booking team before publishing. The draft supplies a support process without promising a fixed refund amount or time. Review the website data-sharing text alongside the existing mobile app policies.
- Vehicle and destination art is illustrative. Confirm vehicle options before launch. Only add reviews you have verified and have permission to publish.
- The source archive contains the repository root. Preserve any subsequent edits on the remote and review the differences before merging.
- Use a Vercel preview with the Next.js framework and Node 24. Leave EXPORT_PREVIEW unset for the normal Next.js build. Check the contact links, mobile layouts and booking flow before merging. Keep the previous deployment for rollback.

## Website bookings

The homepage combines the cab photo, travel tabs and single booking form. Choose a route, date and time together. The quick dates use India time. The route cards let passengers compare cab types before opening checkout. Use /routes to compare cities, /services to select a service and /about for the FAQ. Check fare opens a new tab. If a browser blocks new tabs the form opens in the current tab. Listed routes have a fare for each cab. A passenger can enter a name, Indian mobile number, passenger count, pickup address and drop address. The current limits are four passengers for Mini and Sedan and six for Ertiga. Check these limits against your actual vehicles.

The server validates inputs and the route total, then issues a booking ID only after the record exists. Repeating the same submission after a timeout returns the existing booking. A separate trip started from the homepage is a new request. Booking confirmation does not check fleet capacity, assign a driver, charge a passenger, issue a refund or send driver details. Staff need to monitor the desk, assign drivers and contact passengers.

My bookings at `/my-bookings` uses a random browser identifier in this Next.js version. The identifier stays in local storage. Keep a record of the booking ID for phone support if the browser profile changes or site data is cleared. Anyone using that profile can see its history. The booking ID alone does not provide access. The separately hosted, signed-in private preview uses site identity and its own database. Preview records are not copied to the public site.

A passenger can cancel from the ticket before the scheduled pickup time in India. A second click confirms. Changes after pickup time and payment questions go to support. Quotes for rentals and custom routes still go to WhatsApp at +91 8002697331. The fare shown for other trips is an estimate. Toll, parking and state taxes may apply.

## Production storage with Turso

Connect a dedicated database using the Turso Cloud integration. Select Production only, keep Sensitive on, and leave the prefix empty. Keep TURSO_DATABASE_URL and TURSO_AUTH_TOKEN on the server. Remove any D1 credentials from that environment to avoid connecting the wrong database. Preview builds cannot use the production Turso connection. Use synthetic data for tests.

The production build runs server/prepare-storage.mjs after compiling Next.js. It creates the two tables and their indexes only if missing, checks expected columns and fails the deployment on a database error. Existing records are kept. The build log should say "Verified booking and staff tables." Vercel uses VERCEL_ENV=production and Netlify uses CONTEXT=production. Use npm run build so this check runs.

Before activation, save a unique random secret of at least 32 characters in a password manager. Set it as the sensitive production-only BOOKING_DESK_KEY and redeploy. Only authorized dispatch staff should know this value. Confirm access to /desk and monitor new bookings and cancellations. When rotating the key update the production environment, redeploy and retire access to old deployments. Do not use a GitHub, Meta or database token as the staff key.

## Deployment on Next.js and Vercel

Use an HTTPS deployment with the Node.js 24 runtime. The website requires an API server. A static export cannot save bookings.

1. Run the development server for local tests with fictitious details. It creates a development SQLite file under `.data` if no Cloudflare credentials are configured. Keep this directory private. The automated tests use in-memory SQLite and simulated messages.
2. For a Vercel preview, create a dedicated Cloudflare D1 database and run the scripts in `database` once in numerical order, first 0000 for bookings and then 0001 for desk devices. If the bookings table already exists, apply only migration 0001. Use a separate production database. The private, hosted review site already has its own D1 integration.
3. For the D1 alternative only, set server environment variables `CF_ACCOUNT_ID`, `CF_DATABASE_ID` and `CF_D1_TOKEN` with D1 edit access for the correct account. Keep them out of Git and client-side variables. Keep the D1 and Turso production configurations separate. The server returns an unavailable status if storage is missing or fails. For the staging build only, set `NEXT_PUBLIC_PREVIEW=1` to label test rides and `EXPORT_PREVIEW=1` for indexing restrictions.
4. Set `BOOKING_DESK_KEY` to a randomly generated secret of at least 32 characters. Visit `/desk` over HTTPS and enter this secret. The key stays in memory until the page is reloaded or closed. The page refreshes every 12 seconds while visible. The private review site instead uses the signed-in owner's identity. Keep access restricted because the desk includes passenger contact details and addresses.
5. Redeploy after environment changes. Test confirmation, refresh, desk visibility, cancellation, team notification and support links on staging. Check pickup-time rules with operations. Before advertising publicly, set host rate limits for POST requests to `/api/bookings`, plan verification against false requests, set a data retention period, and ensure staff can service confirmed rides. The included per-browser booking limit does not verify phone ownership or replace network abuse controls.

## Staff alerts

Every saved booking and cancellation appears in the restricted desk. The newest activity is shown first. A visible desk refreshes every 12 seconds, even when push is off. The website sends Web Push automatically to registered staff devices for new bookings and cancellations. The lock-screen message contains the event and the last six characters of the booking ID. No passenger action is required.

1. For your own production deployment, run `node scripts/generate-push-keys.mjs` once in a private terminal and store both values as VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY in the hosting provider's secret settings. Keep the private key out of client variables, chat and source control. Avoid rotating keys without re-registering devices. The hosted private preview has separate keys already configured.
2. Open `/desk` on the phone or computer that should receive alerts. Use the top-level site over HTTPS, choose **Enable alerts**, allow notifications and choose **Test alert**. Check that your device actually received it. On iOS, open the site from the Home Screen. Use **Turn off** before handing a device to another person. For a lost device revoke the corresponding record in desk_devices.
3. Push delivery depends on the browser, network and device settings. The test button reports acceptance by the push service. A rejected or expired subscription cannot undo a reservation. Expired devices are removed on an HTTP 404 or 410 response. The desk is the source of truth for all reservations.

## WhatsApp notifications

Booking and cancellation alerts use **+91 8603998990** as the only sender and **+91 6299055745** as the recipient. A WhatsApp Business app login alone does not configure a Cloud API sender. Without API credentials, staff receive desk updates and can opt into browser alerts. Passenger tickets have only a help link to +91 8002697331 with the booking ID. There is no manual sharing step.

To turn on automated alerts, connect a WhatsApp Business Platform sender that can message the team number. Confirm the recipient wants the alerts, obtain an access token with messaging permission, and get a template approved for this use. Do not paste secrets into chats or commit them. Configure these values on the server.

| Variable | Value |
| --- | --- |
| WA_PHONE_NUMBER_ID | Meta phone number ID for +91 8603998990, not the phone number itself |
| WA_ACCOUNT_ID | Sender’s WhatsApp Business Account ID |
| WA_ENABLED | Leave unset or 0 until approval and consent. Set to 1 only for the live alert rollout. |
| WA_ACCESS_TOKEN | Server token with WhatsApp messaging and phone metadata read permissions |
| WA_GRAPH_VERSION | Graph API version enabled for your app in the form v followed by major.minor |
| WA_TEMPLATE | Approved template name |
| WA_LANGUAGE | Approved language code, default en |

On the authenticated /desk page, Check sender & template checks the phone number and English Utility template with Meta without sending a message. Use yatra_booking_alert with language en. A wrong sender, unapproved status or incompatible template blocks the send. A production deployment needs its own WhatsApp credentials in the hosting project, even after a private test succeeds. Check which onboarding options allow continued use of the existing WhatsApp Business app before connecting the sender. Keep the app registered.

Use six positional body text parameters in this order. Adapt the wording during approval without changing parameter order.

> Yatra 24-7 ride update — {{1}}. Booking {{2}}. Trip {{3}}. Schedule {{4}}. Cab, passengers and estimate {{5}}. Contact {{6}}. Check the booking desk for pickup and drop addresses.

The same template handles CONFIRMED and CANCELLED events. The desk shows pending, not_configured, failed or accepted. Accepted means the messaging provider accepted the request. Delivery and read receipts are not tracked. If a send fails, check the desk and follow up manually. No automatic resend is scheduled. Test a real message with an authorized recipient after setup. The automated tests use simulated network responses for WhatsApp and browser push. No phone or device is contacted.

- [Meta WhatsApp Cloud API examples](https://www.postman.com/meta/whatsapp-business-platform/overview)
- [Cloudflare D1 database queries](https://developers.cloudflare.com/api/resources/d1/subresources/database/methods/query/)

## Route estimates

The site supports 48 pickup and drop locations and 2,256 directed routes. It uses a snapshot of final trip totals in `app/quotes.mjs`. When changing prices, export updated totals from the private pricing workflow. Only publish the final amounts. Each non-empty cell contains the three one-way totals followed by the three return totals, in Mini, Sedan and SUV order. Run the tests after an update and replace the example expectations if the published totals have changed.

Reference points are approximate. Route data from 30 December 2026 uses [GeoNames](https://www.geonames.org/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) and selected local landmarks. Routes were derived from [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via [OSRM](https://project-osrm.org/). Keep both data attributions when updating the website.

## Code map

- `app/rides.mjs` holds business details, route data, bilingual city names, date validation and message composition.
- `app/components/Booking.jsx` contains the location fields, trip tabs and handoff to a new booking tab.
- `app/components/Shell.jsx` renders the homepage and standalone pages. `app/globals.css` and `app/travel.css` control desktop and mobile presentation.
- `app/components/Brand.jsx` and `app/components/LegalPage.jsx` supply shared page elements.
- `public` contains the original Yatra logo and local WebP artwork. Fonts are bundled through npm.
- The tests in the tests directory check Indian time, inputs, pricing and message encoding without contacting customers or WhatsApp.
