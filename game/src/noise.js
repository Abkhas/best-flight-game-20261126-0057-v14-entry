// noise.js — small seeded value-noise + fBm, written fresh for ALPINE LIFELINE.
// Used only to shape terrain (ridges, snowline jitter, colour variation). No
// dependency on any prior variant; the algorithm is the standard hash-grid one.
export function makeNoise(seed) {
  // Deterministic integer hash -> [0,1). Good enough for terrain shaping.
  function hash(ix, iz) {
    let h = (ix * 374761393 + iz * 668265263 + seed * 974634211) | 0;
    h = (h ^ (h >> 13)) | 0;
    h = Math.imul(h, 1274126177);
    h = (h ^ (h >> 16)) >>> 0;
    return h / 4294967295;
  }
  function smooth(t) { return t * t * (3 - 2 * t); }
  // Value noise in 2D, single octave.
  function noise2(x, z) {
    const ix = Math.floor(x), iz = Math.floor(z);
    const fx = x - ix, fz = z - iz;
    const a = hash(ix, iz), b = hash(ix + 1, iz);
    const c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1);
    const ux = smooth(fx), uz = smooth(fz);
    return (a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz) * 2 - 1;
  }
  // Fractal Brownian motion: 4 octaves, lacunarity 2, gain 0.5.
  function fbm(x, z, octaves = 4) {
    let sum = 0, amp = 0.5, freq = 1, norm = 0;
    for (let i = 0; i < octaves; i++) {
      sum += amp * noise2(x * freq, z * freq);
      norm += amp;
      amp *= 0.5;
      freq *= 2;
    }
    return sum / norm;
  }
  // Ridged fBm: sharp crests, good for mountain ridgelines.
  function ridged(x, z, octaves = 4) {
    let sum = 0, amp = 0.5, freq = 1, norm = 0;
    for (let i = 0; i < octaves; i++) {
      const n = noise2(x * freq, z * freq);
      sum += amp * (1 - Math.abs(n));
      norm += amp;
      amp *= 0.5;
      freq *= 2.1;
    }
    return sum / norm; // 0..1, 1 = crest
  }
  return { noise2, fbm, ridged };
}
