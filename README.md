# Alap
1. Create a Supabase project. Run `supabase.sql` once in the SQL Editor.
2. Authentication > URL Configuration: set Site URL to `http://localhost:3000` and add `http://localhost:3000/**` to redirect URLs.
3. Copy `.env.example` to `.env.local` and fill in the project URL and anon key.
4. `npm install && npm run dev`
5. Test with two accounts in two different browsers.

Upgrade: also run `upgrade.sql` once in the SQL Editor (after `supabase.sql`). In Supabase Realtime settings, leave public access on, because the live-update channel is public (database rules still apply).
