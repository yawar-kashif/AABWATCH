import { useEffect } from 'react';
import L from 'leaflet';
import {
  CircleMarker,
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import { Link } from 'react-router-dom';
import { KARACHI_CENTER, SEVERITY_COLORS } from '../../config/constants.js';
import { formatRelativeTime } from '../../utils/format.js';

// Clean custom pin for picker mode
const pickerIcon = L.divIcon({
  className: 'aabwatch-picker-pin',
  html: `<div style="width:18px;height:18px;border-radius:9999px;background:#22d3ee;border:3px solid #040914;box-shadow:0 0 0 4px rgba(34,211,238,0.28),0 0 18px rgba(34,211,238,0.55);"></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

function MapViewportSync({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center && Number.isFinite(center[0]) && Number.isFinite(center[1])) {
      map.setView(center, zoom || map.getZoom(), { animate: true });
    }
  }, [center, zoom, map]);
  return null;
}

function ClickHandler({ onPickLocation }) {
  useMapEvents({
    click(e) {
      if (onPickLocation) {
        onPickLocation(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
      }
    },
  });
  return null;
}

export default function KarachiMap({
  incidents = [],
  center = KARACHI_CENTER,
  zoom = 12,
  heightClass = 'h-[520px]',
  selectedId = null,
  onSelectIncident = null,
  pickerMode = false,
  pickedCoords = null,
  onPickLocation = null,
  showLegend = true,
  interactive = true,
}) {
  return (
    <div
      className={`aabwatch-map relative w-full ${heightClass} rounded-2xl overflow-hidden border border-slate-400/[0.14] bg-[#061021] shadow-[0_24px_60px_-28px_rgba(0,0,0,0.85)]`}
    >
      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom={interactive}
        dragging={interactive}
        className="w-full h-full z-0"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapViewportSync center={center} zoom={zoom} />

        {pickerMode ? <ClickHandler onPickLocation={onPickLocation} /> : null}

        {pickerMode && pickedCoords ? (
          <Marker position={[pickedCoords.lat, pickedCoords.lng]} icon={pickerIcon} />
        ) : null}

        {incidents.map((incident) => {
          const lat = Number(incident.latitude);
          const lng = Number(incident.longitude);
          if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

          const color = SEVERITY_COLORS[incident.severity] || '#22d3ee';
          const isSelected = selectedId === incident.id;

          return (
            <CircleMarker
              key={incident.id}
              center={[lat, lng]}
              radius={isSelected ? 12 : incident.severity === 'Critical' ? 9 : 7}
              pathOptions={{
                color: isSelected ? '#ffffff' : color,
                weight: isSelected ? 2.5 : 1.75,
                fillColor: color,
                fillOpacity: incident.status === 'Resolved' ? 0.42 : 0.86,
              }}
              eventHandlers={{
                click: () => {
                  if (onSelectIncident) onSelectIncident(incident);
                },
              }}
            >
              <Popup>
                <div className="min-w-[220px] space-y-2 text-slate-100">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: color }}
                      aria-hidden="true"
                    />
                    <span style={{ color }}>{incident.severity}</span>
                    <span aria-hidden="true">·</span>
                    <span>{incident.status}</span>
                    {incident.is_demo ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-cyan-400">Sample</span>
                      </>
                    ) : null}
                  </div>
                  <p className="text-sm font-semibold leading-snug text-white">{incident.title}</p>
                  <p className="text-xs text-slate-400 leading-snug">
                    {incident.category} · {incident.area || incident.address}
                  </p>
                  <div className="pt-2 flex items-center justify-between text-xs border-t border-slate-700/60">
                    <span className="text-slate-500">{formatRelativeTime(incident.created_at)}</span>
                    <Link
                      to={`/incidents/${incident.id}`}
                      className="text-cyan-300 hover:text-cyan-200 font-medium transition-colors"
                    >
                      View details →
                    </Link>
                  </div>
                </div>
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>

      {showLegend ? (
        <div className="absolute bottom-3.5 left-3.5 z-[400] px-3.5 py-2 rounded-xl bg-[#040914]/88 border border-slate-400/[0.14] backdrop-blur-md shadow-lg flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-300">
          {Object.entries(SEVERITY_COLORS).map(([level, hex]) => (
            <span key={level} className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: hex, boxShadow: `0 0 6px ${hex}66` }}
                aria-hidden="true"
              />
              {level}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
