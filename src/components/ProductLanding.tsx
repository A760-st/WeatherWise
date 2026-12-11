import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  CloudSun,
  Compass,
  Droplets,
  Map,
  Menu,
  Search,
  Sun,
  Thermometer,
  Wind,
  X,
} from 'lucide-react'
import type { Place, TemperatureUnit, WeatherData } from '../types/weather'
import { getWeather } from '../services/weather'
import { readPreferences, writePreferences } from '../services/preferences'
import {
  DEFAULT_PLACE,
  parseCoordinates,
  locationKey,
} from '../utils/locations'
import {
  condition,
  currentHourIndex,
  formatTemp,
  formatWind,
} from '../utils/weather'
import { useLocationSearch } from '../hooks/useLocationSearch'
import { PmaInfo } from './PmaInfo'
import { WeatherIcon } from './WeatherIcon'

type Props = {
  initialPlace?: Place
  initialWeather: WeatherData | null
  initialUnit?: TemperatureUnit
  onExplore: (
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

export function ProductLanding({
  initialPlace,
  initialWeather,
  initialUnit,
  onExplore,
  onStateChange,
}: Props) {
  const preferences = useRef(readPreferences()).current
  const [place, setPlace] = useState<Place>(
    initialPlace ?? preferences.place ?? DEFAULT_PLACE,
  )
  const [unit, setUnit] = useState<TemperatureUnit>(
    initialUnit ?? preferences.unit ?? 'celsius',
  )
  const [weather, setWeather] = useState<WeatherData | null>(initialWeather)
  const [weatherKey, setWeatherKey] = useState(
    initialWeather && initialPlace ? locationKey(initialPlace) : '',
  )
  const [loading, setLoading] = useState(!initialWeather)
  const [error, setError] = useState('')
  const [retryKey, setRetryKey] = useState(0)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const initialWeatherKey = useRef(
    initialWeather && initialPlace ? locationKey(initialPlace) : '',
  )
  const leftInitialLocationRef = useRef(false)
  const searchRef = useRef<HTMLInputElement>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const key = locationKey(place)
  const hasWeather = !!weather && weatherKey === key

  useEffect(() => {
    onStateChange(place, hasWeather ? weather : null, unit)
  }, [place, weather, hasWeather, unit, onStateChange])
  useEffect(() => {
    if (
      place.name === 'Your location' ||
      place.source === 'gps' ||
      place.source === 'coordinates'
    )
      return
    writePreferences({ place, unit, recentPlaces: preferences.recentPlaces })
  }, [place, unit, preferences.recentPlaces])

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
    setLoading(true)
    setError('')
    getWeather(place.latitude, place.longitude, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setWeather(data)
          setWeatherKey(key)
        }
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted)
          setError(
            reason instanceof Error
              ? reason.message
              : 'Weather could not be loaded.',
          )
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [place.latitude, place.longitude, retryKey])

  const choose = (next: Place) => {
    setPlace({ ...next, timezone: next.timezone || 'auto' })
    setQuery('')
    clearResults()
    setOpen(false)
    searchRef.current?.blur()
  }
  const { results, searching, searchError, clearResults, submitSearch } =
    useLocationSearch({
      query,
      onSelect: choose,
    })

  useEffect(() => {
    const outside = (event: MouseEvent) => {
      if (
        event.target instanceof Node &&
        !formRef.current?.contains(event.target)
      )
        setOpen(false)
    }
    document.addEventListener('mousedown', outside)
    return () => document.removeEventListener('mousedown', outside)
  }, [])
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!query.trim()) return
    setOpen(true)
    submitSearch(0)
  }
  const keyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') setOpen(false)
  }
  const current = weather?.current
  const daily = weather?.daily
  const hourRows = useMemo(() => {
    if (!weather) return []
    const start = currentHourIndex(weather)
    return weather.hourly.time.slice(start, start + 6).map((time, i) => ({
      time,
      temp: weather.hourly.temperature_2m?.[start + i],
      code: weather.hourly.weather_code?.[start + i],
      rain: weather.hourly.precipitation_probability?.[start + i],
    }))
  }, [weather])
  const date = (value: string, options: Intl.DateTimeFormatOptions) =>
    new Date(`${value}T12:00:00Z`).toLocaleDateString([], {
      ...options,
      timeZone: 'UTC',
    })
  const openDashboard = () =>
    onExplore(place, hasWeather ? weather : null, unit)

  return (
    <div className="landing-shell" id="overview">
      <header className="landing-nav">
        <a
          href="#overview"
          className="brand landing-brand"
          aria-label="WeatherWise overview"
        >
          <span className="brand-mark">
            <CloudSun size={22} />
          </span>
          <span>
            weather<span className="brand-accent">wise</span>
            <small>WEATHER INTELLIGENCE</small>
          </span>
        </a>
        <nav
          className={`landing-links ${menuOpen ? 'is-open' : ''}`}
          aria-label="Main navigation"
        >
          <a
            href="#overview"
            aria-current="page"
            onClick={() => setMenuOpen(false)}
          >
            Overview
          </a>
          <a href="#features" onClick={() => setMenuOpen(false)}>
            Features
          </a>
          <a href="#forecast-preview" onClick={() => setMenuOpen(false)}>
            Forecast
          </a>
          <a href="#about-weatherwise" onClick={() => setMenuOpen(false)}>
            About
          </a>
        </nav>
        <div className="landing-nav-actions">
          <PmaInfo />
          <button className="landing-cta nav-cta" onClick={openDashboard}>
            Explore Weather <ArrowRight size={15} />
          </button>
          <button
            className="landing-menu"
            aria-label="Toggle navigation"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>
      </header>

      <main>
        <section className="landing-hero">
          <div className="hero-copy">
            <p className="landing-kicker">
              <span /> A CLEARER VIEW OF THE DAY AHEAD
            </p>
            <h1>
              Weather, understood
              <br />
              <em>at a glance.</em>
            </h1>
            <p className="hero-description">
              Explore current conditions, hourly changes, and upcoming forecasts
              with a clear view of the weather wherever you are.
            </p>
            <div className="hero-actions">
              <button className="landing-cta" onClick={openDashboard}>
                Explore Weather <ArrowRight size={16} />
              </button>
              <a className="text-cta" href="#features">
                Discover features <ArrowUpRight size={15} />
              </a>
            </div>
            <div className="hero-source">
              <span className="source-rule" /> Forecasts from Open-Meteo
            </div>
          </div>

          <article className="live-preview" aria-label="Live weather preview">
            <div className="preview-heading">
              <div>
                <p className="landing-eyebrow">LIVE WEATHER PREVIEW</p>
                <h2>
                  {place.name}
                  {place.country ? <span>, {place.country}</span> : ''}
                </h2>
              </div>
              <div className="preview-tools">
                <div
                  className="preview-units"
                  aria-label="Preview temperature unit"
                >
                  <button
                    type="button"
                    className={unit === 'celsius' ? 'active' : ''}
                    aria-pressed={unit === 'celsius'}
                    onClick={() => setUnit('celsius')}
                  >
                    °C
                  </button>
                  <button
                    type="button"
                    className={unit === 'fahrenheit' ? 'active' : ''}
                    aria-pressed={unit === 'fahrenheit'}
                    onClick={() => setUnit('fahrenheit')}
                  >
                    °F
                  </button>
                </div>
                <span
                  className={`preview-status ${loading ? 'is-loading' : ''}`}
                >
                  <i />
                  {loading ? 'UPDATING' : hasWeather ? 'LIVE' : 'LIVE DATA'}
                </span>
              </div>
            </div>
            <form
              className="landing-search"
              ref={formRef}
              onSubmit={submit}
              role="search"
            >
              <Search size={16} />
              <input
                ref={searchRef}
                value={query}
                onFocus={() => setOpen(true)}
                onChange={(event) => {
                  setQuery(event.target.value)
                  setOpen(true)
                }}
                onKeyDown={keyDown}
                placeholder="Search city, postal code, or coordinates"
                aria-label="Search location for live preview"
                aria-expanded={open}
                autoComplete="off"
              />
              <button aria-label="Search location" type="submit">
                <ArrowRight size={15} />
              </button>
              {open &&
                (results.length > 0 ||
                  searching ||
                  searchError ||
                  (query.trim() && parseCoordinates(query))) && (
                  <div
                    className="landing-results"
                    role="listbox"
                    aria-label="Location results"
                  >
                    {searching && <p>Searching locations…</p>}
                    {parseCoordinates(query) && (
                      <button
                        type="button"
                        role="option"
                        onClick={() => choose(parseCoordinates(query)!)}
                      >
                        {parseCoordinates(query)!.name}
                        <small>Coordinates</small>
                      </button>
                    )}
                    {results.map((item) => (
                      <button
                        type="button"
                        role="option"
                        key={locationKey(item)}
                        onClick={() => choose(item)}
                      >
                        {item.name}
                        <small>
                          {[item.admin1, item.admin2, item.country]
                            .filter(Boolean)
                            .join(', ')}
                        </small>
                      </button>
                    ))}
                    {searchError && <p role="status">{searchError}</p>}
                  </div>
                )}
            </form>
            {error && (
              <div className="preview-error" role="alert">
                {error}
                <button onClick={() => setRetryKey((value) => value + 1)}>
                  Retry
                </button>
              </div>
            )}
            {hasWeather && current && daily ? (
              <>
                <div className="preview-current">
                  <div className="preview-condition">
                    <WeatherIcon
                      code={current.weather_code}
                      isDay={current.is_day !== 0}
                      size={42}
                    />
                    <span>{condition(current.weather_code ?? -1)}</span>
                  </div>
                  <div className="preview-reading">
                    <strong>{formatTemp(current.temperature_2m, unit)}</strong>
                    <div>
                      <span>
                        Feels like{' '}
                        {formatTemp(current.apparent_temperature, unit)}
                      </span>
                      <span>
                        H {formatTemp(daily.temperature_2m_max?.[0], unit)}{' '}
                        <b>·</b> L{' '}
                        {formatTemp(daily.temperature_2m_min?.[0], unit)}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="preview-details">
                  <span>
                    <Droplets size={14} /> {current.relative_humidity_2m ?? '—'}
                    % humidity
                  </span>
                  <span>
                    <Wind size={14} />{' '}
                    {formatWind(current.wind_speed_10m, unit)} wind
                  </span>
                  <span>
                    <Sun size={14} /> UV{' '}
                    {daily.uv_index_max?.[0]?.toFixed(1) ?? '—'}
                  </span>
                </div>
                <div className="preview-hourly">
                  {hourRows.map((row, i) => (
                    <div key={row.time}>
                      <small>
                        {i === 0
                          ? 'Now'
                          : new Date(`${row.time}:00Z`).toLocaleTimeString([], {
                              hour: 'numeric',
                              timeZone: 'UTC',
                            })}
                      </small>
                      <WeatherIcon code={row.code} size={18} />
                      <b>{formatTemp(row.temp, unit)}</b>
                    </div>
                  ))}
                </div>
                <div className="preview-footer">
                  <span>
                    {date(daily.time[0], {
                      weekday: 'long',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                  <span>
                    <Droplets size={12} />{' '}
                    {daily.precipitation_probability_max?.[0] === undefined
                      ? '—'
                      : `${daily.precipitation_probability_max[0]}%`}{' '}
                    chance today
                  </span>
                </div>
              </>
            ) : (
              <div className="preview-loading" aria-live="polite">
                {loading ? (
                  <>
                    <span className="spinner" />
                    Getting live conditions for {place.name}…
                  </>
                ) : (
                  <span>Weather preview unavailable.</span>
                )}
              </div>
            )}
          </article>
          <div className="hero-index" aria-hidden="true">
            01 <span /> 05
          </div>
        </section>

        <section id="features" className="landing-section feature-section">
          <div className="section-intro">
            <p className="landing-eyebrow">BUILT AROUND THE WEATHER</p>
            <h2>
              The details that shape
              <br />
              your day.
            </h2>
            <p>
              From what is happening now to what comes next, the forecast stays
              easy to read.
            </p>
          </div>
          <div className="feature-grid">
            <Feature
              icon={<Thermometer />}
              index="01"
              title="Current conditions"
              text="Temperature, feels-like readings, wind, humidity, and more in one clear view."
            />
            <Feature
              icon={<Compass />}
              index="02"
              title="Hourly forecast"
              text="Follow changing conditions through the next 24 hours, hour by hour."
            />
            <Feature
              icon={<CloudSun />}
              index="03"
              title="Five-day outlook"
              text="Compare daily highs, lows, conditions, and precipitation chances."
            />
            <Feature
              icon={<Map />}
              index="04"
              title="Weather map"
              text="See your selected location on an interactive OpenStreetMap map."
            />
            <Feature
              icon={<Droplets />}
              index="05"
              title="Useful context"
              text="Review precipitation and UV readings alongside current conditions."
            />
            <Feature
              icon={<Sun />}
              index="06"
              title="Your units"
              text="Switch between Celsius and Fahrenheit throughout the dashboard."
            />
          </div>
        </section>

        <section
          id="forecast-preview"
          className="landing-section forecast-preview-section"
        >
          <div className="forecast-preview-head">
            <div>
              <p className="landing-eyebrow">A LITTLE MORE CONTEXT</p>
              <h2>
                Plan the day.
                <br />
                <em>Look a little further.</em>
              </h2>
            </div>
            <button className="outline-cta" onClick={openDashboard}>
              Open full forecast <ArrowRight size={15} />
            </button>
          </div>
          {hasWeather && weather ? (
            <div className="forecast-preview-grid">
              <div className="hour-preview">
                <div className="preview-section-label">
                  <span>HOURLY</span>
                  <span>NEXT HOURS</span>
                </div>
                {hourRows.slice(0, 5).map((row, i) => (
                  <div className="hour-preview-row" key={row.time}>
                    <span>
                      {i === 0
                        ? 'Now'
                        : new Date(`${row.time}:00Z`).toLocaleTimeString([], {
                            hour: 'numeric',
                            timeZone: 'UTC',
                          })}
                    </span>
                    <WeatherIcon code={row.code} size={19} />
                    <span>{condition(row.code ?? -1)}</span>
                    <b>{formatTemp(row.temp, unit)}</b>
                    <small>
                      {row.rain === undefined ? '—' : `${row.rain}%`} rain
                    </small>
                  </div>
                ))}
              </div>
              <div className="day-preview">
                <div className="preview-section-label">
                  <span>FIVE-DAY FORECAST</span>
                  <span>{place.name.toUpperCase()}</span>
                </div>
                {weather.daily.time.map((day, i) => (
                  <div
                    className={`day-preview-row ${i === 0 ? 'today' : ''}`}
                    key={day}
                  >
                    <span>
                      {i === 0 ? 'Today' : date(day, { weekday: 'short' })}
                      <small>
                        {date(day, { month: 'short', day: 'numeric' })}
                      </small>
                    </span>
                    <WeatherIcon
                      code={weather.daily.weather_code?.[i]}
                      size={20}
                    />
                    <span>
                      {condition(weather.daily.weather_code?.[i] ?? -1)}
                    </span>
                    <small>
                      <Droplets size={12} />
                      {weather.daily.precipitation_probability_max?.[i] ===
                      undefined
                        ? '—'
                        : `${weather.daily.precipitation_probability_max[i]}%`}
                    </small>
                    <b>
                      {formatTemp(weather.daily.temperature_2m_min?.[i], unit)}{' '}
                      <i />{' '}
                      {formatTemp(weather.daily.temperature_2m_max?.[i], unit)}
                    </b>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="forecast-placeholder">
              {loading
                ? 'Forecast details will appear with the live weather preview.'
                : 'The forecast preview is unavailable.'}
            </div>
          )}
        </section>

        <section className="how-section">
          <div>
            <p className="landing-eyebrow">SIMPLE TO EXPLORE</p>
            <h2>
              A forecast that
              <br />
              gets to the point.
            </h2>
          </div>
          <ol>
            <li>
              <span>01</span>
              <div>
                <b>Choose a location</b>
                <p>
                  Search for a city, postal code, landmark, or enter
                  coordinates.
                </p>
              </div>
            </li>
            <li>
              <span>02</span>
              <div>
                <b>See what is happening</b>
                <p>Get current conditions and a useful local snapshot.</p>
              </div>
            </li>
            <li>
              <span>03</span>
              <div>
                <b>Plan what comes next</b>
                <p>
                  Move through hourly and five-day outlooks, charts, and the
                  map.
                </p>
              </div>
            </li>
          </ol>
        </section>

        <section id="about-weatherwise" className="landing-about">
          <div>
            <p className="landing-eyebrow">ABOUT WEATHERWISE</p>
            <h2>
              Grounded in real
              <br />
              weather data.
            </h2>
          </div>
          <p>
            WeatherWise brings live weather and forecast information into a
            clear, practical view. Weather and geocoding are provided by{' '}
            <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
              Open-Meteo
            </a>
            . The interactive map uses{' '}
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noreferrer"
            >
              OpenStreetMap
            </a>{' '}
            data.
          </p>
          <button className="landing-cta" onClick={openDashboard}>
            Explore Weather <ArrowRight size={15} />
          </button>
        </section>
      </main>
      <footer className="landing-footer">
        <div className="footer-brand">
          <span className="brand-mark small">
            <CloudSun size={17} />
          </span>
          <b>
            weather<span className="brand-accent">wise</span>
          </b>
        </div>
        <div className="landing-footer-links">
          <a href="#overview">Overview</a>
          <a href="#features">Features</a>
          <a href="#forecast-preview">Forecast</a>
          <a href="#about-weatherwise">About</a>
        </div>
        <div className="landing-credit">
          <span>
            Built by <b>Adithya S Nayak</b>
          </span>
          <a
            href="https://www.linkedin.com/school/pmaccelerator/"
            target="_blank"
            rel="noreferrer"
          >
            Product Manager Accelerator ↗
          </a>
        </div>
        <small>
          Weather data by Open-Meteo · Map © OpenStreetMap{' '}
          <span>© {new Date().getFullYear()} WeatherWise</span>
        </small>
      </footer>
    </div>
  )
}

function Feature({
  icon,
  index,
  title,
  text,
}: {
  icon: React.ReactNode
  index: string
  title: string
  text: string
}) {
  return (
    <article className="feature-item">
      <div className="feature-top">
        <span className="feature-icon">{icon}</span>
        <span>{index}</span>
      </div>
      <h3>{title}</h3>
      <p>{text}</p>
    </article>
  )
}
