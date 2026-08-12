// Verifies the demo scenario: Lindbergh → Georgia State
// Expected: standard 18 min via Five Points (blocked), accessible 24 min via Civic Center.
import { findRoutes } from "../src/lib/routing.js";

const result = findRoutes("lindbergh-center", "georgia-state", {
  accessibilityMode: true,
});

console.log("=== Standard Route ===");
console.log("Minutes:", result.standardRoute.minutes);
console.log("Path:", result.standardRoute.path.join(" → "));
console.log(
  "Legs:",
  result.standardRoute.legs.map((l) => `${l.from}→${l.to}(${l.line})`).join(", ")
);
console.log("Blocked by:", result.blockedStations);
console.log();
console.log("=== Accessible Route ===");
if (result.accessibleRoute) {
  console.log("Minutes:", result.accessibleRoute.minutes);
  console.log("Path:", result.accessibleRoute.path.join(" → "));
  console.log(
    "Legs:",
    result.accessibleRoute.legs
      .map((l) => `${l.from}→${l.to}(${l.line})`)
      .join(", ")
  );
  console.log("Difference (min):", result.differenceMinutes);
} else {
  console.log("(none)");
}

console.log();
console.log("=== Sanity: North Springs → Sandy Springs (no outage impact) ===");
const r2 = findRoutes("north-springs", "sandy-springs", {
  accessibilityMode: true,
});
console.log("Standard:", r2.standardRoute.minutes, "min");
console.log("Accessible (should be null):", r2.accessibleRoute);
