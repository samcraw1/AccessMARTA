// Hardcoded MARTA elevator advisories for the hackathon demo.
// The Five Points outage is the critical one — it powers the marquee
// Lindbergh → Georgia State demo scenario.
//
// status:
//   "outage"      — Removes the station from the accessible-mode graph.
//   "partial"     — Station remains usable, but a specific elevator has an issue.
//   "operational" — No issues (default when a station has no advisory).

export const ADVISORIES = [
  {
    stationId: "five-points",
    status: "outage",
    equipment: "Platform Elevator — Blue/Green level",
    message:
      "West End entrance elevator to the Blue/Green platform is out of service. Please plan an alternate route.",
  },
  {
    stationId: "airport",
    status: "partial",
    equipment: "Elevator — Domestic Terminal entrance",
    message:
      "Domestic Terminal entrance elevator is intermittent. South entrance elevator remains operational.",
  },
  {
    stationId: "doraville",
    status: "partial",
    equipment: "Elevator — parking deck",
    message:
      "Parking deck elevator is out of service. Street-level accessible entrance remains available.",
  },
];

export const ADVISORY_BY_STATION = Object.fromEntries(
  ADVISORIES.map((a) => [a.stationId, a])
);

/** Return advisory status for a station, or "operational" if none exists. */
export function statusFor(stationId) {
  return ADVISORY_BY_STATION[stationId]?.status ?? "operational";
}

/** Stations with any advisory (outage or partial). */
export function stationsWithIssues() {
  return ADVISORIES.filter((a) => a.status !== "operational");
}

/** Stations that fully block accessible routing. */
export function outageStationIds() {
  return new Set(
    ADVISORIES.filter((a) => a.status === "outage").map((a) => a.stationId)
  );
}
