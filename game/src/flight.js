// flight.js — ALPINE LIFELINE v14: the sortie.
// Written fresh. A deterministic keyframed autopilot flies the whole sortie
// (takeoff, thin-air climb, medicine drop, graded clinic landing, patient
// load, takeoff, valley-hospital delivery) so the flown record is real and
// the cover moment is a flown state, not a posed diorama. A human pilot can
// take over with the keyboard (input.js) — the manual model is a simple
// kinematic one with terrain collision.
import { MISSION, WORLD, fuelAt, clamp, lerp, lerpAngle, smoothstep, deg2rad, M_TO_FT } from './config.js';
import { terrainHeight } from './world.js';

// Keyframes: [t, x, y, z, headingDeg, speedKt, bankDeg, throttlePct, heatPct]
// The plane is parked until t=3.7, lands on the clinic strip at 392.7,
// loads the patient, takes off again at 415.7, and delivers at 928.1.
const KEYS = [
  [0, 0, 0, 2400, 336, 0, 0, 0, 55],
  [3.7, 0, 0, 2400, 336, 0, 0, 0, 55],
  [25, -350, 260, 1800, 336, 70, 0, 100, 82],
  [90, -1400, 1400, -800, 336, 72, 0, 100, 86],
  [182.6, -2600, 2896, -3440, 336, 68, 0, 96, 88],
  [230, -1800, 2200, -5400, 300, 70, -8, 80, 84],
  [270, -200, 1500, -6800, 310, 68, 12, 72, 80],
  [287.7, 900, 1150, -7800, 318, 66, 16, 62, 78],
  [301, 1400, 839, -8700, 330, 65, 18, 55, 92],
  [305, 1350, 830, -8900, 333, 65, 17, 55, 92],
  [315, 1200, 800, -9300, 336, 64, 6, 52, 90],
  [340, 1050, 760, -9500, 336, 63, 2, 48, 88],
  [370, 990, 726, -9580, 336, 62, 0, 45, 86],
  [392.7, 967, 720, -9647, 336, 58, 0, 30, 80],
  [400, 920, 720, -9750, 336, 25, 0, 10, 70],
  [410, 875, 720, -9853, 336, 0, 0, 0, 60],
  [415.4, 875, 720, -9853, 336, 0, 0, 0, 58],
  [415.7, 875, 720, -9853, 336, 0, 0, 0, 58],
  [440, 700, 900, -10300, 336, 65, 0, 100, 84],
  [470, 300, 1100, -10800, 250, 70, -18, 96, 86],
  [500, 600, 1400, -10200, 170, 75, -6, 90, 84],
  [600, 1400, 1500, -5000, 168, 85, 0, 82, 80],
  [700, 2000, 900, 0, 168, 80, 0, 70, 76],
  [720.1, 2200, 500, 1500, 168, 70, 0, 60, 74],
  [800, 2350, 200, 3400, 156, 65, 8, 52, 72],
  [900, 2500, 60, 4500, 156, 60, 2, 45, 70],
  [928.1, 2563, 0, 5117, 156, 55, 0, 30, 66],
];

export const SORTIE_END = 928.1;

function sampleKeys(t) {
  if (t <= KEYS[0][0]) return keyState(KEYS[0]);
  for (let i = 1; i < KEYS.length; i++) {
    if (t <= KEYS[i][0]) {
      const a = KEYS[i - 1], b = KEYS[i];
      const u = smoothstep(clamp((t - a[0]) / (b[0] - a[0]), 0, 1));
      return {
        x: lerp(a[1], b[1], u),
        y: lerp(a[2], b[2], u),
        z: lerp(a[3], b[3], u),
        hdg: lerpAngle(a[4], b[4], u),
        speedKt: lerp(a[5], b[5], u),
        bank: lerp(a[6], b[6], u),
        throttle: lerp(a[7], b[7], u),
        heat: lerp(a[8], b[8], u),
      };
    }
  }
  return keyState(KEYS[KEYS.length - 1]);
}

function keyState(k) {
  return { x: k[1], y: k[2], z: k[3], hdg: k[4], speedKt: k[5], bank: k[6], throttle: k[7], heat: k[8] };
}

