import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Polyline,
  Tooltip,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import {
  STATIONS,
  STATION_BY_ID,
  LINE_SEQUENCES,
  LINE_COLORS,
} from "../data/stations.js";
import {
  ADVISORY_BY_STATION,
  stationsWithIssues,
  statusFor,
} from "../data/advisories.js";
import LinePill from "../components/LinePill.jsx";

const STATUS_STYLE = {
  operational: { color: "#10b981", label: "Operational" },
  partial: { color: "#f59e0b", label: "Partial issue" },
  outage: { color: "#ef4444", label: "Elevator outage" },
};

export default function SystemMap() {
  const [selectedId, setSelectedId] = useState(null);
  const selected = selectedId ? STATION_BY_ID[selectedId] : null;
  const issues = stationsWithIssues();

  const bounds = useMemo(() => {
    const pts = STATIONS.map((s) => [s.latitude, s.longitude]);
    return L.latLngBounds(pts).pad(0.05);
  }, []);

  const linePolylines = useMemo(() => {
    const polys = [];
    for (const [line, seq] of Object.entries(LINE_SEQUENCES)) {
      const coords = seq
        .map((id) => STATION_BY_ID[id])
        .filter(Boolean)
        .map((s) => [s.latitude, s.longitude]);
      polys.push({ line, coords, color: LINE_COLORS[line] });
    }
    return polys;
  }, []);

  return (
    <div className="relative h-[calc(100vh-64px)]">
      <MapContainer
        bounds={bounds}
        boundsOptions={{ padding: [24, 24] }}
        scrollWheelZoom
        className="h-full w-full"
        preferCanvas
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
        />
        <BoundsInvalidator />

        {linePolylines.map((p) => (
          <Polyline
            key={p.line}
            positions={p.coords}
            pathOptions={{
              color: p.color,
              weight: 3,
              opacity: 0.55,
            }}
          />
        ))}

        {STATIONS.map((s) => {
          const status = statusFor(s.id);
          const style = STATUS_STYLE[status];
          const isSelected = selectedId === s.id;
          return (
            <CircleMarker
              key={s.id}
              center={[s.latitude, s.longitude]}
              radius={isSelected ? 10 : status === "operational" ? 6 : 8}
              pathOptions={{
                color: "#ffffff",
                weight: 2,
                fillColor: style.color,
                fillOpacity: 1,
              }}
              eventHandlers={{ click: () => setSelectedId(s.id) }}
            >
              <Tooltip direction="top" offset={[0, -6]}>
                <div className="text-xs">
                  <div className="font-semibold">{s.name}</div>
                  <div style={{ color: style.color }}>{style.label}</div>
                </div>
              </Tooltip>
            </CircleMarker>
          );
        })}
      </MapContainer>

      <div className="absolute top-3 right-3 z-[400] bg-white/95 backdrop-blur rounded-xl shadow-md border border-black/5 px-3 py-2 text-[11px] flex items-center gap-3">
        {Object.entries(STATUS_STYLE).map(([status, style]) => (
          <div key={status} className="flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full inline-block"
              style={{ backgroundColor: style.color }}
              aria-hidden
            />
            <span className="text-marta-ink/80">{style.label}</span>
          </div>
        ))}
      </div>

      <div className="absolute bottom-3 left-3 right-3 z-[400] pointer-events-none">
        {!selected && (
          <div className="pointer-events-auto rounded-xl bg-white/95 backdrop-blur border border-black/5 shadow-md px-4 py-2.5 text-xs text-marta-ink/70 text-center">
            {issues.length > 0 ? (
              <>
                <span className="font-semibold text-marta-ink">
                  {issues.length} active advisor{issues.length === 1 ? "y" : "ies"}
                </span>{" "}
                — tap a station for details
              </>
            ) : (
              "Tap any station to see accessibility details"
            )}
          </div>
        )}
      </div>

      {selected && (
        <StationSheet
          station={selected}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
}

function BoundsInvalidator() {
  const map = useMap();
  // Nudge Leaflet to re-measure on mount so bounds render correctly inside
  // dynamically-sized parents.
  setTimeout(() => map.invalidateSize(), 50);
  return null;
}

function StationSheet({ station, onClose }) {
  const advisory = ADVISORY_BY_STATION[station.id];
  const status = advisory?.status ?? "operational";
  const style = STATUS_STYLE[status];
  return (
    <>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close details"
        className="absolute inset-0 z-[500] bg-black/20"
      />
      <div
        role="dialog"
        aria-label={`${station.name} accessibility details`}
        className="absolute bottom-0 left-0 right-0 z-[510] rounded-t-2xl bg-white shadow-xl border-t border-black/5 p-4 max-w-2xl mx-auto"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: style.color }}
                aria-hidden
              />
              <span style={{ color: style.color }}>{style.label}</span>
            </div>
            <h2 className="text-lg font-bold text-marta-ink mt-0.5">
              {station.name}
            </h2>
            <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
              {station.lines.map((line) => (
                <LinePill key={line} line={line} />
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-marta-ink/50 hover:text-marta-ink p-1 -m-1"
            aria-label="Close"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {advisory && (
          <div
            className={`mt-3 rounded-lg px-3 py-2.5 text-sm ${
              status === "outage"
                ? "bg-red-50 border border-red-200 text-red-800"
                : "bg-amber-50 border border-amber-200 text-amber-800"
            }`}
          >
            <div className="font-semibold text-[13px]">{advisory.equipment}</div>
            <div className="mt-0.5 text-[13px] leading-snug">
              {advisory.message}
            </div>
          </div>
        )}

        {!advisory && (
          <div className="mt-3 rounded-lg px-3 py-2.5 text-sm bg-emerald-50 border border-emerald-200 text-emerald-800">
            All elevators operational.
          </div>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2">
          <Link
            to={`/?from=${station.id}`}
            className="rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm font-semibold text-marta-ink text-center hover:bg-marta-bg"
          >
            Trip from here
          </Link>
          <Link
            to={`/?to=${station.id}`}
            className="rounded-xl bg-marta-ink text-white px-3 py-2.5 text-sm font-semibold text-center hover:bg-black"
          >
            Trip to here
          </Link>
        </div>
      </div>
    </>
  );
}
