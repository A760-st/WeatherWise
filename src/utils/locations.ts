import type { Place } from '../types/weather'

export const DEFAULT_PLACE: Place = {
  id: 1277333,
  name: 'Bengaluru',
  country: 'India',
  admin1: 'Karnataka',
  latitude: 12.97194,
  longitude: 77.59369,
  timezone: 'Asia/Kolkata',
}

export function locationKey(place: Place): string {
  return `${place.latitude.toFixed(6)},${place.longitude.toFixed(6)}`
}

export function parseCoordinates(query: string): Place | null {
  const match = query
    .trim()
    .match(
      /^([+-]?(?:\d+(?:\.\d*)?|\.\d+))\s*[,;\s]\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+))$/,
    )
  if (!match) return null
  const latitude = Number(match[1])
  const longitude = Number(match[2])
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180)
    return null

  const latitudeLabel = `${Math.abs(latitude).toFixed(4)}° ${latitude < 0 ? 'S' : 'N'}`
  const longitudeLabel = `${Math.abs(longitude).toFixed(4)}° ${longitude < 0 ? 'W' : 'E'}`
  return {
    name: `${latitudeLabel}, ${longitudeLabel}`,
    country: '',
    latitude,
    longitude,
    timezone: 'auto',
    source: 'coordinates',
  }
}

export function uniquePlaces(places: Place[]): Place[] {
  const seen = new Set<string>()
  return places.filter((place) => {
    const key = locationKey(place)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}
