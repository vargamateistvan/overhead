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

## Tests

```bash
yarn test
```