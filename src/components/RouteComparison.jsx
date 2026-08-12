import { STATION_BY_ID, LINE_COLORS } from "../data/stations.js";

/**
 * Shows one or two route cards side-by-side (or stacked on mobile).
 * When both routes exist, standard is greyed out and marked blocked; accessible
 * is highlighted as recommended with a +N min badge.
 */
export default function RouteComparison({
  standardRoute,
  accessibleRoute,
  differenceMinutes,
  blockedStations,
}) {
  if (!standardRoute) return null;

  const hasComparison = !!accessibleRoute;
  const blockedNames = blockedStations
    .map((id) => STATION_BY_ID[id]?.name ?? id)
    .join(", ");

  return (
    <section className="space-y-3">
      {hasComparison ? (
        <div className="grid gap-3 md:grid-cols-2">
          <RouteCard
            title="Standard"
            route={standardRoute}
            state="blocked"
            note={`Passes through ${blockedNames}`}
          />
          <RouteCard
            title="Accessible"
            route={accessibleRoute}
            state="recommended"
            note={
              differenceMinutes > 0
                ? `+${differenceMinutes} min · avoids ${blockedNames}`
                : "All elevators operational"
            }
          />
        </div>
      ) : (
        <RouteCard
          title="Your route"
          route={standardRoute}
          state={blockedStations.length ? "blocked" : "ok"}
          note={
            blockedStations.length
              ? `Passes through ${blockedNames} (elevator outage)`
              : "All elevators operational"
          }
        />
      )}
    </section>
  );
}

function RouteCard({ title, route, state, note }) {
  const styles = {
    recommended:
      "bg-emerald-50 border-emerald-300 ring-2 ring-emerald-500/40",
    blocked: "bg-white border-black/10 opacity-90",
    ok: "bg-white border-black/10",
  }[state];

  const badge = {
    recommended: (
      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-200 rounded-full px-2 py-0.5">
        Recommended
      </span>
    ),
    blocked: (
      <span className="text-[10px] font-bold uppercase tracking-wider text-red-800 bg-red-200 rounded-full px-2 py-0.5">
        Not Accessible
      </span>
    ),
    ok: null,
  }[state];

  return (
    <article
      className={`rounded-2xl border shadow-sm p-4 ${styles} relative overflow-hidden`}
    >
      <header className="flex items-center justify-between mb-2">
        <div className="text-xs font-semibold uppercase tracking-wider text-marta-ink/60">
          {title}
        </div>
        {badge}
      </header>
      <div className="flex items-baseline gap-2">
        <div
          className={`text-3xl font-bold tracking-tight ${
            state === "blocked" ? "line-through text-marta-ink/50" : "text-marta-ink"
          }`}
        >
          {route.minutes} min
        </div>
      </div>
      <PathPreview route={route} state={state} />
      <p
        className={`mt-2 text-xs ${
          state === "blocked"
            ? "text-red-700"
            : state === "recommended"
              ? "text-emerald-800"
              : "text-marta-ink/70"
        }`}
      >
        {state === "blocked" && (
          <span aria-hidden className="mr-1">
            ❌
          </span>
        )}
        {state === "recommended" && (
          <span aria-hidden className="mr-1">
            ✓
          </span>
        )}
        {note}
      </p>
    </article>
  );
}

function PathPreview({ route, state }) {
  const linesUsed = uniqueLines(route.legs);
  const first = route.path[0];
  const last = route.path[route.path.length - 1];
  const via = route.path.slice(1, -1).filter((_, i, arr) => {
    // show up to 2 intermediate transfer/notable stations
    return i === 0 || i === arr.length - 1;
  });
  return (
    <div className="mt-1 text-sm">
      <div className="text-marta-ink font-medium">
        {STATION_BY_ID[first]?.name}
        <span className="text-marta-ink/40 mx-1.5">→</span>
        {via.length > 0 && (
          <>
            <span className="text-marta-ink/80">
              {via.map((id) => STATION_BY_ID[id]?.name).join(" → ")}
            </span>
            <span className="text-marta-ink/40 mx-1.5">→</span>
          </>
        )}
        {STATION_BY_ID[last]?.name}
      </div>
      <div className="mt-1 flex items-center gap-1.5 flex-wrap">
        {linesUsed.map((line) => (
          <LinePill key={line} line={line} />
        ))}
      </div>
    </div>
  );
}

function LinePill({ line }) {
  const color = LINE_COLORS[line];
  if (!color) {
    return (
      <span className="text-[10px] font-semibold uppercase tracking-wider text-marta-ink bg-marta-ink/10 px-2 py-0.5 rounded">
        {line}
      </span>
    );
  }
  return (
    <span
      className="text-[10px] font-semibold uppercase tracking-wider text-white px-2 py-0.5 rounded"
      style={{ backgroundColor: color }}
    >
      {line}
    </span>
  );
}

function uniqueLines(legs) {
  const seen = new Set();
  const out = [];
  for (const l of legs) {
    if (!seen.has(l.line)) {
      seen.add(l.line);
      out.push(l.line);
    }
  }
  return out;
}
