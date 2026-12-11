import { lazy, Suspense } from 'react'
import type { TemperatureUnit } from '../types/weather'
import type { ForecastChartPoint } from './ForecastCharts'
import { DeferredContent } from './DeferredContent'

const ForecastCharts = lazy(() =>
  import('./ForecastCharts').then((module) => ({
    default: module.ForecastCharts,
  })),
)

function ChartPlaceholders() {
  return (
    <>
      <div
        className="glass-card chart-card deferred-chart-placeholder"
        aria-hidden="true"
      />
      <div
        className="glass-card rain-card deferred-chart-placeholder"
        aria-hidden="true"
      />
    </>
  )
}

export function DeferredForecastCharts({
  rows,
  unit,
}: {
  rows: ForecastChartPoint[]
  unit: TemperatureUnit
}) {
  return (
    <DeferredContent className="lower-grid" fallback={<ChartPlaceholders />}>
      <Suspense fallback={<ChartPlaceholders />}>
        <ForecastCharts rows={rows} unit={unit} />
      </Suspense>
    </DeferredContent>
  )
}
