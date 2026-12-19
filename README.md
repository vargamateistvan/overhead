# Overhead — Live Sky Dome

Fullscreen polar sky view: live aircraft, satellites (bright + Starlink & ops TLEs), stars, constellations, and planets for your location. React, TypeScript, Vite, Tailwind.

## Develop

```bash
yarn
yarn dev
```

Copy [`.env.example`](.env.example) to `.env.local` and set `VITE_ADSB_PROXY` to your Cloudflare Worker URL (aircraft, cloud seeing, space weather, and SIMBAD star facts).

## API proxy (Cloudflare Worker)

Upstream APIs lack browser CORS or should be cached at the edge. See [`proxy/README.md`](proxy/README.md). Local dev:

```bash
cd proxy && yarn install && yarn dev
```

CI deploys via [`.github/workflows/deploy-proxy.yml`](.github/workflows/deploy-proxy.yml) when `proxy/**` changes on `main`.

## GitHub Pages

Enable Pages with source **GitHub Actions**. Push to `main` runs [`.github/workflows/pages.yml`](.github/workflows/pages.yml).

Set repository variable `ADSB_PROXY_URL` to the worker URL for CI builds.

## Satellite catalog

CelesTrak TLE groups are merged into `public/catalog/omm.json`. Refresh locally:

```bash
node scripts/fetch-catalog-groups.mjs
node scripts/merge-catalog.mjs
```

On GitHub, [`.github/workflows/catalog.yml`](.github/workflows/catalog.yml) runs every 12 hours (and on **Actions → Refresh satellite catalog → Run workflow**). When orbits change it commits updates to `public/catalog/`; that push retriggers the Pages deploy.

## Tests

```bash
yarn test
```

## Fonts

Self-hosted **Sora** (titles), **Outfit** (UI), **IBM Plex Mono** (data), and Material Symbols: run `node scripts/download-fonts.mjs` before release if `src/assets/*.woff2` need refreshing.