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

**Note:** `opendata.adsb.fi` often answers Cloudflare Worker IPs with an HTML 403 challenge. The proxy prefers **adsb.lol** and only uses adsb.fi when it returns real JSON. For production traffic, set `ADSB_LOL_API_KEY` so lol does not hit the anonymous 500 req/day shared-IP limit.

## Deploy

Manual:

```bash
yarn deploy
```

CI: [`.github/workflows/deploy-proxy.yml`](../.github/workflows/deploy-proxy.yml) on pushes to `main` that touch `proxy/**`.

Anonymous [adsb.lol](https://www.adsb.lol/mmb) keys last 30 days. [`.github/workflows/refresh-adsb-lol-key.yml`](../.github/workflows/refresh-adsb-lol-key.yml) solves the [PoW challenge](https://www.adsb.lol/pow/challenge) on the 1st of each month and runs `wrangler secret put ADSB_LOL_API_KEY`. You can also mint locally with `yarn mint-adsb-lol-key` and paste the value into `yarn wrangler secret put ADSB_LOL_API_KEY`.

Required GitHub repository secrets:

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

Point the static app at the worker URL with `VITE_ADSB_PROXY` (local `.env.local` and repo variable `ADSB_PROXY_URL` for Pages builds).

## Tests

From the repository root:

```bash
yarn vitest run --config proxy/vitest.config.ts
```