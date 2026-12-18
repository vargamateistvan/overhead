import { describe, expect, it } from 'vitest'
import { parseNoaaKpIndex } from '../src/routes/spaceWeather'

describe('parseNoaaKpIndex', () => {
  it('reads latest Kp row', () => {
    const data = [
      ['time_tag', 'Kp', 'a_running', 'station_count'],
      ['2026-01-01 12:00:00', '3', '12', '8'],
      ['2026-01-01 15:00:00', '5', '20', '8'],
    ]
    expect(parseNoaaKpIndex(data)).toEqual({
      kp: 5,
      observedAt: '2026-01-01 15:00:00',
    })
  })
})