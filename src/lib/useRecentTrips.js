import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "accessmarta.recent-trips";
const MAX = 3;

function readTrips() {
  if (typeof localStorage === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Recent trip = `{from, to, accessibility, savedAt}`. Deduplicates on
 * (from,to,accessibility) so re-planning the same trip bumps it to the top
 * instead of piling up.
 */
export function useRecentTrips() {
  const [trips, setTrips] = useState(readTrips);

  useEffect(() => {
    const refresh = () => setTrips(readTrips());
    window.addEventListener("storage", refresh);
    window.addEventListener("accessmarta:recent-trips-changed", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("accessmarta:recent-trips-changed", refresh);
    };
  }, []);

  const rememberTrip = useCallback((trip) => {
    if (!trip?.from || !trip?.to) return;
    const existing = readTrips().filter(
      (t) =>
        !(
          t.from === trip.from &&
          t.to === trip.to &&
          t.accessibility === trip.accessibility
        )
    );
    const next = [
      { ...trip, savedAt: new Date().toISOString() },
      ...existing,
    ].slice(0, MAX);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event("accessmarta:recent-trips-changed"));
  }, []);

  return { trips, rememberTrip };
}
