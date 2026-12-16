# Essência Family

Membership platform for Essência Family: new practice videos every week, sunrise videos, courses with lesson progress, new moon sharing circles, ZEGG Forum recordings and a members' exchange.

Built with SvelteKit 3 (remote functions), Auth.js and Supabase.

## Setup

1. Create a Supabase project and run `supabase/migrations/*.sql`, then `supabase/seed.sql` for the placeholder content (SQL editor or `supabase db push`).
2. In Supabase, **Project settings > Data API > Exposed schemas**, add `next_auth` (Auth.js keeps users and sessions there).
3. `cp .env.example .env` and fill it in. At least one login provider (email or Google) must be set.
4. `npm install` and `npm run dev`.

## How it fits together

- **Data**: every read and write is a remote function in `src/lib/remote/*.remote.ts`. They run on the server with the Supabase service role key and call `requireMember()` first, so the browser never talks to Supabase directly. RLS is on with no policies, so the anon key reads nothing.
- **Login**: `src/auth.ts` (Auth.js with the Supabase adapter). Sign-in page is `/auth/signin`.
- **Videos**: rows store `video_provider` + `video_id`. `src/lib/video.ts` turns them into an embed URL. To switch from YouTube, add a provider there and update the rows. Rows without `video_id` show the artwork with "Video coming soon".
- **Live sessions**: add rows to `public.live_sessions` (time, host, `join_url`). After the session, set `video_id` and it appears as a recording.
- **New moon check-in**: dates are calculated; the theme for each date comes from `public.moon_themes`.
- **Intro classes**: `courses.creator_url` links to the full course on the creator's site.
- **Back-office** (`/admin`): accounts whose email domain is in `MAINTAINER_DOMAINS` (default `essencia.life,essencia.family`) can create, edit and delete live sessions, practices, courses, lessons, recordings and new moon themes. Admin remote functions call `requireMaintainer()`. To make another table editable, add it to `src/lib/admin.ts`.
- **Prices**: `src/lib/pricing.ts`, including the early-bird switch.
- **Membership**: Stripe subscriptions, switched on by `STRIPE_SECRET_KEY` (empty = everyone signed in has access). `/join` starts Stripe Checkout (optional personal code; 100% off asks for no card), `/stripe/webhook` and `/join/done` copy the subscription into `public.memberships`, `requireMember()` in `guard.ts` checks it (maintainers are exempt), and `/account` opens the Stripe customer portal. Stripe setup: see `.env.example`.
- **Account deletion and data export**: `/account` has "Delete account" (blocked while a Stripe subscription has not ended) and "Download my data" (`/account/export`, JSON). Deleting sets `profiles.deletion_requested_at` and logs the member out; logging in again shows `/restore`, where the member chooses to restore the account (clears it) or log out. A Vercel Schedule (`vercel.json`) calls `/cron/delete-accounts` daily, which deletes accounts after `GRACE_DAYS` (30, in `src/lib/deletion.ts`). Needs `CRON_SECRET`. Foreign keys cascade to the member's data; the Stripe customer stays in Stripe.

## Scripts

- `npm run dev`: local server
- `npm run check`: type check
- `npm test`: unit tests
- `npm run build`: production build (needs the env vars)

The deploy target is not chosen yet, so `adapter-auto` is in place.
