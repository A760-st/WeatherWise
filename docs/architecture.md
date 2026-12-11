# WeatherWise Architecture

This document describes the implementation in the repository. The application is a client-only React and TypeScript project built with Vite. It has no backend server, database, or authentication layer.

## High-Level Architecture

```mermaid
flowchart LR
  User([User])
  subgraph App[React application]
    Overview[ProductLanding]
    Dashboard[WeatherDashboard]
    SharedState[App shared state<br/>place · weather · unit]
    WeatherModule[weather.ts<br/>searchPlaces · getWeather]
    PreferenceModule[preferences.ts]
    CoordinateParser[parseCoordinates]
    GPSControl[Location button<br/>explicit click and confirmation]
    DeferredMap[DeferredWeatherMap]
    MapComponent[WeatherMap<br/>React Leaflet and Leaflet]
    DeferredCharts[DeferredForecastCharts]
    Charts[ForecastCharts<br/>Recharts]
  end
  BrowserStorage[(localStorage)]
  Geolocation[Browser Geolocation API]
  GeocodingAPI[Open-Meteo Geocoding API]
  WeatherAPI[Open-Meteo Forecast API]
  OSM[OpenStreetMap tiles]

  User --> Overview
  User --> Dashboard
  Overview -->|selected place, weather, unit| SharedState
  Dashboard -->|selected place, weather, unit| SharedState
  SharedState --> Overview
  SharedState --> Dashboard
  Overview --> WeatherModule
  Dashboard --> WeatherModule
  WeatherModule -->|searchPlaces| GeocodingAPI
  WeatherModule -->|getWeather coordinates| WeatherAPI
  Overview --> CoordinateParser
  Dashboard --> CoordinateParser
  GPSControl -->|after confirmation| Geolocation
  Geolocation --> SharedState
  CoordinateParser --> SharedState
  SharedState --> PreferenceModule
  PreferenceModule <--> BrowserStorage
  Dashboard --> DeferredMap --> MapComponent --> OSM
  Dashboard --> DeferredCharts --> Charts
```

`App.tsx` owns the route and carries the currently selected place, weather response, and temperature unit between the two views. The page components reuse the request and data modules. If weather data is already available when switching views, it is passed into the destination page; a direct dashboard visit fetches data on mount.

## Weather Data Flow

City and coordinate input are separate paths. Coordinate pairs are validated locally and do not use the geocoding endpoint.

```mermaid
flowchart TD
  User([User]) --> Choice{Location input}
  Choice -->|City, town, postal code, landmark| Search[Search field with debounce]
  Search --> SearchService[searchPlaces]
  SearchService --> GeocodingAPI[Open-Meteo Geocoding API]
  GeocodingAPI --> Results[Location results]
  Results --> Select[User selects a result]
  Select --> Place[Selected Place<br/>latitude and longitude]

  Choice -->|Latitude, longitude| Parser[parseCoordinates]
  Parser --> Place

  Choice -->|Activate location button| Confirm[Application confirmation]
  Confirm -->|confirmed| Device[ navigator.geolocation.getCurrentPosition ]
  Device --> Place

  Place --> WeatherService[getWeather]
  WeatherService --> Request[Forecast request<br/>timezone auto · 5 days]
  Request --> ForecastAPI[Open-Meteo Forecast API]
  ForecastAPI --> StructureCheck[Validate required response structure]
  StructureCheck --> TypedResponse[WeatherData TypeScript contract]
  TypedResponse --> AppState[Shared React state]
  AppState --> Current[Current conditions]
  AppState --> Hourly[Hourly forecast]
  AppState --> Daily[Five-day forecast]
  AppState --> Charts[Deferred Recharts charts]
  Place --> Map[Deferred React Leaflet marker and popup]
  Map --> Tiles[OpenStreetMap tiles]
  AppState --> Persist[Preference persistence filter]
  Persist --> Storage[(localStorage<br/>ordinary place, unit, recent places)]
```

The dashboard calls the weather service with the selected coordinates. The service checks the response's core structure before returning it as the `WeatherData` contract. The current, hourly, and daily fields are read by the views and forecast charts. Map marker coordinates come from the selected `Place`.

## Technology Stack

| Technology | Implemented use |
| --- | --- |
| React / React DOM | Client UI, components, and state |
| TypeScript | Application types and API response contracts |
| Vite | Development server, code splitting, and production build |
| CSS | Styling and responsive breakpoints in `src/styles.css` |
| Lucide React | UI and measurement icons |
| Recharts | Temperature and precipitation charts |
| Leaflet | Interactive map implementation |
| React Leaflet | React bindings for Leaflet |
| Open-Meteo | Geocoding and weather data APIs |
| OpenStreetMap | Map tiles and map-data attribution |

## Source Structure

