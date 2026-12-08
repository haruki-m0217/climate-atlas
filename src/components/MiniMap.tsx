import React, { useEffect } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap } from 'react-leaflet';
import type { CityData } from '../types/climate';
import { CLIMATE_GROUP_META } from '../utils/climateMeta';

interface MiniMapProps {
  city: CityData;
}

const MiniMapAutoCenter: React.FC<{ lat: number; lng: number }> = ({ lat, lng }) => {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], 4, { animate: false });
    const t = setTimeout(() => map.invalidateSize(), 120);
    return () => clearTimeout(t);
  }, [map, lat, lng]);
  return null;
};

export const MiniMap: React.FC<MiniMapProps> = ({ city }) => {
  const color = CLIMATE_GROUP_META[city.group].color;
  const icon = L.divIcon({
    className: 'climate-pin-wrapper',
    html: `<div class="climate-pin climate-pin--selected" style="width:30px;height:30px;background-color:${color};font-size:10px;">${city.koppen}</div>`,
    iconSize: [44, 44],
    iconAnchor: [22, 22],
  });

  return (
    <div className="relative h-40 w-full overflow-hidden rounded-lg border border-stone-200 bg-stone-100 sm:h-44">
      <MapContainer
        center={[city.lat, city.lng]}
        zoom={4}
        zoomControl={false}
        scrollWheelZoom={false}
        dragging={false}
        doubleClickZoom={false}
        attributionControl={false}
        className="h-full w-full"
      >
        <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <MiniMapAutoCenter lat={city.lat} lng={city.lng} />
        <Polyline
          positions={[
            [0, -180],
            [0, 180],
          ]}
          pathOptions={{ color: '#B91C1C', weight: 1.4, dashArray: '4 4', opacity: 0.65 }}
        />
        <Marker position={[city.lat, city.lng]} icon={icon}>
          <Tooltip permanent direction="top" offset={[0, -14]}>
            <span className="font-bold">{city.name}</span>
          </Tooltip>
        </Marker>
      </MapContainer>
      <div className="font-metric pointer-events-none absolute bottom-2 left-2 z-[500] rounded-md border border-stone-200 bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-stone-700">
        {city.lat >= 0 ? `北緯 ${city.lat.toFixed(1)}°` : `南緯 ${Math.abs(city.lat).toFixed(1)}°`} / 標高 {city.elevation}m
      </div>
    </div>
  );
};
