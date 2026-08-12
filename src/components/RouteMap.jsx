import { useEffect, useMemo, useRef } from "react";
import {
  MapContainer,
  TileLayer,
  Polyline,
  CircleMarker,
  Tooltip,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import { STATION_BY_ID, LINE_COLORS } from "../data/stations.js";
import { useAdvisories } from "../context/AdvisoriesContext.jsx";

// Fix default marker icon paths (we use CircleMarkers, so this is defensive).
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

export default function RouteMap({
  standardRoute,
  accessibleRoute,
  fromId,
  toId,
}) {
  const { advisoriesMap } = useAdvisories();
  const standardCoords = useMemo(() => pathToCoords(standardRoute), [
    standardRoute,
  ]);
  const accessibleCoords = useMemo(() => pathToCoords(accessibleRoute), [
    accessibleRoute,
  ]);

  const markerStations = useMemo(() => {
    const ids = new Set();
    if (standardRoute) standardRoute.path.forEach((id) => ids.add(id));
    if (accessibleRoute) accessibleRoute.path.forEach((id) => ids.add(id));
    return Array.from(ids)
      .map((id) => STATION_BY_ID[id])
      .filter(Boolean);
  }, [standardRoute, accessibleRoute]);

  const bounds = useMemo(() => {
    const points = [...standardCoords, ...accessibleCoords];
    if (points.length === 0) return null;
    return L.latLngBounds(points).pad(0.15);
  }, [standardCoords, accessibleCoords]);

  const center = bounds ? bounds.getCenter() : [33.7539, -84.3915];

  return (
    <MapContainer
      center={center}
      zoom={12}
      scrollWheelZoom={false}
      className="h-full w-full"
      preferCanvas
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
      />
      <FitBounds bounds={bounds} />

      {accessibleCoords.length > 1 && (
        <Polyline
          positions={standardCoords}
          pathOptions={{
            color: "#94a3b8",
            weight: 5,
            opacity: 0.7,
            dashArray: "6 8",
          }}
        />
      )}
      {accessibleCoords.length > 1 ? (
        <Polyline
          positions={accessibleCoords}
          pathOptions={{ color: "#059669", weight: 6, opacity: 0.95 }}
        />
      ) : (
        <Polyline
          positions={standardCoords}
          pathOptions={{ color: "#1c78c9", weight: 6, opacity: 0.9 }}
        />
      )}

      {markerStations.map((s) => (
        <StationMarker
          key={s.id}
          station={s}
          advisory={advisoriesMap[s.id] ?? null}
          isOrigin={s.id === fromId}
          isDestination={s.id === toId}
        />
      ))}
    </MapContainer>
  );
}

function FitBounds({ bounds }) {
  const map = useMap();
  const applied = useRef(false);
  useEffect(() => {
    if (bounds && !applied.current) {
      map.fitBounds(bounds, { padding: [20, 20] });
      applied.current = true;
    }
  }, [bounds, map]);
  return null;
}

function StationMarker({ station, advisory, isOrigin, isDestination }) {
  const status = advisory?.status ?? "operational";
  const color = {
    operational: "#10b981",
    partial: "#f59e0b",
    outage: "#ef4444",
  }[status];

  const isEndpoint = isOrigin || isDestination;
  return (
    <CircleMarker
      center={[station.latitude, station.longitude]}
      radius={isEndpoint ? 9 : 6}
      pathOptions={{
        color: "#ffffff",
        weight: 2,
        fillColor: color,
        fillOpacity: 1,
      }}
    >
      <Tooltip direction="top" offset={[0, -6]}>
        <div className="text-xs">
          <div className="font-semibold">{station.name}</div>
          {isOrigin && <div className="text-emerald-700">Start</div>}
          {isDestination && <div className="text-emerald-700">Destination</div>}
          {advisory && (
            <div
              className={
                status === "outage" ? "text-red-700" : "text-amber-700"
              }
            >
              {status === "outage" ? "Elevator outage" : "Partial issue"}
            </div>
          )}
        </div>
      </Tooltip>
    </CircleMarker>
  );
}

function pathToCoords(route) {
  if (!route) return [];
  return route.path
    .map((id) => STATION_BY_ID[id])
    .filter(Boolean)
    .map((s) => [s.latitude, s.longitude]);
}

// Silence unused warning for LINE_COLORS import that's part of API surface.
void LINE_COLORS;
