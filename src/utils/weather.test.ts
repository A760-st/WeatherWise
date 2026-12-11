import { describe, expect, it } from 'vitest'
import {
  cToF,
  condition,
  currentHourIndex,
  formatTemp,
  formatWind,
  windUnit,
} from './weather'

describe('weather utilities', () => {
  it('converts Celsius to Fahrenheit with rounding', () => {
    expect(cToF(0)).toBe(32)
    expect(cToF(25.4)).toBe(78)
    expect(cToF(-10)).toBe(14)
  })

  it('formats temperature in Celsius and Fahrenheit and handles missing values', () => {
    expect(formatTemp(21.6, 'celsius')).toBe('22°')
    expect(formatTemp(21.6, 'fahrenheit')).toBe('71°')
    expect(formatTemp(undefined, 'celsius')).toBe('—')
    expect(formatTemp(Number.NaN, 'fahrenheit')).toBe('—')
  })

  it('converts and formats wind speed in km/h and mph', () => {
    expect(windUnit('celsius')).toBe('km/h')
    expect(windUnit('fahrenheit')).toBe('mph')
    expect(formatWind(20, 'celsius')).toBe('20 km/h')
    expect(formatWind(20, 'fahrenheit')).toBe('12 mph')
    expect(formatWind(undefined, 'fahrenheit')).toBe('—')
  })

  it('finds the current hour index from hourly forecast times', () => {
    const weather = {
      current: { time: '2026-12-11T14:35' },
      hourly: {
        time: [
          '2026-12-11T12:00',
          '2026-12-11T13:00',
          '2026-12-11T14:00',
          '2026-12-11T15:00',
        ],
      },
    }
    expect(currentHourIndex(weather)).toBe(2)
  })

  it('handles currentHourIndex boundary cases', () => {
    expect(currentHourIndex(null)).toBe(0)
    expect(
      currentHourIndex({ current: { time: '' }, hourly: { time: [] } }),
    ).toBe(0)
    expect(
      currentHourIndex({
        current: { time: '2026-12-11T10:15' },
        hourly: { time: ['2026-12-11T12:00', '2026-12-11T13:00'] },
      }),
    ).toBe(0)
    expect(
      currentHourIndex({
        current: { time: '2026-12-11T18:45' },
        hourly: { time: ['2026-12-11T12:00', '2026-12-11T13:00'] },
      }),
    ).toBe(1)
  })

  it('returns weather-code labels and fallback for unknown codes', () => {
    expect(condition(0)).toBe('Clear sky')
    expect(condition(63)).toBe('Rain')
    expect(condition(95)).toBe('Thunderstorm')
    expect(condition(999)).toBe('Unavailable')
  })
})