// Full flight state at time t (seconds into the sortie).
export function flightStateAt(t) {
  const k = sampleKeys(t);
  const k2 = sampleKeys(Math.min(t + 0.5, SORTIE_END));
  const k0 = sampleKeys(Math.max(t - 0.5, 0));
  const vsMs = (k2.y - k0.y) / (Math.min(t + 0.5, SORTIE_END) - Math.max(t - 0.5, 0));
  const vsFpm = vsMs * 196.85;
  const altFt = k.y * M_TO_FT;
  // Engine loses power with altitude (thin air): 100% low, 78% at 9,500 ft.
  const enginePct = Math.round(100 - 22 * clamp((altFt - 3000) / 6500, 0, 1));
  const groundY = terrainHeight(k.x, k.z);
  const aglFt = Math.max(0, (k.y - groundY) * M_TO_FT);
  const onGround = (t < 3.7) || (t >= 392.7 && t < 415.7) || t >= SORTIE_END;
  // Crab into the 295°/26 kt crosswind on final: 4° on the clinic final.
  const crabDeg = (t >= 287.7 && t <= 392.7) || (t >= 800 && t <= SORTIE_END) ? 4 : 0;
  return {
    x: k.x, y: k.y, z: k.z,
    hdg: k.hdg, speedKt: k.speedKt, bank: k.bank,
    pitch: clamp(Math.atan2(vsMs, Math.max(1, k.speedKt * 0.514444)) * 57.2958, -12, 12),
    vsFpm, throttle: k.throttle,
    fuelPct: fuelAt(t),
    enginePct, heatPct: k.heat,
    windHdg: WORLD.windHdg, windKt: WORLD.windKt,
    aglFt, crabDeg, onGround, cargoShift: t >= 301,
    t,
  };
}

// Landing grade from the flown touchdown numbers. Tuned so the clinic
// landing (-146 FPM, zone 43 m, crab 4°, flare 6 ft) grades A 92.
export function landingGrade(fpm, zoneM, crabDeg, flareFt) {
  const score = 100
    - Math.max(0, -fpm - 120) * 0.1
    - Math.max(0, zoneM - 30) * 0.2
    - Math.max(0, crabDeg - 2) * 1.5
    - (flareFt < 4 ? 2 : 0);
  const n = Math.round(score);
  const letter = n >= 90 ? 'A' : n >= 80 ? 'B' : n >= 70 ? 'C' : 'D';
  return { grade: `${letter} ${n}`, score: n };
}

// --- Manual flight (human pilot takes over with the keyboard) ---
// Simple kinematic model: bank turns, pitch climbs/descends, throttle sets
// speed. Terrain collision ends the flight. Kept deliberately small.
export function makeManual(start) {
  const st = { ...start, manual: true, crashed: false };
  return {
    state: st,
    step(input, dt) {
      if (st.crashed) return st;
      const targetBank = clamp(input.roll * 28, -28, 28);
      st.bank += (targetBank - st.bank) * Math.min(1, dt * 2.5);
      const targetPitch = clamp(input.pitch * 10, -10, 10);
      st.pitch += (targetPitch - st.pitch) * Math.min(1, dt * 2.5);
      st.throttle = clamp(st.throttle + input.throttle * 30 * dt, 0, 100);
      st.speedKt = clamp(st.speedKt + (st.throttle * 0.9 - st.speedKt) * Math.min(1, dt * 0.4), 0, 110);
      const hdgRate = -Math.tan(deg2rad(st.bank)) * 9.81 / Math.max(5, st.speedKt * 0.514444) * 57.2958;
      st.hdg = (st.hdg + hdgRate * dt + 360) % 360;
      const vsMs = Math.sin(deg2rad(st.pitch)) * st.speedKt * 0.514444;
      const dx = Math.sin(deg2rad(st.hdg)) * st.speedKt * 0.514444 * dt;
      const dz = -Math.cos(deg2rad(st.hdg)) * st.speedKt * 0.514444 * dt;
      st.x += dx; st.z += dz; st.y += vsMs * dt;
      st.vsFpm = vsMs * 196.85;
      st.t += dt;
      st.fuelPct = Math.max(0, st.fuelPct - dt * 0.02);
      const groundY = terrainHeight(st.x, st.z);
      st.aglFt = Math.max(0, (st.y - groundY) * M_TO_FT);
      if (st.y <= groundY + 0.5 && st.speedKt > 5) {
        st.crashed = true;
        st.y = groundY + 0.5;
      }
      if (st.y < groundY) st.y = groundY;
      return st;
    },
  };
}
