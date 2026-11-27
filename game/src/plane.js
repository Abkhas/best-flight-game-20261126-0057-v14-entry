// plane.js — ALPINE LIFELINE v14: the built bush plane.
// Written fresh. The v13 failure was "red block / barely-readable / half out
// of frame": this airframe is built from distinct parts — tapered fuselage,
// high wing with dihedral + red tips, struts, tail, spinning prop, big tundra
// tyres, cockpit glass, red cheatline + red-cross ambulance marks — so it
// reads as a PLANE at contact-sheet size, not a block.
import * as THREE from 'three';
import { deg2rad } from './config.js';

function lam(color, extra = {}) {
  return new THREE.MeshLambertMaterial({ color, ...extra });
}

export function buildPlane() {
  const plane = new THREE.Group();
  const white = lam(0xf4f2ec);
  const red = lam(0xc22a1e);
  const dark = lam(0x2a2f36);
  const glass = lam(0x2c4a63, { emissive: 0x0e2233 });
  const tyre = lam(0x1a1a1a);

  // Fuselage: tapered cylinder nose-to-tail + nose cap + tail cone.
  // Built facing -z (nose toward -z) so heading 0 = north.
  const fus = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.85, 7.6, 10), white);
  fus.rotation.x = Math.PI / 2;
  fus.position.set(0, 0, 0.4);
  plane.add(fus);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.85, 10, 8), white);
  nose.scale.set(1, 1, 1.25);
  nose.position.set(0, 0, -3.4);
  plane.add(nose);
  const tailCone = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.62, 2.6, 8), white);
  tailCone.rotation.x = Math.PI / 2;
  tailCone.position.set(0, 0.25, 5.2);
  plane.add(tailCone);
  // Red cheatline along both fuselage sides.
  for (const sx of [-1, 1]) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 6.4), red);
    stripe.position.set(sx * 0.82, 0.08, -0.2);
    plane.add(stripe);
  }
  // Red-cross ambulance marks on both fuselage sides.
  for (const sx of [-1, 1]) {
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.85, 0.28), red);
    c1.position.set(sx * 0.86, 0.1, 1.6);
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28, 0.85), red);
    c2.position.set(sx * 0.86, 0.1, 1.6);
    plane.add(c1, c2);
  }
  // Cockpit glass: windscreen + side windows. (Hidden in the cockpit shot
  // so the glass never blocks the pilot's own view.)
  const shield = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.62, 0.5), glass);
  shield.position.set(0, 0.62, -2.35);
  shield.rotation.x = -0.5;
  plane.add(shield);
  const glassMeshes = [shield];
  for (const sx of [-1, 1]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 1.15), glass);
    win.position.set(sx * 0.8, 0.55, -1.7);
    plane.add(win);
    glassMeshes.push(win);
  }
  plane.userData.glass = glassMeshes;

  // High wing: two halves with dihedral, white with red tips.
  for (const sx of [-1, 1]) {
    const half = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.22, 1.75), white);
    half.position.set(sx * 2.75, 1.05 + 0.18, -0.6);
    half.rotation.z = sx * -0.07;
    plane.add(half);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.24, 1.78), red);
    tip.position.set(sx * 5.35, 1.05 + 0.36, -0.6);
    tip.rotation.z = sx * -0.07;
    plane.add(tip);
    // Wing strut: fuselage belly to wing.
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.6, 6), lam(0xd8d4c8));
    strut.position.set(sx * 1.15, 0.1, -0.6);
    strut.rotation.z = sx * 0.5;
    plane.add(strut);
  }

  // Tail: horizontal stabilizer + red vertical fin.
  const stab = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.16, 1.15), white);
  stab.position.set(0, 0.55, 5.9);
  plane.add(stab);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.7, 1.5), red);
  fin.position.set(0, 1.15, 5.9);
  fin.rotation.x = 0.18;
  plane.add(fin);
  const finTip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.35, 1.0), white);
  finTip.position.set(0, 1.95, 6.15);
  finTip.rotation.x = 0.18;
  plane.add(finTip);

  // Prop: spinner + 2 blades + faint blur disc (spins with time).
  const prop = new THREE.Group();
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.9, 10), dark);
  spinner.rotation.x = -Math.PI / 2;
  spinner.position.set(0, 0, -4.35);
  prop.add(spinner);
  for (const a of [0, Math.PI]) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.6, 0.08), dark);
    blade.position.set(0, 0, -4.5);
    blade.rotation.z = a + 0.5;
    prop.add(blade);
  }
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(1.45, 24),
    new THREE.MeshBasicMaterial({ color: 0x888888, transparent: true, opacity: 0.13, side: THREE.DoubleSide }),
  );
  disc.position.set(0, 0, -4.55);
  prop.add(disc);
  plane.add(prop);
  plane.userData.prop = prop;

  // Tundra tyres: big wheels on struts + tail wheel.
  for (const sx of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.5, 6), lam(0x8a8578));
    leg.position.set(sx * 0.85, -0.85, -1.1);
    leg.rotation.z = sx * 0.25;
    plane.add(leg);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.42, 12), tyre);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(sx * 1.05, -1.45, -1.1);
    plane.add(wheel);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.46, 8), lam(0xd8d4c8));
    hub.rotation.z = Math.PI / 2;
    hub.position.set(sx * 1.05, -1.45, -1.1);
    plane.add(hub);
  }
  const tailWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.18, 8), tyre);
  tailWheel.rotation.z = Math.PI / 2;
  tailWheel.position.set(0, -0.55, 5.6);
  plane.add(tailWheel);

  // Landing light under the left wing.
  const light = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0xfff2b0 }),
  );
  light.position.set(-2.2, 0.9, -1.2);
  plane.add(light);

  // --- Cockpit dashboard (visible in the cockpit shot only) ---
  // Raised + closer to the pilot so its top edge sits in the bottom of the
  // cockpit frame (a panel that reads as instruments, not a void).
  const dash = new THREE.Group();
  const panel = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 0.7, 0.22),
    lam(0x1e242c),
  );
  panel.position.set(0, 0.0, -2.4);
  panel.rotation.x = -0.25;
  dash.add(panel);
  // Six round gauge faces with needles (canvas texture, shared).
  const faceTex = makeGaugeFace();
  const needles = [];
  for (let i = 0; i < 6; i++) {
    const gx = -0.62 + (i % 3) * 0.62;
    const gy = i < 3 ? 0.15 : -0.18;
    const face = new THREE.Mesh(
      new THREE.CircleGeometry(0.15, 20),
      new THREE.MeshBasicMaterial({ map: faceTex }),
    );
    face.position.set(gx, gy, -2.52);
    face.rotation.x = -0.25;
    dash.add(face);
    const needle = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.12, 0.01), new THREE.MeshBasicMaterial({ color: 0xd21f1f }));
    needle.position.set(gx, gy, -2.53);
    needle.rotation.x = -0.25;
    needle.rotation.z = -0.6 + i * 0.35;
    dash.add(needle);
    needles.push(needle);
  }
  // Yoke.
  const yoke = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 6, 12), dark);
  yoke.position.set(0, -0.45, -2.2);
  dash.add(yoke);
  dash.visible = false;
  plane.add(dash);
  plane.userData.dash = dash;
  plane.userData.needles = needles;

  return plane;
}

