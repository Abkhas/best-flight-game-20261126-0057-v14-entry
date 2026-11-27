// world.js — ALPINE LIFELINE v14: the built mountain world.
// Written fresh. The v13 failure was "bare cones on a green plane": this world
// is a heightfield with ridged peaks + snowfields + rock faces, a green valley
// with a river, forests, a lit village, a clinic with a red cross, a dirt
// strip, and a snow-front WALL on the horizon — a place, not a placeholder.
import * as THREE from 'three';
import { makeNoise } from './noise.js';
import { WORLD, clamp, lerp, smoothstep, deg2rad } from './config.js';

const noise = makeNoise(1407);

// Distinct summits (elongated gaussian bumps, not identical cones).
const PEAKS = [
  { name: 'Grand Cime', x: -6200, z: -12300, h: 1650, rx: 3600, rz: 2400 },
  { name: 'Whitehorn', x: 3600, z: -13800, h: 1850, rx: 3100, rz: 2700 },
  { name: 'The Twins', x: -1500, z: -15200, h: 1400, rx: 2600, rz: 2000 },
  { name: 'Sentinel', x: 8300, z: -11200, h: 1250, rx: 2900, rz: 2100 },
  { name: 'Northwall', x: -10500, z: -14500, h: 1500, rx: 3200, rz: 2300 },
  { name: 'Farlight', x: 11500, z: -15000, h: 1600, rx: 3400, rz: 2400 },
];

// River path: meanders south through the valley (x as a function of z).
function riverX(z) {
  return -600 + 500 * Math.sin(z * 0.00012) + 300 * Math.sin(z * 0.000043 + 1.7);
}

export function terrainHeight(x, z) {
  const north = clamp((-z - 4000) / 12000, 0, 1);
  let h = north * north * 1100;
  const r = noise.ridged(x * 0.00012 + 7.3, z * 0.00012 + 2.9, 4);
  h += north * Math.pow(r, 2.1) * 1900;
  h += noise.fbm(x * 0.00035, z * 0.00035, 4) * (55 + north * 300);
  h += noise.fbm(x * 0.0016 + 3.1, z * 0.0016 + 8.4, 3) * (18 + north * 90);
  for (const p of PEAKS) {
    const dx = (x - p.x) / p.rx, dz = (z - p.z) / p.rz;
    h += p.h * Math.exp(-(dx * dx + dz * dz));
  }
  // Clinic ridge: a hard plateau at ~720 m, not a spike.
  const dc = Math.hypot(x - WORLD.clinic.x, z - WORLD.clinic.z);
  h = lerp(h, WORLD.clinic.y, smoothstep(clamp(1 - dc / 1100, 0, 1)) * 0.97);
  // Final-approach corridor: a valley gap leading to the strip, so the
  // approach flies over ~730 m ground, not a cliff face.
  const ax = 985, az = -9608; // strip threshold (south end)
  const bx = 1799, bz = -7782; // 2000 m out along the 336° centreline
  const abx = bx - ax, abz = bz - az;
  const tt = clamp(((x - ax) * abx + (z - az) * abz) / (abx * abx + abz * abz), 0, 1);
  const dcor = Math.hypot(x - (ax + abx * tt), z - (az + abz * tt));
  h = lerp(h, 730, smoothstep(clamp(1 - dcor / 350, 0, 1)) * 0.9);
  // Strip pad: the whole 420 m strip sits at ~720 m so the dirt runway is
  // level and never buried by the terrain under it.
  const sx0 = 985, sz0 = -9608; // threshold
  const sx1 = 815, sz1 = -9992; // far end
  const sbx = sx1 - sx0, sbz = sz1 - sz0;
  const st2 = clamp(((x - sx0) * sbx + (z - sz0) * sbz) / (sbx * sbx + sbz * sbz), 0, 1);
  const dstr = Math.hypot(x - (sx0 + sbx * st2), z - (sz0 + sbz * st2));
  h = lerp(h, 720, smoothstep(clamp(1 - dstr / 130, 0, 1)) * 0.96);
  // Valley floor flats: field, hospital, village.
  const df = Math.hypot(x - WORLD.field.x, z - WORLD.field.z);
  h = lerp(h, 0, smoothstep(clamp(1 - df / 2600, 0, 1)) * 0.92);
  const dh = Math.hypot(x - WORLD.hospital.x, z - WORLD.hospital.z);
  h = lerp(h, 0, smoothstep(clamp(1 - dh / 1900, 0, 1)) * 0.92);
  // River channel carve.
  const rx = riverX(z);
  const dr = Math.abs(x - rx);
  if (dr < 90 && z > -7000) {
    const carve = smoothstep(clamp(1 - dr / 90, 0, 1));
    h = lerp(h, -6, carve * 0.85);
  }
  return Math.max(h, -12);
}

