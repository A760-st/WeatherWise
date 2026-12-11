import type { Place, WeatherData } from '../types/weather'
import { uniquePlaces } from '../utils/locations'

const NOMINATIM_MIN_INTERVAL_MS = 1100
let lastNominatimRequestAt = 0

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function createAbortError(): Error {
  const error = new Error('Aborted')
  error.name = 'AbortError'
  return error
}

function waitWithAbort(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) return Promise.resolve()
  if (signal?.aborted) return Promise.reject(createAbortError())

  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)

    const onAbort = () => {
      clearTimeout(timer)
      reject(createAbortError())
    }

    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

async function requestJson<T>(url: URL, signal?: AbortSignal): Promise<T> {
  let response: Response
  try {
    response = await fetch(url, { signal })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new Error(
      'Network connection failed. Check your internet connection and retry.',
    )
  }
  if (!response.ok)
    throw new Error(`Request failed (${response.status}). Please try again.`)
  try {
    return (await response.json()) as T
  } catch {
    throw new Error(
      'The weather service returned an unreadable response. Please retry.',
    )
  }
}

export function parseNominatimResults(raw: unknown): Place[] {
  if (!Array.isArray(raw)) return []

  const places = raw.flatMap((item): Place[] => {
    if (!isRecord(item)) return []

    const lat =
      typeof item.lat === 'string' || typeof item.lat === 'number'
        ? Number(item.lat)
        : NaN
    const lon =
      typeof item.lon === 'string' || typeof item.lon === 'number'
        ? Number(item.lon)
        : NaN
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lon) ||
      lat < -90 ||
      lat > 90 ||
      lon < -180 ||
      lon > 180
    ) {
      return []
    }

    const address = isRecord(item.address) ? item.address : undefined
    const displayName =
      typeof item.display_name === 'string' ? item.display_name.trim() : ''
    const displayParts = displayName
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)

    const rawName = typeof item.name === 'string' ? item.name.trim() : ''
    const name =
      rawName || displayParts[0] || `${lat.toFixed(4)}, ${lon.toFixed(4)}`
    const country =
      (typeof address?.country === 'string' && address.country.trim()) ||
      (displayParts.length > 1 ? displayParts[displayParts.length - 1] : '')
    const admin1 =
      (typeof address?.state === 'string' && address.state.trim()) ||
      (typeof address?.region === 'string' && address.region.trim()) ||
      undefined
    const admin2 =
      (typeof address?.county === 'string' && address.county.trim()) ||
      (typeof address?.city === 'string' && address.city.trim()) ||
      undefined

    return [
      {
        id: typeof item.place_id === 'number' ? item.place_id : undefined,
        name,
        country,
        admin1: admin1 && admin1 !== name ? admin1 : undefined,
        admin2:
          admin2 && admin2 !== name && admin2 !== admin1 ? admin2 : undefined,
        latitude: lat,
        longitude: lon,
        timezone: 'auto',
      },
    ]
  })

  return uniquePlaces(places)
}

async function searchNominatim(
  query: string,
  signal?: AbortSignal,
): Promise<Place[]> {
  const now = Date.now()
  const elapsed = now - lastNominatimRequestAt
  const waitMs = Math.max(0, NOMINATIM_MIN_INTERVAL_MS - elapsed)

  await waitWithAbort(waitMs, signal)
  if (signal?.aborted) throw createAbortError()

  lastNominatimRequestAt = Date.now()
  const url = new URL('https://nominatim.openstreetmap.org/search')
  url.search = new URLSearchParams({
    q: query,
    format: 'jsonv2',
    addressdetails: '1',
    limit: '6',
    'accept-language': 'en',
  }).toString()

  const data = await requestJson<unknown>(url, signal)
  return parseNominatimResults(data)
}

export async function searchPlaces(
  query: string,
  signal?: AbortSignal,
): Promise<Place[]> {
  const normalized = query.trim()
  if (!normalized) return []

  const url = new URL('https://geocoding-api.open-meteo.com/v1/search')
  url.search = new URLSearchParams({
    name: normalized,
    count: '8',
    language: 'en',
    format: 'json',
  }).toString()

  const data = await requestJson<unknown>(url, signal)
  if (
    !isRecord(data) ||
    (data.results !== undefined && !Array.isArray(data.results))
  ) {
    throw new Error('Location search returned invalid data.')
  }

  const places = (data.results ?? []).flatMap((result): Place[] => {
    if (
      !isRecord(result) ||
      typeof result.name !== 'string' ||
      !Number.isFinite(result.latitude) ||
      !Number.isFinite(result.longitude)
    ) {
      return []
    }
    return [
      {
        id: typeof result.id === 'number' ? result.id : undefined,
        name: result.name,
        country: typeof result.country === 'string' ? result.country : '',
        admin1: typeof result.admin1 === 'string' ? result.admin1 : undefined,
        admin2: typeof result.admin2 === 'string' ? result.admin2 : undefined,
        latitude: result.latitude as number,
        longitude: result.longitude as number,
        timezone:
          typeof result.timezone === 'string' ? result.timezone : 'auto',
      },
    ]
  })

  const uniqueOpenMeteo = uniquePlaces(places)
  if (uniqueOpenMeteo.length > 0) return uniqueOpenMeteo

  return searchNominatim(normalized, signal)
}

export async function getWeather(
  latitude: number,
  longitude: number,
  signal?: AbortSignal,
): Promise<WeatherData> {
  const url = new URL('https://api.open-meteo.com/v1/forecast')
  url.search = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    timezone: 'auto',
    temperature_unit: 'celsius',
    wind_speed_unit: 'kmh',
    precipitation_unit: 'mm',
    forecast_days: '5',
    current:
      'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,showers,snowfall,weather_code,cloud_cover,pressure_msl,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m',
    hourly:
      'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,wind_speed_10m,uv_index,visibility',
    daily:
      'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max,precipitation_sum,wind_speed_10m_max',
  }).toString()
  const raw = await requestJson<unknown>(url, signal)
  const data = isRecord(raw) ? raw : undefined
  const current = data && isRecord(data.current) ? data.current : undefined
  const hourly = data && isRecord(data.hourly) ? data.hourly : undefined
  const daily = data && isRecord(data.daily) ? data.daily : undefined
  if (
    !data ||
    !Number.isFinite(data.latitude) ||
    !Number.isFinite(data.longitude) ||
    typeof current?.time !== 'string' ||
    !Array.isArray(hourly?.time) ||
    !hourly.time.every((value) => typeof value === 'string') ||
    !Array.isArray(daily?.time) ||
    daily.time.length !== 5 ||
    !daily.time.every((value) => typeof value === 'string')
  ) {
    throw new Error('Weather service returned incomplete data. Please retry.')
  }
  return raw as WeatherData
}
