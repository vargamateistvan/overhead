import { describe, expect, it } from 'vitest'
import { parseNoaaKpIndex } from '../src/routes/spaceWeather'

describe('parseNoaaKpIndex', () => {
  it('reads latest Kp from object rows', () => {
    const data = [
      { time_tag: '2026-12-18T09:00:00', Kp: 0.67, a_running: 3, station_count: 8 },
      { time_tag: '2026-12-18T15:00:00', Kp: 1, a_running: 4, station_count: 8 },
    ]
    expect(parseNoaaKpIndex(data)).toEqual({
      kp: 1,
      observedAt: '2026-12-18T15:00:00',
    })
  })

  it('reads latest Kp from legacy array rows', () => {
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