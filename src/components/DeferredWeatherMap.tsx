import { lazy, Suspense } from 'react'
import type { Place, TemperatureUnit } from '../types/weather'
import { DeferredContent } from './DeferredContent'

const WeatherMap = lazy(() =>
  import('./WeatherMap').then((module) => ({ default: module.WeatherMap })),
)

export function DeferredWeatherMap(props: {
  place: Place
  temperature?: number
  weatherCode?: number
  isDay?: boolean
  unit: TemperatureUnit
}) {
  return (
    <DeferredContent
      fallback={
        <div
          className="map-frame map-loading"
          aria-label="Map will load when it is near the screen"
        />
      }
    >
      <Suspense
        fallback={
          <div className="map-frame map-loading" aria-label="Loading map" />
        }
      >
        <WeatherMap {...props} />
      </Suspense>
    </DeferredContent>
  )
}
