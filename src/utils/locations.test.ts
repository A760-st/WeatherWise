import { describe, expect, it } from 'vitest'
import { DEFAULT_PLACE, parseCoordinates, uniquePlaces } from './locations'

describe('location utilities', () => {
  it('parses coordinate pairs with comma, semicolon, and space separators', () => {
    const comma = parseCoordinates('12.9716, 77.5946')
    const semicolon = parseCoordinates('12.9716; 77.5946')
    const space = parseCoordinates('12.9716 77.5946')

    expect(comma?.latitude).toBeCloseTo(12.9716)
    expect(comma?.longitude).toBeCloseTo(77.5946)
    expect(semicolon?.latitude).toBeCloseTo(12.9716)
    expect(space?.longitude).toBeCloseTo(77.5946)
  })

  it('formats hemisphere labels for negative and positive coordinates', () => {
    const sydney = parseCoordinates('-33.8688, 151.2093')
    expect(sydney?.name).toBe('33.8688° S, 151.2093° E')

    const nyc = parseCoordinates('40.7128, -74.0060')
    expect(nyc?.name).toBe('40.7128° N, 74.0060° W')
  })

  it('validates coordinate ranges', () => {
    expect(parseCoordinates('91, 0')).toBeNull()
    expect(parseCoordinates('-91, 0')).toBeNull()
    expect(parseCoordinates('0, 181')).toBeNull()
    expect(parseCoordinates('0, -181')).toBeNull()
  })

  it('does not mistake Indian PIN codes for coordinate pairs', () => {
    expect(parseCoordinates('560001')).toBeNull()
    expect(parseCoordinates('110001')).toBeNull()
  })

  it('deduplicates places by coordinates', () => {
    const deduped = uniquePlaces([
      DEFAULT_PLACE,
      { ...DEFAULT_PLACE, name: 'Bengaluru Duplicate' },
      {
        name: 'Sydney',
        country: 'Australia',
        latitude: -33.8688,
        longitude: 151.2093,
        timezone: 'Australia/Sydney',
      },
    ])
    expect(deduped).toHaveLength(2)
    expect(deduped[0].name).toBe('Bengaluru')
    expect(deduped[1].name).toBe('Sydney')
  })
})
