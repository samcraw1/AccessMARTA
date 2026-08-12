import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import StationSelect from "../components/StationSelect.jsx";
import AccessibilityToggle from "../components/AccessibilityToggle.jsx";
import { STATION_BY_ID } from "../data/stations.js";
import { stationsWithIssues } from "../data/advisories.js";

const STORAGE_KEY = "accessmarta.accessibility";

export default function Home() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const initialFrom =
    STATION_BY_ID[params.get("from") ?? ""] ? params.get("from") : "lindbergh-center";
  const initialTo =
    STATION_BY_ID[params.get("to") ?? ""] ? params.get("to") : "georgia-state";
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const [accessible, setAccessible] = useState(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === null ? true : stored === "true";
  });
  const [error, setError] = useState("");

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, String(accessible));
  }, [accessible]);

  const issues = stationsWithIssues();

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
    const params = new URLSearchParams({
      from,
      to,
      access: accessible ? "1" : "0",
    });
    navigate(`/route?${params.toString()}`);
  }

  return (
    <div className="max-w-md mx-auto px-4 pt-6 pb-24">
      <section className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight text-marta-ink">
          Plan an accessible MARTA trip
        </h1>
        <p className="text-marta-ink/70 mt-1">
          We&rsquo;ll route around elevator outages so you never get stuck.
        </p>
      </section>

      <form onSubmit={submit} className="space-y-4">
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

      <section className="mt-8">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-marta-ink/60">
            Live elevator status
          </h2>
          <span className="text-xs text-marta-ink/50">
            {issues.length} advisory
            {issues.length === 1 ? "" : "s"}
          </span>
        </div>
        <ul className="space-y-2">
          {issues.map((a) => (
            <AdvisoryCard key={a.stationId} advisory={a} />
          ))}
        </ul>
        <Link
          to="/map"
          className="mt-3 block text-center rounded-xl border border-black/10 bg-white px-4 py-2.5 text-sm font-semibold text-marta-ink hover:bg-marta-bg"
        >
          See all stations on the map
        </Link>
      </section>

      <p className="text-[11px] text-marta-ink/40 mt-8 leading-relaxed">
        Demo data. AccessMARTA is an accessibility concept for MARTA riders —
        not affiliated with the Metropolitan Atlanta Rapid Transit Authority.
      </p>
    </div>
  );
}

function AdvisoryCard({ advisory }) {
  const isOutage = advisory.status === "outage";
  const stationName = advisory.stationId
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ")
    .replace("Gwcc", "GWCC");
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
