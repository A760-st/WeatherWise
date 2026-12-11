export interface Place {
  id?: number
  name: string
  country: string
  admin1?: string
  admin2?: string
  latitude: number
  longitude: number
  timezone: string
  source?: 'gps' | 'coordinates'
}

export type TemperatureUnit = 'celsius' | 'fahrenheit'

export interface WeatherData {
  latitude: number
  longitude: number
  timezone: string
  current: {
    time: string
    temperature_2m?: number
    relative_humidity_2m?: number
    apparent_temperature?: number
    is_day?: number
    precipitation?: number
    rain?: number
    showers?: number
    snowfall?: number
    weather_code?: number
    cloud_cover?: number
    pressure_msl?: number
    surface_pressure?: number
    wind_speed_10m?: number
    wind_direction_10m?: number
    wind_gusts_10m?: number
  }
  hourly: {
    time: string[]
    temperature_2m?: number[]
    relative_humidity_2m?: number[]
    apparent_temperature?: number[]
    precipitation_probability?: number[]
    precipitation?: number[]
    weather_code?: number[]
    wind_speed_10m?: number[]
    uv_index?: number[]
    visibility?: number[]
  }
  daily: {
    time: string[]
    weather_code?: number[]
    temperature_2m_max?: number[]
    temperature_2m_min?: number[]
    sunrise?: string[]
    sunset?: string[]
    uv_index_max?: number[]
    precipitation_probability_max?: number[]
    precipitation_sum?: number[]
    wind_speed_10m_max?: number[]
  }
  current_units?: Record<string, string>
  hourly_units?: Record<string, string>
  daily_units?: Record<string, string>
}
