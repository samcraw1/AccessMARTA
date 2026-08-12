import { useEffect, useMemo, useState } from "react";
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
import LinePill from "./LinePill.jsx";
import { useReports } from "../lib/useReports.js";

const STATUS_STYLE = {
  operational: { color: "#10b981", label: "Operational" },
  partial: { color: "#f59e0b", label: "Partial issue" },
  outage: { color: "#ef4444", label: "Elevator outage" },
};

/**
 * Interactive MARTA system map with per-station accessibility status.
 * `advisoriesMap` is `{stationId: advisory}` — pass live or fallback set.
 * Emits `onSelectStation(stationId)` when a station is picked from the sheet
 * — used by the caller to pre-fill trip-planner state on the same page.
 */
export default function AccessibilityMap({
  advisoriesMap = {},
  onSelectStation,
  showLegend = true,
  showActionButtons = true,
}) {
  const [selectedId, setSelectedId] = useState(null);
  const selected = selectedId ? STATION_BY_ID[selectedId] : null;
  const reports = useReports();
  const reportsByStation = useMemo(() => {
    const grouped = new Map();
    for (const r of reports) {
      if (!r.stationId) continue;
      if (!grouped.has(r.stationId)) grouped.set(r.stationId, []);
      grouped.get(r.stationId).push(r);
    }
    return grouped;
  }, [reports]);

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

  const advisoryCount = Object.values(advisoriesMap).filter(
    (a) => a && a.status !== "operational"
  ).length;

  return (
    <div className="relative h-full w-full">
      <MapContainer
        bounds={bounds}
        boundsOptions={{ padding: [24, 24] }}
        scrollWheelZoom={false}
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
          const status = advisoriesMap[s.id]?.status ?? "operational";
          const style = STATUS_STYLE[status];
          const isSelected = selectedId === s.id;
          const reportCount = reportsByStation.get(s.id)?.length ?? 0;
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
                  {reportCount > 0 && (
                    <div className="text-marta-ink/70">
                      {reportCount} rider report{reportCount === 1 ? "" : "s"}
                    </div>
                  )}
                </div>
              </Tooltip>
            </CircleMarker>
          );
        })}

        {/* Community reports: small purple flags slightly offset northeast of
            their station so they don't overlap the status dot. */}
        {[...reportsByStation.entries()].map(([stationId, group]) => {
          const s = STATION_BY_ID[stationId];
          if (!s) return null;
          const offset = 0.0018;
          return (
            <CircleMarker
              key={`report-${stationId}`}
              center={[s.latitude + offset, s.longitude + offset]}
              radius={5}
              pathOptions={{
                color: "#ffffff",
                weight: 1.5,
                fillColor: "#7c3aed",
                fillOpacity: 0.95,
              }}
              eventHandlers={{ click: () => setSelectedId(stationId) }}
            >
              <Tooltip direction="top" offset={[0, -4]}>
                <div className="text-xs">
                  <div className="font-semibold text-purple-700">
                    Rider report{group.length === 1 ? "" : "s"}
                  </div>
                  <div className="text-marta-ink/70">
                    {group.length} at {s.name}
                  </div>
                </div>
              </Tooltip>
            </CircleMarker>
          );
        })}
      </MapContainer>

      {showLegend && (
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
      )}

      {!selected && (
        <div className="absolute bottom-3 left-3 right-3 z-[400] pointer-events-none">
          <div className="pointer-events-auto rounded-xl bg-white/95 backdrop-blur border border-black/5 shadow-md px-4 py-2.5 text-xs text-marta-ink/70 text-center">
            {advisoryCount > 0 ? (
              <>
                <span className="font-semibold text-marta-ink">
                  {advisoryCount} active advisor
                  {advisoryCount === 1 ? "y" : "ies"}
                </span>{" "}
                — tap a station for details
              </>
            ) : (
              "Tap any station to see accessibility details"
            )}
          </div>
        </div>
      )}

      {selected && (
        <StationSheet
          station={selected}
          advisory={advisoriesMap[selected.id] ?? null}
          reports={reportsByStation.get(selected.id) ?? []}
          onClose={() => setSelectedId(null)}
          onSelectStation={onSelectStation}
          showActionButtons={showActionButtons}
        />
      )}
    </div>
  );
}

function BoundsInvalidator() {
  const map = useMap();
  useEffect(() => {
    const t = setTimeout(() => map.invalidateSize(), 50);
    return () => clearTimeout(t);
  }, [map]);
  return null;
}

function StationSheet({
  station,
  advisory,
  reports = [],
  onClose,
  onSelectStation,
  showActionButtons,
}) {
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

        {reports.length > 0 && (
          <div className="mt-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-purple-700 mb-1.5 flex items-center gap-1.5">
              <span
                aria-hidden
                className="h-2 w-2 rounded-full bg-purple-600"
              />
              Rider reports · {reports.length}
            </div>
            <ul className="space-y-1.5 max-h-40 overflow-y-auto">
              {reports.map((r, i) => (
                <li
                  key={i}
                  className="rounded-lg bg-purple-50 border border-purple-200 px-3 py-2 text-[12px] text-purple-900"
                >
                  <div className="font-semibold capitalize">{r.category}</div>
                  {r.message && (
                    <div className="mt-0.5 leading-snug">{r.message}</div>
                  )}
                  {r.reportedAt && (
                    <div className="mt-0.5 text-[11px] text-purple-700/70">
                      {relativeTime(r.reportedAt)}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        {showActionButtons && (
          <div className="mt-4 grid grid-cols-2 gap-2">
            {onSelectStation ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onSelectStation("from", station.id);
                    onClose();
                  }}
                  className="rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm font-semibold text-marta-ink text-center hover:bg-marta-bg"
                >
                  Trip from here
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSelectStation("to", station.id);
                    onClose();
                  }}
                  className="rounded-xl bg-marta-ink text-white px-3 py-2.5 text-sm font-semibold text-center hover:bg-black"
                >
                  Trip to here
                </button>
              </>
            ) : (
              <>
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
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
}

function relativeTime(iso) {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const s = Math.max(1, Math.round((Date.now() - then) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  return `${d}d ago`;
}
