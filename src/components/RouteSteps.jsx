import { STATION_BY_ID, LINE_COLORS, LINE_LABELS } from "../data/stations.js";
import { useAdvisories } from "../context/AdvisoriesContext.jsx";

/**
 * Vertical timeline of route steps. For each station, shows elevator status;
 * for each transition, shows the line color and any transfer.
 */
export default function RouteSteps({ route }) {
  const { advisoriesMap } = useAdvisories();
  if (!route) return null;
  const segments = buildSegments(route);
  return (
    <ol className="relative pl-6">
      {segments.map((seg, i) => (
        <Segment
          key={i}
          segment={seg}
          advisoriesMap={advisoriesMap}
          isFirst={i === 0}
          isLast={i === segments.length - 1}
        />
      ))}
    </ol>
  );
}

function Segment({ segment, advisoriesMap, isFirst, isLast }) {
  if (segment.type === "station") {
    const advisory = advisoriesMap[segment.stationId];
    const status = advisory?.status ?? "operational";
    const statusColor = {
      operational: "bg-emerald-500",
      partial: "bg-amber-400",
      outage: "bg-red-500",
    }[status];
    const label = STATION_BY_ID[segment.stationId]?.name ?? segment.stationId;
    return (
      <li className="relative pb-3">
        <span
          className={`absolute -left-[22px] top-1 h-3.5 w-3.5 rounded-full ring-4 ring-white ${statusColor}`}
          aria-hidden
        />
        <div className="font-semibold text-marta-ink">
          {label}
          {isFirst && <Tag color="ink">Start</Tag>}
          {isLast && <Tag color="green">Arrive</Tag>}
        </div>
        {advisory && (
          <div
            className={`text-xs mt-0.5 ${
              status === "outage" ? "text-red-700" : "text-amber-700"
            }`}
          >
            {status === "outage" ? "❌ " : "⚠ "}
            {advisory.equipment}
          </div>
        )}
        {!advisory && (
          <div className="text-xs text-emerald-700 mt-0.5">
            ✓ Elevator operational
          </div>
        )}
      </li>
    );
  }

  // "leg" segment — line traveled between stations.
  const color = LINE_COLORS[segment.line];
  return (
    <li className="relative pb-3">
      <span
        className="absolute -left-[18px] top-1 h-full w-1 rounded"
        style={{ backgroundColor: color ?? "#94a3b8" }}
        aria-hidden
      />
      <div className="ml-1 text-sm text-marta-ink/70 flex items-center gap-2">
        <span
          className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded text-white"
          style={{ backgroundColor: color ?? "#64748b" }}
        >
          {LINE_LABELS[segment.line] ?? segment.line}
        </span>
        <span>
          {segment.stopCount} stop{segment.stopCount === 1 ? "" : "s"} · ~
          {segment.minutes} min
        </span>
      </div>
    </li>
  );
}

function Tag({ children, color }) {
  const cls = {
    ink: "bg-marta-ink text-white",
    green: "bg-emerald-500 text-white",
  }[color];
  return (
    <span
      className={`ml-2 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${cls}`}
    >
      {children}
    </span>
  );
}

// Convert legs+path into an alternating station/leg segment list, grouping
// consecutive legs on the same line into a single "leg" segment.
function buildSegments(route) {
  const segments = [];
  segments.push({ type: "station", stationId: route.path[0] });

  let i = 0;
  while (i < route.legs.length) {
    const line = route.legs[i].line;
    let j = i;
    let minutes = 0;
    while (j < route.legs.length && route.legs[j].line === line) {
      minutes += 2; // MINUTES_PER_STOP for rail; connector legs handled below
      j++;
    }
    const stopCount = j - i;
    // For the Accessible Shuttle connector, use the actual edge weight from
    // graph (approximated here since we don't re-import; 12 min per hop).
    let displayMinutes = minutes;
    if (line === "Shuttle") displayMinutes = 12 * stopCount;
    segments.push({ type: "leg", line, stopCount, minutes: displayMinutes });
    segments.push({ type: "station", stationId: route.legs[j - 1].to });
    i = j;
  }

  return segments;
}
