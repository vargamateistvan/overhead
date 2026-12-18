# Overhead ADSB proxy

Cloudflare Worker that exposes `GET /aircraft?lat=&lon=&dist=` with CORS for the [Overhead](https://github.com/) GitHub Pages app. It is not an open proxy: only the adsb.lol and adsb.fi aircraft-by-radius endpoints are called upstream.

## Setup

```bash
cd proxy
yarn install
yarn dev
```

### Secrets and vars

```bash
yarn wrangler secret put ADSB_LOL_API_KEY   # optional, recommended for production
```

Set `ALLOWED_ORIGIN` in [`wrangler.toml`](wrangler.toml) to your Pages URL(s), comma-separated. Localhost is always allowed for development.

## Deploy

Manual:

```bash
yarn deploy
```

CI: [`.github/workflows/deploy-proxy.yml`](../.github/workflows/deploy-proxy.yml) on pushes to `main` that touch `proxy/**`.

Required GitHub repository secrets:

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

Point the static app at the worker URL with `VITE_ADSB_PROXY` (local `.env.local` and repo variable `ADSB_PROXY_URL` for Pages builds).

## Tests

From the repository root:

```bash
yarn vitest run --config proxy/vitest.config.ts
```