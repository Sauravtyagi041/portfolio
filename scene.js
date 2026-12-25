/* 3D desk scene. Loaded only when the section is near the screen. Needs THREE (r149). */
window.startDesk = function (host, api) {
  THREE.ColorManagement.legacyMode = false; /* treat hex colours as sRGB */
  const T = THREE, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const R = new T.WebGLRenderer({ antialias: true, alpha: true });
  R.outputEncoding = T.sRGBEncoding;
  R.toneMapping = T.ACESFilmicToneMapping;
  R.toneMappingExposure = 1.35;
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFSoftShadowMap;
  host.prepend(R.domElement);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 50);
  const world = new T.Group();
  scene.add(world);

  /* Lights */
  scene.add(new T.HemisphereLight('#ffd9cc', '#3a1230', .75));
  const key = new T.DirectionalLight('#fff0e6', 1.7);
  key.position.set(2.5, 6, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -3, right: 3, top: 4, bottom: -2 });
  key.shadow.bias = -.0006;
  key.shadow.normalBias = .03;
  scene.add(key);
  const rim = new T.PointLight('#ff5f7d', 2.6, 12), rim2 = new T.PointLight('#a56bff', 2.2, 12), glow = new T.PointLight('#ffb08f', .9, 4);
  rim.position.set(-3, 3, -2.4);
  rim2.position.set(3.6, 2.6, -2.6);
  glow.position.set(.95, 1.95, .35);
  scene.add(rim, rim2);
  world.add(glow);

  /* Helpers */
  const mat = (c, r = .6, m = 0, more = {}) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...more });
  const mesh = (geo, m, p, parent, shadow = true) => {
    const o = new T.Mesh(geo, m);
    if (p) o.position.copy(p);
    o.castShadow = o.receiveShadow = shadow;
    parent.add(o);
    return o;
  };
  const slab = (w, h, d, r = .05) => {
    const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r, b = Math.min(.025, d / 3);
    s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI);
    s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5); s.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2);
    const g = new T.ExtrudeGeometry(s, { depth: d - b * 2, bevelSize: b * .6, bevelThickness: b, bevelSegments: 3, curveSegments: 8 });
    g.translate(0, 0, -d / 2 + b);
    return g;
  };
  const ball = (r, w = 32) => new T.SphereGeometry(r, w, w * .75 | 0);
  const floaters = [];
  const floaty = (g, amp, seed) => { floaters.push({ g, p: g.position.clone(), r: g.rotation.clone(), amp, seed }); return g; };
  const group = (x, y, z, parent = world) => { const g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g; };

  const skin = mat('#bd8058', .55), shirt = mat('#6d1f33', .72), shirtDark = mat('#4c1423', .72), hair = mat('#17100f', .5), dark = mat('#241a2b', .6), white = mat('#fff3ec', .4), hot = mat('#ff9e80', .45), metal = mat('#8d8296', .3, .8), wood = mat('#f3ded2', .5);

  /* Floor */
  const disc = mesh(new T.CylinderGeometry(2.2, 2.3, .14, 72), mat('#3b1730', .5), V(.55, -.07, 0), world);
  disc.castShadow = false;
  const ring = mesh(new T.TorusGeometry(2.25, .022, 10, 100), new T.MeshBasicMaterial({ color: '#ff9e80' }), V(.55, .0, 0), world, false);
  ring.rotation.x = Math.PI / 2;

  /* Desk */
  mesh(slab(1.75, 2.3, .09, .1), wood, V(1.38, 1.15, 0), world).rotation.x = Math.PI / 2;
  for (const [x, z] of [[.7, -.95], [.7, .95], [2.05, -.95], [2.05, .95]]) mesh(new T.CylinderGeometry(.035, .028, 1.12, 12), metal, V(x, .56, z), world);

  /* Monitor with a live canvas */
  const mon = floaty(group(1.72, 1.2, -.18), .5, 2);
  mon.rotation.y = -.87;
  floaters.at(-1).r = mon.rotation.clone();
  mesh(new T.CylinderGeometry(.26, .28, .035, 32), metal, V(0, .02, 0), mon);
  mesh(new T.CylinderGeometry(.04, .04, .4, 12), metal, V(0, .2, -.06), mon);
  mesh(slab(1.62, 1.0, .08, .06), dark, V(0, .82, -.02), mon);
  const cv = document.createElement('canvas');
  cv.width = 640; cv.height = 384;
  const c = cv.getContext('2d'), tex = new T.CanvasTexture(cv);
  tex.encoding = T.sRGBEncoding;
  tex.anisotropy = 8;
  mesh(new T.PlaneGeometry(1.5, .9), new T.MeshBasicMaterial({ map: tex, toneMapped: false }), V(0, .82, .035), mon, false);

  /* Keyboard, mug, duck, plant, books */
  const kb = floaty(group(.86, 1.22, .06), .35, 5);
  mesh(slab(.86, .32, .045, .04), dark, V(0, 0, 0), kb).rotation.set(-Math.PI / 2, 0, Math.PI / 2);
  const keys = [];
  const kg = new T.BoxGeometry(.055, .028, .055);
  for (let a = 0; a < 4; a++) for (let b = 0; b < 11; b++) keys.push(mesh(kg, (a * 7 + b * 3) % 9 === 0 ? hot : white, V(-.105 + a * .07, .034, -.36 + b * .072), kb));
  const mug = floaty(group(.98, 1.2, .86), .7, 8);
  mesh(new T.LatheGeometry([[0, 0], [.095, 0], [.105, .02], [.105, .22], [.09, .22], [.088, .04], [0, .035]].map(p => new T.Vector2(...p)), 32), hot, null, mug);
  mesh(new T.TorusGeometry(.06, .017, 10, 24), hot, V(.12, .11, 0), mug);
  mesh(new T.CircleGeometry(.088, 24), mat('#3a1c12', .3), V(0, .18, 0), mug, false).rotation.x = -Math.PI / 2;
  const steam = [0, 1, 2].map(() => mesh(ball(.035, 12), new T.MeshBasicMaterial({ color: '#fff', transparent: true }), null, mug, false));
  const duck = floaty(group(1.62, 1.2, .88), .8, 11), yel = mat('#ffd34d', .35), beak = mat('#ff7a3d', .4);
  duck.rotation.y = -.7;
  floaters.at(-1).r = duck.rotation.clone();
  mesh(ball(.13), yel, V(0, .1, 0), duck).scale.set(1, .8, 1.25);
  mesh(ball(.09), yel, V(0, .25, .07), duck);
  mesh(new T.ConeGeometry(.035, .08, 12), beak, V(0, .24, .18), duck).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) mesh(ball(.014, 10), hair, V(.045 * s, .28, .14), duck);
  mesh(new T.ConeGeometry(.045, .12, 12), yel, V(0, .17, -.17), duck).rotation.x = -.9;
  const plant = floaty(group(2.0, 1.2, -.92), .5, 14), leaf = mat('#5fae7b', .6);
  mesh(new T.CylinderGeometry(.12, .09, .2, 24), hot, V(0, .1, 0), plant);
  for (let i = 0; i < 9; i++) { const l = mesh(ball(.09, 14), leaf, V(Math.cos(i * 2.4) * .1, .33 + (i % 3) * .1, Math.sin(i * 2.4) * .1), plant); l.scale.set(.42, 1.5, .8); l.rotation.set(Math.sin(i * 2.4) * .6, -i * 2.4, -Math.cos(i * 2.4) * .6); }

  /* Character and chair turn together */
  const me = group(0, 0, 0), chair = floaty(group(0, 0, 0, me), .22, 17), body = group(0, 0, 0, me);
  mesh(slab(.72, .74, .13, .16), shirtDark, V(-.02, .82, 0), chair).rotation.x = Math.PI / 2;
  const back = mesh(slab(.66, .8, .1, .18), shirtDark, V(-.44, 1.32, 0), chair);
  back.rotation.set(0, Math.PI / 2, 0);
  mesh(new T.CylinderGeometry(.04, .04, .62, 14), metal, V(0, .45, 0), chair);
  for (let i = 0; i < 5; i++) { const a = i * 1.2566, l = mesh(new T.CapsuleGeometry(.03, .34, 4, 10), metal, V(Math.cos(a) * .19, .12, Math.sin(a) * .19), chair); l.rotation.set(0, -a, Math.PI / 2); mesh(ball(.055, 14), dark, V(Math.cos(a) * .38, .06, Math.sin(a) * .38), chair); }

  const torso = group(0, .95, 0, body);
  const tm = mesh(new T.CapsuleGeometry(.3, .4, 10, 32), shirt, V(0, .36, 0), torso);
  tm.scale.set(.86, 1, 1.2);
  for (let i = 0; i < 4; i++) mesh(ball(.017, 10), white, V(.262 - (i === 3 ? .012 : 0), .2 + i * .115, 0), torso);
  for (const s of [-1, 1]) { const k = mesh(slab(.2, .13, .035, .03), shirt, V(.13, .73, .1 * s), torso); k.rotation.set(.35 * s, Math.PI / 2 - .7 * s, -.5 * s); }
  mesh(new T.CylinderGeometry(.115, .13, .2, 20), skin, V(.01, .78, 0), torso);

  const head = group(.03, 1.17, 0, torso);
  const skull = mesh(ball(.36, 48), skin, null, head);
  skull.scale.set(.93, 1.1, .92);
  const jaw = mesh(ball(.27, 32), skin, V(.055, -.17, 0), head);
  jaw.scale.set(.95, .9, .95);
  const beard = mesh(new T.SphereGeometry(.276, 32, 14, 0, Math.PI * 2, Math.PI * .68, Math.PI * .32), mat('#7d5038', .9), V(.057, -.172, 0), head, false);
  beard.scale.set(.96, .91, .965);
  /* Hair: short sides, fuller top swept up at the front */
  const cap = mesh(new T.SphereGeometry(.378, 40, 24, 0, Math.PI * 2, 0, Math.PI * .5), hair, V(-.035, .045, 0), head);
  cap.scale.set(.96, 1.1, .97);
  cap.rotation.z = .52;
  const nape = mesh(ball(.33, 30), hair, V(-.1, -.02, 0), head);
  nape.scale.set(.86, .85, 1);
  for (let i = 0; i < 22; i++) { const a = i * 2.39996, q = Math.sqrt(i / 22) * .27, tuft = mesh(ball(.115, 16), hair, V(.03 + Math.cos(a) * q, .37 + Math.cos(q * 4) * .05 + (Math.cos(a) > .3 ? .035 : 0), Math.sin(a) * q * .95), head); tuft.scale.set(1.15, .8, 1); }
  const eyes = [], brows = [];
  for (const s of [-1, 1]) {
    const ear = mesh(ball(.085, 20), skin, V(-.02, -.02, .335 * s), head); ear.scale.set(.75, 1.15, .5);
    const e = group(.298, .03, .125 * s, head);
    e.rotation.y = -.3 * s;
    const w = mesh(ball(.068, 24), white, null, e, false); w.scale.set(.45, .95, 1);
    const p = mesh(ball(.036, 18), mat('#1c0f0c', .15), V(.02, 0, 0), e, false); p.scale.set(.6, 1, 1);
    mesh(ball(.01, 8), new T.MeshBasicMaterial({ color: '#fff' }), V(.042, .014, .012), e, false);
    eyes.push(e);
    const b = mesh(new T.CapsuleGeometry(.019, .1, 4, 10), hair, V(.318, .155, .13 * s), head, false);
    b.rotation.set(Math.PI / 2 + .1 * s, 0, 0); brows.push(b);
  }
  const nose = mesh(ball(.052, 20), skin, V(.352, -.065, 0), head, false); nose.scale.set(.95, 1.05, .85);
  const stache = mesh(new T.CapsuleGeometry(.014, .13, 4, 10), hair, V(.322, -.142, 0), head, false); stache.rotation.x = Math.PI / 2;
  const smile = mesh(new T.TorusGeometry(.075, .013, 8, 20, Math.PI * .8), mat('#7c3030', .5), V(.318, -.155, 0), head, false);
  smile.rotation.set(Math.PI + .314, Math.PI / 2, 0, 'YXZ');
  /* Headphones */
  const band = mesh(new T.TorusGeometry(.42, .026, 12, 40, Math.PI), dark, V(-.04, .06, 0), head); band.rotation.y = Math.PI / 2; band.scale.y = 1.1;
  for (const s of [-1, 1]) { mesh(new T.CylinderGeometry(.115, .115, .08, 28), hot, V(-.04, .0, .405 * s), head).rotation.x = Math.PI / 2; mesh(new T.CylinderGeometry(.075, .075, .09, 28), dark, V(-.04, .0, .415 * s), head).rotation.x = Math.PI / 2; }

  /* Limbs with two-bone IK */
  const up = V(0, 1, 0), limb = (r1, r2, a, b, m1, m2) => ({
    a, b, u: mesh(new T.CapsuleGeometry(r1, a, 6, 18), m1, null, body), l: mesh(new T.CapsuleGeometry(r2, b, 6, 18), m2, null, body)
  });
  const bone = (m, p, q) => { m.position.copy(p).add(q).multiplyScalar(.5); m.quaternion.setFromUnitVectors(up, q.clone().sub(p).normalize()); };
  const bend = (L, S, H, pole) => {
    const d = H.clone().sub(S), n = Math.min(d.length(), (L.a + L.b) * .999), dir = d.normalize();
    const x = (L.a * L.a - L.b * L.b + n * n) / (2 * n), h = Math.sqrt(Math.max(0, L.a * L.a - x * x));
    const side = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize();
    const E = S.clone().addScaledVector(dir, x).addScaledVector(side, h), end = S.clone().addScaledVector(dir, n);
    bone(L.u, S, E); bone(L.l, E, end);
    return end;
  };
  const arms = [-1, 1].map(s => { const hand = group(0, 0, 0, body); mesh(ball(.092, 20), skin, null, hand).scale.set(1.1, .75, .95); const f = []; for (let i = 0; i < 4; i++) { const g = mesh(new T.CapsuleGeometry(.021, .06, 4, 8), skin, V(.105, -.012, -.055 + i * .037), hand); g.rotation.z = Math.PI / 2 - .35; f.push(g); } mesh(new T.CapsuleGeometry(.023, .05, 4, 8), skin, V(.05, 0, -.085 * s), hand).rotation.x = .9 * s; return { s, hand, f, L: limb(.098, .082, .4, .42, shirt, shirt), at: V(.8, 1.32, .2 * s) }; });
  const legs = [-1, 1].map(s => { const shoe = group(0, 0, 0, body); mesh(new T.CapsuleGeometry(.09, .17, 6, 18), white, V(.09, .0, 0), shoe).rotation.z = Math.PI / 2; mesh(slab(.38, .2, .05, .09), hot, V(.08, -.075, 0), shoe).rotation.x = Math.PI / 2; return { s, shoe, L: limb(.135, .108, .52, .56, dark, dark), at: V(.55, .12, .2 * s) }; });

  /* Holograms, one per topic */
  const holo = group(-.75, 3.05, -1.1), H = [group(0, 0, 0, holo), group(0, 0, 0, holo), group(0, 0, 0, holo)];
  const word = (t, col) => { const k = document.createElement('canvas'); k.width = 256; k.height = 128; const q = k.getContext('2d'); q.font = '600 74px ui-monospace,Menlo,monospace'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = col; q.fillText(t, 128, 66); const x = new T.CanvasTexture(k); x.encoding = T.sRGBEncoding; const s = new T.Sprite(new T.SpriteMaterial({ map: x, transparent: true, toneMapped: false })); s.scale.set(.82, .41, 1); return s; };
  const tags = [['</>', '#ff9e80'], ['{ }', '#ffe0a3'], ['=>', '#7fd6d0'], ['<App>', '#c79bff']].map(([t, k], i) => { const s = word(t, k); s.userData.i = i; H[0].add(s); return s; });
  const pal = ['#ff9e80', '#ffe0a3', '#c79bff'], dots = [];
  for (let i = 0; i < 84; i++) { const k = i % 3, a = i * 2.4, r = Math.random() * .24; dots.push(mesh(ball(.027, 10), new T.MeshBasicMaterial({ color: pal[k] }), V([-.38, .36, .02][k] + Math.cos(a) * r, [-.14, .02, .36][k] + (Math.random() - .5) * .36, [.2, .24, -.3][k] + Math.sin(a) * r), H[1], false)); }
  const box = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1.3, 1.1, 1.1)), new T.LineBasicMaterial({ color: '#ff9e80', transparent: true, opacity: .45 })); H[1].add(box);
  let vals = [], bi = 0, bj = 0;
  const bars = Array.from({ length: 8 }, (_, i) => { const b = mesh(new T.BoxGeometry(.11, 1, .11), mat('#ff9e80', .4, 0, { emissive: '#ff6f4d', emissiveIntensity: .35 }), null, H[2], false); b.userData.x = i; return b; });
  const mix = () => { vals = bars.map((_, i) => i + 1).sort(() => Math.random() - .5); bi = bj = 0; bars.forEach((b, i) => b.userData.x = i); };
  mix();
  const sortStep = () => { if (bi >= 7) return mix(); if (vals[bj] > vals[bj + 1]) [vals[bj], vals[bj + 1]] = [vals[bj + 1], vals[bj]]; if (++bj >= 7 - bi) { bj = 0; bi++; } };

  /* Confetti for the dance */
  const conf = Array.from({ length: 70 }, (_, i) => { const m = mesh(new T.PlaneGeometry(.06, .035), new T.MeshBasicMaterial({ color: ['#ff9e80', '#ffe0a3', '#c79bff', '#7fd6d0', '#ff6f91'][i % 5], side: T.DoubleSide }), V((Math.random() - .4) * 4.4, Math.random() * 4, (Math.random() - .5) * 3), world, false); m.userData.v = .5 + Math.random(); m.visible = false; return m; });

  /* What the monitor shows */
  const code = [['#c79bff', 'function', '#ffe0a3', ' LandRisk() {'], ['#c79bff', '  const', '#fbeee8', ' [spot, setSpot] ='], ['#ff9e80', '    useState', '#fbeee8', '(here);'], ['#c79bff', '  const', '#fbeee8', ' score = risk('], ['#fbeee8', '    aqi, distance, ', '#7fd6d0', 'wind'], ['#fbeee8', '  );'], ['#c79bff', '  return', '#fbeee8', ' ('], ['#7fd6d0', '    <Map', '#fbeee8', ' onMove={setSpot}>'], ['#7fd6d0', '      <Score', '#fbeee8', ' value={score} />'], ['#7fd6d0', '    </Map>'], ['#fbeee8', '  );'], ['#ffe0a3', '}']];
  const screen = t => {
    c.fillStyle = '#1a0b1e'; c.fillRect(0, 0, 640, 384);
    c.fillStyle = '#2c1531'; c.fillRect(0, 0, 640, 34);
    ['#ff6f91', '#ffe0a3', '#7fd6a8'].forEach((k, i) => { c.fillStyle = k; c.beginPath(); c.arc(22 + i * 24, 17, 7, 0, 7); c.fill(); });
    c.font = '600 21px ui-monospace,Menlo,monospace'; c.textBaseline = 'middle';
    if (dance > .5) { for (let i = 0; i < 20; i++) { const h = 30 + Math.abs(Math.sin(t * 5 + i * 1.7) * Math.cos(t * 3.1 + i)) * 270; c.fillStyle = `hsl(${(i * 18 + t * 90) % 360} 90% 70%)`; c.fillRect(24 + i * 30, 366 - h, 22, h); } }
    else if (mode === 0) {
      let left = calm ? 999 : Math.floor(t * 17) % 300, y = 62;
      for (const row of code) { let x = 24; for (let i = 0; i < row.length; i += 2) { const s = row[i + 1].slice(0, Math.max(0, left)); left -= row[i + 1].length; c.fillStyle = row[i]; c.fillText(s, x, y); x += c.measureText(s).width; } if (left < 0) { if (t * 3 % 2 < 1.2) { c.fillStyle = '#ff9e80'; c.fillRect(x + 2, y - 12, 11, 24); } break; } y += 26.5; }
    } else if (mode === 1) {
      const grow = calm ? 1 : Math.min(1, (t * .22) % 1.4);
      c.strokeStyle = '#4c2a52'; c.lineWidth = 2; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(40, 80 + i * 66); c.lineTo(610, 80 + i * 66); c.stroke(); }
      for (let i = 0; i < 60; i++) { const x = i / 59; if (x > grow) break; c.fillStyle = '#c79bff'; c.beginPath(); c.arc(46 + x * 556, 330 - x * 210 + Math.sin(i * 7.3) * 44, 6, 0, 7); c.fill(); }
      c.strokeStyle = '#ff9e80'; c.lineWidth = 6; c.beginPath(); c.moveTo(46, 330); c.lineTo(46 + grow * 556, 330 - grow * 210); c.stroke();
      c.fillStyle = '#ffe0a3'; c.fillText('fitting a line', 44, 62);
    } else {
      const w = 62; vals.forEach((v, i) => { c.fillStyle = i === bj || i === bj + 1 ? '#ffe0a3' : i >= 8 - bi ? '#7fd6a8' : '#ff9e80'; c.fillRect(56 + i * 68, 366 - v * 32, w - 8, v * 32); });
      c.fillStyle = '#ffe0a3'; c.fillText('bubble sort', 44, 62);
    }
    tex.needsUpdate = true;
  };

  /* State */
  let mode = 0, zero = 0, zeroTo = 0, dance = 0, danceTo = 0, wave = 0, hop = 0, spin = 0, turn = 0, turnTo = 0, drag = null, lx = 0, ly = 0, on = false, raf = 0, last = 0, time = 0, sortAt = 0, shotAt = 0, W = 1, Hh = 1;
  const size = () => { W = host.clientWidth; Hh = host.clientHeight; if (!W) return; R.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); R.setSize(W, Hh); cam.aspect = W / Hh; const need = Math.max(4.05, 4.9 / cam.aspect); cam.position.set(1.0, 2.5, need / 2 / Math.tan(.2793)); cam.lookAt(.5, 1.75, 0); cam.updateProjectionMatrix(); };
  const ease = (a, b, dt, k = 7) => a + (b - a) * (1 - Math.exp(-dt * k));

  const pose = (t, dt) => {
    zero = ease(zero, zeroTo, dt, 2.4); dance = ease(dance, danceTo, dt, 5); wave = Math.max(0, wave - dt); hop = Math.max(0, hop - dt);
    if (!drag) turnTo *= Math.exp(-dt * .5);
    turn = ease(turn, turnTo, dt, 9);
    world.rotation.y = turn + (calm ? 0 : Math.sin(t * .35) * .07);
    for (const f of floaters) { const a = zero * f.amp; f.g.position.set(f.p.x + Math.sin(t * .7 + f.seed) * a * .5, f.p.y + a * (1.1 + Math.sin(t * .9 + f.seed * 2) * .5), f.p.z + Math.cos(t * .6 + f.seed) * a * .4); f.g.rotation.set(f.r.x + Math.sin(t * .5 + f.seed) * zero * .7, f.r.y + Math.sin(t * .4 + f.seed) * zero * .6, f.r.z + Math.cos(t * .6 + f.seed) * zero * .5); }
    if (hop > 0) duck.position.y += Math.abs(Math.sin(hop * 9)) * .22;
    spin = danceTo ? spin + dt * 2.2 * dance : ease(spin, Math.round(spin / 6.28319) * 6.28319, dt, 5);
    me.rotation.y = spin;
    const beat = Math.sin(t * 9), w = wave > 0 ? 1 : 0;
    body.position.set(-.1 * zero, zero * (.75 + Math.sin(t * .8) * .14) + dance * Math.abs(beat) * .07, 0);
    body.rotation.set(Math.sin(t * .5) * .22 * zero, 0, zero * (.3 + Math.sin(t * .6) * .14));
    torso.rotation.set(dance * beat * .13, 0, -.07 * (1 - dance) + Math.sin(t * 1.6) * .012);
    torso.scale.setScalar(1 + Math.sin(t * 1.6) * .006);
    /* Face the visitor when waving or chatting, otherwise glance between screen and visitor */
    const glance = w || zeroTo || danceTo ? 1.05 : .5 + Math.max(0, Math.sin(t * .45)) * .35;
    head.rotation.y = ease(head.rotation.y, -glance - lx * .32, dt, 5);
    head.rotation.z = ease(head.rotation.z, ly * .16 - .06 + dance * beat * .16, dt, 6);
    head.rotation.x = ease(head.rotation.x, dance * Math.cos(t * 4.5) * .22, dt, 6);
    const blink = !calm && t % 3.7 < .12 ? .1 : 1;
    eyes.forEach(e => e.scale.y = blink * (zero > .4 ? 1.22 : 1));
    brows.forEach(b => b.position.y = ease(b.position.y, .155 + (w || zeroTo ? .035 : 0), dt));
    const tr = torso.rotation.x, sh = s => V(.0, 1.6, .37 * s).applyAxisAngle(V(1, 0, 0), tr * .5);
    for (const a of arms) {
      const s = a.s, tap = Math.sin(t * 15 + s * 1.6) * .022 * (1 - zero) * (1 - dance);
      let to = V(.83, 1.335 + tap, .06 + .2 * s + Math.sin(t * 2.3 + s) * .055);
      if (dance > .05) to.lerp(V(.05 - .55 * s, 2.05 + s * beat * .34, .84 * s), dance);
      if (zero > .05) to.lerp(V(.05 - .5 * s + Math.sin(t * 1.1 + s) * .12, 1.9 + Math.sin(t * 1.4 + s * 2) * .22, .78 * s), zero);
      if (w && s > 0) to = V(-.5 + Math.sin(t * 11) * .13, 2.25, .62);
      a.at.lerp(to, 1 - Math.exp(-dt * 11));
      const end = bend(a.L, sh(s), a.at, V(-.35, -.75, .55 * s));
      a.hand.position.copy(end); a.hand.rotation.set(0, 0, w && s > 0 ? 1.45 : dance * 1.1 + zero * .6);
      a.f.forEach((f, i) => f.position.y = -.012 + Math.sin(t * 19 + i * 1.9 + s) * .014 * (1 - zero));
    }
    for (const l of legs) {
      const to = V(.56, .13 + dance * Math.max(0, beat * l.s) * .14, .2 * l.s).lerp(V(.5 + Math.sin(t * 1.2 + l.s * 1.5) * .24, .28 + Math.cos(t + l.s) * .1, .24 * l.s), zero);
      l.at.lerp(to, 1 - Math.exp(-dt * 9));
      l.shoe.position.copy(bend(l.L, V(.02, .97, .17 * l.s), l.at, V(1, .8, 0)));
      l.shoe.rotation.z = -zero * .4;
    }
    keys.forEach((k, i) => k.position.y = .034 - (Math.sin(t * 15 + i * 2.7) > .93 ? .013 : 0) * (1 - zero) * (1 - dance));
    steam.forEach((s, i) => { const q = (t * .35 + i / 3) % 1; s.position.set(Math.sin(q * 5 + i) * .03, .22 + q * .42, 0); s.scale.setScalar(.6 + q * 1.3); s.material.opacity = (1 - q) * .38; });
    H.forEach((g, i) => { const k = ease(g.scale.x, i === mode ? 1 : .0001, dt, 6); g.scale.setScalar(k); g.visible = k > .01; });
    holo.position.y = 3.05 + Math.sin(t * 1.1) * .07;
    tags.forEach((s, i) => { const a = t * .7 + i * 1.57; s.position.set(Math.cos(a) * .52, Math.sin(t * 1.2 + i * 2) * .13 + (i % 2 ? .24 : -.18), Math.sin(a) * .52); });
    H[1].rotation.y = t * .5;
    if (t > sortAt) { sortAt = t + .3; sortStep(); }
    bars.forEach((b, v) => { const to = vals.indexOf(v + 1); b.userData.x = ease(b.userData.x, to, dt, 11); const h = .12 + v * .115; b.scale.y = h; b.position.set((b.userData.x - 3.5) * .155, h / 2 - .45, 0); });
    H[2].rotation.y = Math.sin(t * .6) * .35;
    const hue = t * .35 % 1;
    if (dance > .02) { rim.color.setHSL(hue, 1, .6); rim2.color.setHSL((hue + .4) % 1, 1, .6); glow.color.setHSL((hue + .7) % 1, 1, .6); ring.material.color.setHSL(hue, 1, .68); }
    else { rim.color.set('#ff5f7d'); rim2.color.set(zero > .3 ? '#5f9bff' : '#a56bff'); glow.color.set('#ffb08f'); ring.material.color.set('#ff9e80'); }
    conf.forEach((m, i) => { m.visible = dance > .1; if (!m.visible) return; m.position.y -= dt * m.userData.v; m.rotation.set(t * 3 + i, t * 2 + i, 0); if (m.position.y < 0) m.position.y = 4; });
    if (t > shotAt) { shotAt = t + 1 / 14; screen(t); }
  };
  const frame = now => {
    raf = 0;
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    if (!calm) time += dt;
    pose(calm ? 1 : time, calm ? 1 : dt);
    R.render(scene, cam);
    if (on && !calm) raf = requestAnimationFrame(frame);
  };
  const kick = () => { shotAt = 0; if (!raf) raf = requestAnimationFrame(frame); };

  /* Input */
  const ray = new T.Raycaster(), el = R.domElement;
  const under = e => { const b = el.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam); if (ray.intersectObject(duck, true).length) return 'duck'; return ray.intersectObject(body, true).length ? 'me' : ''; };
  const poke = what => { if (what === 'duck') { hop = .7; api.say('Quack. Did you check the base case?'); } if (what === 'me') { wave = 2.4; api.say('Hi, I’m Saurav. Nice to meet you!'); } if (what) kick(); };
  el.addEventListener('pointerdown', e => { drag = { x: e.clientX, from: turnTo, moved: 0 }; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => { if (drag) { const d = e.clientX - drag.x; drag.moved = Math.max(drag.moved, Math.abs(d)); turnTo = drag.from + d * .009; if (calm) kick(); } else if (e.pointerType === 'mouse') el.style.cursor = under(e) ? 'pointer' : 'grab'; });
  el.addEventListener('pointerup', e => { if (drag && drag.moved < 6) poke(under(e)); drag = null; });
  el.addEventListener('pointercancel', () => drag = null);
  addEventListener('pointermove', e => { lx = e.clientX / innerWidth * 2 - 1; ly = 1 - e.clientY / innerHeight * 2; }, { passive: true });
  new ResizeObserver(() => { size(); kick(); }).observe(host);
  new IntersectionObserver(e => { on = e.at(-1).isIntersecting; if (on) { last = performance.now(); kick(); } }, { threshold: .02 }).observe(host);
  size(); kick();
  return {
    mode(i) { mode = i; danceTo = 0; kick(); },
    zero() { zeroTo = zeroTo ? 0 : 1; if (zeroTo) danceTo = 0; kick(); return !!zeroTo; },
    dance() { danceTo = danceTo ? 0 : 1; if (danceTo) zeroTo = 0; kick(); return !!danceTo; },
    wave() { poke('me'); }
  };
};
