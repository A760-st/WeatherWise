import type { TemperatureUnit, WeatherData } from '../types/weather'

export function condition(code: number): string {
  const labels: Record<number, string> = {
    0: 'Clear sky',
    1: 'Mainly clear',
    2: 'Partly cloudy',
    3: 'Overcast',
    45: 'Fog',
    48: 'Depositing rime fog',
    51: 'Light drizzle',
    53: 'Drizzle',
    55: 'Dense drizzle',
    56: 'Light freezing drizzle',
    57: 'Dense freezing drizzle',
    61: 'Slight rain',
    63: 'Rain',
    65: 'Heavy rain',
    66: 'Light freezing rain',
    67: 'Heavy freezing rain',
    71: 'Slight snowfall',
    73: 'Snowfall',
    75: 'Heavy snowfall',
    77: 'Snow grains',
    80: 'Slight rain showers',
    81: 'Rain showers',
    82: 'Heavy rain showers',
    85: 'Slight snow showers',
    86: 'Heavy snow showers',
    95: 'Thunderstorm',
    96: 'Thunderstorm with hail',
    99: 'Thunderstorm with heavy hail',
  }
  return labels[code] ?? 'Unavailable'
}

export function weatherTheme(code?: number, isDay = true): string {
  if (!isDay) return 'theme-night'
  if (code === undefined) return 'theme-neutral'
  if (code === 0 || code === 1) return 'theme-clear'
  if (code === 2 || code === 3 || code === 45 || code === 48) {
    return code === 45 || code === 48 ? 'theme-fog' : 'theme-cloud'
  }
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82))
    return 'theme-rain'
  if ((code >= 71 && code <= 77) || code === 85 || code === 86)
    return 'theme-snow'
  if (code >= 95 && code <= 99) return 'theme-storm'
  return 'theme-neutral'
}

export const cToF = (value: number) => Math.round((value * 9) / 5 + 32)

export const formatTemp = (value: number | undefined, unit: TemperatureUnit) =>
  value == null || !Number.isFinite(value)
    ? '—'
    : `${Math.round(unit === 'fahrenheit' ? cToF(value) : value)}°`

export const windUnit = (unit: TemperatureUnit): string =>
  unit === 'fahrenheit' ? 'mph' : 'km/h'

export const formatWind = (
  value: number | undefined,
  unit: TemperatureUnit,
): string => {
  if (value == null || !Number.isFinite(value)) return '—'
  const converted =
    unit === 'fahrenheit' ? Math.round(value * 0.621371) : Math.round(value)
  return `${converted} ${windUnit(unit)}`
}

export function currentHourIndex(
  weather: Pick<WeatherData, 'current' | 'hourly'> | null | undefined,
): number {
  const times = weather?.hourly?.time
  const currentTime = weather?.current?.time
  if (!times || times.length === 0 || !currentTime) return 0

  const currentHourPrefix = currentTime.slice(0, 13)
  const exactIndex = times.findIndex(
    (t) => t.slice(0, 13) === currentHourPrefix,
  )
  if (exactIndex !== -1) return exactIndex

  let lastPassedIndex = 0
  for (let i = 0; i < times.length; i++) {
    if (times[i] <= currentTime) {
      lastPassedIndex = i
    } else {
      break
    }
  }
  return lastPassedIndex
}
