import type { Place, TemperatureUnit } from '../types/weather'

const STORAGE_KEY = 'weatherwise.preferences.v1'

export interface WeatherPreferences {
  place?: Place
  unit?: TemperatureUnit
  recentPlaces: Place[]
}

const isPlace = (value: unknown): value is Place => {
  if (typeof value !== 'object' || value === null) return false
  const place = value as Partial<Place>
  return (
    typeof place.name === 'string' &&
    typeof place.latitude === 'number' &&
    Number.isFinite(place.latitude) &&
    typeof place.longitude === 'number' &&
    Number.isFinite(place.longitude)
  )
}

export function readPreferences(): WeatherPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { recentPlaces: [] }
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null)
      return { recentPlaces: [] }
    const value = parsed as {
      place?: unknown
      unit?: unknown
      recentPlaces?: unknown
    }
    const recentPlaces = Array.isArray(value.recentPlaces)
      ? value.recentPlaces
          .filter(
            (place): place is Place =>
              isPlace(place) &&
              place.name !== 'Your location' &&
              place.source !== 'gps' &&
              place.source !== 'coordinates',
          )
          .slice(0, 8)
      : []
    return {
      place:
        isPlace(value.place) &&
        value.place.name !== 'Your location' &&
        value.place.source !== 'gps' &&
        value.place.source !== 'coordinates'
          ? value.place
          : undefined,
      unit:
        value.unit === 'fahrenheit' || value.unit === 'celsius'
          ? value.unit
          : undefined,
      recentPlaces,
    }
  } catch {
    return { recentPlaces: [] }
  }
}

export function writePreferences(preferences: WeatherPreferences): void {
  try {
    // GPS coordinates stay in memory for the active session only.
    const isPrivateCoordinates = (place: Place) =>
      place.name === 'Your location' ||
      place.source === 'gps' ||
      place.source === 'coordinates'
    const place =
      preferences.place && !isPrivateCoordinates(preferences.place)
        ? preferences.place
        : undefined
    const recentPlaces = preferences.recentPlaces
      .filter((recent) => !isPrivateCoordinates(recent))
      .slice(0, 8)
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ place, unit: preferences.unit, recentPlaces }),
    )
  } catch {
    // Storage can be unavailable in private browsing or when the user blocks it.
  }
}
