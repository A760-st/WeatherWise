import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSnow,
  Moon,
  Snowflake,
  Sun,
  CloudSun,
} from 'lucide-react'

export function WeatherIcon({
  code,
  isDay = true,
  size = 28,
  className = '',
}: {
  code?: number
  isDay?: boolean
  size?: number
  className?: string
}) {
  const props = { size, strokeWidth: 1.55, 'aria-hidden': true as const }
  let Icon = Cloud
  if (code === undefined)
    return (
      <span
        className={`weather-icon unavailable ${className}`}
        aria-label="Weather icon unavailable"
      >
        —
      </span>
    )
  if (code === 0) Icon = isDay ? Sun : Moon
  else if (code === 1 || code === 2) Icon = isDay ? CloudSun : CloudMoon
  else if (code === 3) Icon = Cloud
  else if (code === 45 || code === 48) Icon = CloudFog
  else if (code >= 51 && code <= 57)
    Icon = code === 56 || code === 57 ? Snowflake : CloudDrizzle
  else if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82))
    Icon = CloudRain
  else if ((code >= 71 && code <= 77) || code === 85 || code === 86)
    Icon = code === 77 ? Snowflake : CloudSnow
  else if (code >= 95 && code <= 99) Icon = CloudLightning
  else
    return (
      <span
        className={`weather-icon unavailable ${className}`}
        aria-label="Weather icon unavailable"
      >
        —
      </span>
    )
  return <Icon {...props} className={`weather-icon ${className}`} />
}
