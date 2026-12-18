# Overhead — Live Sky Dome

Fullscreen polar sky view: live aircraft, bright satellites, stars, constellations, and planets for your location. React, TypeScript, Vite, Tailwind.

## Develop

```bash
yarn
yarn dev
```

Copy [`.env.example`](.env.example) to `.env.local` and set `VITE_ADSB_PROXY` to your Cloudflare Worker URL for live aircraft.

## Aircraft proxy (Cloudflare Worker)

ADSB feeds do not send CORS headers. See [`proxy/README.md`](proxy/README.md). Local dev:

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