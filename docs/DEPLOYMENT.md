# Deployment Guide — Cloudflare Pages

`AL-Z-web` deploys as a static Progressive Web App (PWA) on **Cloudflare Pages**. No backend server or live database is required for P0 calculator features; Supabase (PostgreSQL + RLS + Auth) is deferred until P1/P2 relational features are introduced.

## Option 1 — Cloudflare Pages Git integration (recommended)

1. In the Cloudflare Dashboard, go to **Workers & Pages -> Create -> Pages -> Connect to Git** and select `ALevel-Z/AL-Z-web`.
2. Configure build settings:
   - **Production branch:** `main`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Environment variable:** `NODE_VERSION = 24`
3. Cloudflare Pages automatically creates isolated **Preview deployments** for every pull request without touching production.

## Option 2 — Manual GitHub Actions production deploy

A manual workflow is provided at `.github/workflows/deploy-pages.yml` (`workflow_dispatch` only; never runs automatically on push):

1. Configure GitHub Environment **`production`** with required reviewers.
2. Add repository/environment secrets:
   - `CLOUDFLARE_API_TOKEN` (scoped to Cloudflare Pages edit permission only)
   - `CLOUDFLARE_ACCOUNT_ID`
3. Run the **Deploy to Cloudflare Pages** workflow manually from the Actions tab after verifying `Web CI` is green on `main`.

## Verifying cache and security headers (`public/_headers`)

After deploying, confirm headers on both the manifest and an immutable dataset path (when published):

```sh
curl -I https://<your-domain>/data/manifest.json
```

Expected:
- `Content-Type: application/json; charset=utf-8`
- `Cache-Control: public, max-age=300` (5-minute cache for rapid updates and rollbacks)
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `X-Frame-Options: DENY`

Paths under `/data/releases/*` carry `Cache-Control: public, max-age=31536000, immutable`.

## Dataset publication and rollback

1. **Never overwrite** an existing file under `/data/releases/{version}/dataset.json`.
2. **Never publish** `research_only` seed data as an approved release. Only reviewed releases passing `AL-Z-docs/operations/DATA-GOVERNANCE.md` may set `release_status: "approved_release"`.
3. Compute exact UTF-8 byte length and lowercase hex SHA-256 over the immutable release file, update `public/data/manifest.json`, test locally and in the PR preview URL, and merge only with owner approval.
4. **Rollback:** update `public/data/manifest.json` to reference the last approved immutable `/data/releases/{previous-version}/dataset.json` path (with its original `byte_length` and `sha256`). Because manifest TTL is 5 minutes, clients switch back without deleting historical release paths.

## Secrets and privacy rules

- Never commit API tokens, Cloudflare credentials, Supabase `service_role` keys, or student data to Git.
- All Z-score calculations run client-side; zero raw exam marks or index numbers are transmitted to Cloudflare Pages or any backend.