// One shared gauge-face texture: white dial, black ticks, red arc.
function makeGaugeFace() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#f2f0e8';
  x.beginPath(); x.arc(64, 64, 62, 0, Math.PI * 2); x.fill();
  x.strokeStyle = '#222'; x.lineWidth = 4;
  x.beginPath(); x.arc(64, 64, 60, 0, Math.PI * 2); x.stroke();
  x.strokeStyle = '#c22a1e'; x.lineWidth = 6;
  x.beginPath(); x.arc(64, 64, 52, -Math.PI * 0.75, -Math.PI * 0.25); x.stroke();
  x.strokeStyle = '#222'; x.lineWidth = 3;
  for (let i = 0; i <= 8; i++) {
    const a = -Math.PI * 0.75 + (i / 8) * Math.PI * 1.5;
    x.beginPath();
    x.moveTo(64 + Math.cos(a) * 44, 64 + Math.sin(a) * 44);
    x.lineTo(64 + Math.cos(a) * 54, 64 + Math.sin(a) * 54);
    x.stroke();
  }
  x.fillStyle = '#222';
  x.beginPath(); x.arc(64, 64, 6, 0, Math.PI * 2); x.fill();
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

// Pose the plane from a flight state: position (metres), heading deg,
// bank deg, pitch deg. rotation.y = -heading (nose -z, heading 0 = north).
export function posePlane(plane, st) {
  plane.position.set(st.x, st.y, st.z);
  plane.rotation.order = 'YXZ';
  plane.rotation.y = -deg2rad(st.hdg);
  plane.rotation.z = deg2rad(st.bank);
  plane.rotation.x = deg2rad(st.pitch);
  if (plane.userData.prop) plane.userData.prop.rotation.z = st.t * 22;
}
