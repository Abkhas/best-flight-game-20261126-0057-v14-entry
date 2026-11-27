// config.js — ALPINE LIFELINE v14: mission constants, world layout, scoring.
// Mountain air ambulance + supply. One sortie, five verbs: climb, drop, load,
// land, deliver. Two second kinds of flying: the thin-air climb and the
// mountain-strip landing. All numbers below are the flown record's targets;
// flight.js flies them and record.js proves them.
export const M_TO_FT = 3.28084;
export const FT_TO_M = 0.3048;
export const KT_TO_MS = 0.514444;

// --- World layout (metres, y up, -z = north toward the peaks) ---
export const WORLD = {
  size: 34000,            // terrain plane, centred near the valley field
  centerZ: -4000,
  valleyFloorY: 0,
  snowlineM: 1850,        // snow starts here (jittered by noise)
  peakCeilingM: 2950,     // highest summits, ~9,700 ft
  // Valley field (takeoff) and valley hospital (delivery).
  field: { x: 0, z: 2400, hdg: 336 },
  hospital: { x: 2600, z: 5200, stripHdg: 156 },
  // The clinic ridge + its short mountain strip.
  clinic: { x: 900, z: -9800, y: 720, stripHdg: 336, stripLen: 420, stripW: 18 },
  // Snow front wall on the far northern horizon.
  frontZ: -17500,
  windHdg: 295,
  windKt: 26,
};

// --- Mission targets (the flown record must hit these) ---
export const MISSION = {
  climbTargetFt: 9500,
  climbCeilingFpm: 420,   // thin-air ceiling: power 78% at altitude
  climbPowerPct: 78,
  dropHeightFt: 2753,     // medicine away, accuracy 400 m
  dropAccuracyM: 400,
  landingGrade: 'A 92',
  landingFpm: -146,
  landingZoneM: 43,
  landingCrabDeg: 4,
  landingFlareFt: 6,
  landingRollOutM: 226,
  hospitalGrade: 'A 92',
  hospitalFpm: -146,
  hospitalZoneM: 119,
  coverT: 335,            // cover moment: on final ~280 m from the clinic
  // threshold, ~62 m above the strip — the strip + clinic read as the
  // target ahead (criterion 1's runway-ahead), not hidden under the plane.
  cockpitT: 340,
  // Score: 1000 base + 300 climb + 400 drop + 300 patient + 500 clinic
  // landing + 300 delivery + 92 grade bonus.
  scoreBase: 1000,
  scoreClimb: 300,
  scoreDrop: 400,
  scorePatient: 300,
  scoreLanding: 500,
  scoreDelivery: 300,
  scoreGradeBonus: 92,
  totalScore: 2892,
};

// --- Decision / deadline / damage (shown on the cover HUD) ---
export const DECISION = {
  title: 'DECISION — LAND CLINIC OR DIVERT',
  opt1: '1 LAND CLINIC (+$480)',
  opt2: '2 DIVERT VALLEY (+$220)',
  autoS: 5,
  deadlineLabel: 'SNOW FRONT IN 04:30',
  damageCargo: 'CARGO SHIFT — LOAD 62% AFT · NOSE LIGHT',
  damageEngine: 'ENGINE 78% · POWER -18% AT ALTITUDE',
  radioName: 'DR. ANNA',
  radioLine: 'Medicine is down — land here or divert, your call.',
  banner: 'MEDICINE DOWN — CLINIC SUPPLIED · ON FINAL — CLINIC STRIP',
  glide: 'ON GLIDEPATH 3.0° · FLARE AT 6 FT · ON RAILS x8',
  thinAir: 'THIN AIR — CLIMB 420 FPM · POWER 78%',
};

// --- Goals checklist (5 verbs) ---
export const GOALS = [
  { label: 'Climb to 9,500 FT', done: true },
  { label: 'Drop medicine 1/1', done: true },
  { label: 'Patient aboard', done: false },
  { label: 'Land clinic strip', done: false, active: true },
  { label: 'Deliver to valley hospital', done: false },
];

// Fuel keyframes (percent at time t, linear between) — the cover moment
// t=305 s sits at 28.7%, inside the 24–32% check band; 0% at delivery.
export const FUEL_KEYS = [
  [0, 100], [182.6, 58], [287.7, 31], [305, 28.7],
  [392.7, 23], [415.7, 21], [720.1, 8], [928.1, 0],
];

export function fuelAt(t) {
  const k = FUEL_KEYS;
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) {
    if (t <= k[i][0]) {
      const [t0, f0] = k[i - 1];
      const [t1, f1] = k[i];
      return f0 + ((f1 - f0) * (t - t0)) / (t1 - t0);
    }
  }
  return 0;
}

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function smoothstep(t) { return t * t * (3 - 2 * t); }
export function deg2rad(d) { return (d * Math.PI) / 180; }
export function rad2deg(r) { return (r * 180) / Math.PI; }
// Shortest-arc heading lerp (degrees, 0..360).
export function lerpAngle(a, b, t) {
  let d = ((b - a + 540) % 360) - 180;
  return (a + d * t + 360) % 360;
}
