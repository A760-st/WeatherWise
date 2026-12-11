import type { Place, WeatherData } from '../types/weather'
import { uniquePlaces } from '../utils/locations'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

async function requestJson<T>(url: URL, signal?: AbortSignal): Promise<T> {
  let response: Response
  try {
    response = await fetch(url, { signal })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new Error('Network connection failed. Check your internet connection and retry.')
  }
  if (!response.ok) throw new Error(`Request failed (${response.status}). Please try again.`)
  try {
    return await response.json() as T
  } catch {
    throw new Error('The weather service returned an unreadable response. Please retry.')
  }
}

export async function searchPlaces(query: string, signal?: AbortSignal): Promise<Place[]> {
  const normalized = query.trim()
  if (!normalized) return []
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search')
  url.search = new URLSearchParams({ name: normalized, count: '8', language: 'en', format: 'json' }).toString()
  const data = await requestJson<unknown>(url, signal)
  if (!isRecord(data) || (data.results !== undefined && !Array.isArray(data.results))) throw new Error('Location search returned invalid data.')
  const places = (data.results ?? []).flatMap((result): Place[] => {
    if (!isRecord(result) || typeof result.name !== 'string' || !Number.isFinite(result.latitude) || !Number.isFinite(result.longitude)) return []
    return [{ id: typeof result.id === 'number' ? result.id : undefined, name: result.name, country: typeof result.country === 'string' ? result.country : '', admin1: typeof result.admin1 === 'string' ? result.admin1 : undefined, admin2: typeof result.admin2 === 'string' ? result.admin2 : undefined, latitude: result.latitude as number, longitude: result.longitude as number, timezone: typeof result.timezone === 'string' ? result.timezone : 'auto' }]
  })
  return uniquePlaces(places)
}

export async function getWeather(latitude: number, longitude: number, signal?: AbortSignal): Promise<WeatherData> {
  const url = new URL('https://api.open-meteo.com/v1/forecast')
  url.search = new URLSearchParams({
    latitude: String(latitude), longitude: String(longitude), timezone: 'auto',
    temperature_unit: 'celsius', wind_speed_unit: 'kmh', precipitation_unit: 'mm', forecast_days: '5',
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,showers,snowfall,weather_code,cloud_cover,pressure_msl,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m',
    hourly: 'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,wind_speed_10m,uv_index,visibility',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max,precipitation_sum,wind_speed_10m_max',
  }).toString()
  const raw = await requestJson<unknown>(url, signal)
  const data = isRecord(raw) ? raw : undefined
  const current = data && isRecord(data.current) ? data.current : undefined
  const hourly = data && isRecord(data.hourly) ? data.hourly : undefined
  const daily = data && isRecord(data.daily) ? data.daily : undefined
  if (!data || !Number.isFinite(data.latitude) || !Number.isFinite(data.longitude) || typeof current?.time !== 'string' || !Array.isArray(hourly?.time) || !hourly.time.every((value) => typeof value === 'string') || !Array.isArray(daily?.time) || daily.time.length !== 5 || !daily.time.every((value) => typeof value === 'string')) {
    throw new Error('Weather service returned incomplete data. Please retry.')
  }
  return raw as WeatherData
}
