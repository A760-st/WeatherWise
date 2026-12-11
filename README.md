# WeatherWise

WeatherWise is a web weather application with a live product overview and a detailed forecast dashboard. It uses Open-Meteo for location search and forecast data, and OpenStreetMap tiles for its interactive map.

**Deployment URL:** https://weather-wise-lilac.vercel.app/

**Candidate:** Adithya S Nayak

## Screenshots

Captured from the running production preview with live weather data. Desktop images are 1440 × 900; the mobile image is 390 × 844.

### Landing Page

![WeatherWise landing page with live Bengaluru weather](docs/screenshots/landing-page.png)

### Landing Page Features

![WeatherWise landing page features](docs/screenshots/landing-features.png)

### Weather Dashboard

![WeatherWise current weather dashboard](docs/screenshots/weather-dashboard.png)

### Hourly Forecast and Charts

![WeatherWise hourly forecast and charts](docs/screenshots/hourly-forecast.png)

### Five-Day Forecast

![WeatherWise five-day forecast](docs/screenshots/five-day-forecast.png)

### Interactive Weather Map

![WeatherWise map with location marker and popup](docs/screenshots/interactive-map.png)

### Mobile Experience

![WeatherWise dashboard at a mobile viewport](docs/screenshots/mobile-view.png)

## Features

- Search supported cities, towns, postal codes, and landmarks, or enter latitude and longitude.
- View current conditions, hourly forecasts, and a five-day outlook.
- Switch between Celsius and Fahrenheit.
- Request device location through the dashboard location control.
- Explore forecast charts and an interactive map.
- Keep the selected location, weather data, and units in sync while moving between the overview and dashboard.

## Architecture

The client is a Vite-served React application. The overview and dashboard share selected location, current weather, and temperature unit state. Both use the same weather service and TypeScript data contracts. Map and chart components are deferred until their dashboard sections are reached.

```mermaid
flowchart LR
  User([User])
  subgraph Client[WeatherWise React application]
    Overview[Landing page]
    Dashboard[Weather dashboard]
    State[Shared React state<br/>location · weather · unit]
    Search[City search and coordinate parser]
    GPS[Explicit location control]
    WeatherService[Weather service]
    Preferences[Preference service]
    Map[Deferred Leaflet / React Leaflet map]
    Charts[Deferred Recharts visualizations]
  end
  Storage[(Browser localStorage)]
  Geo[Browser Geolocation API]
  Geocoding[Open-Meteo Geocoding API]
  Forecast[Open-Meteo Forecast API]
  Tiles[OpenStreetMap map tiles]

  User --> Overview
  User --> Dashboard
  Overview <--> State
  Dashboard <--> State
  Overview --> Search
  Dashboard --> Search
  Search -->|City or place query| Geocoding
  Search -->|Direct coordinate pair| State
  GPS -->|After explicit click and confirmation| Geo
  Geo --> State
  Geocoding --> State
  State --> WeatherService
  WeatherService <--> Forecast
  WeatherService --> State
  State --> Preferences
  Preferences <--> Storage
  State --> Map
  Map --> Tiles
  State --> Charts
  State --> Overview
  State --> Dashboard
```

See [docs/architecture.md](docs/architecture.md) for the detailed component map, data flow, module responsibilities, performance notes, and privacy behavior.

## Data Flow

```mermaid
flowchart TD
  User([User]) --> Input{Location input}
  Input -->|City, town, postal code, or landmark| Query[Debounced search]
  Query --> Geocode[searchPlaces in weather service]
  Geocode --> GeoAPI[Open-Meteo Geocoding API]
  GeoAPI --> Place[Selected place and coordinates]
  Input -->|Latitude, longitude| Parse[parseCoordinates]
  Parse --> Place
  Input -->|Location button, then confirmation| Device[Browser Geolocation API]
  Device --> Place
  Place --> Weather[getWeather with selected coordinates]
  Weather --> ForecastAPI[Open-Meteo Forecast API]
  ForecastAPI --> Validate[Validate required response structure]
  Validate --> Contract[WeatherData TypeScript contract]
  Contract --> Shared[Shared React page state]
  Shared --> Current[Current conditions]
  Shared --> Hourly[Hourly forecast]
  Shared --> Daily[Five-day forecast]
  Shared --> Charts[Deferred Recharts charts]
  Place --> Map[Deferred Leaflet map and marker]
  Map --> Tiles[OpenStreetMap tiles]
  Shared --> Preferences[Preference service]
  Preferences --> Storage[(localStorage<br/>coordinate and GPS places filtered out)]
```

## Technology Stack

