import { STATION_BY_ID } from "../data/stations.js";
import { buildGraph, TRANSFER_MINUTES } from "../data/graph.js";
import { ADVISORY_BY_STATION as FALLBACK_ADVISORY_MAP } from "../data/advisories.js";

const GRAPH = buildGraph();

/**
 * Modified Dijkstra that also tracks which line each edge was on, so we can
 * add TRANSFER_MINUTES when the traveller switches lines.
 *
 * Blocked stations are excluded from the graph (except origin/destination —
 * you're already at those, so we let you start/end there even under an advisory).
 */
function dijkstra(fromId, toId, blocked) {
  if (fromId === toId) {
    return { path: [fromId], legs: [], minutes: 0 };
  }

  // State per node: best minutes to reach it, on which incoming line.
  // Because arriving via a different line can be better if it saves a future
  // transfer, we key state by (node, line). This keeps the graph tiny enough
  // that a plain priority-less Dijkstra with array scans is fast.
  const stateKey = (node, line) => `${node}|${line ?? "-"}`;
  const best = new Map(); // stateKey -> { minutes, prev, prevLine }
  const startKey = stateKey(fromId, null);
  best.set(startKey, { minutes: 0, prev: null, prevLine: null });

  const queue = [{ key: startKey, node: fromId, line: null, minutes: 0 }];

  while (queue.length > 0) {
    // Extract min by minutes.
    let minIdx = 0;
    for (let i = 1; i < queue.length; i++) {
      if (queue[i].minutes < queue[minIdx].minutes) minIdx = i;
    }
    const cur = queue.splice(minIdx, 1)[0];
    if (cur.minutes > (best.get(cur.key)?.minutes ?? Infinity)) continue;

    const neighbors = GRAPH.get(cur.node) || [];
    for (const edge of neighbors) {
      if (blocked.has(edge.to) && edge.to !== toId) continue;
      const transferCost =
        cur.line && cur.line !== edge.line ? TRANSFER_MINUTES : 0;
      const nextMinutes = cur.minutes + edge.minutes + transferCost;
      const nextKey = stateKey(edge.to, edge.line);
      const prevBest = best.get(nextKey)?.minutes ?? Infinity;
      if (nextMinutes < prevBest) {
        best.set(nextKey, {
          minutes: nextMinutes,
          prev: cur.key,
          prevLine: cur.line,
          node: edge.to,
          line: edge.line,
          fromNode: cur.node,
        });
        queue.push({
          key: nextKey,
          node: edge.to,
          line: edge.line,
          minutes: nextMinutes,
        });
      }
    }
  }

  // Find best terminal state (any line arriving at toId).
  let terminalKey = null;
  let terminalMinutes = Infinity;
  for (const [key, val] of best.entries()) {
    if (val.node === toId && val.minutes < terminalMinutes) {
      terminalKey = key;
      terminalMinutes = val.minutes;
    }
  }
  if (!terminalKey) return null;

  // Reconstruct path + legs.
  const legs = [];
  let cur = best.get(terminalKey);
  while (cur && cur.prev) {
    legs.unshift({
      from: cur.fromNode,
      to: cur.node,
      line: cur.line,
    });
    cur = best.get(cur.prev);
  }

  const path = [fromId, ...legs.map((l) => l.to)];
  return { path, legs, minutes: terminalMinutes };
}

/**
 * Compute the standard route (fastest, ignoring advisories) and — if
 * accessibilityMode is on — a route that avoids fully-blocked stations.
 *
 * Returns:
 *   { standardRoute, accessibleRoute, differenceMinutes, blockedStations }
 * `accessibleRoute` is null if not requested or identical to standardRoute.
 * `blockedStations` lists outage-stations the STANDARD route passes through.
 */
export function findRoutes(
  fromId,
  toId,
  { accessibilityMode = true } = {},
  advisoriesMap = FALLBACK_ADVISORY_MAP
) {
  if (!STATION_BY_ID[fromId]) throw new Error(`Unknown origin: ${fromId}`);
  if (!STATION_BY_ID[toId]) throw new Error(`Unknown destination: ${toId}`);
  if (fromId === toId) {
    return {
      standardRoute: null,
      accessibleRoute: null,
      differenceMinutes: 0,
      blockedStations: [],
      sameStation: true,
    };
  }

  const standard = dijkstra(fromId, toId, new Set());
  if (!standard) {
    return {
      standardRoute: null,
      accessibleRoute: null,
      differenceMinutes: 0,
      blockedStations: [],
      unreachable: true,
    };
  }

  const outages = new Set(
    Object.values(advisoriesMap)
      .filter((a) => a.status === "outage")
      .map((a) => a.stationId)
  );
  const blockedOnStandard = standard.path.filter(
    (id) => outages.has(id) && id !== fromId && id !== toId
  );

  if (!accessibilityMode) {
    return {
      standardRoute: annotate(standard, advisoriesMap),
      accessibleRoute: null,
      differenceMinutes: 0,
      blockedStations: blockedOnStandard,
    };
  }

  if (blockedOnStandard.length === 0) {
    return {
      standardRoute: annotate(standard, advisoriesMap),
      accessibleRoute: null,
      differenceMinutes: 0,
      blockedStations: [],
    };
  }

  const blocked = new Set(outages);
  blocked.delete(fromId);
  blocked.delete(toId);
  const accessible = dijkstra(fromId, toId, blocked);

  return {
    standardRoute: annotate(standard, advisoriesMap),
    accessibleRoute: accessible ? annotate(accessible, advisoriesMap) : null,
    differenceMinutes: accessible ? accessible.minutes - standard.minutes : 0,
    blockedStations: blockedOnStandard,
  };
}

function annotate(route, advisoriesMap) {
  return {
    ...route,
    stations: route.path.map((id) => ({
      id,
      name: STATION_BY_ID[id]?.name ?? id,
      advisory: advisoriesMap[id] ?? null,
    })),
  };
}
