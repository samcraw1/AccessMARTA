import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { findRoutes } from "../lib/routing.js";
import { STATION_BY_ID } from "../data/stations.js";
import { useAdvisories } from "../context/AdvisoriesContext.jsx";
import RouteComparison from "../components/RouteComparison.jsx";
import RouteSteps from "../components/RouteSteps.jsx";
import RouteMap from "../components/RouteMap.jsx";
import ReportIssueModal from "../components/ReportIssueModal.jsx";

export default function RouteResults() {
  const [params] = useSearchParams();
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  const accessibilityMode = params.get("access") !== "0";

  const fromStation = STATION_BY_ID[from];
  const toStation = STATION_BY_ID[to];
  const { advisoriesMap } = useAdvisories();

  const result = useMemo(() => {
    if (!fromStation || !toStation) return null;
    return findRoutes(from, to, { accessibilityMode }, advisoriesMap);
  }, [from, to, accessibilityMode, fromStation, toStation, advisoriesMap]);

  if (!fromStation || !toStation) {
    return (
      <div className="max-w-md mx-auto px-4 pt-8">
        <ErrorCard message="Missing or invalid stations." />
      </div>
    );
  }

  if (result?.sameStation) {
    return (
      <div className="max-w-md mx-auto px-4 pt-8">
        <ErrorCard message="Origin and destination are the same." />
      </div>
    );
  }

  if (!result?.standardRoute) {
    return (
      <div className="max-w-md mx-auto px-4 pt-8">
        <ErrorCard message="No route found between those stations." />
      </div>
    );
  }

  const {
    standardRoute,
    accessibleRoute,
    differenceMinutes,
    blockedStations,
  } = result;
  const primaryRoute = accessibleRoute ?? standardRoute;
  const hasComparison = !!accessibleRoute;
  const usesShuttle =
    accessibleRoute?.legs?.some((l) => l.line === "Shuttle") ?? false;
  const [reportOpen, setReportOpen] = useState(false);
  const routeStationIds = primaryRoute.path;
  const defaultReportStation =
    blockedStations[0] ??
    routeStationIds.find(
      (id) => STATION_BY_ID[id] && id !== from && id !== to
    ) ??
    routeStationIds[0];

  return (
    <div className="max-w-2xl mx-auto pb-16">
      <div className="h-[42vh] min-h-[280px] max-h-[440px]">
        <RouteMap
          standardRoute={standardRoute}
          accessibleRoute={accessibleRoute}
          fromId={from}
          toId={to}
        />
      </div>

      <div className="px-4 pt-4 space-y-5">
        <section>
          <div className="text-xs font-semibold uppercase tracking-wider text-marta-ink/60">
            Trip
          </div>
          <h1 className="text-xl font-bold tracking-tight text-marta-ink">
            {fromStation.name}
            <span className="text-marta-ink/40 mx-1.5">→</span>
            {toStation.name}
          </h1>
        </section>

        {hasComparison && (
          <div className="rounded-2xl bg-marta-ink text-white p-4 shadow-sm">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-white/60">
              AccessMARTA found an alternative
            </div>
            <p className="text-sm mt-1 leading-snug">
              We added <span className="font-bold">{differenceMinutes} min</span>{" "}
              to avoid an elevator outage at{" "}
              <span className="font-bold">
                {blockedStations
                  .map((id) => STATION_BY_ID[id]?.name ?? id)
                  .join(", ")}
              </span>
              .
            </p>
          </div>
        )}

        <RouteComparison
          standardRoute={standardRoute}
          accessibleRoute={accessibleRoute}
          differenceMinutes={differenceMinutes}
          blockedStations={blockedStations}
        />

        {usesShuttle && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2.5 text-[12px] text-amber-900 leading-snug">
            <span className="font-semibold">Demo note:</span> the &ldquo;Accessible
            Shuttle&rdquo; leg is a modeled connector for this hackathon build.
            In production it would combine the Atlanta Streetcar, MARTA Mobility
            paratransit, or verified accessible walking directions between
            adjacent stations.
          </div>
        )}

        <section>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-marta-ink/60 mb-3">
            {hasComparison ? "Accessible route steps" : "Route steps"}
          </h2>
          <RouteSteps route={primaryRoute} />
        </section>

        <div className="flex flex-col sm:flex-row justify-center items-center gap-2 pt-2">
          <Link
            to="/"
            className="w-full sm:w-auto text-center rounded-xl border border-black/10 bg-white px-5 py-3 text-sm font-semibold text-marta-ink shadow-sm hover:bg-marta-bg"
          >
            Plan another trip
          </Link>
          <ShareTripButton
            fromName={fromStation.name}
            toName={toStation.name}
            hasComparison={hasComparison}
            differenceMinutes={differenceMinutes}
          />
          <button
            type="button"
            onClick={() => setReportOpen(true)}
            className="w-full sm:w-auto text-center rounded-xl border border-marta-ink/20 bg-marta-bg px-5 py-3 text-sm font-semibold text-marta-ink/80 hover:bg-white"
          >
            Report an issue
          </button>
        </div>
      </div>

      <ReportIssueModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        routeStationIds={routeStationIds}
        defaultStationId={defaultReportStation}
      />
    </div>
  );
}

function ShareTripButton({ fromName, toName, hasComparison, differenceMinutes }) {
  const [status, setStatus] = useState("idle"); // "idle" | "copied" | "shared" | "error"
  async function share() {
    const url =
      typeof window !== "undefined" ? window.location.href : "";
    const title = `AccessMARTA · ${fromName} → ${toName}`;
    const text = hasComparison
      ? `Accessible MARTA route from ${fromName} to ${toName} (+${differenceMinutes} min to avoid an elevator outage). Powered by AccessMARTA.`
      : `MARTA route from ${fromName} to ${toName}. Powered by AccessMARTA.`;
    try {
      if (navigator.share) {
        await navigator.share({ title, text, url });
        setStatus("shared");
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setStatus("copied");
      } else {
        setStatus("error");
      }
    } catch (err) {
      // User dismissed the share sheet — treat as no-op, not an error.
      if (err?.name !== "AbortError") setStatus("error");
    }
    setTimeout(() => setStatus("idle"), 2000);
  }
  const label = {
    idle: "Share route",
    shared: "Shared ✓",
    copied: "Copied ✓",
    error: "Try again",
  }[status];
  return (
    <button
      type="button"
      onClick={share}
      className="w-full sm:w-auto text-center rounded-xl border border-marta-ink/20 bg-marta-bg px-5 py-3 text-sm font-semibold text-marta-ink/80 hover:bg-white"
    >
      {label}
    </button>
  );
}

function ErrorCard({ message }) {
  return (
    <div className="rounded-2xl bg-white border border-red-200 shadow-sm p-4">
      <div className="text-red-700 font-semibold">{message}</div>
      <Link
        to="/"
        className="mt-2 inline-block text-sm text-marta-blue underline underline-offset-4"
      >
        Back to trip planner
      </Link>
    </div>
  );
}