function terrainColor(x, z, h, slope) {
  const n = noise.fbm(x * 0.0011 + 11, z * 0.0011 + 5, 3);
  const n2 = noise.fbm(x * 0.004 + 2, z * 0.004 + 9, 2);
  // Snowline jitters with noise so the edge is ragged, not a clean band.
  const snowline = WORLD.snowlineM + n * 220;
  const c = new THREE.Color();
  if (h > snowline) {
    // Snowfield: white with blue-grey variation + rock outcrops on steeps.
    const shade = 0.92 + n2 * 0.08;
    c.setRGB(0.94 * shade, 0.96 * shade, 1.0 * shade);
    if (slope > 0.62) c.setRGB(0.42 + n2 * 0.1, 0.4 + n2 * 0.08, 0.38);
    else if (slope > 0.45) c.lerp(new THREE.Color(0.55, 0.52, 0.5), 0.45);
  } else if (slope > 0.58) {
    // Rock face: brown-grey, varied.
    c.setRGB(0.42 + n2 * 0.12, 0.36 + n2 * 0.08, 0.3 + n2 * 0.06);
  } else if (h > 1200) {
    // High scree / alpine meadow: brown-green.
    c.setRGB(0.42 + n * 0.08, 0.48 + n * 0.08, 0.26 + n * 0.05);
  } else if (h > 500) {
    // Forested slopes: deep green, varied.
    c.setRGB(0.2 + n * 0.07, 0.42 + n * 0.1, 0.16 + n * 0.05);
  } else {
    // Valley grass: darker, patchy — dry meadow + dark forest, not one flat green.
    const g = 0.30 + n * 0.12 + n2 * 0.08;
    c.setRGB(0.22 + n2 * 0.08, g, 0.14 + n * 0.05);
    if (n2 > 0.3) c.setRGB(0.55, 0.5, 0.25); // dry meadow patch
    if (n < -0.28) c.setRGB(0.12, 0.26, 0.1); // dark forest patch
  }
  // Dirt around the clinic strip + the field.
  const dc = Math.hypot(x - WORLD.clinic.x, z - WORLD.clinic.z);
  if (dc < 320) c.lerp(new THREE.Color(0.62, 0.52, 0.36), smoothstep(clamp(1 - dc / 320, 0, 1)) * 0.7);
  const df = Math.hypot(x - WORLD.field.x, z - WORLD.field.z);
  if (df < 500) c.lerp(new THREE.Color(0.5, 0.55, 0.28), smoothstep(clamp(1 - df / 500, 0, 1)) * 0.5);
  return c;
}

function buildTerrain(scene) {
  const SIZE = WORLD.size;
  const SEG = 280;
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cx = 0, cz = WORLD.centerZ;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + cx;
    const z = pos.getZ(i) + cz;
    const h = terrainHeight(x, z);
    pos.setY(i, h);
    pos.setX(i, x);
    pos.setZ(i, z);
    // Slope from finite differences.
    const e = 60;
    const sx = (terrainHeight(x + e, z) - terrainHeight(x - e, z)) / (2 * e);
    const sz = (terrainHeight(x, z + e) - terrainHeight(x, z - e)) / (2 * e);
    const slope = Math.hypot(sx, sz);
    const c = terrainColor(x, z, h, slope);
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const mesh = new THREE.Mesh(geo, mat);
  scene.add(mesh);
  return mesh;
}

