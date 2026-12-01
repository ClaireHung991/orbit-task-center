# Local development setup

## Install and verify
Use Node 24 and npm 11 (the versions used for this implementation). From the repository root:

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. Without Supabase configuration, the app intentionally shows a setup state and does not expose a workspace or simulated owner session. Do not paste credentials into chat or commit `.env.local`.

Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, and `npm run test:e2e`. Run `npm run test:e2e:install` once to install WebKit into ignored `work/pw-browsers/`. Browser tests use locally installed Google Chrome plus this WebKit engine, and ports 3000/4173. Their separate Vite harness lives under `tests/` and uses mocked HTTP transport; it is not a production authentication bypass. PGlite tests execute actual PostgreSQL migrations, constraints, RLS and RPCs with a minimal emulated `auth.users`/`auth.uid` boundary. They do not validate hosted Supabase Auth, Realtime, or Google OAuth.

## Product Owner setup: isolated Supabase development project
1. Create a free development project in Supabase. Do not connect production data. Keep its database password in your password manager.
2. In the project's SQL editor, apply the files in `supabase/migrations/` in filename order, once. These are additive migrations for a new isolated project; do not reset an existing database.
3. Before the first sign-in, configure the single approved Google email in the SQL editor. Replace the placeholder privately; do not save the real email in the repository:
   ```sql
   insert into private.owner_account(email) values (lower('YOUR_GOOGLE_EMAIL'));
   ```
   The first verified Google user with that email is bound to an immutable auth UUID by the provisioning trigger. Other signups are rejected. If the project already has an auth user, stop and inspect its verified Google identity before binding its UUID; do not delete users or rebind identities to make setup pass.
4. In Google Cloud, configure an OAuth web application and consent screen for the development project. Add the exact Supabase Auth callback URL shown in the Supabase Google provider settings as an authorized redirect URI. Add your account as a test user if the consent screen is in testing mode. No Calendar scopes are needed for sign-in.
5. In Supabase Authentication → Providers, enable Google and enter the OAuth client ID/secret there. Disable Email and all other providers. Do not expose the client secret to the browser or repository.
6. In Supabase Authentication → URL configuration, use `http://localhost:3000` as the local site URL and allow `http://localhost:3000/auth/callback`. Add deployment URLs only when deployment is authorized.
7. Put the project URL and publishable key (not a service-role/secret key) into `.env.local` under the names in `.env.example`. Keep `APP_URL=http://localhost:3000`. Restart the development server after changes.
8. Sign in with the configured Google account. Verify a second, non-owner account is denied. Confirm the owner profile exists, task data persists after reload, and a second owner browser session receives changes. Record real results in `docs/development-progress.md`; local mocks do not establish these results.

Current setup references: [Supabase SSR clients](https://supabase.com/docs/guides/auth/server-side/creating-a-client?framework=nextjs&package-manager=npm), [Google sign-in](https://supabase.com/docs/guides/auth/social-login/auth-google), and [Next.js proxy](https://nextjs.org/docs/app/getting-started/proxy). Provider dashboards can change; follow their current field labels. No production deployment is performed by these steps.

## External dependencies still required later
Calendar requires separate read-only consent and a sandbox calendar; sign-in consent does not authorize it. Web Push requires VAPID setup and actual supported desktop/iPhone devices. AI capture requires a server-only OpenAI key and approved spending limits before any paid usage. None of those integrations is currently represented as live or verified.
