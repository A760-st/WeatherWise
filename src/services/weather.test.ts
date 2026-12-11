import { afterEach, describe, expect, it, vi } from 'vitest'
import { parseNominatimResults, searchPlaces } from './weather'

describe('weather service and Nominatim fallback', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('maps valid Nominatim results to Place objects', () => {
    const places = parseNominatimResults([
      {
        place_id: 101,
        name: 'Taj Mahal',
        display_name: 'Taj Mahal, Agra, Uttar Pradesh, India',
        lat: '27.1751',
        lon: '78.0421',
        address: {
          state: 'Uttar Pradesh',
          county: 'Agra',
          country: 'India',
        },
      },
    ])

    expect(places).toHaveLength(1)
    expect(places[0]).toMatchObject({
      id: 101,
      name: 'Taj Mahal',
      admin1: 'Uttar Pradesh',
      admin2: 'Agra',
      country: 'India',
      latitude: 27.1751,
      longitude: 78.0421,
      timezone: 'auto',
    })
  })

  it('falls back to display_name or coordinates when Nominatim name is missing', () => {
    const places = parseNominatimResults([
      {
        lat: '48.8584',
        lon: '2.2945',
        display_name: 'Eiffel Tower, Paris, France',
      },
      {
        lat: '12.9716',
        lon: '77.5946',
      },
    ])

    expect(places).toHaveLength(2)
    expect(places[0].name).toBe('Eiffel Tower')
    expect(places[0].country).toBe('France')
    expect(places[1].name).toBe('12.9716, 77.5946')
  })

  it('filters out invalid coordinates and malformed Nominatim responses', () => {
    expect(parseNominatimResults(null)).toEqual([])
    expect(parseNominatimResults({})).toEqual([])
    expect(
      parseNominatimResults([
        { lat: '95.0', lon: '10.0', name: 'Invalid Lat' },
        { lat: '10.0', lon: '200.0', name: 'Invalid Lon' },
        { lat: 'abc', lon: '10.0', name: 'NaN Lat' },
      ]),
    ).toEqual([])
  })

  it('uses Nominatim fallback when Open-Meteo returns no results', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ results: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([
            {
              place_id: 560001,
              name: 'Bengaluru',
              display_name: '560001, Bengaluru, Karnataka, India',
              lat: '12.9716',
              lon: '77.5946',
              address: { state: 'Karnataka', country: 'India' },
            },
          ]),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          },
        ),
      )

    vi.stubGlobal('fetch', fetchMock)

    const results = await searchPlaces('560001')
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(results).toHaveLength(1)
    expect(results[0].name).toBe('Bengaluru')
  })

  it('throws on invalid Open-Meteo API responses', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify({ results: 'not-an-array' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    await expect(searchPlaces('Bengaluru')).rejects.toThrow(
      'Location search returned invalid data.',
    )
  })
})
