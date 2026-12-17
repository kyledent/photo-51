/* 3D model of the Philips micro-camera, King's College London Archives KDBP 6/4/7. 1 unit = 1 cm, fibre at the origin.
   Beam along +x: in through the flat front plate, past the fibre, through the film and out of the cone at the back.
   Sizes are scaled from a ruler in the published photographs, so expect errors of several millimetres.
   The body is shown cut open by default. Same interface as buildInstrument. */
function buildMicroCamera(canvas) {
  const T = THREE, H = Math.PI / 2, D = Math.PI / 180, FILM = 1.5;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = .85;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(32, 1, .1, 200);

  const env = new T.Scene(), box = (c, p, s) => { const m = new T.Mesh(new T.BoxGeometry(...s), new T.MeshBasicMaterial({ color: c })); m.position.set(...p); env.add(m); };
  env.add(new T.Mesh(new T.SphereGeometry(50, 16, 12), new T.MeshBasicMaterial({ color: 0x50585c, side: T.BackSide })));
  box(new T.Color(3.4, 3.4, 3.4), [0, 30, 0], [26, 1, 18]); box(new T.Color(3, 3, 3), [-32, 10, -14], [1, 24, 14]); box(new T.Color(2, 2.1, 2.3), [18, 8, -34], [18, 16, 1]);
  scene.environment = new T.PMREMGenerator(renderer).fromScene(env, .03).texture;
  const sun = new T.DirectionalLight(0xfff4e2, 1.4); sun.position.set(-9, 18, -13); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 3, far: 50 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02;
  scene.add(sun, new T.AmbientLight(0xffffff, .16));

  const std = o => new T.MeshStandardMaterial({ side: T.DoubleSide, ...o });
  const M = {
    steel: std({ color: 0xa3a5a6, metalness: 1, roughness: .3 }), dull: std({ color: 0x7d7a74, metalness: .9, roughness: .45 }),
    dark: std({ color: 0x17191a, metalness: .3, roughness: .6 }), tape: std({ color: 0x0b0c0d, roughness: .35, envMapIntensity: .5 }),
    plate: std({ color: 0x7b6a45, metalness: .5, roughness: .55 }), paint: std({ color: 0x5d6c72, roughness: .55, envMapIntensity: .35 }),
    brass: std({ color: 0x9a7431, metalness: 1, roughness: .35 }), glue: std({ color: 0xd9b25a, roughness: .2 }), fibre: std({ color: 0xf6f1e2, roughness: .3, emissive: 0x555048 })
  };
  const add = (parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const B = (w, h, d) => new T.BoxGeometry(w, h, d), C = (r, h, n = 40) => new T.CylinderGeometry(r, r, h, n);
  const along = (parent, r, len, mat, x, y = 0, z = 0) => add(parent, C(r, len), mat, x, y, z, 0, 0, H);       // rod lying along the beam

  const floor = new T.Mesh(new T.PlaneGeometry(80, 80), new T.ShadowMaterial({ opacity: .3 })); floor.rotation.x = -H; floor.position.y = -9.3; floor.receiveShadow = true; scene.add(floor);

  // ----- Body: outlines of [radius, distance along the beam], spun round the beam. Cut version leaves a wedge open towards the viewer.
  const closed = new T.Group(), open = new T.Group(); scene.add(closed, open);
  function spin(outline, mat) {
    const pts = outline.concat([outline[0]]).map(p => new T.Vector2(...p));
    for (const [g, from, len] of [[closed, 0, 2 * Math.PI], [open, Math.PI + 1.5, 2 * Math.PI - 2.45]]) {
      const geo = new T.LatheGeometry(pts, 96, from, len); geo.rotateZ(-H); add(g, geo, mat);
      if (g === open) {                                      // close the two cut faces
        const s = new T.Shape(outline.map(p => new T.Vector2(p[1], p[0])));
        for (const a of [from, from + len]) { const m = add(g, new T.ShapeGeometry(s), mat); m.rotation.x = Math.atan2(Math.cos(a), -Math.sin(a)); }
      }
    }
  }
  spin([[.3, -.75], [3.85, -.75], [3.85, -.1], [2.75, -.1], [2.75, -.4], [.3, -.4]], M.steel);                 // front plate, recessed inside
  spin([[3.86, -.8], [4.3, -.8], [4.3, .75], [3.86, .75]], M.dull);                                           // knurled clamping ring
  spin([[3.3, -.08], [3.85, -.08], [3.85, 1.25], [3.6, 1.25], [1.6, 4.1], [.5, 4.1], [.5, 3.9], [1.5, 3.9], [3.3, 1.15]], M.steel);   // flange and cone
  for (let i = 0; i < 120; i++) {
    const a = i / 120 * 2 * Math.PI, y = Math.sin(a), z = Math.cos(a), inWedge = y > -.82 * Math.abs(z) && z < .07 && !(y < 0 && z > -.5);
    for (const g of [closed, open]) if (g === closed || !inWedge) add(g, B(1.4, .06, .1), M.dull, -.02, y * 4.31, z * 4.31, -a + H).castShadow = false;
  }
  const body = new T.Group(); scene.add(body);
  // Collimator in the front plate; exit tube at the back, with the fluorescent screen that showed the beam was aligned
  along(body, .5, 1.25, M.dull, -.9); along(body, .09, .06, M.dark, -.26);
  along(body, 1.6, .12, M.steel, 4.16); { const t = new T.CylinderGeometry(.68, .68, .95, 48, 1, true); add(body, t, M.steel, 4.65, 0, 0, 0, 0, H); } along(body, .62, .05, M.brass, 4.75);
  // Hose nozzle for the damp hydrogen, on the upper part of the cone
  { const n = new T.Group(); n.position.set(3.15, 2.25, .2); n.rotation.z = -.62; body.add(n); for (let i = 0; i < 4; i++) add(n, new T.CylinderGeometry(.2 - i * .025, .27 - i * .025, .5, 24), M.steel, 0, .25 + i * .47, 0); }

  // Film platform, with films held on by the taped metal bracket. Its round cut-out sets what the film can see.
  add(body, B(.75, 4, 3.5), M.plate, FILM + .41, 0, 0); along(body, .5, 1.7, M.dull, 3.05);
  { const s = new T.Shape(); s.moveTo(-1.8, -2.05); s.lineTo(1.8, -2.05); s.lineTo(1.8, 2.05); s.lineTo(-1.8, 2.05); s.closePath();
    const hole = new T.Path(); for (let i = 0; i <= 90; i++) { const a = -i / 90 * 2 * Math.PI, r = DNA.openingEdge(a) / 10; hole[i ? 'lineTo' : 'moveTo'](r * Math.cos(a), r * Math.sin(a)); } s.holes.push(hole);
    add(body, new T.ShapeGeometry(s, 48), M.tape, FILM - .03, 0, 0, 0, -H, 0); }
  for (const z of [-1.8, 1.8]) add(body, B(.7, 4.1, .06), M.tape, FILM + .3, 0, z); for (const y of [-2.05, 2.05]) add(body, B(.7, .06, 3.6), M.tape, FILM + .3, y, 0);
  const filmMat = new T.MeshBasicMaterial({ toneMapped: false }), film = new T.Mesh(new T.PlaneGeometry(2, 2), filmMat); film.rotation.y = -H; film.position.x = FILM - .01; body.add(film);

  // Fibre across the opening, held by two drops of glue
  const fibre = new T.Group(); scene.add(fibre);
  add(fibre, C(.018, .8, 10), M.fibre); for (const y of [-.36, .36]) add(fibre, new T.SphereGeometry(.06, 16, 12), M.glue, -.02, y, 0);

  // Stand: U-shaped yoke on a painted base with a channel underneath
  { const s = new T.Shape(); s.absarc(0, 0, 4.15, Math.PI - .12, 2 * Math.PI + .12, false); s.absarc(0, 0, 3.72, 2 * Math.PI + .12, Math.PI - .12, true);
    const g = new T.ExtrudeGeometry(s, { depth: .7, bevelEnabled: false, curveSegments: 48 }); add(scene, g, M.steel, .95, 0, 0, 0, H, 0); }
  add(scene, B(1.3, 1, 2.6), M.steel, 1.3, -4.3, 0); along(scene, .13, .8, M.brass, 2.2, -4.2, 0);
  add(scene, B(2, 2.4, 2.4), M.paint, 1.3, -5.9, 0); add(scene, B(7, 1, 7.6), M.paint, 1.3, -7.4, 0);
  for (const z of [-3.35, 3.35]) add(scene, B(7, 1.5, .9), M.paint, 1.3, -8.5, z);

  const beamMat = new T.MeshBasicMaterial({ color: 0x8fe6ff, transparent: true, opacity: .55, blending: T.AdditiveBlending, depthWrite: false });
  const beam = along(scene, .022, 14, beamMat, -.2); beam.castShadow = beam.receiveShadow = false;
  const rayGeo = C(.009, 1, 6); rayGeo.translate(0, .5, 0); const rays = [];
  for (let i = 0; i < 60; i++) { const m = new T.Mesh(rayGeo, beamMat.clone()); m.visible = false; scene.add(m); rays.push(m); }
  const up = new T.Vector3(0, 1, 0), tmp = new T.Vector3();

  const controls = new T.OrbitControls(camera, canvas);
  controls.enableZoom = false; controls.enablePan = false; controls.maxPolarAngle = 1.7; canvas.style.touchAction = 'pan-y';
  const views = { whole: [[-17, 9, -22], [.9, -2.6, 0]], back: [[19, 8, -20], [.9, -2.6, 0]], crystal: [[-1.7, 1.7, -6], [.65, 0, 0]] };
  let dirty = true, tex = null; controls.addEventListener('change', () => dirty = true);
  function zoom(f) { camera.position.sub(controls.target).multiplyScalar(f).clampLength(3, 60).add(controls.target); controls.update(); dirty = true; }
  function view(n) { const [p, t] = views[n]; camera.position.set(...p); controls.target.set(...t); zoom(camera.aspect < 1.1 ? 1.1 / camera.aspect : 1); }
  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); dirty = true; }
  function setOpen(on) { open.visible = on; closed.visible = !on; dirty = true; }
  new ResizeObserver(resize).observe(canvas); resize(); view('whole'); setOpen(true);

  return {
    view, zoom, setOpen, setCamera() {}, setCrystal() {},
    setFilm(source) { if (tex) tex.dispose(); tex = new T.CanvasTexture(source); tex.encoding = T.sRGBEncoding; tex.generateMipmaps = false; tex.minFilter = T.LinearFilter; filmMat.map = tex; filmMat.needsUpdate = true; dirty = true; },
    filmChanged() { if (tex) tex.needsUpdate = true; dirty = true; },
    setPose(phi, a1, a2) { fibre.rotation.z = a2 * D; dirty = true; },
    setRunning(on) { beamMat.opacity = on ? .85 : .5; dirty = true; },
    setRays(list) { rays.forEach((m, i) => { const r = list[i]; m.visible = !!r; if (!r) return; m.quaternion.setFromUnitVectors(up, tmp.set(...r.s)); m.scale.set(1, r.len / 10, 1); m.material.opacity = r.a; }); dirty = true; },
    render() { if (dirty) { dirty = false; renderer.render(scene, camera); } }
  };
}