| Technology    | Use                                                       |
| ------------- | --------------------------------------------------------- |
| React         | Component-based client UI and shared application state    |
| TypeScript    | Application and API data contracts                        |
| Vite          | Development server and production bundler                 |
| CSS           | Responsive layouts and visual styling in `src/styles.css` |
| Lucide React  | Consistent interface icons                                |
| Recharts      | Hourly temperature and precipitation charts               |
| Leaflet       | Interactive map rendering                                 |
| React Leaflet | React components for Leaflet maps                         |
| Open-Meteo    | Geocoding and weather forecast APIs                       |
| OpenStreetMap | Map tile data and attribution                             |

## Project Structure

- `src/App.tsx` — hash-based overview/dashboard navigation and shared page state.
- `src/components/` — landing page, dashboard, weather icons, deferred charts, and map.
- `src/services/weather.ts` — geocoding and forecast requests with response checks and errors.
- `src/services/preferences.ts` — saved city/unit preferences and recent locations, with coordinate filtering.
- `src/types/weather.ts` — location and Open-Meteo response types.
- `src/utils/` — coordinate parsing, location deduplication, and weather formatting.
- `src/styles.css` — shared and responsive application styles.
- `public/weatherwise.svg` — application icon.
- `docs/` — architecture notes and genuine application screenshots.
- `package.json` — scripts and runtime/build dependencies.

## APIs and Data Sources

- **Geocoding:** `https://geocoding-api.open-meteo.com/v1/search` resolves supported location queries. Direct coordinate pairs are parsed locally and bypass geocoding.
- **Weather:** `https://api.open-meteo.com/v1/forecast` supplies current, hourly, and daily fields. The request uses `timezone=auto` and a five-day forecast.
- **Map:** OpenStreetMap tile servers provide map imagery; attribution is shown in the map.

Weather and geocoding require an internet connection and depend on the availability of these external services. No application backend or API key is used.

## Privacy and Reliability

Device location is requested only after the user activates the location button and confirms the request. Ordinary refresh calls the weather service for the selected coordinates and does not call browser geolocation. GPS and manually entered coordinates are excluded from saved preferences and recent locations. Search requests are debounced and cancellable; weather requests support abort signals. Network, API, and invalid-response errors provide a retry path.

## Install and Run

Requirements: Node.js and npm.

```sh
npm ci
npm run dev
```

Vite prints the local URL after the development server starts.

## Production Build and Preview

```sh
npm run build
npm run preview
```

The production output is written to `dist/`.

The app uses hash routes (`/#/overview` and `/#/weather`), so both views are served from the root document. A Vercel SPA rewrite is not required for these routes. If the app later switches to pathname-based routing, configure a rewrite to the Vite app entry.

## Attribution

- Weather and geocoding: [Open-Meteo](https://open-meteo.com/)
- Map tiles and map data: [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)
- Candidate identification: **Adithya S Nayak** · [Product Manager Accelerator](https://www.linkedin.com/school/pmaccelerator/)

## Technical Updates & Architecture

- **Geocoding & Nominatim Fallback**: Primary location search uses Open-Meteo Geocoding (`src/services/weather.ts`). When Open-Meteo returns no results (such as landmarks like _Taj Mahal_, _Eiffel Tower_, or Indian PIN codes like _560001_), WeatherWise falls back to OpenStreetMap Nominatim (`parseNominatimResults`) with a strict 1.1s minimum interval between Nominatim requests and `AbortSignal` cancellation for stale queries.
- **Shared Search Hook**: `src/hooks/useLocationSearch.ts` centralizes debounced, cancellable location search and remembers pending `Enter` key submissions so the first valid result is selected automatically once results arrive.
- **PM Accelerator Info Dialog**: `src/components/PmaInfo.tsx` provides an accessible `(i)` button in both the landing page and dashboard headers, opening a native `<dialog>` modal with PM Accelerator details, candidate name (Adithya S Nayak), and LinkedIn link.
- **Current-Hour & Wind Units**: `currentHourIndex()` in `src/utils/weather.ts` aligns visibility, hourly forecast strips, charts, and current-hour rain probability ("This hour") with the location's current local hour. `formatWind` and `windUnit` display `km/h` in Celsius mode and `mph` in Fahrenheit mode.
- **GPS Privacy**: Device geolocation is requested only when the user explicitly clicks the location button—never on page load, refresh, or ordinary weather updates—and GPS coordinates are not persisted in recent searches.
- **Testing & Formatting**:
  - `npm test` — runs Vitest unit tests (`src/utils/weather.test.ts`, `src/utils/locations.test.ts`, `src/services/weather.test.ts`)
  - `npm run format` / `npm run format:check` — formats and checks code with Prettier
  - `npx tsc --noEmit` — runs TypeScript type checking
  - `npm run build` — builds the production bundle
