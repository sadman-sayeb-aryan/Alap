# Alap
1. Create a Supabase project. In the SQL Editor, run `supabase.sql`, `upgrade.sql`, `upgrade2.sql`, `upgrade3.sql`, then `upgrade4.sql` to `upgrade17.sql` (there is no `upgrade7.sql` here), once each, in number order.
2. Authentication > URL Configuration: set Site URL to `http://localhost:3000` and add `http://localhost:3000/**` to redirect URLs.
3. Copy `.env.example` to `.env.local` and fill in the project URL and anon key.
4. `npm install && npm run dev`
5. Test with two accounts in two different browsers.

Already set up? Run only the scripts you haven't run yet. In Realtime settings, leave public access on.

## Push notifications
1. `npx web-push generate-vapid-keys`. Put the public key in `.env.local` and in the GitHub repository variable `NEXT_PUBLIC_VAPID_PUBLIC_KEY`.
2. `npx supabase login && npx supabase link`
3. `npx supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:you@example.com PUSH_SECRET=<long random text>`
4. `npx supabase functions deploy push --no-verify-jwt`
5. Dashboard > Database > Webhooks: on `messages` INSERT, POST to the `push` function URL with the HTTP header `x-push-secret: <same random text>`.
6. In the app, open your profile and choose "Turn on notifications". On iPhone, add Alap to the Home Screen first.

## Database
Fresh project: run `supabase/setup.sql` once (all the scripts in order).

## Admin panel
`/Alap/admin/`, only for the confirmed account set in `upgrade16.sql`.
