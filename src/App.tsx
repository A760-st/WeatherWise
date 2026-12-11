import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import type { Place, TemperatureUnit, WeatherData } from './types/weather'
import { ProductLanding } from './components/ProductLanding'

const Dashboard = lazy(() => import('./components/WeatherDashboard'))

export default function App() {
  const [dashboard, setDashboard] = useState(
    () => window.location.hash === '#/weather',
  )
  const [selectedPlace, setSelectedPlace] = useState<Place | undefined>()
  const [selectedWeather, setSelectedWeather] = useState<WeatherData | null>(
    null,
  )
  const [selectedUnit, setSelectedUnit] = useState<
    TemperatureUnit | undefined
  >()
  const syncWeatherState = useCallback(
    (place: Place, weather: WeatherData | null, unit: TemperatureUnit) => {
      setSelectedPlace(place)
      setSelectedWeather(weather)
      setSelectedUnit(unit)
    },
    [],
  )

  useEffect(() => {
    const syncRoute = () => setDashboard(window.location.hash === '#/weather')
    window.addEventListener('popstate', syncRoute)
    window.addEventListener('hashchange', syncRoute)
    return () => {
      window.removeEventListener('popstate', syncRoute)
      window.removeEventListener('hashchange', syncRoute)
    }
  }, [])

  const openDashboard = (
    place: Place,
    weather: WeatherData | null,
    unit: TemperatureUnit,
  ) => {
    syncWeatherState(place, weather, unit)
    if (window.location.hash !== '#/weather')
      window.history.pushState({ weatherwisePage: 'weather' }, '', '#/weather')
    setDashboard(true)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  const returnToLanding = (
    place: Place,
    weather: WeatherData | null,
    unit: TemperatureUnit,
  ) => {
    syncWeatherState(place, weather, unit)
    if (window.location.hash !== '#/overview')
      window.history.pushState(
        { weatherwisePage: 'overview' },
        '',
        '#/overview',
      )
    setDashboard(false)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  return dashboard ? (
    <Suspense
      fallback={
        <main className="route-loading" role="status">
          <span className="spinner" />
          Loading your weather dashboard…
        </main>
      }
    >
      <Dashboard
        key="dashboard"
        initialPlace={selectedPlace}
        initialWeather={selectedWeather ?? undefined}
        initialUnit={selectedUnit}
        onReturn={returnToLanding}
        onStateChange={syncWeatherState}
      />
    </Suspense>
  ) : (
    <ProductLanding
      initialPlace={selectedPlace}
      initialWeather={selectedWeather}
      initialUnit={selectedUnit}
      onExplore={openDashboard}
      onStateChange={syncWeatherState}
    />
  )
}