function buildRiver(scene) {
  // Flat blue ribbon following the valley, sitting in the carved channel.
  const pts = [];
  for (let z = -6500; z <= 15000; z += 250) pts.push(new THREE.Vector3(riverX(z), 0, z));
  const width = 46;
  const positions = [];
  const indices = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const p2 = pts[Math.min(i + 1, pts.length - 1)];
    const p0 = pts[Math.max(i - 1, 0)];
    const dx = p2.x - p0.x, dz = p2.z - p0.z;
    const len = Math.hypot(dx, dz) || 1;
    const nx = -dz / len, nz = dx / len;
    const y = Math.max(terrainHeight(p.x, p.z), -6) + 2.2;
    positions.push(p.x - nx * width / 2, y, p.z - nz * width / 2);
    positions.push(p.x + nx * width / 2, y, p.z + nz * width / 2);
    if (i > 0) {
      const a = (i - 1) * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({ color: 0x2f7fc9, emissive: 0x0a2a44 });
  scene.add(new THREE.Mesh(geo, mat));
}

function buildTrees(scene) {
  // Two instanced meshes: trunks + canopies, ~900 pines in the valley and
  // on the lower slopes. Varied scale + green shades so the forest reads.
  const COUNT = 950;
  const trunkGeo = new THREE.CylinderGeometry(0.5, 0.8, 5, 5);
  const canopyGeo = new THREE.ConeGeometry(3.2, 11, 6);
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5a3d24 });
  const canopyMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, COUNT);
  const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, COUNT);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const col = new THREE.Color();
  let placed = 0, guard = 0;
  while (placed < COUNT && guard++ < 20000) {
    const x = (noise.fbm(guard * 0.37, 3.3, 2) * 0.5 + 0.5) * 22000 - 11000;
    const z = -8000 + (noise.fbm(guard * 0.71, 9.1, 2) * 0.5 + 0.5) * 18000;
    const h = terrainHeight(x, z);
    if (h > 1350 || h < 2) continue;
    if (Math.hypot(x - WORLD.clinic.x, z - WORLD.clinic.z) < 500) continue;
    if (Math.hypot(x - WORLD.field.x, z - WORLD.field.z) < 700) continue;
    if (Math.abs(x - riverX(z)) < 70) continue;
    const sc = 0.7 + Math.abs(noise.noise2(guard * 1.13, 4.7)) * 1.1;
    const y = h;
    m.compose(new THREE.Vector3(x, y + 2.5 * sc, z), q, new THREE.Vector3(sc, sc, sc));
    trunks.setMatrixAt(placed, m);
    m.compose(new THREE.Vector3(x, y + (5 + 5.5) * sc, z), q, new THREE.Vector3(sc, sc, sc));
    canopies.setMatrixAt(placed, m);
    col.setHSL(0.29 + noise.noise2(guard, 8.8) * 0.03, 0.55, 0.22 + Math.abs(noise.noise2(guard * 2.2, 1.1)) * 0.14);
    canopies.setColorAt(placed, col);
    placed++;
  }
  trunks.count = placed; canopies.count = placed;
  scene.add(trunks); scene.add(canopies);
}

