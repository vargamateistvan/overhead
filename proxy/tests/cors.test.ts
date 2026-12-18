import { describe, expect, it } from 'vitest'
import { corsHeaders, isAllowedOrigin, isLocalOrigin, parseAllowedOrigins } from '../src/cors'

describe('isLocalOrigin', () => {
  it('allows localhost', () => {
    expect(isLocalOrigin('http://localhost:5173')).toBe(true)
    expect(isLocalOrigin('http://127.0.0.1:8787')).toBe(true)
  })

  it('rejects other hosts', () => {
    expect(isLocalOrigin('https://evil.example')).toBe(false)
  })
})

describe('parseAllowedOrigins', () => {
  it('splits comma list', () => {
    expect(parseAllowedOrigins('https://a.github.io, https://b.github.io')).toEqual([
      'https://a.github.io',
      'https://b.github.io',
    ])
  })
})

describe('isAllowedOrigin', () => {
  const list = ['https://user.github.io']

  it('matches allowlist', () => {
    expect(isAllowedOrigin('https://user.github.io', list, false)).toBe(true)
  })

  it('allows wildcard mode', () => {
    expect(isAllowedOrigin('https://anywhere.test', [], true)).toBe(true)
  })
})

describe('corsHeaders', () => {
  it('reflects allowed origin', () => {
    const h = corsHeaders('https://user.github.io', ['https://user.github.io'], false) as Record<
      string,
      string
    >
    expect(h['Access-Control-Allow-Origin']).toBe('https://user.github.io')
  })
})