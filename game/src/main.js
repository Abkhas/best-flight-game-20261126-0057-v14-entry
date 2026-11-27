// main.js — ALPINE LIFELINE v14: boot, render loop, cameras, game API.
// Written fresh. In a ?shot= mode the game renders one flown moment (the
// autopilot's state at that time) — that is what the screenshots are. With
// no query it plays live: the autopilot flies the sortie from takeoff, and
// any flight key hands the plane to the human pilot.
import * as THREE from 'three';
import { buildWorld } from './world.js';
import { buildPlane, posePlane } from './plane.js';
import { flightStateAt, makeManual, SORTIE_END } from './flight.js';
import { buildRecord } from './record.js';
import { buildHud, updateHud, buildBoardScreen, buildTitleScreen } from './hud.js';
import { initInput, readInput } from './input.js';
import { SHOTS, chaseCamera, cockpitCamera, scenicCamera } from './shots.js';
import { MISSION } from './config.js';

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const shot = shotName ? SHOTS[shotName] : null;

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(1280, 800);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
document.getElementById('game').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fc8ee);
const camera = new THREE.PerspectiveCamera(55, 1280 / 800, 0.5, 60000);

buildWorld(scene);
const plane = buildPlane();
scene.add(plane);

const record = buildRecord();
const hudUi = buildHud();
const boardScreen = buildBoardScreen(record);
const titleScreen = buildTitleScreen();

let simT = shot ? shot.t : 0;
let manual = null;
let frames = 0;
const clock = new THREE.Clock();

function applyShot(shotDef, st) {
  posePlane(plane, st);
  // The 3D dashboard stays hidden: the DOM gauge row is the panel, and a
  // 3D panel this close to the cockpit camera only reads as a dark blob.
  plane.userData.dash.visible = false;
  if (plane.userData.glass) {
    for (const g of plane.userData.glass) g.visible = shotDef.cam !== 'cockpit';
  }
  // In the cockpit the spinning prop reads as a black bar across the view —
  // hide it there (the chase view keeps it).
  if (plane.userData.prop) plane.userData.prop.visible = shotDef.cam !== 'cockpit';
  if (shotDef.cam === 'chase') chaseCamera(camera, st);
  else if (shotDef.cam === 'cockpit') cockpitCamera(camera, st);
  else scenicCamera(camera, st, st.t);
  hudUi.hud.style.display = shotDef.hud ? 'block' : 'none';
  boardScreen.style.display = shotDef.screen === 'board' ? 'block' : 'none';
  titleScreen.style.display = shotDef.screen === 'title' ? 'block' : 'none';
  if (shotDef.hud) updateHud(hudUi, st);
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.1);
  const renderT = clock.elapsedTime;

  let st;
  if (shot) {
    st = flightStateAt(shot.t);
    applyShot(shot, st);
  } else {
    if (!manual) {
      simT = Math.min(simT + dt, SORTIE_END);
      st = flightStateAt(simT);
      if (readInput().anyFlight) {
        manual = makeManual(st);
      }
    } else {
      st = manual.step(readInput(), dt);
    }
    posePlane(plane, st);
    plane.userData.dash.visible = false;
    chaseCamera(camera, st);
    hudUi.hud.style.display = 'block';
    boardScreen.style.display = 'none';
    titleScreen.style.display = 'none';
    updateHud(hudUi, st);
    if (st.crashed) {
      hudUi.hud.querySelector('.banner').textContent = 'CRASHED — TERRAIN IMPACT · PRESS R TO RESTART';
    }
  }
  // Prop spins with wall time so the frozen shot still reads as alive.
  if (plane.userData.prop) plane.userData.prop.rotation.z = renderT * 22;
  renderer.render(scene, camera);
  frames++;
  if (frames === 3) window.__game.ready = true;
}

initInput();
window.__game = {
  ready: false,
  getRecord: () => JSON.parse(JSON.stringify(record)),
  getState: () => flightStateAt(shot ? shot.t : simT),
};
animate();