function buildHeroTrees(scene) {
  // A few BIG pines flanking the approach corridor, so the cover foreground
  // has scale — the forest reads at contact-sheet size, not as dots.
  const trunkGeo = new THREE.CylinderGeometry(0.7, 1.1, 7, 5);
  const canopyGeo = new THREE.ConeGeometry(4.6, 16, 6);
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5a3d24 });
  const canopyMat = new THREE.MeshLambertMaterial({ color: 0x1e4a1e, flatShading: true });
  // Corridor axis: threshold (985,-9608) -> 2000 m out (1799,-7782).
  const ax = 985, az = -9608, bx = 1799, bz = -7782;
  for (let i = 0; i < 26; i++) {
    const t = 0.08 + (i / 25) * 0.85;
    const side = i % 2 === 0 ? 1 : -1;
    const off = side * (170 + Math.abs(noise.noise2(i * 3.7, 6.1)) * 220);
    const cx = ax + (bx - ax) * t, cz = az + (bz - az) * t;
    // Perpendicular: corridor direction (814,1826)/2000 -> perp (-0.913, 0.407).
    const x = cx - 0.913 * off, z = cz + 0.407 * off;
    const sc = 1.5 + Math.abs(noise.noise2(i * 1.9, 2.8)) * 0.9;
    const y = terrainHeight(x, z);
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.set(x, y + 3.5 * sc, z);
    trunk.scale.setScalar(sc);
    scene.add(trunk);
    const canopy = new THREE.Mesh(canopyGeo, canopyMat);
    canopy.position.set(x, y + (7 + 8) * sc, z);
    canopy.scale.setScalar(sc);
    scene.add(canopy);
  }
}

function house(w, d, hgt, wallColor, roofColor) {
  const g = new THREE.Group();
  const walls = new THREE.Mesh(
    new THREE.BoxGeometry(w, hgt, d),
    new THREE.MeshLambertMaterial({ color: wallColor }),
  );
  walls.position.y = hgt / 2;
  g.add(walls);
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(Math.hypot(w, d) * 0.72, hgt * 0.9, 4),
    new THREE.MeshLambertMaterial({ color: roofColor, flatShading: true }),
  );
  roof.position.y = hgt + hgt * 0.45;
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(w / Math.hypot(w, d) / 0.72 * 0.72, 1, d / Math.hypot(w, d) / 0.72 * 0.72);
  g.add(roof);
  // Lit windows: warm emissive planes on two faces.
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffc46b });
  for (const [wx, wz, ry] of [[0, d / 2 + 0.05, 0], [w / 2 + 0.05, 0, Math.PI / 2]]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.28, hgt * 0.32), winMat);
    win.position.set(wx, hgt * 0.55, wz);
    win.rotation.y = ry;
    g.add(win);
  }
  return g;
}

function buildVillage(scene) {
  const village = new THREE.Group();
  const spots = [
    [-1400, 5200], [-1150, 5450], [-900, 5100], [-1250, 5800], [-700, 5600],
    [-1600, 5600], [-950, 6000], [-1400, 6300], [-600, 6100], [-1800, 6000],
    [-1100, 6600], [-800, 6400], [-1500, 6900], [-500, 6700], [-1250, 7100], [-900, 7000],
  ];
  const walls = [0xe8dcc0, 0xd8c8a8, 0xcfd8dc, 0xe0cfa8];
  const roofs = [0x8a4a2a, 0x6b3a24, 0x4a5a6a, 0x7a2a2a];
  spots.forEach(([x, z], i) => {
    const h = house(14 + (i % 3) * 4, 12 + (i % 2) * 3, 7 + (i % 3), walls[i % 4], roofs[i % 4]);
    h.position.set(x, terrainHeight(x, z), z);
    h.rotation.y = (i * 0.7) % Math.PI;
    village.add(h);
  });
  scene.add(village);
}

