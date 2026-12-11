import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import {
  ArrowDown,
  ArrowUp,
  Cloud,
  CloudSun,
  Compass,
  Droplets,
  Eye,
  Gauge,
  LocateFixed,
  MapPin,
  Menu,
  RefreshCw,
  Search,
  Sun,
  Sunrise,
  Sunset,
  Thermometer,
  Wind,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { getWeather } from '../services/weather'
import type { Place, TemperatureUnit, WeatherData } from '../types/weather'
import {
  condition,
  currentHourIndex,
  formatTemp,
  formatWind,
  weatherTheme,
  windUnit,
} from '../utils/weather'
import {
  DEFAULT_PLACE,
  locationKey,
  parseCoordinates,
  uniquePlaces,
} from '../utils/locations'
import { readPreferences, writePreferences } from '../services/preferences'
import { useLocationSearch } from '../hooks/useLocationSearch'
import { PmaInfo } from './PmaInfo'
import { WeatherIcon } from './WeatherIcon'
import { DeferredForecastCharts } from './DeferredForecastCharts'
import { DeferredWeatherMap } from './DeferredWeatherMap'
const number = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) ? value : undefined
const localDate = (value: string) => new Date(`${value}T12:00:00Z`)
const hourLabel = (iso: unknown) =>
  typeof iso === 'string'
    ? new Date(`${iso}:00Z`).toLocaleTimeString([], {
        hour: 'numeric',
        timeZone: 'UTC',
      })
    : '—'
const timeLabel = (iso: unknown) =>
  typeof iso === 'string'
    ? new Date(`${iso}:00Z`).toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
        timeZone: 'UTC',
      })
    : '—'
const showNumber = (value: unknown, suffix = '') => {
  const parsed = number(value)
  return parsed === undefined ? '—' : `${parsed}${suffix}`
}
const showRounded = (value: unknown, suffix = '') => {
  const parsed = number(value)
  return parsed === undefined ? '—' : `${Math.round(parsed)}${suffix}`
}
const showCondition = (value: unknown) =>
  number(value) === undefined ? 'Unavailable' : condition(number(value)!)

interface DashboardProps {
  initialPlace?: Place
  initialWeather?: WeatherData
  initialUnit?: TemperatureUnit
  onReturn: (
    place: Place,
    weather: WeatherData | null,
    unit: TemperatureUnit,
  ) => void
  onStateChange: (
    place: Place,
    weather: WeatherData | null,
    unit: TemperatureUnit,
  ) => void
}

