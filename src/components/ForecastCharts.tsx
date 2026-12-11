import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { TemperatureUnit } from '../types/weather'
import { formatTemp } from '../utils/weather'

export interface ForecastChartPoint {
  time: string
  fullTime: string
  temp?: number
  rain?: number
}

export function ForecastCharts({
  rows,
  unit,
}: {
  rows: ForecastChartPoint[]
  unit: TemperatureUnit
}) {
  const tempUnit = unit === 'celsius' ? '°C' : '°F'
  return (
    <>
      <div className="glass-card chart-card">
        <div className="section-title section-title-row">
          <div>
            <p className="eyebrow">THE NEXT 24 HOURS</p>
            <h2>Temperature trend</h2>
          </div>
          <span className="chart-unit">{tempUnit}</span>
        </div>
        <div className="chart-area">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={rows}
              margin={{ top: 10, right: 9, left: -22, bottom: 0 }}
            >
              <defs>
                <linearGradient id="tempFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7cc7ff" stopOpacity={0.2} />
                  <stop offset="100%" stopColor="#7cc7ff" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#ffffff10" vertical={false} />
              <XAxis
                dataKey="time"
                tick={{ fill: '#8292a4', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                interval={3}
              />
              <YAxis
                label={{
                  value: tempUnit,
                  angle: -90,
                  position: 'insideLeft',
                  fill: '#8292a4',
                  fontSize: 10,
                }}
                tick={{ fill: '#8292a4', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(value: number) => formatTemp(value, unit)}
              />
              <Tooltip content={<TemperatureTooltip unit={unit} />} />
              <Area
                type="monotone"
                dataKey="temp"
                stroke="#87ceff"
                strokeWidth={2}
                fill="url(#tempFill)"
                dot={false}
                activeDot={{
                  r: 4,
                  fill: '#b6e3ff',
                  stroke: '#122236',
                  strokeWidth: 2,
                }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="chart-foot">
          <span>
            <i className="legend-line" /> Temperature
          </span>
          <span>Source: Open-Meteo</span>
        </div>
      </div>
      <div className="glass-card rain-card">
        <div className="section-title">
          <div>
            <p className="eyebrow">NEXT 24 HOURS</p>
            <h2>Chance of rain</h2>
          </div>
          <span className="rain-badge">% chance</span>
        </div>
        <div className="rain-chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={rows}
              margin={{ top: 15, right: 5, left: -25, bottom: 0 }}
            >
              <CartesianGrid stroke="#ffffff10" vertical={false} />
              <XAxis
                dataKey="time"
                tick={{ fill: '#8292a4', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                interval={3}
              />
              <YAxis
                domain={[0, 100]}
                ticks={[0, 50, 100]}
                label={{
                  value: 'Chance (%)',
                  angle: -90,
                  position: 'insideLeft',
                  fill: '#8292a4',
                  fontSize: 9,
                }}
                tick={{ fill: '#8292a4', fontSize: 9 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(value: number) => `${value}%`}
              />
              <Tooltip content={<PrecipitationTooltip />} />
              <Bar
                dataKey="rain"
                fill="#79bce8"
                radius={[3, 3, 0, 0]}
                maxBarSize={12}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="card-caption">
          Hourly precipitation probability · Open-Meteo
        </p>
      </div>
    </>
  )
}

interface ChartTooltipProps {
  active?: boolean
  payload?: Array<{ payload?: ForecastChartPoint }>
  unit?: TemperatureUnit
}

function TemperatureTooltip({
  active,
  payload,
  unit = 'celsius',
}: ChartTooltipProps) {
  if (!active || !payload?.length) return null
  const row = payload[0].payload
  return (
    <div className="chart-tooltip">
      <span>{row?.fullTime ? hourLabel(row.fullTime) : 'Hourly forecast'}</span>
      <strong>{formatTemp(row?.temp, unit)}</strong>
    </div>
  )
}

function PrecipitationTooltip({ active, payload }: ChartTooltipProps) {
  if (!active || !payload?.length) return null
  const row = payload[0].payload
  return (
    <div className="chart-tooltip">
      <span>{row?.fullTime ? hourLabel(row.fullTime) : 'Hourly forecast'}</span>
      <strong>
        {row?.rain === undefined ? 'Unavailable' : `${row.rain}% chance`}
      </strong>
    </div>
  )
}

function hourLabel(iso: string) {
  return new Date(`${iso}:00Z`).toLocaleTimeString([], {
    hour: 'numeric',
    timeZone: 'UTC',
  })
}
