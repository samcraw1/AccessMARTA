// Vercel serverless function — GET /api/advisories
//
// Tries to enrich our curated elevator-advisory list with any live rail
// alerts published on MARTA's public GTFS-RT alerts feed. The feed today
// only carries bus alerts, so this typically no-ops. Fallback is always
// returned so the client never sees an empty list.

import GtfsRealtimeBindings from "gtfs-realtime-bindings";
import { STATIONS } from "../src/data/stations.js";
import { ADVISORIES as FALLBACK } from "../src/data/advisories.js";

const FEED_URL =
  "https://gtfs-rt.itsmarta.com/TMGTFSRealTimeWebService/alert/alerts.pb";
const FETCH_TIMEOUT_MS = 4000;

const STATION_NAME_LOOKUP = STATIONS.map((s) => ({
  id: s.id,
  needle: s.name.toLowerCase(),
}));

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");
  try {
    const liveAdvisories = await fetchLiveAdvisories();
    const merged = mergeAdvisories(FALLBACK, liveAdvisories);
    const source =
      liveAdvisories.length > 0
        ? FALLBACK.length > 0
          ? "mixed"
          : "live"
        : "fallback";
    res.status(200).json({
      advisories: merged,
      source,
      liveCount: liveAdvisories.length,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    // Never fail — always serve the curated fallback.
    res.status(200).json({
      advisories: FALLBACK,
      source: "fallback",
      liveCount: 0,
      updatedAt: new Date().toISOString(),
      error: String(err && err.message ? err.message : err),
    });
  }
}

async function fetchLiveAdvisories() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(FEED_URL, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "AccessMARTA/1.0 (+https://accessmarta.vercel.app) hackathon-accessibility",
      },
    });
    if (!res.ok) throw new Error(`GTFS-RT HTTP ${res.status}`);
    const buf = new Uint8Array(await res.arrayBuffer());
    const feed = GtfsRealtimeBindings.transit_realtime.FeedMessage.decode(buf);
    return extractElevatorAdvisories(feed);
  } finally {
    clearTimeout(timer);
  }
}

function extractElevatorAdvisories(feed) {
  const advisories = [];
  for (const entity of feed.entity ?? []) {
    const alert = entity.alert;
    if (!alert) continue;

    const header = pickText(alert.headerText);
    const description = pickText(alert.descriptionText);
    const text = `${header} ${description}`.toLowerCase();

    const isElevator = /elevat|lift/.test(text);
    const isEscalator = /escalat/.test(text);
    if (!isElevator && !isEscalator) continue;

    const stationId = matchStation(text);
    if (!stationId) continue;

    const status = /out of service|unavailable|closed|outage/.test(text)
      ? "outage"
      : "partial";

    advisories.push({
      stationId,
      status,
      equipment: header || (isEscalator ? "Escalator" : "Elevator"),
      message: description || header || "Advisory in effect.",
    });
  }
  return advisories;
}

function pickText(translated) {
  if (!translated || !translated.translation) return "";
  const en = translated.translation.find(
    (t) => !t.language || t.language.startsWith("en")
  );
  return (en || translated.translation[0])?.text ?? "";
}

function matchStation(text) {
  for (const { id, needle } of STATION_NAME_LOOKUP) {
    if (text.includes(needle)) return id;
  }
  return null;
}

// Live entries win per station.
function mergeAdvisories(fallback, live) {
  const byId = new Map(fallback.map((a) => [a.stationId, a]));
  for (const a of live) byId.set(a.stationId, a);
  return Array.from(byId.values());
}
