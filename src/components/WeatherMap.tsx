import { useEffect } from 'react'
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import L from 'leaflet'
import { MapPin } from 'lucide-react'
import type { Place, TemperatureUnit } from '../types/weather'
import { formatTemp } from '../utils/weather'
import { WeatherIcon } from './WeatherIcon'
import 'leaflet/dist/leaflet.css'

const markerIcon = L.divIcon({
  className: 'weather-marker',
  html: '<span></span>',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
})

function ResizeMap() {
  const map = useMap()
  useEffect(() => {
    const container = map.getContainer()
    const observer = new ResizeObserver(() =>
      map.invalidateSize({ pan: false }),
    )
    observer.observe(container)
    return () => observer.disconnect()
  }, [map])
  return null
}

export function WeatherMap({
  place,
  temperature,
  weatherCode,
  isDay,
  unit,
}: {
  place: Place
  temperature?: number
  weatherCode?: number
  isDay?: boolean
  unit: TemperatureUnit
}) {
  return (
    <div className="map-frame">
      <MapContainer
        key={`${place.latitude},${place.longitude}`}
        center={[place.latitude, place.longitude]}
        zoom={9}
        scrollWheelZoom
        zoomControl
        className="weather-map"
      >
        <ResizeMap />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Marker position={[place.latitude, place.longitude]} icon={markerIcon}>
          <Popup className="weather-popup">
            <div className="popup-location">
              <MapPin size={14} />
              <b>
                {place.name}
                {place.country ? `, ${place.country}` : ''}
              </b>
            </div>
            <div className="popup-weather">
              <WeatherIcon code={weatherCode} isDay={isDay} />
              <span>{formatTemp(temperature, unit)}</span>
            </div>
          </Popup>
        </Marker>
      </MapContainer>
      <div className="map-label">
        <span className="map-pin-icon">
          <MapPin size={15} />
        </span>
        <span>
          <b>{place.name}</b>
          <small>
            {Math.abs(place.latitude).toFixed(2)}°
            {place.latitude >= 0 ? 'N' : 'S'} ·{' '}
            {Math.abs(place.longitude).toFixed(2)}°
            {place.longitude >= 0 ? 'E' : 'W'}
          </small>
        </span>
      </div>
    </div>
  )
}
