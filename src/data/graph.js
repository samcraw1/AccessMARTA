import { LINE_SEQUENCES } from "./stations.js";

// Time model — deliberately simple so it's explainable to judges.
export const MINUTES_PER_STOP = 2;
export const TRANSFER_MINUTES = 4;

// Surface / connector edges outside the rail line sequences.
// The Civic Center ↔ Georgia State connector powers the accessible alternative
// when Five Points is closed. Modeled as a surface transfer with realistic cost.
// Demo simplification: in reality, an accessible alternative from Civic Center
// to Georgia State would combine short walking, MARTA Mobility paratransit,
// or the Atlanta Streetcar (which passes both areas). We model it as a single
// "Accessible Shuttle" edge for the demo. Real production would need per-entrance
// path data and paratransit scheduling.
const CONNECTOR_EDGES = [
  {
    from: "civic-center",
    to: "georgia-state",
    line: "Shuttle",
    minutes: 12,
    label: "Accessible Shuttle (demo)",
  },
];

/**
 * Build an adjacency list keyed by stationId.
 * Each entry: { to, line, minutes }
 *
 * Multiple edges between the same pair are allowed (e.g., a pair served by
 * both Red and Gold lines will produce two edges — Dijkstra picks the cheapest).
 */
export function buildGraph() {
  const graph = new Map();
  const addEdge = (from, to, line, minutes) => {
    if (!graph.has(from)) graph.set(from, []);
    graph.get(from).push({ to, line, minutes });
  };

  for (const [line, seq] of Object.entries(LINE_SEQUENCES)) {
    for (let i = 0; i < seq.length - 1; i++) {
      const a = seq[i];
      const b = seq[i + 1];
      addEdge(a, b, line, MINUTES_PER_STOP);
      addEdge(b, a, line, MINUTES_PER_STOP);
    }
  }

  for (const edge of CONNECTOR_EDGES) {
    addEdge(edge.from, edge.to, edge.line, edge.minutes);
    addEdge(edge.to, edge.from, edge.line, edge.minutes);
  }

  return graph;
}