function buildClinic(scene) {
  const c = WORLD.clinic;
  const g = new THREE.Group();
  const baseY = terrainHeight(c.x, c.z);
  // Main clinic block: white walls, red roof trim.
  const main = new THREE.Mesh(
    new THREE.BoxGeometry(16, 7, 11),
    new THREE.MeshLambertMaterial({ color: 0xf2f0ea }),
  );
  main.position.y = 3.5;
  g.add(main);
  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(16.6, 0.7, 11.6),
    new THREE.MeshLambertMaterial({ color: 0xc0392b }),
  );
  trim.position.y = 7.1;
  g.add(trim);
  // Big red cross on the roof (two boxes) — legible from the air.
  const crossMat = new THREE.MeshLambertMaterial({ color: 0xd21f1f, emissive: 0x550000 });
  const cross1 = new THREE.Mesh(new THREE.BoxGeometry(7, 0.8, 2.2), crossMat);
  cross1.position.y = 7.9;
  const cross2 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.8, 7), crossMat);
  cross2.position.y = 7.9;
  g.add(cross1, cross2);
  // Red-cross sign board facing the approach.
  const sign = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3, 0.4), crossMat);
  sign.position.set(0, 4.2, 5.8);
  g.add(sign);
  // Annex + crates + windsock.
  const annex = new THREE.Mesh(
    new THREE.BoxGeometry(8, 4.5, 7),
    new THREE.MeshLambertMaterial({ color: 0xe0d8c8 }),
  );
  annex.position.set(13, 2.25, 3);
  g.add(annex);
  const crateMat = new THREE.MeshLambertMaterial({ color: 0x8a6a3a });
  [[-12, -6], [-10, -4], [16, -5]].forEach(([cx, cz]) => {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 2.4), crateMat);
    crate.position.set(cx, 1.2, cz);
    g.add(crate);
  });
  // Windsock: pole + orange cone pointing into the wind.
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 9, 6),
    new THREE.MeshLambertMaterial({ color: 0xdddddd }),
  );
  pole.position.set(-14, 4.5, 8);
  g.add(pole);
  const sock = new THREE.Mesh(
    new THREE.ConeGeometry(1.1, 4.2, 8),
    new THREE.MeshLambertMaterial({ color: 0xff7f00, emissive: 0x331a00 }),
  );
  sock.position.set(-12.2, 8.6, 8);
  sock.rotation.z = -Math.PI / 2 - 0.25;
  g.add(sock);
  g.position.set(c.x + 60, baseY, c.z + 40);
  g.rotation.y = deg2rad(24);
  scene.add(g);
}

function buildStrip(scene) {
  const c = WORLD.clinic;
  const g = new THREE.Group();
  const y = terrainHeight(c.x, c.z) + 0.4;
  const dirt = new THREE.Mesh(
    new THREE.BoxGeometry(c.stripW, 0.5, c.stripLen),
    new THREE.MeshLambertMaterial({ color: 0x9a7d4f }),
  );
  dirt.position.y = 0;
  g.add(dirt);
  // Centreline dashes + white edge lines.
  const white = new THREE.MeshLambertMaterial({ color: 0xf5f2e8 });
  for (let d = -c.stripLen / 2 + 25; d < c.stripLen / 2 - 10; d += 42) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.15, 14), white);
    dash.position.set(0, 0.3, d);
    g.add(dash);
  }
  for (const sx of [-c.stripW / 2 + 1, c.stripW / 2 - 1]) {
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.15, c.stripLen), white);
    edge.position.set(sx, 0.3, 0);
    g.add(edge);
  }
  // Orange threshold cones at both ends.
  const coneMat = new THREE.MeshLambertMaterial({ color: 0xff7f00, emissive: 0x331a00 });
  for (const dz of [-c.stripLen / 2 + 6, c.stripLen / 2 - 6]) {
    for (const sx of [-c.stripW / 2 - 3, c.stripW / 2 + 3]) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3.4, 8), coneMat);
      cone.position.set(sx, 1.9, dz);
      g.add(cone);
    }
  }
  g.position.set(c.x, y, c.z);
  g.rotation.y = deg2rad(c.stripHdg);
  scene.add(g);
  return g;
}

