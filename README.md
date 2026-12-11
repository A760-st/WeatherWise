# WeatherWise

WeatherWise is a weather forecast application with a live overview page and a detailed dashboard. It uses Open-Meteo for geocoding and forecast data, and OpenStreetMap tiles for the interactive map.

## Run locally

Requirements: Node.js and npm.

```sh
npm install
npm run dev
```

Vite prints the local development URL after the server starts.

## Production build

```sh
npm run build
npm run preview
```

## Features

- Search for cities and other supported locations, or enter latitude and longitude.
- View current conditions, hourly weather, and a five-day forecast.
- Switch between Celsius and Fahrenheit.
- Request device location using the explicit location control.
- Inspect the selected location on an interactive map and review forecast charts.
- Browse the overview and weather dashboard using the in-app navigation.

Weather data is provided by [Open-Meteo](https://open-meteo.com/). Map data is provided by [OpenStreetMap](https://www.openstreetmap.org/copyright).
