# LOOP (phase 1)

Next.js 14 + Tailwind CSS + Supabase (Postgres, Auth, Storage). Everything below uses free tiers.

## What works in this version
Sign up (email, password, username), log in, log out, password reset by email, feed (Everyone / Following),
text, photo and video posts, like/unlike, delete own posts, report a post, profiles (bio, public/private account),
follow/unfollow (follow requests for private accounts), block/unblock, light and dark mode,
database-level privacy rules, a 30-posts-per-hour limit.

## NOT built yet (planned next phases)
Comments UI (table and rules exist), saves, sharing, avatars upload, direct messages, notifications,
Discover/search/trending, community spaces, daily prompts, profile themes, recommendations, weekly highlights,
admin dashboard (admins can already delete any post and read reports in the Supabase Table Editor),
approving follow requests in the UI, change password inside settings, account deletion, notification preferences.
This code was written without being able to install or run it, so expect to fix small errors on first run.

## 1. Set up Supabase (free)
1. Create an account and a new project at supabase.com.
2. SQL Editor > New query > paste `supabase/schema.sql` > Run.
3. Authentication > URL Configuration: set Site URL to your site (http://localhost:3000 while testing) and add
   `http://localhost:3000/reset` and `https://YOUR-DOMAIN/reset` to Redirect URLs.
4. Project Settings > API: copy the Project URL and the anon public key.

## 2. Run locally (needs Node.js 18+)
```
cp .env.example .env.local     # then paste your two Supabase values
npm install
npm run dev                    # http://localhost:3000
```
Email confirmation is on by default: confirm via the email, or turn it off for testing in Authentication > Providers > Email.
Supabase's built-in email sender is rate limited; add free SMTP (for example Resend free tier) before launch.

## 3. Make yourself an admin
After you sign up, run in the SQL Editor: `update public.profiles set is_admin = true where username = 'yourname';`

## 4. Deploy (free)
Push to GitHub, import the repo on vercel.com (Hobby plan), add the two environment variables from `.env.example`,
deploy, then add your Vercel URL to Supabase Site URL and Redirect URLs.

## Security notes
- Only the anon key is used in the browser; access is controlled by Row Level Security in `schema.sql`. Never expose the service_role key.
- Uploaded media is stored in a public bucket under unguessable paths. A leaked link to a private account's photo would be viewable by anyone with it. Phase 2 should switch to signed URLs.
- Before a public launch you still need: terms and privacy policy, age gating/parental rules for under-18 users, CAPTCHA on sign-up, image/video moderation, and a security review.
