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

## Catalog data

CelesTrak TLE groups are merged into `public/catalog/omm.json`. Bright stars, constellation lines, and meteor showers live in `src/catalog/` (from d3-celestial and the IMO calendar). Refresh locally:

```bash
node scripts/fetch-catalog-groups.mjs
node scripts/merge-catalog.mjs
node scripts/fetch-comets.mjs
node scripts/fetch-celestial.mjs
node scripts/fetch-meteor-showers.mjs
```

On GitHub, [`.github/workflows/catalog.yml`](.github/workflows/catalog.yml) runs every 12 hours (and on **Actions → Refresh catalog → Run workflow**). When data changes it commits updates to `public/catalog/` and `src/catalog/`; that push retriggers the Pages deploy.

## Tests

```bash
yarn test
```

## Fonts

Self-hosted **Space Grotesk** (titles), **Plus Jakarta Sans** (UI), **JetBrains Mono** (data), and Material Symbols: run `node scripts/download-fonts.mjs` before release if `src/assets/*.woff2` need refreshing.