// MARTA rail stations — approximate coordinates. Sourced from public station data.
// Line memberships:
//   Red   — North Springs ↔ Airport (through Lindbergh, Five Points)
//   Gold  — Doraville ↔ Airport   (through Lindbergh, Five Points)
//   Blue  — Hamilton E. Holmes ↔ Indian Creek (E-W, through Five Points)
//   Green — Bankhead ↔ Edgewood/Candler Park (E-W spur, joins Blue at Ashby → Edgewood)
//
// Two paths from Lindbergh to Georgia State exist:
//   A) Red/Gold south to Five Points, transfer to Blue east one stop → Georgia State (fastest)
//   B) Red/Gold south to Civic Center, walk-off transfer (adds time) is not real —
//      but for demo purposes we model Civic Center → Peachtree Center → Five Points is
//      the same corridor. A truly accessible alternative avoids Five Points transfer by
//      going Red/Gold to Airport-bound then reversing? Simpler: model the alt as
//      Red/Gold → Civic Center → (bus link) → Georgia State represented as a longer
//      rail leg for demo purposes.
//
// To keep the graph simple and the demo believable, we model an extra "connector" edge
// Civic Center ↔ Georgia State (via short surface transfer) with a higher time cost.
// This is a demo simplification, explained transparently in the UI.

export const STATIONS = [
  // Red line (north branch, joins with Gold at Lindbergh going south)
  { id: "north-springs",     name: "North Springs",     latitude: 33.9455, longitude: -84.3569, lines: ["Red"] },
  { id: "sandy-springs",     name: "Sandy Springs",     latitude: 33.9309, longitude: -84.3517, lines: ["Red"] },
  { id: "dunwoody",          name: "Dunwoody",          latitude: 33.9214, longitude: -84.3441, lines: ["Red"] },
  { id: "medical-center",    name: "Medical Center",    latitude: 33.9096, longitude: -84.3517, lines: ["Red"] },
  { id: "buckhead",          name: "Buckhead",          latitude: 33.8474, longitude: -84.3672, lines: ["Red"] },

  // Gold line (north branch)
  { id: "doraville",         name: "Doraville",         latitude: 33.9020, longitude: -84.2820, lines: ["Gold"] },
  { id: "chamblee",          name: "Chamblee",          latitude: 33.8894, longitude: -84.3092, lines: ["Gold"] },
  { id: "brookhaven",        name: "Brookhaven",        latitude: 33.8746, longitude: -84.3391, lines: ["Gold"] },

  // Shared Red + Gold corridor (Lindbergh south to Five Points)
  { id: "lenox",             name: "Lenox",             latitude: 33.8460, longitude: -84.3568, lines: ["Red", "Gold"] },
  { id: "lindbergh-center",  name: "Lindbergh Center",  latitude: 33.8232, longitude: -84.3696, lines: ["Red", "Gold"] },
  { id: "arts-center",       name: "Arts Center",       latitude: 33.7893, longitude: -84.3870, lines: ["Red", "Gold"] },
  { id: "midtown",           name: "Midtown",           latitude: 33.7810, longitude: -84.3862, lines: ["Red", "Gold"] },
  { id: "north-avenue",      name: "North Avenue",      latitude: 33.7716, longitude: -84.3868, lines: ["Red", "Gold"] },
  { id: "civic-center",      name: "Civic Center",      latitude: 33.7642, longitude: -84.3872, lines: ["Red", "Gold"] },
  { id: "peachtree-center",  name: "Peachtree Center",  latitude: 33.7597, longitude: -84.3878, lines: ["Red", "Gold"] },
  { id: "five-points",       name: "Five Points",       latitude: 33.7539, longitude: -84.3915, lines: ["Red", "Gold", "Blue", "Green"] },

  // Red + Gold south of Five Points → Airport
  { id: "garnett",           name: "Garnett",           latitude: 33.7503, longitude: -84.3941, lines: ["Red", "Gold"] },
  { id: "west-end",          name: "West End",          latitude: 33.7370, longitude: -84.4133, lines: ["Red", "Gold"] },
  { id: "oakland-city",      name: "Oakland City",      latitude: 33.7192, longitude: -84.4181, lines: ["Red", "Gold"] },
  { id: "lakewood",          name: "Lakewood",          latitude: 33.7036, longitude: -84.4187, lines: ["Red", "Gold"] },
  { id: "east-point",        name: "East Point",        latitude: 33.6752, longitude: -84.4402, lines: ["Red", "Gold"] },
  { id: "college-park",      name: "College Park",      latitude: 33.6512, longitude: -84.4497, lines: ["Red", "Gold"] },
  { id: "airport",           name: "Airport",           latitude: 33.6402, longitude: -84.4460, lines: ["Red", "Gold"] },

  // Blue line (west of Five Points)
  { id: "hamilton-e-holmes", name: "Hamilton E. Holmes", latitude: 33.7541, longitude: -84.4694, lines: ["Blue"] },
  { id: "west-lake",         name: "West Lake",         latitude: 33.7540, longitude: -84.4453, lines: ["Blue"] },
  { id: "ashby",             name: "Ashby",             latitude: 33.7568, longitude: -84.4174, lines: ["Blue", "Green"] },
  { id: "vine-city",         name: "Vine City",         latitude: 33.7565, longitude: -84.4085, lines: ["Blue", "Green"] },
  { id: "dome-gwcc",         name: "GWCC/CNN Center",   latitude: 33.7568, longitude: -84.3961, lines: ["Blue", "Green"] },

  // Blue line (east of Five Points)
  { id: "georgia-state",     name: "Georgia State",     latitude: 33.7503, longitude: -84.3860, lines: ["Blue", "Green"] },
  { id: "king-memorial",     name: "King Memorial",     latitude: 33.7480, longitude: -84.3752, lines: ["Blue", "Green"] },
  { id: "inman-park",        name: "Inman Park/Reynoldstown", latitude: 33.7576, longitude: -84.3527, lines: ["Blue", "Green"] },
  { id: "edgewood",          name: "Edgewood/Candler Park",   latitude: 33.7614, longitude: -84.3411, lines: ["Blue", "Green"] },
  { id: "east-lake",         name: "East Lake",         latitude: 33.7654, longitude: -84.3095, lines: ["Blue"] },
  { id: "decatur",           name: "Decatur",           latitude: 33.7745, longitude: -84.2966, lines: ["Blue"] },
  { id: "avondale",          name: "Avondale",          latitude: 33.7772, longitude: -84.2825, lines: ["Blue"] },
  { id: "kensington",        name: "Kensington",        latitude: 33.7715, longitude: -84.2510, lines: ["Blue"] },
  { id: "indian-creek",      name: "Indian Creek",      latitude: 33.7691, longitude: -84.2312, lines: ["Blue"] },

  // Green line (Bankhead spur)
  { id: "bankhead",          name: "Bankhead",          latitude: 33.7671, longitude: -84.4300, lines: ["Green"] },
];

