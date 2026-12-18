/**
 * Mint a 30-day anonymous api.adsb.lol key via proof-of-work.
 * Matches https://www.adsb.lol/pow/challenge (browser worker + argon2.js).
 */
import { createHash } from 'node:crypto'
import { argon2id } from 'hash-wasm'

const ADSB_LOL_ORIGIN = 'https://www.adsb.lol'

function b64urlDecodeJson(part) {
  let s = part.replace(/-/g, '+').replace(/_/g, '/')
  while (s.length % 4) s += '='
  return JSON.parse(Buffer.from(s, 'base64').toString('utf8'))
}

function leadingZeroBits(digest) {
  let bits = 0
  for (const byte of digest) {
    if (byte === 0) {
      bits += 8
      continue
    }
    for (let i = 7; i >= 0; i--) {
      if (byte & (1 << i)) return bits
      bits++
    }
  }
  return bits
}

async function fetchChallenge() {
  const r = await fetch(`${ADSB_LOL_ORIGIN}/pow/challenge`, {
    headers: { Accept: 'application/json' },
  })
  if (!r.ok) throw new Error(`GET /pow/challenge failed: ${r.status}`)
  return r.json()
}

async function renewChallenge(challenge) {
  const r = await fetch(`${ADSB_LOL_ORIGIN}/pow/renew`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ challenge }),
  })
  if (!r.ok) throw new Error(`POST /pow/renew failed: ${r.status}`)
  const body = await r.json()
  return body.challenge
}

async function mintAnonymousKey(challenge, nonce) {
  const r = await fetch(`${ADSB_LOL_ORIGIN}/keys/anonymous`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ challenge, nonce }),
  })
  if (!r.ok) {
    const text = await r.text()
    throw new Error(`POST /keys/anonymous failed: ${r.status} ${text}`)
  }
  const body = await r.json()
  if (!body.key) throw new Error('Response missing key')
  return body.key
}

async function argon2Digest(pass, salt, { timeCost, memoryCost, parallelism }) {
  const raw = await argon2id({
    password: pass,
    salt,
    iterations: timeCost,
    memorySize: memoryCost,
    parallelism,
    hashLength: 32,
    outputType: 'binary',
  })
  return Buffer.from(raw)
}

async function solvePow(c) {
  let challenge = c.challenge
  const difficulty = c.difficulty
  const timeCost = c.iterations
  const memoryCost = c.memory
  const parallelism = c.parallelism

  const id = b64urlDecodeJson(challenge.split('.')[0]).id
  const prefix = Buffer.from(`${id}:`, 'utf8')
  const saltFull = createHash('sha256').update(id, 'utf8').digest()
  const salt = saltFull.subarray(0, 16)

  let counter = 0n
  const started = Date.now()
  let lastRenew = Date.now()

  for (;;) {
    if (Date.now() - lastRenew > 45 * 60 * 1000) {
      challenge = await renewChallenge(challenge)
      lastRenew = Date.now()
      console.error('Renewed challenge token')
    }

    const pass = Buffer.alloc(prefix.length + 8)
    prefix.copy(pass, 0)
    pass.writeBigUInt64BE(counter, prefix.length)

    const raw = await argon2Digest(pass, salt, { timeCost, memoryCost, parallelism })

    if (leadingZeroBits(raw) >= difficulty) {
      const elapsed = ((Date.now() - started) / 1000).toFixed(1)
      console.error(`PoW solved after ${counter + 1n} attempts (${elapsed}s)`)
      return { challenge, nonce: counter.toString() }
    }

    counter++
    if (counter % 100n === 0n) {
      console.error(`… ${counter} attempts (${((Date.now() - started) / 1000).toFixed(0)}s)`)
    }
  }
}

async function main() {
  const c = await fetchChallenge()
  if (c.algorithm && c.algorithm !== 'argon2id') {
    throw new Error(`Unsupported PoW algorithm: ${c.algorithm}`)
  }
  if (c.vpn_proxy) {
    console.error(
      'Warning: adsb.lol flagged this IP as VPN/proxy; challenge may be harder or rejected.',
    )
  }
  console.error(
    `Challenge difficulty=${c.difficulty} memory=${c.memory}KiB (~${c.memory / 1024} MiB/attempt)`,
  )

  const { challenge, nonce } = await solvePow(c)
  const key = await mintAnonymousKey(challenge, nonce)
  process.stdout.write(key)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})