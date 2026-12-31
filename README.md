# Share Ride

Mobile-first car and bike pooling UI with an Express API and PostgreSQL storage.

## Run locally

1. Node.js 22+ and PostgreSQL are required for live account/ride data.
2. Run `npm ci`.
3. Copy `.env.example` to `.env`. Set a real PostgreSQL connection string and a long random `SESSION_SECRET`. Keep secrets out of Git. Use TLS for hosted databases.
4. Run `npm run setup` against the intended database. This creates the required tables and adds the new ride category field without deleting existing records. Back up a live database before applying migrations; test on a separate preview database first.
5. Run `npm start` and open http://localhost:3000.

## Automated tests

`npm test` runs the integration tests with an isolated in-memory PostgreSQL-compatible SQL engine. It never uses the production database. Tests cover account sessions, profile and vehicle, rules, ride posting, date/category searches, Women Only eligibility, bookings, cancellations, seat counts, price changes, accepted-booking chat and document status.

## Vercel deployment

Set `DATABASE_URL` and `SESSION_SECRET` in the Vercel project's environment variables. Preview deployments should use a separate database and secrets. Apply the schema with `npm run setup` to that database before testing. The Express project configuration is already present in `vercel.json`.

Google login is optional; configure `GOOGLE_CLIENT_ID` and register the correct site origin with Google. The Google button is hidden when it isn't configured.

The Women Only category limits matching and booking requests to self-reported Female profiles. This does not verify anyone's identity or guarantee passenger safety. Do not treat uploaded documents as verified until authorized review is implemented and completed. Real payments, push notifications, emergency dispatch and a complete verification/admin interface aren't implemented. Avoid collecting real sensitive documents in a public demo until privacy, retention, security and verification processes have been reviewed.

For production operation, add appropriate authentication rate limits, consent and privacy controls, operational monitoring, a reliable mapping service, and a reviewed safety/identity workflow. This project is not a production-readiness certification.