| Path | Responsibility |
| --- | --- |
| `src/App.tsx` | Hash route state (`#/overview`, `#/weather`) and shared place, weather, and unit state |
| `src/components/ProductLanding.tsx` | Landing page, live preview, search, and five-day preview |
| `src/components/WeatherDashboard.tsx` | Location search, current conditions, hourly and daily forecasts, unit conversion, refresh, and explicit location flow |
| `src/components/DeferredContent.tsx` | Intersection-observer wrapper that defers lower-page content until it approaches view |
| `src/components/DeferredWeatherMap.tsx` | Lazy map boundary and loading placeholder |
| `src/components/WeatherMap.tsx` | React Leaflet map, marker, popup, tile layer, and Leaflet CSS import |
| `src/components/DeferredForecastCharts.tsx` | Lazy chart boundary and loading placeholders |
| `src/components/ForecastCharts.tsx` | Recharts temperature and precipitation visualizations |
| `src/components/WeatherIcon.tsx` | Weather-code to icon presentation |
| `src/services/weather.ts` | Shared geocoding and forecast request functions, validation, abort signals, and API errors |
| `src/services/preferences.ts` | Read/write for saved preferences and recent locations; filters coordinates and GPS locations |
| `src/types/weather.ts` | `Place`, `TemperatureUnit`, and Open-Meteo response types |
| `src/utils/locations.ts` | Coordinate parsing and location deduplication |
| `src/utils/weather.ts` | Weather-code descriptions, temperature formatting, and display helpers |
| `src/styles.css` | Product styling, focus states, reduced-motion rules, and responsive layouts |
| `public/weatherwise.svg` | Favicon and application mark |
| `docs/screenshots/` | Captured application screenshots embedded in the README |
| `package.json` / `package-lock.json` | Scripts and reproducible npm dependency versions |

## Performance and Loading

The latest verified `npm run build` emitted these JavaScript chunks. Values are minified output size; gzip values are shown separately.

| Chunk | Minified | Gzip | When it loads |
| --- | ---: | ---: | --- |
| `index` | 170.72 kB | 55.69 kB | Initial application entry |
| `WeatherDashboard` | 25.39 kB | 7.97 kB | When opening the dashboard route |
| `WeatherMap` | 154.51 kB | 45.44 kB | When the deferred map section approaches view |
| `ForecastCharts` | 394.91 kB | 104.00 kB | When the deferred chart section approaches view |

The initial landing entry is 170.72 kB minified (55.69 kB gzip). The sum of the four emitted JavaScript chunks is 745.53 kB minified (213.10 kB gzip) if all are downloaded. The latter is the total across initial and deferred JavaScript, not the initial transfer. CSS is also split: 39.26 kB minified for the application and 15.09 kB for the map stylesheet.

The dashboard, Leaflet map, and Recharts charts are separate dynamic imports. Leaflet's CSS is imported by the map component, so it is emitted and loaded with that deferred component. `DeferredContent` waits for the relevant lower-page section before rendering its child.

## Routing and Hosting

Navigation is hash-based and stays on the root document. The application responds to browser history changes and also supports refreshing `/#/overview` and `/#/weather`. There is no `vercel.json` in the repository. A Vercel SPA rewrite is not needed for these hash routes because the fragment is not sent as part of the HTTP request path. A future switch to pathname routes would require a host rewrite to the app entry.

## Privacy and Reliability

- There is no automatic location request on application mount. `getCurrentPosition` is called only inside the location-button handler, after an application confirmation.
- Manual refresh increments the weather retry key and fetches the currently selected place; it does not invoke the location handler.
- Coordinate input is selected with the remember flag disabled. `writePreferences` also filters places marked as `coordinates`, `gps`, or `Your location` from saved and recent entries.
- City search is debounced and its prior timer/request is cancelled when the query changes or the component unmounts. Weather calls use `AbortController` to prevent stale requests from replacing newer location data.
- API network, HTTP, unreadable JSON, invalid structure, no-result, and GPS failure states are handled in the UI.
- The app depends on internet access and the availability of Open-Meteo, browser geolocation when chosen, and OpenStreetMap tile servers. It has no backend cache, so an external outage can temporarily prevent fresh weather data or map tiles from loading.

## Attribution

Weather and geocoding data are provided by [Open-Meteo](https://open-meteo.com/). The interactive map uses [OpenStreetMap data](https://www.openstreetmap.org/copyright) and displays its required attribution. The application identifies its candidate as **Adithya S Nayak** and links to [Product Manager Accelerator](https://www.linkedin.com/school/pmaccelerator/).


## Recent Architecture Updates

```
User Query ─▶ useLocationSearch (debounce + pending Enter + AbortController)
                  ├─▶ parseCoordinates() (lat, lon)
                  └─▶ searchPlaces()
                        ├─▶ Open-Meteo Geocoding (primary)
                        └─▶ Nominatim (fallback, ≥1.1s spacing, parseNominatimResults)
```

- **Shared Constants**: `DEFAULT_PLACE` in `src/utils/locations.ts` is shared across `ProductLanding.tsx` and `WeatherDashboard.tsx`.
- **Current-Hour Alignment**: `currentHourIndex()` in `src/utils/weather.ts` is used across visibility, hourly forecast, charts, and landing-page preview.
- **Unit Tests**: Mocked unit tests cover `weather.ts`, `locations.ts`, and `services/weather.ts` without live network calls.
