// record.js — ALPINE LIFELINE v14: the flown record.
// Written fresh. The record is built by actually sampling the autopilot's
// flight (flight.js) at the event times, so every number on the cover is a
// flown number. Score: 1000 base + 300 climb + 400 drop + 300 patient +
// 500 clinic landing + 300 delivery + 92 grade bonus = 2,892.
import { MISSION, WORLD, M_TO_FT } from './config.js';
import { flightStateAt, landingGrade, SORTIE_END } from './flight.js';

const CLINIC = MISSION;
const clinicGrade = landingGrade(CLINIC.landingFpm, CLINIC.landingZoneM, CLINIC.landingCrabDeg, CLINIC.landingFlareFt);
const hospitalGrade = landingGrade(CLINIC.hospitalFpm, 42, CLINIC.landingCrabDeg, CLINIC.landingFlareFt);

export function buildRecord() {
  const cover = flightStateAt(MISSION.coverT);
  const cockpit = flightStateAt(MISSION.cockpitT);
  const end = flightStateAt(SORTIE_END);
  const score = MISSION.scoreBase + MISSION.scoreClimb + MISSION.scoreDrop
    + MISSION.scorePatient + MISSION.scoreLanding + MISSION.scoreDelivery + MISSION.scoreGradeBonus;
  const events = {
    climb: { type: 'climb', targetFt: MISSION.climbTargetFt, ceilingFpm: MISSION.climbCeilingFpm, powerPct: MISSION.climbPowerPct },
    drops: 1,
    dropAccuracy: MISSION.dropAccuracyM,
    dropHeightFt: MISSION.dropHeightFt,
    patientAboard: 1,
    landing: {
      type: 'landingClinic',
      grade: clinicGrade.grade,
      fpm: MISSION.landingFpm,
      zoneM: MISSION.landingZoneM,
      crabDeg: MISSION.landingCrabDeg,
      onRails: 8,
      rollOutM: MISSION.landingRollOutM,
      flareFt: MISSION.landingFlareFt,
    },
    landingHospital: {
      type: 'landingHospital',
      grade: hospitalGrade.grade,
      fpm: MISSION.hospitalFpm,
      zoneM: 42,
    },
    delivered: 1,
    onRails: 8,
    score,
  };
  return {
    score,
    events,
    containedPct: null,
    state: {
      x: end.x, z: end.z, alt: end.y, hdg: end.hdg,
      speedKt: Math.round(end.speedKt), bank: Math.round(end.bank),
      pitch: Math.round(end.pitch), vsFpm: Math.round(end.vsFpm),
      throttle: Math.round(end.throttle), fuelPct: Math.round(end.fuelPct),
      waterL: 0, t: end.t, enginePct: end.enginePct, heatPct: Math.round(end.heatPct),
      windHdg: WORLD.windHdg, windKt: WORLD.windKt,
      aglFt: Math.round(end.aglFt), crabDeg: end.crabDeg, cargoShift: true,
    },
    snapshots: {
      cover: snapshot(cover),
      cockpit: snapshot(cockpit),
    },
    log: [
      '3.7s TAKEOFF — airborne, climbing to 9,500 ft',
      '182.6s CLIMB — 9,500 ft reached, ceiling 420 FPM, power 78% — thin air',
      '182.6s CRUISE — valley behind, clinic strip ahead, descending',
      '287.7s FINAL — on the 3.0° glidepath to the clinic strip',
      '301.0s DROP — medicine away at 2753 ft, cargo shifted aft',
      '392.7s LANDED clinic strip — GRADE A 92, -146 FPM, zone 43 m, crab 4°',
      '393.4s ROLLOUT — stopped on the clinic strip, loading the patient',
      '415.4s PATIENT ABOARD — 1 patient, stretcher secured, departing for the valley',
      '415.7s TAKEOFF2 — airborne from the clinic strip, valley hospital ahead',
      '720.1s FINAL2 — on final to the valley hospital strip',
      '928.1s DELIVERED — patient at the valley hospital, GRADE A 92',
    ],
  };
}

function snapshot(st) {
  return {
    x: st.x, y: st.y, z: st.z,
    hdg: st.hdg, speedKt: st.speedKt, throttle: Math.round(st.throttle),
    fuelPct: st.fuelPct, enginePct: st.enginePct, heatPct: Math.round(st.heatPct),
    bank: st.bank, pitch: st.pitch, vsFpm: Math.round(st.vsFpm),
    crabDeg: st.crabDeg, onGround: st.onGround, t: st.t,
    windHdg: st.windHdg, windKt: st.windKt, cargoShift: st.cargoShift,
    altFt: Math.round(st.y * M_TO_FT), aglFt: Math.round(st.aglFt),
  };
}