export const STATION_BY_ID = Object.fromEntries(
  STATIONS.map((s) => [s.id, s])
);

// Ordered sequences for each line (used to build the routing graph).
// Order matters: adjacent entries become graph edges.
export const LINE_SEQUENCES = {
  Red: [
    "north-springs",
    "sandy-springs",
    "dunwoody",
    "medical-center",
    "buckhead",
    "lenox",
    "lindbergh-center",
    "arts-center",
    "midtown",
    "north-avenue",
    "civic-center",
    "peachtree-center",
    "five-points",
    "garnett",
    "west-end",
    "oakland-city",
    "lakewood",
    "east-point",
    "college-park",
    "airport",
  ],
  Gold: [
    "doraville",
    "chamblee",
    "brookhaven",
    "lenox",
    "lindbergh-center",
    "arts-center",
    "midtown",
    "north-avenue",
    "civic-center",
    "peachtree-center",
    "five-points",
    "garnett",
    "west-end",
    "oakland-city",
    "lakewood",
    "east-point",
    "college-park",
    "airport",
  ],
  Blue: [
    "hamilton-e-holmes",
    "west-lake",
    "ashby",
    "vine-city",
    "dome-gwcc",
    "five-points",
    "georgia-state",
    "king-memorial",
    "inman-park",
    "edgewood",
    "east-lake",
    "decatur",
    "avondale",
    "kensington",
    "indian-creek",
  ],
  Green: [
    "bankhead",
    "ashby",
    "vine-city",
    "dome-gwcc",
    "five-points",
    "georgia-state",
    "king-memorial",
    "inman-park",
    "edgewood",
  ],
};

export const LINE_COLORS = {
  Red: "#e11d2a",
  Gold: "#c9a748",
  Blue: "#1c78c9",
  Green: "#2fa663",
  Shuttle: "#7c3aed",
};

// Human-readable line names for lines that aren't a straightforward color.
export const LINE_LABELS = {
  Shuttle: "Accessible Shuttle",
};
