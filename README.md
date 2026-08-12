# AccessMARTA

**Accessible routes. Reliable rides.**

A mobile-first web app that helps MARTA riders find routes that avoid stations
with known elevator outages.

## The demo

Pick **Lindbergh Center → Georgia State** with Accessibility Mode ON.

- **Standard route: 18 min** — Lindbergh → Five Points → Georgia State
  Blocked by an elevator outage at Five Points.
- **Accessible route: 24 min** — Lindbergh → Civic Center → Georgia State
  Avoids Five Points. +6 min.

AccessMARTA shows both side-by-side so a rider can see the trade-off and
choose accordingly.

## Stack

- React + Vite (JS)
- Tailwind CSS
- Leaflet + OpenStreetMap (via react-leaflet)
- react-router-dom
- Deployed on Vercel

No backend. All station and advisory data is hardcoded so the demo works
offline and never depends on live scraping.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

## Build

```bash
npm run build
npm run preview
```

## Verify the demo scenario

```bash
node scripts/verify-demo.mjs
```

Prints the standard and accessible route paths for Lindbergh → Georgia State.

## Data notes

- **Stations** (`src/data/stations.js`): ~38 MARTA rail stations, four lines.
- **Advisories** (`src/data/advisories.js`): elevator outages and partial
  issues. Five Points has an outage that powers the demo scenario.
- **Graph** (`src/data/graph.js`): built from `LINE_SEQUENCES` plus a single
  Civic Center ↔ Georgia State surface transfer that models an accessible
  connector when the Five Points transfer is blocked.
- **Routing** (`src/lib/routing.js`): modified Dijkstra with a per-transfer
  penalty. In accessibility mode, `outage`-status stations are removed from
  the graph (except origin/destination).

AccessMARTA is a hackathon concept — it is not affiliated with the
Metropolitan Atlanta Rapid Transit Authority.
