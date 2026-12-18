# Overhead — Live Sky Dome

Fullscreen polar sky view: live aircraft, bright satellites, stars, constellations, and planets for your location. React, TypeScript, Vite, Tailwind.

## Develop

```bash
yarn
yarn dev
```

Copy [`.env.example`](.env.example) to `.env.local` and set `VITE_ADSB_PROXY` to your Cloudflare Worker URL for live aircraft.

## Aircraft proxy (Cloudflare Worker)

ADSB feeds do not send CORS headers. Deploy the worker in [`worker/`](worker/):

```bash
cd worker
npx wrangler deploy
```

Set secrets/vars as needed:

- `ADSB_LOL_API_KEY` — optional [adsb.lol](https://www.adsb.lol/) API key (recommended for production)
- `ALLOWED_ORIGIN` — your GitHub Pages origin

## GitHub Pages

Enable Pages with source **GitHub Actions**. Push to `main` runs [`.github/workflows/pages.yml`](.github/workflows/pages.yml).

Set repository variable `ADSB_PROXY_URL` to the worker URL for CI builds.

## Tests

```bash
yarn test
```