function buildSnowFront(scene) {
  // A WALL of storm cloud on the far northern horizon — big white puffs with
  // a dark grey storm base, spanning the whole horizon. v13's front was a
  // small puff; this one is a wall the cover camera cannot miss.
  const g = new THREE.Group();
  const white = new THREE.MeshLambertMaterial({ color: 0xd8e2ec, flatShading: true });
  const grey = new THREE.MeshLambertMaterial({ color: 0x55627a, flatShading: true });
  const dark = new THREE.MeshLambertMaterial({ color: 0x2e3848, flatShading: true });
  for (let i = 0; i < 46; i++) {
    const x = -14000 + (i / 45) * 28000 + noise.noise2(i * 1.7, 2.2) * 500;
    const row = i % 2;
    const z = WORLD.frontZ + row * 700 + noise.noise2(i * 2.3, 5.5) * 300;
    const r = 1300 + Math.abs(noise.noise2(i * 3.1, 7.7)) * 1100;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), white);
    puff.scale.y = 0.6;
    puff.position.set(x, 2400 + row * 900 + Math.abs(noise.noise2(i, 1.3)) * 500, z);
    g.add(puff);
    const base = new THREE.Mesh(new THREE.SphereGeometry(r * 0.9, 10, 8), grey);
    base.scale.y = 0.32;
    base.position.set(x + 120, 1100 + row * 500, z + 150);
    g.add(base);
  }
  // Long dark storm base slab under the wall.
  const slab = new THREE.Mesh(new THREE.BoxGeometry(29000, 400, 900), dark);
  slab.position.set(0, 400, WORLD.frontZ + 350);
  g.add(slab);
  scene.add(g);
}

function buildSky(scene) {
  // Gradient sky dome (canvas texture) + sun + scattered cumulus.
  const canvas = document.createElement('canvas');
  canvas.width = 4; canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#1d5fa8');
  grad.addColorStop(0.45, '#4f8fd0');
  grad.addColorStop(0.75, '#a8cdea');
  grad.addColorStop(1, '#dceefb');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(canvas);
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(42000, 24, 16),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false }),
  );
  scene.add(sky);
  // Sun disc + glow.
  const sun = new THREE.Mesh(
    new THREE.CircleGeometry(600, 24),
    new THREE.MeshBasicMaterial({ color: 0xfff6c8, fog: false }),
  );
  sun.position.set(-14000, 9000, -26000);
  sun.lookAt(0, 0, 0);
  scene.add(sun);
  // Cumulus clusters (white sphere groups), scattered, none over the strip.
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  const spots = [
    [-9000, 3200, -6000, 900], [5000, 3800, -4000, 1100], [-3000, 3000, 6000, 800],
    [9000, 3400, 3000, 950], [0, 4200, -12000, 1200], [-13000, 3600, 4000, 1000],
    [12000, 3000, -8000, 850], [3000, 3900, 10000, 900],
  ];
  for (const [x, y, z, r] of spots) {
    const cl = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(r * (0.45 + Math.abs(noise.noise2(i * 7.7, x)) * 0.4), 8, 6), cloudMat);
      s.scale.y = 0.45;
      s.position.set((i - 2) * r * 0.55, Math.abs(noise.noise2(i, z)) * r * 0.2, noise.noise2(i * 3.3, y) * r * 0.4);
      cl.add(s);
    }
    cl.position.set(x, y, z);
    scene.add(cl);
  }
}

export function buildWorld(scene) {
  scene.fog = new THREE.Fog(0xbfd9ee, 14000, 42000);
  const sun = new THREE.DirectionalLight(0xfff2d8, 2.6);
  sun.position.set(-6000, 9000, 8000);
  scene.add(sun);
  const hemi = new THREE.HemisphereLight(0x9fc8ee, 0x4a6a3a, 1.5);
  scene.add(hemi);
  buildSky(scene);
  buildTerrain(scene);
  buildRiver(scene);
  buildTrees(scene);
  buildHeroTrees(scene);
  buildVillage(scene);
  buildClinic(scene);
  buildStrip(scene);
  buildSnowFront(scene);
}
