# Overhead API proxy

Cloudflare Worker with CORS for the static [Overhead](https://github.com/) app. It is not an open proxy: only fixed upstream URLs are called.

| Route | Upstream | Cache TTL |
|-------|----------|-----------|
| `GET /aircraft?lat=&lon=&dist=` | adsb.lol, adsb.fi, Val Town relays, OpenSky (fallback) | ~30s (stale fallback up to ~10m on 429) |
| `GET /conditions?lat=&lon=` | Open-Meteo forecast | ~30m |
| `GET /space-weather` | NOAA SWPC planetary K-index | ~30m |
| `GET /star-info?hip=` | SIMBAD `sim-id` JSON | ~24h |
| `GET /sky-brightness?lat=&lon=` | NASA GIBS Black Marble tile sample | ~24h |

No extra API keys are required for conditions, space weather, or star info. Aircraft still benefits from optional `ADSB_LOL_API_KEY`.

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

**Note:** **adsb.lol** and **adsb.fi** often return 403 to Cloudflare Worker egress. The proxy then fetches **adsb-relay.val.run** and **hello-http.val.run**, which run off Cloudflare, then tries **OpenSky**. The static app also falls back to adsb-relay.val.run if the worker returns an error. cors.dev is not used: its shared egress hits adsb.lol's unkeyed daily quota. Set `ADSB_LOL_API_KEY` for richer ADS-B fields and higher rate limits when direct lol access works.

**Local Vite:** if the remote worker returns an error, `yarn dev` retries via same-origin `/aircraft` (implemented in `vite.devAircraftProxy.ts`) using the same upstream chain.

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