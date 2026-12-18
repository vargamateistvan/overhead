interface Env {
  /** Optional x-api-key for api.adsb.lol — set via `wrangler secret put ADSB_LOL_API_KEY` */
  ADSB_LOL_API_KEY?: string
  /** Comma-separated browser origins allowed for CORS (localhost always allowed). Empty = allow any origin. */
  ALLOWED_ORIGIN?: string
}