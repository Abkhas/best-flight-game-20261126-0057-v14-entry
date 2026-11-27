// shots.js — ALPINE LIFELINE v14: shot modes + camera director.
// Written fresh. Each ?shot= mode is a flown moment, not a posed diorama:
// the autopilot's state at that time drives the plane, the camera and the
// HUD numbers. The cover camera is a close 3/4 rear chase so the plane is
// BIG and CENTERED (>=1/2 frame) — the v13 failure was a small red block
// half out of frame.
import * as THREE from 'three';
import { MISSION } from './config.js';
import { deg2rad } from './config.js';

export const SHOTS = {
  '01-cover': { t: MISSION.coverT, cam: 'chase', hud: true },
  '02-cockpit': { t: MISSION.cockpitT, cam: 'cockpit', hud: true },
  '03-board': { t: MISSION.coverT, cam: 'scenic', hud: false, screen: 'board' },
  '04-title': { t: MISSION.coverT, cam: 'scenic', hud: false, screen: 'title' },
};

const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

function frameVectors(hdgDeg) {
  const h = deg2rad(hdgDeg);
  _fwd.set(Math.sin(h), 0, -Math.cos(h));
  _right.set(Math.cos(h), 0, Math.sin(h));
  return { fwd: _fwd, right: _right, up: _up };
}

// Chase: close 3/4 rear view. Plane fills ~1/2 the frame, centred, with
// the nose visible to the side (not a flat astern view) and the strip
// readable past it.
export function chaseCamera(camera, st) {
  const { fwd, right, up } = frameVectors(st.hdg);
  const pos = new THREE.Vector3(st.x, st.y, st.z)
    .addScaledVector(fwd, -19)
    .addScaledVector(right, 7)
    .addScaledVector(up, 4.5);
  camera.position.copy(pos);
  const look = new THREE.Vector3(st.x, st.y, st.z)
    .addScaledVector(fwd, 28)
    .addScaledVector(up, -3);
  camera.lookAt(look);
}

// Cockpit: pilot's seat, high enough to look OVER the nose cowling (the
// nose is a thin strip at the bottom, not a blob). The 3D dashboard is
// hidden — the DOM gauge row is the panel; a 3D panel this close only reads
// as a dark blob at the frame edge.
export function cockpitCamera(camera, st) {
  const { fwd, right, up } = frameVectors(st.hdg);
  const pos = new THREE.Vector3(st.x, st.y, st.z)
    .addScaledVector(fwd, 1.8)
    .addScaledVector(right, -0.35)
    .addScaledVector(up, 1.55);
  camera.position.copy(pos);
  const look = new THREE.Vector3(st.x, st.y, st.z)
    .addScaledVector(fwd, 120)
    .addScaledVector(up, -6);
  camera.lookAt(look);
}

// Scenic: high 3/4 view over the valley — clinic ridge + snow peaks, the
// front wall behind the peaks, not a shelf across the sky.
export function scenicCamera(camera, st, t) {
  camera.position.set(6000, 3000, 8000);
  camera.lookAt(-1000, 1500, -10000);
}
