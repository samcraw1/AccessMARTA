import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import StationSelect from "../components/StationSelect.jsx";
import AccessibilityToggle from "../components/AccessibilityToggle.jsx";
import AccessibilityMap from "../components/AccessibilityMap.jsx";
import ExpandedMapOverlay from "../components/ExpandedMapOverlay.jsx";
import CopilotBubble from "../components/CopilotBubble.jsx";
import AboutPanel from "../components/AboutPanel.jsx";
import { STATION_BY_ID } from "../data/stations.js";
import { useAdvisories } from "../context/AdvisoriesContext.jsx";
import { useRecentTrips } from "../lib/useRecentTrips.js";

const STORAGE_KEY = "accessmarta.accessibility";

export default function Home() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const initialFrom = STATION_BY_ID[params.get("from") ?? ""]
    ? params.get("from")
    : "lindbergh-center";
  const initialTo = STATION_BY_ID[params.get("to") ?? ""]
    ? params.get("to")
    : "georgia-state";
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const [accessible, setAccessible] = useState(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === null ? true : stored === "true";
  });
  const [error, setError] = useState("");
  const [mapExpanded, setMapExpanded] = useState(false);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, String(accessible));
  }, [accessible]);

  const { advisories, advisoriesMap, source, updatedAt, loading } =
    useAdvisories();
  const { trips: recentTrips, rememberTrip } = useRecentTrips();

  const issues = useMemo(
    () => advisories.filter((a) => a.status !== "operational"),
    [advisories]
  );

  function submit(e) {
    e.preventDefault();
    if (!from || !to) {
      setError("Please choose both stations.");
      return;
    }
    if (from === to) {
      setError("Origin and destination must be different.");
      return;
    }
    setError("");
    rememberTrip({ from, to, accessibility: accessible });
    const p = new URLSearchParams({
      from,
      to,
      access: accessible ? "1" : "0",
    });
    navigate(`/route?${p.toString()}`);
  }

  function swap() {
    setFrom(to);
    setTo(from);
  }

  function loadRecent(trip) {
    setFrom(trip.from);
    setTo(trip.to);
    setAccessible(trip.accessibility);
  }

  function handleMapPick(field, stationId) {
    if (field === "from") {
      setFrom(stationId);
      if (stationId === to) setTo("");
    } else {
      setTo(stationId);
      if (stationId === from) setFrom("");
    }
    // Scroll to the form so the user sees their pick landed.
    setTimeout(() => {
      document
        .getElementById("trip-form")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 40);
  }

  return (
    <div className="pb-24">
      <div className="max-w-2xl mx-auto px-4 pt-4 space-y-4">
        <section>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-marta-ink/60">
              System accessibility
            </h2>
            <SourceBadge
              source={source}
              updatedAt={updatedAt}
              loading={loading}
            />
          </div>
          <div className="relative rounded-2xl overflow-hidden border border-black/10 shadow-sm bg-white h-[34vh] min-h-[240px] max-h-[380px]">
            <AccessibilityMap
              advisoriesMap={advisoriesMap}
              onSelectStation={handleMapPick}
              showLegend={false}
            />
            <button
              type="button"
              onClick={() => setMapExpanded(true)}
              aria-label="Expand map"
              className="absolute top-2.5 right-2.5 z-[450] h-9 w-9 rounded-full bg-white/95 backdrop-blur border border-black/10 shadow-md flex items-center justify-center text-marta-ink hover:bg-white active:scale-95 transition"
            >
              <ExpandIcon className="h-4 w-4" />
            </button>
          </div>
        </section>

        <section id="trip-form">
          <h1 className="text-2xl font-bold tracking-tight text-marta-ink">
            Plan an accessible trip
          </h1>
          <p className="text-marta-ink/70 mt-0.5 text-sm">
            Tap a station on the map above, or pick From &amp; To below.
          </p>
        </section>

        {recentTrips.length > 0 && (
          <section aria-label="Recent trips">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-marta-ink/50 mb-1.5">
              Recent
            </div>
            <div className="flex flex-wrap gap-2">
              {recentTrips.map((t, i) => (
                <button
                  key={`${t.from}-${t.to}-${t.accessibility}-${i}`}
                  type="button"
                  onClick={() => loadRecent(t)}
                  className="rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs font-medium text-marta-ink shadow-sm hover:bg-marta-bg flex items-center gap-1.5"
                >
                  <span>{STATION_BY_ID[t.from]?.name ?? t.from}</span>
                  <span className="text-marta-ink/40">→</span>
                  <span>{STATION_BY_ID[t.to]?.name ?? t.to}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        <form onSubmit={submit} className="space-y-4">
          <div className="relative space-y-4">
            <StationSelect
              id="from"
              label="From"
              value={from}
              onChange={setFrom}
              exclude={to}
              placeholder="Choose starting station"
            />
            <StationSelect
              id="to"
              label="To"
              value={to}
              onChange={setTo}
              exclude={from}
              placeholder="Choose destination"
            />
            <button
              type="button"
              onClick={swap}
              aria-label="Swap From and To"
              disabled={!from || !to}
              className="absolute right-3 top-1/2 -translate-y-1/2 z-10 h-9 w-9 rounded-full bg-white border border-black/10 shadow-md flex items-center justify-center text-marta-ink hover:bg-marta-bg disabled:opacity-40 active:scale-95 transition"
            >
              <SwapIcon className="h-3.5 w-3.5" />
            </button>
          </div>
          <AccessibilityToggle value={accessible} onChange={setAccessible} />

          {error && (
            <div
              role="alert"
              className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            className="w-full rounded-xl bg-marta-ink text-white font-semibold py-4 text-base shadow-sm hover:bg-black transition-colors focus:outline-none focus:ring-2 focus:ring-marta-blue"
          >
            Find Accessible Route
          </button>
        </form>

        <section>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-marta-ink/60 mb-2">
            Active advisories
          </h2>
          <ul className="space-y-2">
            {issues.length === 0 && (
              <li className="rounded-xl bg-white border border-black/10 shadow-sm px-3 py-3 text-sm text-marta-ink/70 text-center">
                All monitored elevators operational.
              </li>
            )}
            {issues.map((a) => (
              <AdvisoryCard key={a.stationId} advisory={a} />
            ))}
          </ul>
        </section>

        <p className="text-[11px] text-marta-ink/40 mt-8 leading-relaxed">
          Live data attempts to pull from MARTA&rsquo;s public GTFS-RT alerts
          feed; curated advisories fill the gap for elevator-specific outages
          that MARTA doesn&rsquo;t publish through their public API.
          AccessMARTA is an accessibility concept — not affiliated with the
          Metropolitan Atlanta Rapid Transit Authority.
        </p>
      </div>

      {mapExpanded && (
        <ExpandedMapOverlay
          advisoriesMap={advisoriesMap}
          onClose={() => setMapExpanded(false)}
          onSelectStation={(field, id) => {
            handleMapPick(field, id);
            setMapExpanded(false);
          }}
        />
      )}

      <AboutPanel
        onLoadDemo={() => {
          setFrom("lindbergh-center");
          setTo("georgia-state");
          setAccessible(true);
          document
            .getElementById("trip-form")
            ?.scrollIntoView({ behavior: "smooth", block: "start" });
        }}
      />

      <CopilotBubble />
    </div>
  );
}

function ExpandIcon({ className }) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M4 8V4h4M16 8V4h-4M4 12v4h4M16 12v4h-4" />
    </svg>
  );
}

function SwapIcon({ className }) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M6 4v12M6 4l-3 3M6 4l3 3M14 16V4M14 16l-3-3M14 16l3-3" />
    </svg>
  );
}

function SourceBadge({ source, updatedAt, loading }) {
  if (loading) {
    return (
      <span className="text-[10px] font-semibold uppercase tracking-wider text-marta-ink/40">
        Loading…
      </span>
    );
  }
  const dotColor = {
    live: "bg-emerald-500",
    mixed: "bg-amber-400",
    fallback: "bg-marta-ink/30",
  }[source] ?? "bg-marta-ink/30";
  const label = {
    live: "Live",
    mixed: "Live + curated",
    fallback: "Curated data",
  }[source] ?? "Curated data";
  const rel = relativeTime(updatedAt);
  return (
    <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-marta-ink/60">
      <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} aria-hidden />
      {label}
      {rel && <span className="text-marta-ink/40 normal-case font-normal">· {rel}</span>}
    </span>
  );
}

function relativeTime(iso) {
  if (!iso) return null;
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return null;
  const s = Math.max(1, Math.round((Date.now() - then) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  return `${h}h ago`;
}

function AdvisoryCard({ advisory }) {
  const isOutage = advisory.status === "outage";
  const stationName =
    STATION_BY_ID[advisory.stationId]?.name ??
    advisory.stationId
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
  return (
    <li className="rounded-xl bg-white border border-black/10 shadow-sm px-3 py-2.5 flex items-start gap-3">
      <span
        className={`mt-1 h-2.5 w-2.5 rounded-full ${
          isOutage ? "bg-red-500" : "bg-amber-400"
        }`}
        aria-hidden
      />
      <div className="flex-1">
        <div className="text-sm font-semibold text-marta-ink">
          {stationName}
          <span
            className={`ml-2 text-[10px] font-semibold uppercase tracking-wider ${
              isOutage ? "text-red-600" : "text-amber-700"
            }`}
          >
            {isOutage ? "Outage" : "Partial"}
          </span>
        </div>
        <div className="text-xs text-marta-ink/70">{advisory.equipment}</div>
      </div>
    </li>
  );
}