function Dashboard({
  initialPlace,
  initialWeather,
  initialUnit,
  onReturn,
  onStateChange,
}: DashboardProps) {
  const [savedPreferences] = useState(readPreferences)
  const [place, setPlace] = useState<Place>(
    initialPlace ?? savedPreferences.place ?? DEFAULT_PLACE,
  )
  const [unit, setUnit] = useState<TemperatureUnit>(
    initialUnit ?? savedPreferences.unit ?? 'celsius',
  )
  const [recentPlaces, setRecentPlaces] = useState<Place[]>(
    savedPreferences.recentPlaces,
  )
  const [weather, setWeather] = useState<WeatherData | null>(
    initialWeather ?? null,
  )
  const [weatherPlaceKey, setWeatherPlaceKey] = useState(
    initialWeather && initialPlace ? locationKey(initialPlace) : '',
  )
  const [fetchedAt, setFetchedAt] = useState<Date | null>(
    initialWeather ? new Date() : null,
  )
  const [loading, setLoading] = useState(true)
  const [locating, setLocating] = useState(false)
  const [retryKey, setRetryKey] = useState(0)
  const [error, setError] = useState('')
  const [errorSource, setErrorSource] = useState<'weather' | 'gps'>('weather')
  const [query, setQuery] = useState('')
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [activeSuggestion, setActiveSuggestion] = useState(-1)
  const [mobileOpen, setMobileOpen] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)
  const searchFormRef = useRef<HTMLFormElement>(null)
  const weatherControllerRef = useRef<AbortController | null>(null)
  const refreshQueuedRef = useRef(false)
  const initialWeatherKey = useRef(
    initialWeather && initialPlace ? locationKey(initialPlace) : '',
  )
  const leftInitialLocationRef = useRef(false)

  useEffect(() => {
    const placeKey = locationKey(place)
    if (
      initialWeatherKey.current &&
      !leftInitialLocationRef.current &&
      initialWeatherKey.current === placeKey &&
      retryKey === 0
    ) {
      setLoading(false)
      return
    }
    if (initialWeatherKey.current && initialWeatherKey.current !== placeKey)
      leftInitialLocationRef.current = true
    const controller = new AbortController()
    weatherControllerRef.current = controller
    refreshQueuedRef.current = false
    setLoading(true)
    setError('')
    getWeather(place.latitude, place.longitude, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setWeather(data)
          setWeatherPlaceKey(locationKey(place))
          setFetchedAt(new Date())
        }
      })
      .catch((e: unknown) => {
        if (!controller.signal.aborted) {
          setErrorSource('weather')
          setError(e instanceof Error ? e.message : 'Could not load weather.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false)
          if (weatherControllerRef.current === controller)
            weatherControllerRef.current = null
          refreshQueuedRef.current = false
        }
      })
    return () => {
      controller.abort()
      if (weatherControllerRef.current === controller)
        weatherControllerRef.current = null
      refreshQueuedRef.current = false
    }
  }, [place.latitude, place.longitude, retryKey])

  useEffect(() => {
    writePreferences({ place, unit, recentPlaces })
  }, [place, unit, recentPlaces])

  useEffect(() => {
    const closeOnOutside = (event: MouseEvent) => {
      if (
        event.target instanceof Node &&
        !searchFormRef.current?.contains(event.target)
      )
        setDropdownOpen(false)
    }
    document.addEventListener('mousedown', closeOnOutside)
    return () => document.removeEventListener('mousedown', closeOnOutside)
  }, [])

  const selectPlace = (next: Place, remember = true) => {
    const normalized = { ...next, timezone: next.timezone || 'auto' }
    setPlace(normalized)
    if (remember)
      setRecentPlaces((previous) =>
        uniquePlaces([normalized, ...previous]).slice(0, 8),
      )
    setError('')
    setQuery('')
    setDropdownOpen(false)
    setActiveSuggestion(-1)
    searchRef.current?.blur()
  }
  const {
    results: suggestions,
    searching,
    searchError,
    clearResults,
    submitSearch: triggerSearch,
  } = useLocationSearch({
    query,
    onSelect: (next) => selectPlace(next, next.source !== 'coordinates'),
  })
  useEffect(() => {
    setActiveSuggestion(-1)
  }, [query, suggestions])
  const removeRecentPlace = (key: string) =>
    setRecentPlaces((places) =>
      places.filter((recent) => locationKey(recent) !== key),
    )
  const submitSearch = (event: FormEvent) => {
    event.preventDefault()
    if (!query.trim()) return
    setDropdownOpen(true)
    triggerSearch(activeSuggestion >= 0 ? activeSuggestion : 0)
  }
  const searchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' && suggestions.length) {
      event.preventDefault()
      setDropdownOpen(true)
      setActiveSuggestion((i) => (i + 1) % suggestions.length)
    }
    if (event.key === 'ArrowUp' && suggestions.length) {
      event.preventDefault()
      setDropdownOpen(true)
      setActiveSuggestion((i) => (i <= 0 ? suggestions.length - 1 : i - 1))
    }
    if (event.key === 'Escape') setDropdownOpen(false)
    if (
      event.key === 'Enter' &&
      dropdownOpen &&
      activeSuggestion >= 0 &&
      suggestions[activeSuggestion]
    ) {
      event.preventDefault()
      selectPlace(suggestions[activeSuggestion])
    }
  }
  const requestDeviceLocation = () => {
    if (!navigator.geolocation) {
      setErrorSource('gps')
      setError('Location services are not available in this browser.')
      return
    }
    if (locating || loading) return
    setLocating(true)
    setError('')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false)
        selectPlace(
          {
            name: 'Your location',
            country: '',
            latitude: coords.latitude,
            longitude: coords.longitude,
            timezone: 'auto',
            source: 'gps',
          },
          false,
        )
      },
      (e) => {
        setLocating(false)
        setErrorSource('gps')
        setError(
          e.code === 1
            ? 'Location permission was denied. Allow location access in your browser to use this feature.'
            : e.code === 3
              ? 'Finding your location timed out. Please try again.'
              : 'Your location is unavailable. Check that location services are enabled and try again.',
        )
      },
      { enableHighAccuracy: true, timeout: 12000 },
    )
  }

  const current: WeatherData['current'] = weather?.current ?? { time: '' }
  const daily: WeatherData['daily'] = weather?.daily ?? { time: [] }
  const hourly: WeatherData['hourly'] = weather?.hourly ?? { time: [] }
  const currentHour = currentHourIndex(weather)
  const hourlyRows = useMemo(() => {
    const times = (hourly.time ?? []) as string[]
    return times.slice(currentHour, currentHour + 24).map((time, i) => {
      const dayIndex = daily.time.indexOf(time.slice(0, 10))
      const sunrise = daily.sunrise?.[dayIndex]
      const sunset = daily.sunset?.[dayIndex]
      const isDay =
        sunrise && sunset
          ? time >= sunrise && time < sunset
          : current.is_day !== 0
      return {
        time: hourLabel(time),
        fullTime: time,
        temp: number(hourly.temperature_2m?.[currentHour + i]),
        rain: number(hourly.precipitation_probability?.[currentHour + i]),
        code: number(hourly.weather_code?.[currentHour + i]),
        isDay,
      }
    })
  }, [
    hourly,
    currentHour,
    current.is_day,
    daily.time,
    daily.sunrise,
    daily.sunset,
  ])
  const days = useMemo(
    () =>
      (daily.time ?? []).slice(0, 5).map((date, i) => ({
        date,
        code: number(daily.weather_code?.[i]),
        max: number(daily.temperature_2m_max?.[i]),
        min: number(daily.temperature_2m_min?.[i]),
        rain: number(daily.precipitation_probability_max?.[i]),
      })),
    [daily],
  )
  const currentPlaceKey = locationKey(place)
  const hasCurrentWeather = !!weather && weatherPlaceKey === currentPlaceKey
  useEffect(() => {
    onStateChange(place, hasCurrentWeather ? weather : null, unit)
  }, [place, weather, hasCurrentWeather, unit, onStateChange])
  const localNow = current.time
    ? new Date(`${current.time}:00Z`).toLocaleString([], {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        timeZone: 'UTC',
      })
    : 'Local conditions'
  const weatherThemeClass = weatherTheme(
    number(current.weather_code),
    current.is_day !== 0,
  )
  const updatedLabel =
    hasCurrentWeather && fetchedAt
      ? new Intl.DateTimeFormat([], {
          hour: 'numeric',
          minute: '2-digit',
        }).format(fetchedAt)
      : ''
  const refreshWeather = () => {
    if (loading || refreshQueuedRef.current || weatherControllerRef.current)
      return
    refreshQueuedRef.current = true
    setLoading(true)
    setRetryKey((key) => key + 1)
  }
  const weatherTips = hasCurrentWeather
    ? buildWeatherTips(
        {
          precipitationProbability: hourlyRows[0]?.rain,
          uvIndex: number(daily.uv_index_max?.[0]),
          windSpeed: number(current.wind_speed_10m),
          temperature: number(
            current.apparent_temperature ?? current.temperature_2m,
          ),
        },
        unit,
      )
    : []
  const coordinatePlace = parseCoordinates(query)
  const chooseCoordinates = () => {
    if (coordinatePlace) selectPlace(coordinatePlace, false)
  }

  return (
    <div className={`app-shell ${weatherThemeClass}`}>
      <header className="topbar">
        <button
          type="button"
          className="brand dashboard-brand"
          onClick={() =>
            onReturn(place, hasCurrentWeather ? weather : null, unit)
          }
          aria-label="Return to WeatherWise overview"
        >
          <span className="brand-mark">
            <CloudSun size={23} />
          </span>
          <span>
            weather<span className="brand-accent">wise</span>
            <small>WEATHER INTELLIGENCE</small>
          </span>
        </button>
        <span className="dashboard-view-label">WEATHER DASHBOARD</span>
        <div className="header-location">
          <MapPin size={15} />
          <span>
            {place.name}
            {place.country ? `, ${place.country}` : ''}
          </span>
        </div>
        <form
          ref={searchFormRef}
          className="search-wrap"
          onSubmit={submitSearch}
          role="search"
        >
          <Search size={17} />
          <input
            ref={searchRef}
            value={query}
            onFocus={() => {
              if (
                query.trim().length >= 2 ||
                (!query.trim() && recentPlaces.length)
              )
                setDropdownOpen(true)
            }}
            onKeyDown={searchKeyDown}
            onChange={(e) => {
              const value = e.target.value
              setQuery(value)
              setDropdownOpen(
                value.trim().length > 0 || recentPlaces.length > 0,
              )
            }}
            placeholder="City, postal code, or lat, lon"
            aria-label="Search city, postal code, or latitude and longitude"
            aria-expanded={dropdownOpen}
            aria-controls="location-suggestions"
            autoComplete="off"
          />
          {query && (
            <button
              className="clear-search"
              type="button"
              onClick={() => {
                setQuery('')
                clearResults()
                setDropdownOpen(recentPlaces.length > 0)
              }}
              aria-label="Clear search"
            >
              <X size={15} />
            </button>
          )}
          {dropdownOpen &&
            (coordinatePlace ||
              suggestions.length > 0 ||
              searchError ||
              searching ||
              (!query.trim() && recentPlaces.length > 0)) && (
              <div
                id="location-suggestions"
                className="suggestions"
                role={query.trim() ? 'listbox' : 'group'}
                aria-label={
                  query.trim() ? 'Location search results' : 'Recent locations'
                }
              >
                {searching && (
                  <p className="search-error">Searching locations…</p>
                )}
                {coordinatePlace && (
                  <button
                    type="button"
                    role="option"
                    aria-selected="false"
                    className="suggestion"
                    onClick={chooseCoordinates}
                  >
                    <MapPin size={15} />
                    <span>
                      {coordinatePlace.name}
                      <small>Use these GPS coordinates</small>
                    </span>
                    <kbd>↵</kbd>
                  </button>
                )}
                {query.trim() && !coordinatePlace
                  ? suggestions.map((item, index) => (
                      <button
                        type="button"
                        role="option"
                        aria-selected={index === activeSuggestion}
                        key={locationKey(item)}
                        className={`suggestion ${index === activeSuggestion ? 'active' : ''}`}
                        onMouseEnter={() => setActiveSuggestion(index)}
                        onClick={() => selectPlace(item)}
                      >
                        <MapPin size={15} />
                        <span>
                          {item.name}
                          <small>
                            {[item.admin1, item.admin2, item.country]
                              .filter(Boolean)
                              .join(', ')}
                          </small>
                        </span>
                        <kbd>{index === activeSuggestion ? '↵' : ''}</kbd>
                      </button>
                    ))
                  : null}
                {!query.trim() && (
                  <div className="recent-locations">
                    <p>RECENT LOCATIONS</p>
                    {recentPlaces.map((item) => (
                      <div className="recent-location" key={locationKey(item)}>
                        <button
                          type="button"
                          className="suggestion"
                          onClick={() => selectPlace(item)}
                        >
                          <MapPin size={15} />
                          <span>
                            {item.name}
                            <small>
                              {[item.admin1, item.admin2, item.country]
                                .filter(Boolean)
                                .join(', ')}
                            </small>
                          </span>
                        </button>
                        <button
                          type="button"
                          className="remove-recent"
                          aria-label={`Remove ${item.name} from recent locations`}
                          title="Remove recent location"
                          onClick={() => removeRecentPlace(locationKey(item))}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                {searchError && (
                  <p className="search-error" role="status">
                    {searchError}
                  </p>
                )}
              </div>
            )}
        </form>
        <button
          type="button"
          data-testid="use-device-location"
          className="icon-button locate-button"
          onClick={requestDeviceLocation}
          disabled={locating || loading}
          title={locating ? 'Finding your location' : 'Use my current location'}
          aria-label="Use my current location"
        >
          <LocateFixed size={18} />
        </button>
        <button
          type="button"
          data-testid="weather-refresh"
          className="icon-button refresh-button"
          onClick={refreshWeather}
          disabled={loading}
          title={loading ? 'Weather is updating' : 'Refresh weather'}
          aria-label="Refresh weather"
        >
          <RefreshCw size={16} className={loading ? 'refreshing' : ''} />
        </button>
        <div className="unit-toggle" aria-label="Temperature unit">
          <button
            className={unit === 'celsius' ? 'selected' : ''}
            onClick={() => setUnit('celsius')}
            aria-pressed={unit === 'celsius'}
          >
            °C
          </button>
          <button
            className={unit === 'fahrenheit' ? 'selected' : ''}
            onClick={() => setUnit('fahrenheit')}
            aria-pressed={unit === 'fahrenheit'}
          >
            °F
          </button>
        </div>
        <PmaInfo className="icon-button" />
        <button
          className="icon-button mobile-menu"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle navigation"
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
        {mobileOpen && (
          <nav className="mobile-nav">
            <span className="mobile-unit-label">TEMPERATURE</span>
            <div className="mobile-units">
              <button
                type="button"
                className={unit === 'celsius' ? 'selected' : ''}
                onClick={() => setUnit('celsius')}
              >
                °C Celsius
              </button>
              <button
                type="button"
                className={unit === 'fahrenheit' ? 'selected' : ''}
                onClick={() => setUnit('fahrenheit')}
              >
                °F Fahrenheit
              </button>
            </div>
            <button
              type="button"
              data-testid="weather-refresh-mobile"
              className="mobile-refresh"
              onClick={refreshWeather}
              disabled={loading}
            >
              <RefreshCw size={14} /> Refresh weather
            </button>
            <a href="#forecast" onClick={() => setMobileOpen(false)}>
              Forecast
            </a>
            <a href="#map" onClick={() => setMobileOpen(false)}>
              Map
            </a>
            <a href="#about" onClick={() => setMobileOpen(false)}>
              About
            </a>
          </nav>
        )}
      </header>

      <main id="top" className="page-content">
        <div className="page-heading">
          <div>
            <p className="eyebrow">
              LIVE CONDITIONS <span className="live-dot" />
            </p>
            <h1>
              Your weather, <em>in focus.</em>
            </h1>
          </div>
          <div className="updated">
            <span className={`updated-pulse ${loading ? 'is-loading' : ''}`} />{' '}
            {loading ? 'UPDATING' : 'LIVE DATA'}{' '}
            <span className="updated-sep">·</span>{' '}
            {updatedLabel ? `Updated ${updatedLabel}` : 'Connecting'}
          </div>
        </div>
        {error && (
          <div className="error-banner" role="alert">
            <span>{error}</span>
            <button
              type="button"
              className="retry-button"
              onClick={
                errorSource === 'gps' ? requestDeviceLocation : refreshWeather
              }
            >
              {errorSource === 'gps' ? 'Try location again' : 'Retry'}
            </button>
          </div>
        )}
        {loading && !hasCurrentWeather && (
          <div className="loading-state">
            <span className="spinner" />
            Loading live weather for {place.name}…
          </div>
        )}
        {hasCurrentWeather && weather && (
          <>
            <section className="hero-grid" aria-label="Current conditions">
              <article className="hero-card glass-card">
                <div className="hero-topline">
                  <div>
                    <p className="eyebrow">CURRENT WEATHER</p>
                    <h2>
                      {place.name}
                      <span>{place.country ? `, ${place.country}` : ''}</span>
                    </h2>
                    <p className="local-time">{localNow}</p>
                  </div>
                  <WeatherIcon
                    code={number(current.weather_code)}
                    isDay={current.is_day !== 0}
                    size={56}
                    className="weather-glyph"
                  />
                </div>
                <div className="hero-reading">
                  <span className="hero-temp">
                    {formatTemp(number(current.temperature_2m), unit)}
                  </span>
                  <div className="condition-block">
                    <strong>{showCondition(current.weather_code)}</strong>
                    <span>
                      Feels like{' '}
                      {formatTemp(number(current.apparent_temperature), unit)}
                    </span>
                  </div>
                </div>
                <div className="hero-bottom">
                  <span>
                    <ArrowUp size={14} /> High{' '}
                    <b>{formatTemp(daily.temperature_2m_max?.[0], unit)}</b>
                  </span>
                  <span>
                    <ArrowDown size={14} /> Low{' '}
                    <b>{formatTemp(daily.temperature_2m_min?.[0], unit)}</b>
                  </span>
                  <span className="sun-times">
                    <Sunrise size={15} /> {timeLabel(daily.sunrise?.[0])}
                    <i>·</i>
                    <Sunset size={15} /> {timeLabel(daily.sunset?.[0])}
                  </span>
                </div>
              </article>
              <section className="highlights glass-card">
                <div className="section-title">
                  <div>
                    <p className="eyebrow">AT A GLANCE</p>
                    <h2>Weather highlights</h2>
                  </div>
                  <span className="title-mark">
                    <Compass size={17} />
                  </span>
                </div>
                <div className="highlight-grid">
                  <Highlight
                    icon={<Droplets />}
                    label="Humidity"
                    value={showNumber(current.relative_humidity_2m, '%')}
                    note="Relative humidity"
                  />
                  <Highlight
                    icon={<Wind />}
                    label="Wind"
                    value={
                      number(current.wind_speed_10m) === undefined
                        ? '—'
                        : formatWind(current.wind_speed_10m, unit).replace(
                            ` ${windUnit(unit)}`,
                            '',
                          )
                    }
                    unit={
                      number(current.wind_speed_10m) === undefined
                        ? ''
                        : windUnit(unit)
                    }
                    note={`${windDirection(number(current.wind_direction_10m))} · ${showRounded(current.wind_direction_10m, '°')}`}
                  />
                  <Highlight
                    icon={<Gauge />}
                    label="Pressure"
                    value={showRounded(
                      current.pressure_msl ?? current.surface_pressure,
                    )}
                    unit={
                      number(
                        current.pressure_msl ?? current.surface_pressure,
                      ) === undefined
                        ? ''
                        : 'hPa'
                    }
                    note={
                      current.pressure_msl === undefined
                        ? 'Surface'
                        : 'Sea level'
                    }
                  />
                  <Highlight
                    icon={<Eye />}
                    label="Visibility"
                    value={
                      weather.hourly.visibility?.[currentHour] === undefined
                        ? '—'
                        : (
                            weather.hourly.visibility[currentHour] / 1000
                          ).toFixed(1)
                    }
                    unit={
                      weather.hourly.visibility?.[currentHour] === undefined
                        ? ''
                        : 'km'
                    }
                    note="Near surface"
                  />
                  <Highlight
                    icon={<Sun />}
                    label="UV index"
                    value={number(daily.uv_index_max?.[0])?.toFixed(1) ?? '—'}
                    note={uvLabel(number(daily.uv_index_max?.[0]))}
                  />
                  <Highlight
                    icon={<Cloud />}
                    label="Cloud cover"
                    value={showNumber(current.cloud_cover, '%')}
                    note="Sky coverage"
                  />
                  <Highlight
                    icon={<Droplets />}
                    label="Precipitation"
                    value={showNumber(current.precipitation)}
                    unit={
                      number(current.precipitation) === undefined ? '' : 'mm'
                    }
                    note="Current"
                  />
                  <Highlight
                    icon={<Thermometer />}
                    label="Rain chance"
                    value={
                      hourlyRows[0]?.rain === undefined
                        ? '—'
                        : `${hourlyRows[0].rain}%`
                    }
                    note="This hour"
                  />
                </div>
              </section>
            </section>

            <section
              className="weather-tips"
              aria-labelledby="weather-tips-heading"
            >
              <div className="tips-heading">
                <div>
                  <p className="eyebrow">A QUICK READ</p>
                  <h2 id="weather-tips-heading">Weather tips</h2>
                </div>
                <p>
                  General suggestions from current readings; not official
                  weather warnings.
                </p>
              </div>
              <div className="tips-list">
                {weatherTips.length ? (
                  weatherTips.map(({ Icon, text }) => (
                    <p className="weather-tip" key={text}>
                      <Icon size={16} />
                      <span>{text}</span>
                    </p>
                  ))
                ) : (
                  <p className="weather-tip no-tip">
                    <CloudSun size={16} />
                    <span>No specific tips from the available readings.</span>
                  </p>
                )}
              </div>
            </section>

            <section id="forecast" className="section-block hourly-section">
              <div className="section-title section-title-row">
                <div>
                  <p className="eyebrow">UP NEXT</p>
                  <h2>Hourly forecast</h2>
                </div>
                <span className="section-meta">
                  NEXT 24 HOURS <span className="tiny-dot" />
                </span>
              </div>
              <div className="hourly-strip">
                {hourlyRows.map((item, i) => (
                  <div
                    className={`hour-item ${i === 0 ? 'now' : ''}`}
                    key={item.fullTime}
                  >
                    <span className="hour-label">
                      {i === 0 ? 'Now' : item.time}
                    </span>
                    <span className="hour-icon">
                      <WeatherIcon
                        code={item.code}
                        isDay={item.isDay}
                        size={21}
                      />
                    </span>
                    <strong>{formatTemp(item.temp, unit)}</strong>
                    <span className="hour-rain">
                      <Droplets size={12} />
                      {item.rain === undefined ? '—' : `${item.rain}%`}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <DeferredForecastCharts rows={hourlyRows} unit={unit} />

            <section className="section-block forecast-block">
              <div className="section-title section-title-row">
                <div>
                  <p className="eyebrow">PLAN AHEAD</p>
                  <h2>5-day forecast</h2>
                </div>
                <span className="section-meta">DAILY OUTLOOK</span>
              </div>
              <div className="forecast-list">
                {days.map((day, i) => (
                  <div
                    className={`forecast-row ${i === 0 ? 'today' : ''}`}
                    key={day.date}
                  >
                    <span className="forecast-day">
                      {i === 0
                        ? 'Today'
                        : localDate(day.date).toLocaleDateString([], {
                            weekday: 'short',
                            timeZone: 'UTC',
                          })}
                      <small>
                        {localDate(day.date).toLocaleDateString([], {
                          month: 'short',
                          day: 'numeric',
                          timeZone: 'UTC',
                        })}
                      </small>
                    </span>
                    <span className="forecast-condition">
                      <WeatherIcon code={day.code} size={18} />
                      <span className="forecast-condition-label">
                        {showCondition(day.code)}
                      </span>
                    </span>
                    <span className="forecast-rain">
                      <Droplets size={13} />
                      {day.rain === undefined ? '—' : `${day.rain}%`}
                    </span>
                    <span className="forecast-temps">
                      <span className="temp-low">
                        {formatTemp(day.min, unit)}
                      </span>
                      <span className="temp-range">
                        <i
                          style={{
                            left: `${rangePosition(day.min, days)}%`,
                            width: `${rangeWidth(day.min, day.max, days)}%`,
                          }}
                        />
                      </span>
                      <b>{formatTemp(day.max, unit)}</b>
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section id="map" className="map-section">
              <div className="section-title section-title-row">
                <div>
                  <p className="eyebrow">ON THE MAP</p>
                  <h2>Local conditions</h2>
                </div>
                <span className="section-meta">
                  <span className="map-live-dot" /> {place.name.toUpperCase()}
                </span>
              </div>
              <DeferredWeatherMap
                place={place}
                temperature={number(current.temperature_2m)}
                weatherCode={number(current.weather_code)}
                isDay={current.is_day !== 0}
                unit={unit}
              />
            </section>
          </>
        )}
      </main>
      <footer id="about" className="footer">
        <div className="footer-brand">
          <span className="brand-mark small">
            <CloudSun size={18} />
          </span>
          <b>
            weather<span className="brand-accent">wise</span>
          </b>
        </div>
        <p>Thoughtful weather intelligence, wherever the day takes you.</p>
        <div className="footer-line" />
        <div className="footer-meta">
          <span>
            Built by <b>Adithya S Nayak</b>
          </span>
          <span>
            Product Manager Accelerator supports PM professionals at every
            career stage, from entry-level roles to product leadership.{' '}
            <a
              href="https://www.linkedin.com/school/pmaccelerator/"
              target="_blank"
              rel="noreferrer"
            >
              About PMA ↗
            </a>
          </span>
          <span>
            Weather data by{' '}
            <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
              Open-Meteo
            </a>{' '}
            · Map ©{' '}
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noreferrer"
            >
              OpenStreetMap
            </a>
          </span>
        </div>
        <small className="copyright">
          © {new Date().getFullYear()} WeatherWise
        </small>
      </footer>
    </div>
  )
}

function Highlight({
  icon: Icon,
  label,
  value,
  unit,
  note,
}: {
  icon: React.ReactNode
  label: string
  value: string
  unit?: string
  note: string
}) {
  return (
    <div
      className="highlight"
      title={`${label}: ${note}`}
      role="group"
      aria-label={`${label}: ${value}${unit ? ` ${unit}` : ''}. ${note}`}
    >
      <div className="highlight-top">
        <span className="highlight-icon">{Icon}</span>
        <span>{label}</span>
      </div>
      <strong>
        {value}
        <small>{unit}</small>
      </strong>
      <p>{note}</p>
    </div>
  )
}
function windDirection(deg: number | undefined) {
  return deg === undefined
    ? '—'
    : ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(deg / 45) % 8]
}
function uvLabel(value: number | undefined) {
  return value === undefined
    ? 'Unavailable'
    : value <= 2
      ? 'Low'
      : value <= 5
        ? 'Moderate'
        : value <= 7
          ? 'High'
          : value <= 10
            ? 'Very high'
            : 'Extreme'
}
function rangeBounds(
  days: Array<{ min: number | undefined; max: number | undefined }>,
) {
  const all = days
    .flatMap((d) => [d.min, d.max])
    .filter((v): v is number => v !== undefined)
  return all.length
    ? ([Math.min(...all), Math.max(...all)] as const)
    : ([undefined, undefined] as const)
}
function rangePosition(
  value: number | undefined,
  days: Array<{ min: number | undefined; max: number | undefined }>,
) {
  const [lo, hi] = rangeBounds(days)
  return value === undefined ||
    lo === undefined ||
    hi === undefined ||
    hi === lo
    ? 0
    : ((value - lo) / (hi - lo)) * 100
}
function rangeWidth(
  min: number | undefined,
  max: number | undefined,
  days: Array<{ min: number | undefined; max: number | undefined }>,
) {
  const [lo, hi] = rangeBounds(days)
  return min === undefined ||
    max === undefined ||
    lo === undefined ||
    hi === undefined
    ? 0
    : hi === lo
      ? 100
      : Math.max(12, ((max - min) / (hi - lo)) * 100)
}

interface TipInputs {
  precipitationProbability?: number
  uvIndex?: number
  windSpeed?: number
  temperature?: number
}
function buildWeatherTips(
  readings: TipInputs,
  unit: TemperatureUnit,
): Array<{ text: string; Icon: LucideIcon }> {
  const tips: Array<{ text: string; Icon: LucideIcon }> = []
  if (
    readings.precipitationProbability !== undefined &&
    readings.precipitationProbability >= 50
  )
    tips.push({
      text: `Consider an umbrella; the next-hour precipitation chance is ${Math.round(readings.precipitationProbability)}%.`,
      Icon: Droplets,
    })
  if (readings.uvIndex !== undefined && readings.uvIndex >= 6)
    tips.push({
      text: `Consider sun protection; today's maximum UV index is ${readings.uvIndex.toFixed(1)} (${uvLabel(readings.uvIndex)}).`,
      Icon: Sun,
    })
  if (readings.windSpeed !== undefined && readings.windSpeed >= 35)
    tips.push({
      text: `Winds are ${formatWind(readings.windSpeed, unit)}; secure loose items outdoors.`,
      Icon: Wind,
    })
  if (readings.temperature !== undefined && readings.temperature <= 5)
    tips.push({
      text: `It feels like ${formatTemp(readings.temperature, unit)}; a warm layer may help outdoors.`,
      Icon: Thermometer,
    })
  if (
    !tips.length &&
    readings.temperature !== undefined &&
    readings.temperature >= 18 &&
    readings.temperature <= 26 &&
    readings.precipitationProbability !== undefined &&
    readings.precipitationProbability < 20 &&
    readings.windSpeed !== undefined &&
    readings.windSpeed < 20 &&
    (readings.uvIndex === undefined || readings.uvIndex <= 5)
  ) {
    tips.push({
      text: 'Current conditions may suit outdoor activities.',
      Icon: CloudSun,
    })
  }
  return tips.slice(0, 3)
}

export default Dashboard
