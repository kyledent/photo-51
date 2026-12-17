/* Diffraction from a fibre of B-DNA. Needs physics.js for atomic scattering and film geometry.
   Same frame as Bernal's camera: x = beam, y = fibre axis (vertical), z = sideways. Lengths in angstrom. */
(function (root) {
  const P = typeof module !== 'undefined' ? require('./physics.js') : root.Physics;
  // Cromer-Mann coefficients for phosphorus, absent from the crystal list
  P.FF.P = [[6.4345, 4.1791, 1.7800, 1.4908], [1.9067, 27.1570, .5260, 68.1645], 1.1149];

  /* Arnott's fibre model of B-DNA: [atom, radius, angle in degrees, height].
     BACKBONE and BASES are the "abdna" table from fd_helix.c in AmberClassic, with its numbers unchanged:
     https://github.com/Amber-MD/AmberClassic/blob/main/src/nabc/fd_helix.c
     They are covered by this notice, not by the Apache licence on the rest of the code.

     Copyright (c) 2018  David A. Case

     Redistribution and use in source and binary forms, with or without
     modification, are permitted provided that the following conditions are
     met:

     - Redistributions of source code must retain the above copyright
       notice, this list of conditions and the following disclaimer.

     - Redistributions in binary form must reproduce the above copyright
       notice, this list of conditions and the following disclaimer listed
       in this license in the documentation and/or other materials
       provided with the distribution.

     THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS
     "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT
     LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR
     A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT
     OWNER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL,
     SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT
     LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE,
     DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY
     THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT
     (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
     OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
  */
  const BACKBONE = [['P',8.973,94.20,2.141],['O1P',10.292,90.28,2.000],['O2P',8.919,102.25,1.359],["O3'",8.696,60.18,.307],["O5'",7.838,86.88,1.788],["C1'",5.811,66.60,.452],["C2'",7.016,72.17,-.247],["C3'",8.159,68.80,.665],["C4'",7.519,69.00,2.053],["C5'",7.647,79.12,2.756],["O1'",6.151,66.25,1.823]];
  const BASES = {
    A: [['N6',1.910,154.18,.051],['C6',1.430,109.71,.105],['C5',2.730,94.61,.217],['N7',3.971,105.33,.296],['C8',4.836,92.72,.385],['N9',4.601,76.19,.370],['C4',3.288,70.63,.262],['N3',3.155,46.59,.209],['C2',2.077,29.84,.105],['N1',.773,41.89,.051]],
    G: [['N2',2.893,2.14,.043],['O6',1.816,154.21,.047],['C6',1.429,111.85,.103],['C5',2.714,94.60,.216],['N7',3.958,105.52,.295],['C8',4.833,92.75,.384],['N9',4.601,76.19,.370],['C4',3.284,70.42,.261],['N3',3.205,46.30,.212],['C2',2.176,28.04,.106],['N1',.828,40.69,.053]],
    T: [['O4',2.903,135.96,.141],['C4',3.029,112.13,.214],['N3',2.349,86.11,.191],['C2',3.375,67.28,.265],['O2',3.557,47.25,.237],['N1',4.601,76.19,.370],['C6',5.015,91.81,.400],['C5',4.422,106.49,.327],['C7',5.499,118.64,.358]],
    C: [['N4',2.859,136.26,.138],['C4',2.990,110.26,.215],['N3',2.296,85.02,.187],['C2',3.351,67.37,.263],['O2',3.606,47.32,.241],['N1',4.601,76.19,.370],['C6',5.007,91.73,.399],['C5',4.399,106.56,.325]]
  };
  const RISE = 3.38, TWIST = 36, PER_TURN = 10, PITCH = RISE * PER_TURN, RP = BACKBONE[0][1];
  const SHARE = { A: .29, T: .29, G: .21, C: .21 };       // calf thymus DNA is about 42% G + C
  const VOL = { C: 16.44, N: 2.49, O: 9.13, P: 5.73 }, WATER = .334;   // volume each atom denies to water; electrons per cubic angstrom
  const THERMAL = 6;                                       // assumed B factor
  const SMAX = .66, NS = 331, DS = SMAX / (NS - 1), NL = 23, NA = 181, D = Math.PI / 180;

  // J0..Jn at x, by downward recurrence
  function bessel(nmax, x) {
    const J = new Float64Array(nmax + 1); if (x < 1e-9) { J[0] = 1; return J; }
    let m = 2 * Math.ceil((Math.max(nmax, x) + 12 + Math.sqrt(40 * Math.max(nmax, x))) / 2), a = 0, b = 1e-30, sum = 0;
    for (let k = m; k > 0; k--) {
      const c = 2 * k / x * b - a; a = b; b = c;            // b is now J(k-1)
      if (k - 1 <= nmax) J[k - 1] = b;
      if ((k - 1) % 2 === 0) sum += (k === 1 ? 1 : 2) * b;
      if (Math.abs(b) > 1e200) { a /= 1e200; b /= 1e200; sum /= 1e200; for (let i = k - 1; i <= nmax; i++) J[i] /= 1e200; }
    }
    for (let i = 0; i <= nmax; i++) J[i] /= sum; return J;
  }
  // exp(-x) I0(x), Abramowitz & Stegun 9.8.1 and 9.8.2
  function i0e(x) {
    if (x < 3.75) { const t = (x / 3.75) ** 2; return Math.exp(-x) * (1 + t * (3.5156229 + t * (3.0899424 + t * (1.2067492 + t * (.2659732 + t * (.0360768 + t * .0045813)))))); }
    const t = 3.75 / x; return (.39894228 + t * (.01328592 + t * (.00225319 + t * (-.00157565 + t * (.00916281 + t * (-.02057706 + t * (.02635537 + t * (-.01647633 + t * .00392377)))))))) / Math.sqrt(x);
  }

  // model: 'full', 'single' (one strand) or 'backbone' (both strands, no bases)
  function atoms(model) {
    const list = BACKBONE.map(a => [...a, 1]);
    if (model !== 'backbone') for (const b in BASES) for (const a of BASES[b]) list.push([...a, SHARE[b]]);
    return list.map(([name, r, phi, z, w]) => ({ el: name[0], r, phi: phi * D, z, w }));
  }
  /* Cochran, Crick and Vand's helical transform, averaged over rotation about the fibre axis.
     On layer l only Bessel orders n = l - 10m contribute. The second strand runs the other way
     (angle and height both reversed), so it adds the complex conjugate of the first. */
  function layers(model) {
    const A = atoms(model), NM = 46, out = [];
    for (let l = 0; l < NL; l++) out.push(new Float64Array(NS));
    for (let i = 0; i < NS; i++) {
      const R = i * DS, J = A.map(a => bessel(NM, 2 * Math.PI * R * a.r));
      for (let l = 0; l < NL; l++) {
        const s2 = R * R + (l / PITCH) ** 2; if (s2 > SMAX * SMAX * 1.02) continue;
        const f = {}; for (const e in VOL) f[e] = (P.formFactor(e, s2 / 4) - WATER * VOL[e] * Math.exp(-Math.PI * Math.pow(VOL[e], 2 / 3) * s2)) * Math.exp(-THERMAL * s2 / 4);
        let I = 0;
        for (let n = l - PER_TURN * Math.floor((l + NM) / PER_TURN); n <= NM; n += PER_TURN) {
          let re = 0, im = 0; const m = Math.abs(n), odd = n < 0 && m % 2 ? -1 : 1;
          for (let j = 0; j < A.length; j++) { const a = A[j], q = a.w * f[a.el] * J[j][m] * odd, p = 2 * Math.PI * l * a.z / PITCH - n * a.phi; re += q * Math.cos(p); im += q * Math.sin(p); }
          I += model === 'single' ? re * re + im * im : 4 * re * re;
        }
        out[l][i] = I;
      }
    }
    return out;
  }
  /* Spread the layer lines over a bundle of molecules whose axes lean by about `lean` degrees.
     Result: intensity by distance s from the centre and angle from the fibre axis (0 to 90 degrees). */
  const THICK = .0016;                                     // layer-line half-width, 1/angstrom
  function smear(L, lean) {
    const k = 1 / (lean * D) ** 2, step = .15 * D, N = 1200, T = new Float32Array(NS * NA), ray = new Float64Array(N);
    const W = [];
    for (let a = 0; a < NA; a++) {
      const s = a / 2 * D, lo = Math.max(0, Math.floor((s - 5 * lean * D) / step)), hi = Math.min(N, Math.ceil((s + 5 * lean * D) / step)), w = new Float64Array(hi - lo);
      for (let q = lo; q < hi; q++) { const t = (q + .5) * step; w[q - lo] = k * Math.exp(k * (Math.cos(s - t) - 1)) * i0e(k * Math.sin(s) * Math.sin(t)) * Math.sin(t) * step; }
      W.push([lo, w]);
    }
    for (let i = 1; i < NS; i++) {
      const s = i * DS;
      for (let q = 0; q < N; q++) {
        const t = (q + .5) * step, Z = Math.abs(s * Math.cos(t)), l = Math.round(Z * PITCH), d = (Z - l / PITCH) / THICK; let v = 0;
        if (l < NL && Math.abs(d) < 5) { const u = s * Math.sin(t) / DS, j = Math.min(NS - 2, u | 0); v = (L[l][j] + (u - j) * (L[l][j + 1] - L[l][j])) * Math.exp(-d * d / 2); }
        ray[q] = v;
      }
      for (let a = 0; a < NA; a++) { const [lo, w] = W[a]; let v = 0; for (let q = 0; q < w.length; q++) v += w[q] * ray[lo + q]; T[i * NA + a] = v; }
    }
    return T;
  }
  function sample(T, s, cosAxis) {
    const u = s / DS, v = Math.acos(Math.min(1, Math.abs(cosAxis))) / D * 2; if (u >= NS - 1) return 0;
    const i = u | 0, j = Math.min(NA - 2, v | 0), f = u - i, g = v - j, n = i * NA + j;
    return (1 - f) * ((1 - g) * T[n] + g * T[n + 1]) + f * ((1 - g) * T[n + NA] + g * T[n + NA + 1]);
  }
  // Relative dose at film point (u, v) mm on a flat plate d mm away, fibre leaning `tilt` degrees towards the tube
  function dose(T, lambda, d, tilt, u, v) {
    const h = Math.hypot(d, u, v), x = d / h, y = v / h, z = u / h, sx = (x - 1) / lambda, sy = y / lambda, s = Math.hypot(sx, sy, z / lambda);
    if (s < 1e-6) return 0;
    const c = (-Math.sin(tilt * D) * sx + Math.cos(tilt * D) * sy) / s;
    return sample(T, s, c) * (1 + x * x) / 2 * x * x * x / (d * d);      // polarisation, slant and distance
  }
  // Film position of a point R across and Z along the fibre axis, for an upright fibre
  function toFilm(lambda, d, R, Z) {
    const sx = -lambda * (R * R + Z * Z) / 2, q = R * R - sx * sx; if (q < 0) return null;
    const x = 1 + lambda * sx; return x <= .02 ? null : [d * lambda * Math.sqrt(q) / x, d * lambda * Z / x];
  }
  function fromFilm(lambda, d, u, v) {
    const h = Math.hypot(d, u, v), x = d / h, s = Math.sqrt(2 - 2 * x) / lambda; return { s, Z: v / h / lambda, twoTheta: Math.acos(x) / D };
  }
  /* Cameras: plate distance d, half-width of the area drawn, beam-stop or punched-hole radius, and radius of the opening (mm).
     Micro-camera: 15 mm is published (Sponsel and Sutton, 2026). The opening and hole are scaled from Franklin's print of Photo 51,
     where rows 1, 2, 3 and 10 of the pattern all give a distance 1.66 times the radius of the exposed circle. */
  const CAMERAS = { philips: { d: 15, half: 10, hole: .46, open: 9 }, bernal: { d: 90, half: 50, hole: 2.3, open: 0 } };
  const openingEdge = a => CAMERAS.philips.open * (1 + .0015 * Math.sin(5 * a) + .0015 * Math.sin(17 * a + 1));   // hand-cut, so not quite round
  const PEAK = [0, 1.8412, 3.0542, 4.2012, 5.3176, 6.4156];          // where J1 to J5 first peak
  const helixMark = (l, pitch, radius) => [PEAK[l] / (2 * Math.PI * radius), l / pitch];

  const api = { BACKBONE, BASES, RISE, TWIST, PITCH, RP, SMAX, DS, NS, bessel, i0e, atoms, layers, smear, sample, dose, toFilm, fromFilm, helixMark, CAMERAS, openingEdge };
  if (typeof module !== 'undefined') module.exports = api; else root.DNA = api;
})(this);
