(function () {
  const N = DNA, $ = id => document.getElementById(id), LAMBDA = Physics.TARGETS.Cu;
  // Everything the user can change
  const S = { cam: 'philips', model: 'full', tilt: 0, lean: 5, dist: 90, hours: 62, fit: false, pitch: 28, radius: 13 };
  const film = $('film'), ov = $('overlay'), g = film.getContext('2d'), o = ov.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const W = 900, cam = () => N.CAMERAS[S.cam], philips = () => S.cam === 'philips';      // W = photograph's width in pixels
  const dist = () => philips() ? cam().d : S.dist;                  // only Bernal's plate can be moved
  let HALF = 50, PPM = 9;                                           // half-width drawn in mm, pixels per mm; set by compute()
  film.width = film.height = ov.width = ov.height = W;
  // Each camera has its own 3D view, built when first needed
  const rigs = {}; let three = null;
  function chooseRig() {
    const id = { philips: 'viewMicro', bernal: 'view' }; for (const k in id) $(id[k]).hidden = k !== S.cam;
    if (!(S.cam in rigs)) {
      let r = null; try { r = philips() ? buildMicroCamera($(id.philips)) : buildInstrument($(id.bernal)); } catch (e) { console.error(e); }
      if (r) { r.setCamera({ type: 'flat', d: dist() }); r.setFilm(film); r.setCrystal('fibre', [[1, 0, 0], [0, 1, 0], [0, 0, 1]], 0xf6f1e2); r.setRunning(false); }
      rigs[S.cam] = r;
    }
    three = rigs[S.cam];
  }
  const num = (x, n) => x.toFixed(n).replace('-', '−');
  const xy = (u, v) => [(u + HALF) * PPM, (HALF - v) * PPM];

  // ---- the plate. pattern = dose per hour at each pixel; full = 62 h at the camera's usual distance blackens the strongest reflection
  const plate = { kind: 'preview', hours: S.hours, t: 1 };
  const pattern = new Float32Array(W * W), fog = new Float32Array(W * W), grain = new Float32Array(W * W), pixels = g.createImageData(W, W);
  for (let i = 0; i < W * W; i++) grain[i] = Math.random() + Math.random() - 1;
  const layerCache = {}; let table = null, tableKey = '', unit = 0, run = null, probe = null;

  function compute() {
    if (!unit) {                           // fix the darkness scale once, on the standard photograph
      const T = N.smear(layerCache.full = N.layers('full'), 5);
      for (let u = 0; u < HALF; u += .5) for (let v = 4; v < HALF; v += .5) unit = Math.max(unit, N.dose(T, LAMBDA, 90, 0, u, v));
    }
    const L = layerCache[S.model] || (layerCache[S.model] = N.layers(S.model)), key = S.model + S.lean;
    if (key !== tableKey) { table = N.smear(L, S.lean); tableKey = key; }
    HALF = cam().half; PPM = W / 2 / HALF;
    const near = (cam().d / dist()) ** 2, level = (cam().d / 90) ** 2 / unit, wide = (90 / dist()) ** 2, air = philips() ? .3 : 1, ring = philips() ? .3 : .09;
    for (let y = 0, i = 0; y < W; y++) for (let x = 0; x < W; x++, i++) {
      const u = (x + .5) / PPM - HALF, v = HALF - (y + .5) / PPM, r2 = u * u + v * v;
      // -1 marks film in shadow, -2 the hole punched through the micro-camera's film
      if (r2 < cam().hole ** 2) { pattern[i] = 0; fog[i] = philips() ? -2 : -1; continue; }
      if (cam().open && r2 > N.openingEdge(Math.atan2(v, u)) ** 2) { pattern[i] = 0; fog[i] = -1; continue; }
      pattern[i] = N.dose(table, LAMBDA, dist(), S.tilt, u, v) * level;
      const s = N.fromFilm(LAMBDA, dist(), u, v).s;       // stray scatter: gas near the beam, and a broad ring from water
      fog[i] = .07 + near * (air * (.75 * Math.exp(-r2 * wide / 45) + .22 * Math.exp(-r2 * wide / 420)) + ring * Math.exp(-(((s - .31) / .055) ** 2)));
    }
  }
  const LUT = new Uint8ClampedArray(1025 * 3);
  function show() {
    const d = pixels.data, hidden = plate.kind === 'exposing' || plate.kind === 'latent', red = plate.kind === 'developing';
    const light = hidden ? [222, 214, 178] : red ? [168, 46, 30] : [217, 220, 214], dark = red ? [14, 3, 3] : [29, 31, 34];
    for (let i = 0; i <= 1024; i++) { const f = Math.exp(-i / 160); for (let c = 0; c < 3; c++) LUT[3 * i + c] = dark[c] + (light[c] - dark[c]) * f; }
    const K = plate.hours / 62 * (hidden ? 0 : red ? Math.pow(plate.t, 1.6) : 1);
    for (let i = 0, j = 0; i < W * W; i++, j += 4) {
      if (fog[i] === -2) { d[j] = d[j + 1] = d[j + 2] = 248; d[j + 3] = 255; continue; }
      const D = fog[i] < 0 ? 0 : K * (2.3 * pattern[i] + fog[i]);
      const q = 3 * Math.max(0, Math.min(1024, Math.round((D + grain[i] * (.025 + .05 * D) + .02) * 160)));
      d[j] = LUT[q]; d[j + 1] = LUT[q + 1]; d[j + 2] = LUT[q + 2]; d[j + 3] = 255;
    }
    g.putImageData(pixels, 0, 0); if (three) three.filmChanged();
  }
  const visible = () => plate.kind === 'preview' || plate.kind === 'developed';
  function plateUI() {
    const d = $('dev'); d.hidden = plate.kind === 'preview' || plate.kind === 'exposing'; d.disabled = plate.kind === 'developing';
    d.textContent = plate.kind === 'developing' ? 'Developing…' : plate.kind === 'developed' ? 'Back to preview' : 'Develop the plate';
    d.classList.toggle('main', plate.kind !== 'developed'); $('run').textContent = run ? 'Stop' : 'Expose a fresh plate';
  }

  // ---- overlay: the helix being fitted, and the point being measured
  function overlay() {
    o.clearRect(0, 0, W, W);
    if (S.fit && visible()) {
      o.font = '600 24px "Cabin Condensed",sans-serif'; o.textBaseline = 'middle'; o.textAlign = 'left';
      for (let l = 1; l <= 10; l++) {
        const pts = []; for (let R = 0; R < .6; R += .004) { const p = N.toFilm(LAMBDA, dist(), R, l / S.pitch); if (p && p[0] < HALF * 1.1) pts.push(p); }
        if (!pts.length || pts[0][1] > HALF) continue;
        o.strokeStyle = 'rgba(20,85,125,.5)'; o.lineWidth = 1.4;
        for (const a of [1, -1]) for (const b of [1, -1]) { o.beginPath(); pts.forEach((p, i) => o[i ? 'lineTo' : 'moveTo'](...xy(a * p[0], b * p[1]))); o.stroke(); }
        const [x, y] = xy(HALF * .92, pts[pts.length - 1][1]); o.lineWidth = 5; o.strokeStyle = 'rgba(235,237,232,.92)'; o.strokeText(l, x, y); o.fillStyle = '#14557d'; o.fillText(l, x, y);
        if (l > 5) continue;
        const m = N.toFilm(LAMBDA, dist(), ...N.helixMark(l, S.pitch, S.radius)); if (!m) continue;
        o.strokeStyle = '#b3361b'; o.lineWidth = 3;
        for (const a of [1, -1]) for (const b of [1, -1]) { const [p, q] = xy(a * m[0], b * m[1]); o.beginPath(); o.ellipse(p, q, 15, 10, 0, 0, 7); o.stroke(); }
      }
    }
    if (probe) { const [x, y] = xy(probe.u, probe.v); o.strokeStyle = '#17566b'; o.lineWidth = 3; o.beginPath(); o.arc(x, y, 13, 0, 7); o.moveTo(x - 24, y); o.lineTo(x + 24, y); o.moveTo(x, y - 24); o.lineTo(x, y + 24); o.stroke(); }
  }
  function clearReading(text) { probe = null; for (const i of ['rU', 'rTt', 'rD', 'rZ']) $(i).textContent = '–'; $('layer').textContent = text; overlay(); }
  function measure(u, v) {
    if (!visible()) return;
    if (cam().open && Math.hypot(u, v) > cam().open) return;
    const q = N.fromFilm(LAMBDA, dist(), u, v), z = Math.abs(q.Z); probe = { u, v };
    $('rU').textContent = num(Math.hypot(u, v), philips() ? 2 : 1) + ' mm'; $('rTt').textContent = num(q.twoTheta, 1) + '°';
    $('rD').textContent = q.s > .01 ? num(1 / q.s, 2) + ' Å' : '–'; $('rZ').textContent = z > .008 ? num(1 / z, 2) + ' Å' : '–';
    $('layer').textContent = S.tilt ? 'The fibre is leaning, so heights on the plate no longer give the repeat directly.'
      : z > .008 ? `If this is layer 1, 2, 3 or 5, the helix repeats every ${[1, 2, 3, 5].map(n => num(n / z, 1)).join(', ')} Å.` : 'This is level with the beam. Pick a spot higher up to measure along the molecule.';
    overlay();
  }
  function point(e) { const r = ov.getBoundingClientRect(); measure((e.clientX - r.left) / r.width * 2 * HALF - HALF, HALF - (e.clientY - r.top) / r.height * 2 * HALF); }
  ov.addEventListener('pointermove', point); ov.addEventListener('pointerdown', point);

  // ---- rays drawn in the 3D view: directions picked in proportion to how strongly they scatter
  function rays() {
    const list = []; let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let k = 0; k < 40000 && list.length < 48; k++) {
      const x = rnd() * W | 0, y = rnd() * W | 0, I = pattern[y * W + x]; if (rnd() > Math.min(1, I)) continue;
      const u = (x + .5) / PPM - HALF, v = HALF - (y + .5) / PPM, h = Math.hypot(dist(), u, v);
      list.push({ s: [dist() / h, v / h, u / h], len: h, k: I, a: .16 + .22 * Math.min(1, I) });
    }
    if (three) three.setRays(list);
  }

  // ---- exposing and developing
  function startRun() {
    if (run) { endRun(false); return; }
    refresh(); run = { last: performance.now() }; Object.assign(plate, { kind: 'exposing', hours: 0, t: 0 }); show(); plateUI();
    clearReading('The plate holds a hidden image until you develop it.'); if (three) three.setRunning(true);
  }
  function endRun(complete) {
    run = null; if (three) three.setRunning(false); plate.kind = 'latent'; plateUI();
    $('status').textContent = complete ? `${S.hours} hours done. The plate looks blank until you develop it.` : `Stopped after ${plate.hours.toFixed(0)} hours. Develop the plate to see what it caught.`;
  }
  function developed() {
    Object.assign(plate, { kind: 'developed', t: 1 }); show(); plateUI(); overlay();
    $('status').textContent = `Developed and fixed after ${plate.hours.toFixed(0)} hours in the beam.`; $('layer').textContent = 'Point at the photograph to measure it.';
  }
  function tick(now) {
    if (run) {
      const dt = Math.max(0, Math.min(1, (now - run.last) / 1000)); run.last = now; plate.hours = Math.min(S.hours, plate.hours + dt * S.hours / 7);
      $('status').textContent = `Exposing: hour ${plate.hours.toFixed(0)} of ${S.hours}`; if (plate.hours >= S.hours) endRun(true);
    }
    if (plate.kind === 'developing') {
      plate.t = Math.min(1, plate.t + Math.max(0, Math.min(1, (now - plate.last) / 1000)) / 5); plate.last = now;
      if (plate.t >= 1) developed(); else show();
    }
    if (three) three.render();
    requestAnimationFrame(tick);
  }

  // ---- controls
  const NAMES = { full: 'DNA, B form', single: 'One strand of DNA', backbone: 'DNA without its bases' };
  function sync() {
    for (const k of ['cam', 'model', 'tilt', 'lean', 'dist', 'hours', 'pitch', 'radius']) $(k).value = S[k];
    $('distRow').hidden = philips(); $('bodyBtn').hidden = !philips(); $('camHint').textContent = philips() ? 'The film sits 15 mm from the fibre, behind an 18 mm opening. The beam leaves through a hole punched in the film.' : 'A closer plate darkens faster but crowds the pattern. A metal stop catches the beam.';
    $('tiltOut').textContent = num(S.tilt, 1) + '°'; $('leanOut').textContent = S.lean + '°'; $('distOut').textContent = S.dist + ' mm'; $('hoursOut').textContent = S.hours + ' h';
    $('pitchOut').textContent = num(S.pitch, 1) + ' Å'; $('radiusOut').textContent = num(S.radius, 1) + ' Å';
    $('fitBtn').setAttribute('aria-pressed', S.fit); $('fitBtn').textContent = S.fit ? 'Hide the helix marks' : 'Show the helix marks'; $('filmTitle').textContent = NAMES[S.model];
  }
  let queued = false;
  function update() {
    if (run) { run = null; for (const k in rigs) if (rigs[k]) rigs[k].setRunning(false); }
    sync(); if (queued) return; queued = true; requestAnimationFrame(refresh);
  }
  function refresh() {
    if (!queued) return; queued = false; chooseRig(); compute();
    Object.assign(plate, { kind: 'preview', hours: S.hours, t: 1 }); show(); plateUI(); clearReading('Point at the photograph to measure it.');
    $('status').textContent = `Calculated preview of a ${S.hours}-hour exposure. Expose a plate to make your own.`;
    if (three) { three.setCamera({ type: 'flat', d: dist() }); three.setPose(0, 0, S.tilt, 0); } rays();
  }
  for (const k of ['cam', 'model', 'tilt', 'lean', 'dist', 'hours']) $(k).addEventListener(k === 'model' || k === 'cam' ? 'change' : 'input', e => { S[k] = k === 'model' || k === 'cam' ? e.target.value : +e.target.value; say(''); update(); });
  const say = (t, good) => { $('verdict').textContent = t; $('verdict').classList.toggle('good', !!good); };
  for (const k of ['pitch', 'radius']) $(k).addEventListener('input', e => { S[k] = +e.target.value; S.fit = true; say(''); sync(); overlay(); });
  $('fitBtn').onclick = () => { S.fit = !S.fit; sync(); overlay(); };
  $('checkFit').onclick = () => {
    S.fit = true; sync(); overlay(); const p = Math.abs(S.pitch - N.PITCH) < 1, r = S.radius >= 7.5 && S.radius <= 9.6;
    say(p && r ? `That fits. One turn is ${num(S.pitch, 1)} Å, so at 3.4 Å per step it holds about ${num(S.pitch / N.RISE, 0)} base pairs. The model's phosphorus atoms sit ${num(N.RP, 1)} Å out: the backbone is on the outside.`
      : !p ? `The pitch is too ${S.pitch < N.PITCH ? 'short' : 'long'}. Line up the blue rows with the dark bands first.` : `The pitch is right, but the helix is too ${S.radius < 8 ? 'narrow' : 'wide'}. Move the red rings onto the arms of the cross.`, p && r);
  };
  $('run').onclick = startRun;
  $('dev').onclick = () => {
    if (plate.kind === 'developed') { update(); return; }
    if (plate.kind !== 'latent') return; if (calm) { developed(); return; }
    Object.assign(plate, { kind: 'developing', t: 0, last: performance.now() }); plateUI(); $('status').textContent = 'In the developer, under a red safelight.';
  };
  let cut = true;
  $('bodyBtn').onclick = () => { if (!rigs.philips) return; cut = !cut; rigs.philips.setOpen(cut); $('bodyBtn').textContent = cut ? 'Close the body' : 'Cut the body open'; };
  document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => three && three.view(b.dataset.view));
  document.querySelectorAll('[data-zoom]').forEach(b => b.onclick = () => three && three.zoom(+b.dataset.zoom));
  document.querySelectorAll('[data-exp]').forEach(b => b.onclick = () => {
    const x = b.dataset.exp; say(''); Object.assign(S, { model: 'full', tilt: 0, lean: 5, dist: 90, hours: 62, fit: false });
    if (x === 'take') S.cam = 'philips';
    if (x === 'fit') Object.assign(S, { fit: true, pitch: 28, radius: 13 }); if (x === 'strand') S.model = 'single'; if (x === 'tilt') S.tilt = 13;
    update(); if (x === 'take') startRun(); if (x === 'tilt') { refresh(); if (three) three.view('crystal'); }
    scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
  });

  function start(d) {
    if (d && d.S && NAMES[d.S.model]) Object.assign(S, d.S); if (!N.CAMERAS[S.cam]) S.cam = 'philips';
    update(); requestAnimationFrame(tick);
  }
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ S }));
  if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
  if (document.fonts) document.fonts.ready.then(overlay);
})();
