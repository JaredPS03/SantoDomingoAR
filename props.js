/* Cantera · utilería animada de cada escena (todo en metros, dentro del grupo `site`).
   update(ctx) recibe { s, P, time, inExp, h:{parte:altura}, hs:{parte:altura sólida}, k, camPos } y deja
   cada elemento en el estado que le toca a esa frase de la narración. */
window.CanteraProps = function (T, site, MODEL) {
  'use strict';
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
  const win = (p, a, b) => smooth((p - a) / (b - a));
  const band = (p, a, b, f = 0.12) => win(p, a, a + f) * (1 - win(p, b - f, b));
  const outBack = t => { const c = 1.70158, u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };
  const rng = seed => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const R = rng(4242);
  const V = new T.Vector3(), Q = new T.Quaternion(), E = new T.Euler(), MX = new T.Matrix4(), SC = new T.Vector3();
  const std = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.9 }, o || {}));
  const add = o => { site.add(o); return o; };
  function put(im, i, x, y, z, ry, sx, sy, sz, rx = 0, rz = 0) { im.setMatrixAt(i, MX.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), SC.set(sx, sy, sz))); }
  function inst(geo, mat, n, shadow = true) { const m = new T.InstancedMesh(geo, mat, n); m.castShadow = shadow; m.frustumCulled = false; for (let i = 0; i < n; i++) put(m, i, 0, -999, 0, 0, 0, 0, 0); site.add(m); return m; }
  function mergeBoxes(list) {
    const pos = [], nor = [];
    for (const [w, h, d, x, y, z, rz = 0] of list) {
      const g = new T.BoxGeometry(w, h, d).toNonIndexed(); g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, 0, rz)), new T.Vector3(1, 1, 1)));
      pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); return g;
  }
  const spriteSoft = MODEL.spriteTexture(true), spriteHard = MODEL.spriteTexture(false);
  const pointsList = [];
  function points(n, color, size, additive, sprite, vertexColors) {
    const geo = new T.BufferGeometry(), pos = new Float32Array(n * 3).fill(-999);
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    let col = null; if (vertexColors) { col = new Float32Array(n * 3).fill(1); geo.setAttribute('color', new T.BufferAttribute(col, 3)); }
    const mat = new T.PointsMaterial({ color, size, map: sprite, transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: true, vertexColors: !!vertexColors, blending: additive ? T.AdditiveBlending : T.NormalBlending });
    const p = new T.Points(geo, mat); p.frustumCulled = false; p.visible = false; site.add(p);
    const o = { p, pos, col, mat, geo, n, base: size }; pointsList.push(o); return o;
  }

  /* ================= mampostería: bloques que se colocan uno por uno ================= */
  const blockTex = (() => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'); const r = rng(9);
    g.fillStyle = '#d8ccab'; g.fillRect(0, 0, 128, 64);
    for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? 'rgba(90,70,40,.12)' : 'rgba(255,250,235,.14)'; g.fillRect(r() * 128, r() * 64, 2, 2); }
    const e = g.createLinearGradient(0, 0, 0, 64); e.addColorStop(0, 'rgba(255,250,230,.35)'); e.addColorStop(0.12, 'rgba(255,250,230,0)'); e.addColorStop(0.85, 'rgba(60,45,20,0)'); e.addColorStop(1, 'rgba(60,45,20,.45)');
    g.fillStyle = e; g.fillRect(0, 0, 128, 64);
    g.strokeStyle = 'rgba(60,45,20,.5)'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 125, 61);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
  })();
  const blockMat = new T.MeshStandardMaterial({ map: blockTex, roughness: 0.95 });
  const wall = (x0, z0, x1, z1, y0, y1, t) => ({ x0, z0, x1, z1, y0, y1, t });
  const box4 = (cx, cz, s, y0, y1, t) => { const h = s / 2; return [wall(cx - h, cz + h, cx + h, cz + h, y0, y1, t), wall(cx + h, cz + h, cx + h, cz - h, y0, y1, t), wall(cx + h, cz - h, cx - h, cz - h, y0, y1, t), wall(cx - h, cz - h, cx - h, cz + h, y0, y1, t)]; };
  const ring = (cx, cz, r, y0, y1, t, n = 20) => Array.from({ length: n }, (_, i) => { const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2; return wall(cx + Math.cos(a1) * r, cz - Math.sin(a1) * r, cx + Math.cos(a0) * r, cz - Math.sin(a0) * r, y0, y1, t); });
  const WALLS = {
    nave: [wall(-10, -71, -10, -7.5, 0, 17, 1.7), wall(10, -7.5, 10, -71, 0, 17, 1.7)],
    towerL: box4(-9, -3.2, 8, 0, 19.5, 1.6).concat(box4(-9, -3.2, 7.2, 20.05, 27.25, 1.2)),
    towerR: box4(9, -3.2, 8, 0, 19.5, 1.6).concat(box4(9, -3.2, 7.2, 20.05, 27.25, 1.2)),
    facade: [wall(-5, 0, 5, 0, 0, 19.3, 1.6)],
    wingL: [wall(-34, -0.4, -13, -0.4, 0, 13.5, 1.5), wall(-34, -16, -34, -0.4, 0, 13.5, 1.5)],
    convent: [wall(13, -4, 21, -4, 0, 15, 1.3), wall(21, 2, 48, 2, 0, 13.8, 1.5), wall(48, 2, 48, -26, 0, 13.8, 1.5)],
    rosario: ring(24, -11, 4.9, 13.8, 16.3, 1.0)
  };
  const CH = 1.0;
  const masonry = {};
  for (const [name, walls] of Object.entries(WALLS)) {
    const blocks = [];
    walls.forEach((w, wi) => {
      const dx = w.x1 - w.x0, dz = w.z1 - w.z0, len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len, nx = -uz, nz = ux;
      const courses = Math.max(1, Math.round((w.y1 - w.y0) / CH)), ch = (w.y1 - w.y0) / courses;
      for (let c = 0; c < courses; c++) {
        let a = c % 2 ? -0.9 : 0;
        while (a < len - 0.05) {
          const L = 1.7 + R() * 0.9, s0 = Math.max(0, a), s1 = Math.min(len, a + L);
          if (s1 - s0 > 0.4) {
            const mid = (s0 + s1) / 2, frac = c % 2 ? 1 - mid / len : mid / len;
            blocks.push({ x: w.x0 + ux * mid + nx * (0.06 - w.t / 2), z: w.z0 + uz * mid + nz * (0.06 - w.t / 2), y: w.y0 + c * ch, ch, len: (s1 - s0) * 0.96, t: w.t, ry: Math.atan2(-uz, ux), nx, nz, key: w.y0 + c * ch + ch * (0.15 + frac * 0.85), jit: R() - 0.5, tone: 0.86 + R() * 0.2 });
          }
          a += L;
        }
      }
    });
    const geo = new T.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0);
    const im = inst(geo, blockMat, blocks.length);
    im.instanceColor = new T.InstancedBufferAttribute(new Float32Array(blocks.length * 3).fill(1), 3);
    masonry[name] = { im, blocks, lastH: -1, lastHs: -1 };
  }
  const FRESH = new T.Color(0xffe3a6), TMP = new T.Color();
  function updateMasonry(name, h, hs, on) {
    const m = masonry[name]; if (!m) return;
    if (!on) { if (m.im.visible) m.im.visible = false; m.lastH = -1; return; }
    m.im.visible = true;
    if (Math.abs(h - m.lastH) < 1e-4 && Math.abs(hs - m.lastHs) < 1e-4) return;
    m.lastH = h; m.lastHs = hs;
    m.blocks.forEach((b, i) => {
      const a = clamp((h - b.key) / (b.ch * 1.1));
      if (a <= 0 || b.y + b.ch <= hs + 1e-3) { put(m.im, i, 0, -999, 0, 0, 0, 0, 0); return; }
      const fall = 1 - outBack(a), out = (1 - a) * 1.4;
      put(m.im, i, b.x + b.nx * out, b.y + fall * 3.4, b.z + b.nz * out, b.ry + (1 - a) * b.jit * 1.2, b.len * (0.75 + 0.25 * a), b.ch * 0.93, b.t + 0.04, (1 - a) * b.jit * 0.5);
      TMP.setRGB(b.tone, b.tone, b.tone).lerp(FRESH, (1 - a) * 0.85);
      m.im.setColorAt(i, TMP);
    });
    m.im.instanceMatrix.needsUpdate = true; m.im.instanceColor.needsUpdate = true;
  }

  /* ================= gente (instanciada): aldeanos, frailes, canteros, soldados ================= */
  const people = [];
  const role = (r, n, f) => { for (let i = 0; i < n; i++) people.push(Object.assign({ role: r, i }, f(i))); };
  const HUTS = [[11, 9], [16, 13], [21, 8], [14, 18], [24, 15], [19, 21]];
  role('villager', 8, i => ({ a: HUTS[i % 6], b: HUTS[(i + 2) % 6], sp: 0.05 + R() * 0.05, ph: R() * 2, body: [0xece4cf, 0xb5523a, 0xe9dfc6, 0x8a5a3a][i % 4], hat: i % 3 === 0 ? 'wide' : 'none' }));
  role('friar', 8, i => ({ col: i % 2, row: Math.floor(i / 2), body: 0xf2efe6, cape: true, hat: 'hood' }));
  role('worker', 18, i => { const xa = -30 + R() * 60; return { xa, xb: xa + 5 + R() * 10, z: 3 + R() * 7, sp: 0.2 + R() * 0.25, ph: R() * 2, body: i % 4 === 0 ? 0xb5523a : 0xe9e1cc, hat: i % 2 ? 'wide' : 'none', load: R() < 0.55 }; });
  role('realista', 12, i => ({ col: i % 4, row: Math.floor(i / 4), body: 0xe8e4da, sash: 0x9c2a22, hat: 'tall', rifle: true }));
  role('insurgente', 12, i => ({ col: i % 4, row: Math.floor(i / 4), body: 0x9b7a54, hat: 'wide', rifle: true }));
  const NP = people.length;
  const bodyGeo = new T.CylinderGeometry(0.2, 0.3, 1.05, 8); bodyGeo.translate(0, 0.52, 0);
  const pBody = inst(bodyGeo, std(0xffffff), NP);
  const pHead = inst(new T.SphereGeometry(0.16, 10, 8), std(0x6b4630), NP);
  const pWide = inst(new T.CylinderGeometry(0.38, 0.38, 0.05, 12), std(0xc9a865), NP);
  const pTall = inst(new T.CylinderGeometry(0.15, 0.17, 0.36, 10), std(0x1d1d22), NP);
  const pHood = inst(new T.ConeGeometry(0.22, 0.38, 10), std(0x1c1a18), NP);
  const capeGeo = new T.CylinderGeometry(0.27, 0.36, 0.85, 10, 1, true); capeGeo.translate(0, 0.45, 0);
  const pCape = inst(capeGeo, std(0x1c1a18, { side: T.DoubleSide }), NP);
  const pLoad = inst(new T.BoxGeometry(1, 1, 1), std(0xcfc29a), NP);
  people.forEach((p, i) => pBody.setColorAt(i, new T.Color(p.body)));
  const hideP = i => { for (const m of [pBody, pHead, pWide, pTall, pHood, pCape, pLoad]) put(m, i, 0, -999, 0, 0, 0, 0, 0); };
  function drawPerson(i, p, x, z, ry, vis, moving, time) {
    if (vis <= 0.001) { hideP(i); return; }
    const s = vis * 1.7, bob = moving ? Math.abs(Math.sin(time * 11 + i)) * 0.12 : 0;
    put(pBody, i, x, bob, z, ry, s, s, s);
    put(pHead, i, x, 1.2 * s + bob, z, ry, s, s, s);
    put(pWide, i, x, 1.34 * s + bob, z, ry, p.hat === 'wide' ? s : 0, s, p.hat === 'wide' ? s : 0);
    put(pTall, i, x, 1.48 * s + bob, z, ry, p.hat === 'tall' ? s : 0, p.hat === 'tall' ? s : 0, p.hat === 'tall' ? s : 0);
    put(pHood, i, x, 1.3 * s + bob, z, ry, p.hat === 'hood' ? s : 0, p.hat === 'hood' ? s : 0, p.hat === 'hood' ? s : 0);
    put(pCape, i, x, 0.28 * s + bob, z, ry, p.cape ? s : 0, p.cape ? s : 0, p.cape ? s : 0);
    if (p.rifle) put(pLoad, i, x + Math.cos(ry) * 0.25, 1.2 * s + bob, z - Math.sin(ry) * 0.25, ry, 0.06 * s, 1.3 * s, 0.06 * s, 0, 0.25);
    else if (p.load) put(pLoad, i, x, 1.5 * s + bob, z, ry, 0.55 * s, 0.3 * s, 0.38 * s);
    else put(pLoad, i, 0, -999, 0, 0, 0, 0, 0);
  }
  function march(fromX, fromZ, toX, toZ, u, p, spacing) {
    const delay = (p.row * 4 + p.col) * 0.035, k = clamp((u - delay) / (1 - 0.5));
    const tx = toX + p.col * spacing, tz = toZ + p.row * spacing, sx = fromX + p.col * spacing - p.row * 1.4, sz = fromZ + p.row * spacing;
    return { x: lerp(sx, tx, smooth(k)), z: lerp(sz, tz, smooth(k)), moving: k > 0 && k < 1, ry: Math.atan2(-(tz - sz), tx - sx) };
  }
  function updatePeople(c) {
    const { s, P, time, inExp } = c;
    people.forEach((p, i) => {
      if (!inExp) { hideP(i); return; }
      if (p.role === 'villager') {
        const vis = s === 0 ? win(P, 1.05, 1.5) : s === 1 ? 1 - win(P, 0, 0.5) : 0;
        let u = (time * p.sp + p.ph) % 2; u = u > 1 ? 2 - u : u;
        const x = lerp(p.a[0], p.b[0], u) + 1.6, z = lerp(p.a[1], p.b[1], u) + 1.2;
        drawPerson(i, p, x, z, Math.atan2(-(p.b[1] - p.a[1]), p.b[0] - p.a[0]), vis, true, time); return;
      }
      if (p.role === 'friar') {
        let u = -1, vis = 0;
        if (s === 1) { u = win(P, 0.1, 1.0); vis = 1; }
        else if (s === 2) { u = 1; vis = 1 - win(P, 0, 0.4); }
        else if (s === 3) { u = win(P, 2.0, 2.7); vis = win(P, 2.0, 2.1); }
        else if (s === 7) { u = win(P, 0.05, 0.9); vis = 1 - win(P, 3.0, 3.4); }
        if (vis <= 0) { hideP(i); return; }
        const m = march(-26, 24, -3, 10.5, u, p, 1.5);
        drawPerson(i, p, m.x, m.z, m.moving ? m.ry : Math.PI / 2, vis, m.moving, time); return;
      }
      if (p.role === 'worker') {
        const vis = s === 2 ? win(P, 0, 0.3) : s === 3 ? 1 : s === 4 ? 1 - win(P, 2.9, 3.3) : 0;
        if (vis <= 0) { hideP(i); return; }
        const fast = s === 3 && P > 1 && P < 2 ? 2.2 : 1;
        let u = (time * p.sp * fast + p.ph) % 2; const dir = u > 1 ? -1 : 1; u = u > 1 ? 2 - u : u;
        drawPerson(i, p, lerp(p.xa, p.xb, u), p.z, dir > 0 ? 0 : Math.PI, vis, true, time); return;
      }
      if (p.role === 'realista' || p.role === 'insurgente') {
        if (s !== 6) { hideP(i); return; }
        const L = p.role === 'realista';
        const inU = win(P, L ? 1.0 : 1.15, L ? 1.7 : 1.85), outU = win(P, 3.0, 3.6);
        if (outU >= 1) { hideP(i); return; }
        const m = L ? march(-34, 28, -13, 13, inU, p, 1.5) : march(30, 32, 6, 14, inU, p, 1.5);
        let x = m.x, z = m.z, moving = m.moving, ry = m.moving ? m.ry : Math.PI / 2;
        if (outU > 0) { x += (L ? -30 : 30) * outU; z += 12 * outU; moving = true; ry = L ? Math.PI : 0; }
        drawPerson(i, p, x, z, ry, 1, moving, time);
      }
    });
    for (const m of [pBody, pHead, pWide, pTall, pHood, pCape, pLoad]) m.instanceMatrix.needsUpdate = true;
  }

  /* ================= escena 0: guajes, jacales y la guarnición mexica ================= */
  const trees = [];
  for (let i = 0; i < 24; i++) {
    let x, z; do { x = -44 + R() * 96; z = -60 + R() * 86; } while (Math.abs(x) < 12 && z > -10 && z < 30);
    trees.push({ x, z, h: 6 + R() * 5, d: R(), early: i < 10, lobes: Array.from({ length: 4 }, () => [(R() - 0.5) * 3, 0.55 + R() * 0.3, (R() - 0.5) * 3, 2 + R() * 1.4, 0.8 + R() * 0.5]) });
  }
  const trunkGeo = new T.CylinderGeometry(0.16, 0.3, 1, 6); trunkGeo.translate(0, 0.5, 0);
  const trunks = inst(trunkGeo, std(0x6b4f35), trees.length);
  const lobes = inst(new T.IcosahedronGeometry(1, 0), std(0xffffff, { flatShading: true, roughness: 0.95 }), trees.length * 4);
  trees.forEach((t, i) => t.lobes.forEach((_, k) => lobes.setColorAt(i * 4 + k, new T.Color().setHSL(0.21 + R() * 0.06, 0.42, 0.3 + R() * 0.1))));
  function updateTrees(c) {
    const { s, P, inExp, time } = c;
    const gA = !inExp ? 0 : s === 0 ? win(P, 0.15, 1.0) : s === 1 ? 1 - win(P, 0, 0.6) : 0;
    const gB = !inExp ? 0 : s === 0 ? win(P, 2.0, 2.8) : s === 1 ? 1 - win(P, 0, 0.6) : 0;
    trunks.visible = lobes.visible = gA + gB > 0.001;
    if (!trunks.visible) return;
    trees.forEach((t, i) => {
      const g = t.early ? gA : gB, k = smooth(g * 1.5 - t.d * 0.5), sway = Math.sin(time * 1.3 + i) * 0.04 * k;
      put(trunks, i, t.x, 0, t.z, 0, k, t.h * 0.6 * k, k, sway, 0);
      t.lobes.forEach(([ox, oy, oz, sz, sy], j) => put(lobes, i * 4 + j, t.x + ox * k + sway * 4, t.h * oy * k + 1, t.z + oz * k, j, sz * k, sz * sy * 0.6 * k, sz * k));
    });
    trunks.instanceMatrix.needsUpdate = lobes.instanceMatrix.needsUpdate = true;
  }
  const hutWall = new T.CylinderGeometry(1.6, 1.7, 1.9, 10); hutWall.translate(0, 0.95, 0);
  const hutRoof = new T.ConeGeometry(2.3, 2.0, 10); hutRoof.translate(0, 2.9, 0);
  const hutsW = inst(hutWall, std(0xa8835a), HUTS.length), hutsR = inst(hutRoof, std(0xc8a35c, { flatShading: true }), HUTS.length);
  const temple = new T.Group(); add(temple); temple.position.set(-20, 0, -6);
  [[11, 2.2, 11, 0], [8, 2.2, 8, 2.2], [5, 2.2, 5, 4.4]].forEach(([w, h, d, y]) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d).translate(0, h / 2, 0), std(0xb59c74)); m.position.y = y; m.castShadow = m.receiveShadow = true; temple.add(m); });
  const shrine = new T.Mesh(new T.BoxGeometry(3, 2.4, 3).translate(0, 1.2, 0), std(0xd8c9a2)); shrine.position.y = 6.6; temple.add(shrine);
  const shrineRoof = new T.Mesh(new T.ConeGeometry(2.4, 2, 4).translate(0, 1, 0).rotateY(Math.PI / 4), std(0xc8a35c, { flatShading: true })); shrineRoof.position.y = 9; temple.add(shrineRoof);
  const banner = new T.Mesh(new T.PlaneGeometry(1.4, 2.2).translate(0.7, 0, 0), std(0xb33a2a, { side: T.DoubleSide })); banner.position.set(1.6, 10.5, 1.6); temple.add(banner);
  const hearth = points(60, 0x9c968c, 2.6, false, spriteSoft);
  function updateVillage(c) {
    const { s, P, inExp, time } = c;
    const k = !inExp ? 0 : s === 0 ? win(P, 1.0, 1.5) : s === 1 ? 1 - win(P, 0, 0.5) : 0;
    hutsW.visible = hutsR.visible = k > 0.001;
    if (hutsW.visible) { HUTS.forEach(([x, z], i) => { const g = smooth(k * 1.6 - i * 0.1); put(hutsW, i, x, 0, z, 0, g, g, g); put(hutsR, i, x, 0, z, 0, g, g, g); }); hutsW.instanceMatrix.needsUpdate = hutsR.instanceMatrix.needsUpdate = true; }
    const kt = !inExp ? 0 : s === 0 ? win(P, 1.4, 1.9) : s === 1 ? 1 - win(P, 0, 0.5) : 0;
    temple.visible = kt > 0.001; temple.scale.set(1, Math.max(0.001, kt), 1); banner.rotation.y = Math.sin(time * 2.2) * 0.3;
    hearth.p.visible = k > 0.01;
    if (hearth.p.visible) { for (let i = 0; i < hearth.n; i++) { const h = HUTS[i % 3], u = ((i * 0.137) + time * 0.08) % 1; hearth.pos[i * 3] = h[0] + 2.4 + Math.sin(u * 6 + i) * u; hearth.pos[i * 3 + 1] = 1 + u * 9; hearth.pos[i * 3 + 2] = h[1] + 2; } hearth.mat.opacity = 0.25 * k; hearth.geo.attributes.position.needsUpdate = true; }
  }

  /* ================= escena 1: la merced de tierras (pergamino) y la traza ================= */
  const parchTex = (() => {
    const c = document.createElement('canvas'); c.width = 420; c.height = 560; const g = c.getContext('2d'); const r = rng(3);
    const gr = g.createRadialGradient(210, 280, 60, 210, 280, 340); gr.addColorStop(0, '#f1e3bf'); gr.addColorStop(1, '#c9a96c');
    g.fillStyle = gr; g.fillRect(0, 0, 420, 560);
    g.fillStyle = '#3b2a14'; g.font = 'italic 600 34px Georgia, serif'; g.textAlign = 'center'; g.fillText('Merced de tierras', 210, 70);
    g.font = '600 46px Georgia, serif'; g.fillText('1551', 210, 128);
    g.strokeStyle = 'rgba(59,42,20,.55)'; g.lineWidth = 2;
    for (let y = 170; y < 450; y += 22) { g.beginPath(); let x = 40; g.moveTo(x, y); while (x < 380) { x += 6 + r() * 10; g.lineTo(x, y + (r() - 0.5) * 3); } g.stroke(); }
    g.font = 'italic 22px Georgia, serif'; g.fillText('Villa de Antequera', 210, 490);
    g.fillStyle = '#9c2a22'; g.beginPath(); g.arc(330, 500, 30, 0, 7); g.fill(); g.fillStyle = '#c8463a'; g.beginPath(); g.arc(326, 496, 18, 0, 7); g.fill();
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
  })();
  const parch = new T.Mesh(new T.PlaneGeometry(4.2, 5.6), new T.MeshBasicMaterial({ map: parchTex, side: T.DoubleSide, transparent: true, toneMapped: false }));
  parch.renderOrder = 6; add(parch);
  function updateParch(c) {
    const { s, P, inExp, time, camPos } = c;
    const k = inExp && s === 1 ? win(P, 1.0, 1.25) * (1 - win(P, 2.0, 2.35)) : 0;
    parch.visible = k > 0.001; if (!parch.visible) return;
    const down = win(P, 2.0, 2.35);
    parch.position.set(0, 13.5 + Math.sin(time * 1.4) * 0.3 - down * 12, 10);
    if (camPos) parch.lookAt(camPos);
    parch.rotateZ(Math.sin(time * 0.9) * 0.05);
    parch.scale.set(1 - down * 0.6, Math.max(0.02, win(P, 1.0, 1.25)) * (1 - down * 0.6), 1);
    parch.material.opacity = k;
  }
  const TRAZA = [
    [[-13, 0.8], [13, 0.8], [13, -7.2], [10, -7.2], [10, -72], [-10, -72], [-10, -7.2], [-13, -7.2], [-13, 0.8]],
    [[-34, -0.4], [-13, -0.4], [-13, -16], [-34, -16], [-34, -0.4]],
    [[21, 2], [48, 2], [48, -70], [13, -70], [13, -16], [21, -16], [21, 2]],
    [[24, -30], [44, -30], [44, -58], [24, -58], [24, -30]]
  ];
  const lineMat = new T.MeshBasicMaterial({ color: 0xffc766, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
  const fenceMat = new T.MeshBasicMaterial({ color: 0xffc766, map: MODEL.fenceTexture(), transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false });
  const stakeMat = std(0x9b7a4c);
  const trazaG = new T.Group(); add(trazaG);
  const segs = []; let total = 0;
  for (const poly of TRAZA) for (let i = 0; i < poly.length - 1; i++) {
    const [ax, az] = poly[i], [bx, bz] = poly[i + 1], len = Math.hypot(bx - ax, bz - az), rot = Math.atan2(-(bz - az), bx - ax);
    const strip = new T.Mesh(new T.PlaneGeometry(1, 0.5).rotateX(-Math.PI / 2).translate(0.5, 0, 0), lineMat);
    const fence = new T.Mesh(new T.PlaneGeometry(1, 1.8).translate(0.5, 0.9, 0), fenceMat);
    const stake = new T.Mesh(new T.BoxGeometry(0.14, 1.1, 0.14).translate(0, 0.55, 0), stakeMat);
    for (const m of [strip, fence]) { m.position.set(ax, 0.05, az); m.rotation.y = rot; trazaG.add(m); }
    stake.position.set(ax, 0, az); trazaG.add(stake);
    segs.push({ strip, fence, stake, start: total, len }); total += len;
  }
  function updateTraza(c) {
    const { s, P, inExp } = c;
    const q = !inExp ? 0 : s === 1 ? win(P, 2.0, 2.85) : s === 2 ? 1 : 0, alpha = !inExp ? 0 : s === 1 ? 1 : s === 2 ? 1 - win(P, 0.1, 0.8) : 0;
    trazaG.visible = alpha > 0.001 && q > 0.001; if (!trazaG.visible) return;
    lineMat.opacity = 0.95 * alpha; fenceMat.opacity = 0.6 * alpha;
    const D = q * total;
    for (const sg of segs) { const shown = clamp(D - sg.start, 0, sg.len); sg.strip.visible = sg.fence.visible = shown > 0.01; sg.strip.scale.x = sg.fence.scale.x = Math.max(0.001, shown); sg.stake.visible = D > sg.start; }
  }

  /* ================= escena 2: fuente y caño de agua potable, grúa de madera ================= */
  const fountain = new T.Group(); add(fountain); fountain.position.set(12, 0, 21);
  const basin = new T.Mesh(new T.CylinderGeometry(2.2, 2.4, 0.8, 8).translate(0, 0.4, 0), std(0x9d8f6e)); basin.castShadow = basin.receiveShadow = true; fountain.add(basin);
  const pillar = new T.Mesh(new T.CylinderGeometry(0.25, 0.32, 2.2, 8).translate(0, 1.1, 0), std(0xc9b98f)); fountain.add(pillar);
  const waterTop = new T.Mesh(new T.CircleGeometry(2.0, 24).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: 0x5aa6c8, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85 })); waterTop.position.y = 0.72; fountain.add(waterTop);
  const chanTex = (() => { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 16; const g = cv.getContext('2d'); g.fillStyle = '#3f8fb8'; g.fillRect(0, 0, 64, 16); g.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 6; i++) g.fillRect(i * 11, 3 + (i % 3) * 4, 6, 2); const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(12, 1); return t; })();
  const channel = new T.Group(); add(channel);
  const chanLen = 34, chanAng = Math.atan2(-(32 - 21), 44 - 12);
  const chanStone = new T.Mesh(new T.BoxGeometry(chanLen, 0.5, 1.1).translate(chanLen / 2, 0.25, 0), std(0xbfae86)); chanStone.receiveShadow = true;
  const chanWater = new T.Mesh(new T.PlaneGeometry(chanLen, 0.7).rotateX(-Math.PI / 2).translate(chanLen / 2, 0.52, 0), new T.MeshBasicMaterial({ map: chanTex, transparent: true, opacity: 0.9, toneMapped: false }));
  channel.add(chanStone, chanWater); channel.position.set(12, 0, 21); channel.rotation.y = chanAng; channel.visible = false;
  const jets = points(220, 0xcfefff, 0.45, true, spriteHard);
  function updateWater(c) {
    const { s, P, inExp, time } = c;
    const k = !inExp ? 0 : s === 2 ? win(P, 1.3, 1.6) : s === 3 ? 1 - win(P, 0, 0.3) : 0;
    const vis = clamp(k);
    fountain.visible = vis > 0.001; channel.visible = false; jets.p.visible = vis > 0.01;
    if (!fountain.visible) return;
    fountain.scale.set(1, Math.max(0.001, vis), 1); channel.scale.set(Math.max(0.001, s === 2 ? win(P, 1.4, 1.9) : 1), 1, 1);
    chanTex.offset.x = -time * 0.6;
    for (let i = 0; i < jets.n; i++) { const a = (i % 4) * Math.PI / 2 + 0.3, u = ((i / jets.n) + time * 0.7) % 1, r = u * 1.7; jets.pos[i * 3] = 12 + Math.cos(a) * r; jets.pos[i * 3 + 1] = 2.25 + u * 1.2 - u * u * 2.6; jets.pos[i * 3 + 2] = 21 + Math.sin(a) * r; }
    jets.mat.opacity = 0.9 * vis; jets.geo.attributes.position.needsUpdate = true;
  }
  const crane = new T.Group(); add(crane); crane.position.set(-11, 0, 10);
  const wood = std(0x7a5a38);
  const mast = new T.Mesh(new T.BoxGeometry(0.45, 21, 0.45).translate(0, 10.5, 0), wood); mast.castShadow = true; crane.add(mast);
  [[-1.6, 0], [1.6, 0], [0, -1.6]].forEach(([x, z]) => { const leg = new T.Mesh(new T.BoxGeometry(0.25, 8, 0.25).translate(0, 4, 0), wood); leg.position.set(x, 0, z); leg.lookAt(0, 8, 0); leg.rotateX(Math.PI / 2); crane.add(leg); });
  const boomPivot = new T.Group(); boomPivot.position.y = 20.5; crane.add(boomPivot);
  const boom = new T.Mesh(new T.BoxGeometry(14, 0.35, 0.35).translate(5.5, 0, 0), wood); boom.castShadow = true; boomPivot.add(boom);
  const rope = new T.Mesh(new T.BoxGeometry(0.05, 1, 0.05).translate(0, -0.5, 0), std(0x3a3026)); rope.position.x = 12; boomPivot.add(rope);
  const hook = new T.Mesh(new T.BoxGeometry(1.4, 0.8, 1.0), new T.MeshStandardMaterial({ map: blockTex })); boomPivot.add(hook);
  const wheel = new T.Mesh(new T.TorusGeometry(1.6, 0.12, 6, 20), wood); wheel.position.set(0, 1.8, 1.2); crane.add(wheel);
  function updateCrane(c) {
    const { s, P, inExp, time } = c;
    const k = !inExp ? 0 : s === 2 ? win(P, 1.85, 2.15) : s === 3 ? 1 : s === 4 ? 1 - win(P, 2.85, 3.2) : 0;
    crane.visible = k > 0.001; if (!crane.visible) return;
    crane.scale.set(1, Math.max(0.001, k), 1);
    const cyc = (time * 0.22) % 1, swing = Math.sin(cyc * Math.PI * 2);
    boomPivot.rotation.y = -0.4 + swing * 0.65;
    const drop = 6 + 12 * (0.5 + 0.5 * Math.cos(cyc * Math.PI * 4));
    rope.scale.y = drop; hook.position.set(12, -drop - 0.4, 0); wheel.rotation.z = time * 1.5;
  }

  /* ================= escena 3: San Pablo se derrumba, polvo, cohetes ================= */
  const SP = { x: 22, z: 24 };
  const sanPablo = new T.Group(); add(sanPablo); sanPablo.position.set(SP.x, 0, SP.z);
  const spBody = new T.Mesh(new T.BoxGeometry(9, 6.5, 7).translate(0, 3.25, 0), [MODEL.M.stone, MODEL.M.stone, MODEL.M.roof, MODEL.M.roof, MODEL.M.stone, MODEL.M.stone]); spBody.castShadow = true; sanPablo.add(spBody);
  const spBell = new T.Mesh(new T.BoxGeometry(3.4, 4, 0.8).translate(0, 2, 0), MODEL.M.plain); spBell.position.set(0, 6.5, 3.1); sanPablo.add(spBell);
  const spArch = new T.Mesh(new T.PlaneGeometry(1.1, 1.8), new T.MeshBasicMaterial({ color: 0x2b2116 })); spArch.position.set(0, 8.3, 3.52); sanPablo.add(spArch);
  const spDoor = new T.Mesh(new T.PlaneGeometry(1.8, 3), new T.MeshBasicMaterial({ color: 0x3a1d12 })); spDoor.position.set(0, 1.5, 3.52); sanPablo.add(spDoor);
  const rubble = [];
  for (let i = 0; i < 90; i++) rubble.push({ x: (R() - 0.5) * 8.5, y: R() * 9, z: (R() - 0.5) * 6.5, vx: (R() - 0.5) * 7, vz: (R() - 0.2) * 7, vy: R() * 3, r: R() * 6, sz: 0.6 + R() * 0.7 });
  const rub = inst(new T.BoxGeometry(1, 0.6, 0.7), blockMat, rubble.length);
  rub.instanceColor = new T.InstancedBufferAttribute(new Float32Array(rubble.length * 3).fill(0.82), 3);
  const QUAKES = [0.22, 0.62];
  function updateSanPablo(c) {
    const { s, P, inExp } = c;
    const show = inExp && s === 3 && P < 1.7;
    const up = win(P, 0, 0.12), collapsed = P >= 0.66;
    sanPablo.visible = show && !collapsed; sanPablo.scale.set(1, Math.max(0.001, up), 1);
    if (sanPablo.visible) { const wob = band(P, 0.22, 0.42, 0.05) + band(P, 0.62, 0.66, 0.02); sanPablo.rotation.z = Math.sin(P * 160) * 0.03 * wob; }
    rub.visible = show && collapsed;
    if (!rub.visible) return;
    const t = clamp((P - 0.66) / 0.3) * 1.6, sink = win(P, 1.2, 1.65);
    rubble.forEach((b, i) => {
      const y = Math.max(b.sz * 0.3, b.y + b.vy * t - 4.9 * t * t) - sink * 1.5, ground = y <= b.sz * 0.3 + 1e-3;
      const tt = ground ? Math.min(t, (b.vy + Math.sqrt(b.vy * b.vy + 4 * 4.9 * b.y)) / 9.8) : t;
      put(rub, i, SP.x + b.x + b.vx * tt * 0.6, y, SP.z + b.z + b.vz * tt * 0.6, b.r * tt, b.sz, b.sz, b.sz, b.r * tt * 0.7, 0);
    });
    rub.instanceMatrix.needsUpdate = true;
  }
  const dust = points(600, 0xcbb894, 2.4, false, spriteSoft);
  function updateDust(c) {
    const { s, P, inExp } = c;
    let k = -1, cx = 0, cz = 0, spread = 1;
    if (inExp && s === 3) {
      for (const q of QUAKES) if (P >= q && P < q + 0.3) { k = (P - q) / 0.3; }
      if (P >= 0.66 && P < 1.0) { k = (P - 0.66) / 0.34; cx = SP.x; cz = SP.z; spread = 0.5; }
    }
    dust.p.visible = k >= 0 && k < 1; if (!dust.p.visible) return;
    for (let i = 0; i < dust.n; i++) {
      const r1 = ((i * 0.618) % 1), r2 = ((i * 0.377) % 1), r3 = ((i * 0.153) % 1), a = r3 * Math.PI * 2, sp = (4 + r2 * 9) * spread;
      const bx = cx ? cx + (r1 - 0.5) * 9 : -36 + r1 * 86, bz = cz ? cz + (r2 - 0.5) * 7 : -8 + r2 * 14;
      dust.pos[i * 3] = bx + Math.cos(a) * sp * k; dust.pos[i * 3 + 1] = 0.3 + r2 * 6 * k + k * 3; dust.pos[i * 3 + 2] = bz + Math.sin(a) * sp * k;
    }
    dust.mat.opacity = 0.65 * (1 - k) * smooth(k * 8); dust.geo.attributes.position.needsUpdate = true;
  }
  const ROCKETS = 6, SPARKS = 80;
  const fw = points(ROCKETS * (SPARKS + 6), 0xffffff, 0.9, true, spriteHard, true);
  const FW_COL = [[1, 0.35, 0.6], [1, 0.82, 0.3], [0.4, 0.9, 0.55], [0.45, 0.7, 1], [1, 0.5, 0.25], [0.9, 0.5, 1]];
  const fwDirs = Array.from({ length: SPARKS }, (_, j) => { const u = R() * 2 - 1, a = R() * Math.PI * 2, r = Math.sqrt(1 - u * u); return [Math.cos(a) * r, u, Math.sin(a) * r]; });
  function updateFireworks(c) {
    const { s, P, inExp } = c;
    let u = -1;
    if (inExp && s === 3 && P >= 2.05) u = (P - 2.05) / 0.95;
    if (inExp && s === 4 && P >= 3.45) u = (P - 3.45) / 0.55;
    fw.p.visible = u >= 0 && u <= 1; if (!fw.p.visible) return;
    let idx = 0;
    for (let r = 0; r < ROCKETS; r++) {
      const t0 = r * 0.12, lt = (u - t0) / 0.42, cx = -14 + r * 6, cz = 6 + (r % 3) * 3, top = 32 + (r % 3) * 5, col = FW_COL[r];
      for (let j = 0; j < 6; j++, idx++) {
        const ok = lt > 0 && lt < 0.35; const k = clamp(lt / 0.35) - j * 0.03;
        fw.pos[idx * 3] = ok ? cx : 0; fw.pos[idx * 3 + 1] = ok ? 2 + (top - 2) * smooth(k) : -999; fw.pos[idx * 3 + 2] = ok ? cz : 0;
        fw.col[idx * 3] = 1; fw.col[idx * 3 + 1] = 0.85; fw.col[idx * 3 + 2] = 0.5;
      }
      for (let j = 0; j < SPARKS; j++, idx++) {
        const b = (lt - 0.35) / 0.65;
        if (b <= 0 || b >= 1) { fw.pos[idx * 3 + 1] = -999; continue; }
        const d = fwDirs[j], rr = 9 * Math.sqrt(b), fade = 1 - b;
        fw.pos[idx * 3] = cx + d[0] * rr; fw.pos[idx * 3 + 1] = top + d[1] * rr - 6 * b * b; fw.pos[idx * 3 + 2] = cz + d[2] * rr;
        fw.col[idx * 3] = col[0] * fade; fw.col[idx * 3 + 1] = col[1] * fade; fw.col[idx * 3 + 2] = col[2] * fade;
      }
    }
    fw.mat.opacity = 1; fw.geo.attributes.position.needsUpdate = true; fw.geo.attributes.color.needsUpdate = true;
  }

  /* ================= escena 4: luz sobre el remate y campanas ================= */
  const rayTex = (() => { const cv = document.createElement('canvas'); cv.width = 8; cv.height = 128; const g = cv.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,240,200,0)'); gr.addColorStop(0.6, 'rgba(255,230,170,.55)'); gr.addColorStop(1, 'rgba(255,230,170,.9)'); g.fillStyle = gr; g.fillRect(0, 0, 8, 128); return new T.CanvasTexture(cv); })();
  const rays = new T.Mesh(new T.CylinderGeometry(0.6, 4.5, 14, 24, 1, true).translate(0, 7, 0), new T.MeshBasicMaterial({ map: rayTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false }));
  rays.position.set(0, 20.5, 1.2); rays.renderOrder = 7; add(rays);
  const halo = new T.Sprite(new T.SpriteMaterial({ map: spriteSoft, color: 0xffe2a0, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
  halo.position.set(0, 22.4, 1.5); halo.scale.set(8, 8, 1); halo.renderOrder = 7; add(halo);
  function updateRays(c) {
    const { s, P, inExp, time } = c;
    const k = inExp && s === 4 ? band(P, 1.0, 2.05, 0.2) : 0;
    rays.visible = halo.visible = k > 0.001; if (!rays.visible) return;
    rays.material.opacity = k * (0.32 + 0.1 * Math.sin(time * 3)); rays.rotation.y = time * 0.2;
    halo.material.opacity = k * (0.45 + 0.1 * Math.sin(time * 4)); halo.scale.setScalar(4 + Math.sin(time * 2) * 0.5);
  }
  const bellGeo = new T.LatheGeometry([[0, 0], [0.55, 0], [0.5, 0.12], [0.38, 0.5], [0.3, 0.95], [0.12, 1.08], [0, 1.1]].map(([x, y]) => new T.Vector2(x, y)), 18); bellGeo.translate(0, -1.1, 0);
  const bellMat = new T.MeshStandardMaterial({ color: 0xb08a3e, metalness: 0.7, roughness: 0.35 });
  const bells = [-9, 9].map(x => { const piv = new T.Group(); piv.position.set(x, 24.9, 0.72); const b = new T.Mesh(bellGeo, bellMat); b.scale.setScalar(1.15); piv.add(b); add(piv); return piv; });
  function updateBells(c) {
    const { s, P, inExp, time, h } = c;
    const built = inExp && (s > 4 || (s === 4 && (h.towerR || 0) > 26)) && !(s === 7 && P > 3.2);
    bells.forEach((b, i) => {
      b.visible = built; if (!built) return;
      const ring = (s === 4 && P > 3.4) || (s === 6 && P > 3.05) || (s === 7 && P > 1.0 && P < 2.0) || (s === 3 && P > 2.05);
      b.rotation.x = ring ? Math.sin(time * 4.2 + i * 1.7) * 0.55 : Math.sin(time * 0.8 + i) * 0.03;
    });
  }

  /* ================= escena 5: interior dorado de la Capilla del Rosario ================= */
  const goldTex = (() => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const g = cv.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#fff1b8'); gr.addColorStop(1, '#b8862a'); g.fillStyle = gr; g.fillRect(0, 0, 256, 128); g.strokeStyle = 'rgba(120,80,20,.6)'; g.lineWidth = 3; for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16, 128); g.stroke(); } for (let j = 0; j < 6; j++) for (let i = 0; i < 16; i++) { g.beginPath(); g.arc(i * 16 + 8, j * 22 + 11, 5, 0, 7); g.stroke(); } const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; return t; })();
  const goldDome = new T.Mesh(new T.SphereGeometry(4.5, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshBasicMaterial({ map: goldTex, side: T.DoubleSide, transparent: true, toneMapped: false }));
  goldDome.position.set(24, 16.65, -11); goldDome.scale.y = 0.9; add(goldDome);
  const goldLight = new T.PointLight(0xffc760, 0, 30); goldLight.position.set(24, 18, -11); add(goldLight);
  const gold = points(320, 0xffcf6e, 0.7, true, spriteHard);
  function updateGold(c) {
    const { s, P, inExp, time } = c;
    const inner = inExp && s === 5 ? band(P, 1.0, 2.1, 0.2) : 0;
    goldDome.visible = inner > 0.001; goldDome.material.opacity = inner; goldLight.intensity = inner * 3;
    const vis = inExp && s === 5 ? win(P, 0.1, 0.3) * (1 - 0.6 * win(P, 2.2, 3)) : 0;
    gold.p.visible = vis > 0.001; if (!gold.p.visible) return;
    const swirl = 1 + inner * 2;
    for (let i = 0; i < gold.n; i++) { const a = ((i * 0.618) % 1) * 6.283 + time * (0.2 + ((i * 0.37) % 1) * 0.3) * swirl, r = 2.5 + ((i * 0.71) % 1) * 6.5 * (1 - inner * 0.5), y = 14 + (((i * 0.29) % 1) + time * 0.08) % 1 * 12; gold.pos[i * 3] = 24 + Math.cos(a) * r; gold.pos[i * 3 + 1] = y; gold.pos[i * 3 + 2] = -11 + Math.sin(a) * r; }
    gold.mat.opacity = vis; gold.geo.attributes.position.needsUpdate = true;
  }

  /* ================= escena 6: tiendas, caballos, cañones, humo, puerta clausurada ================= */
  const tentGeo = new T.ConeGeometry(1.6, 2.1, 4); tentGeo.translate(0, 1.05, 0); tentGeo.rotateY(Math.PI / 4);
  const TENTS = []; for (const z of [8, 14]) for (const x of [-18, -11, 10, 16, 22]) TENTS.push([x + (R() - 0.5) * 2, z + (R() - 0.5) * 2]);
  const tents = inst(tentGeo, std(0xa99a78, { flatShading: true }), TENTS.length);
  const horseGeo = mergeBoxes([[1.9, 0.85, 0.6, 0, 1.3, 0], [0.38, 0.9, 0.36, 0.95, 1.85, 0, -0.5], [0.7, 0.32, 0.32, 1.3, 2.25, 0], [0.16, 1.0, 0.16, 0.75, 0.5, 0.2], [0.16, 1.0, 0.16, 0.75, 0.5, -0.2], [0.16, 1.0, 0.16, -0.75, 0.5, 0.2], [0.16, 1.0, 0.16, -0.75, 0.5, -0.2], [0.12, 0.7, 0.12, -1.02, 1.1, 0, 0.4]]);
  const HORSES = [[22, 9, 0.3], [25, 10.5, -0.2], [28, 8.5, 0.5], [31, 10, 0.1], [19, 11, -0.4]];
  const horses = inst(horseGeo, std(0xffffff), HORSES.length);
  HORSES.forEach((_, i) => horses.setColorAt(i, new T.Color([0x5a3a22, 0x7a4f2e, 0x3b2b20, 0x8a6a48, 0x2d2420][i])));
  const cannons = [[-6, 18, 0.5], [5, 19, -0.4]].map(([x, z, r]) => {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = r + Math.PI / 2; add(g);
    const barrel = new T.Mesh(new T.CylinderGeometry(0.22, 0.32, 2.6, 12).rotateZ(Math.PI / 2 - 0.25), std(0x3a332c, { metalness: 0.5, roughness: 0.5 })); barrel.position.set(0.3, 1.1, 0); g.add(barrel);
    for (const zz of [-0.55, 0.55]) { const w = new T.Mesh(new T.CylinderGeometry(0.65, 0.65, 0.12, 14).rotateX(Math.PI / 2), std(0x5a4632)); w.position.set(0, 0.65, zz); g.add(w); }
    return { g, barrel };
  });
  const flash = points(40, 0xffc070, 2.8, true, spriteSoft);
  const smoke = points(160, 0x9c968c, 3.2, false, spriteSoft);
  const planks = [-1, 1].map(sg => { const m = new T.Mesh(new T.BoxGeometry(4.2, 0.35, 0.15), std(0x6a4a2c)); m.position.set(0, 3.2, 0.25); m.rotation.z = sg * 0.62; add(m); return m; });
  const flag = new T.Group(); add(flag); flag.position.set(-4, 0, 12);
  flag.add(new T.Mesh(new T.CylinderGeometry(0.06, 0.08, 9, 6).translate(0, 4.5, 0), std(0x5a4a36)));
  const cloth = new T.Mesh(new T.PlaneGeometry(2.6, 1.5, 8, 1).translate(1.3, 7.9, 0), std(0x8e2a22, { side: T.DoubleSide })); flag.add(cloth);
  function updateCamp(c) {
    const { s, P, inExp, time } = c;
    const camp = inExp && s === 6 ? win(P, 2.0, 2.3) * (1 - win(P, 3.0, 3.4)) : 0;
    tents.visible = horses.visible = flag.visible = camp > 0.001;
    if (tents.visible) {
      TENTS.forEach(([x, z], i) => { const g = smooth(camp * 1.6 - i * 0.05); put(tents, i, x, 0, z, 0, g, g, g); });
      HORSES.forEach(([x, z, r], i) => { const g = smooth(camp * 1.4 - i * 0.08); put(horses, i, x, 0, z, r, g, g, g, 0, Math.sin(time * 2 + i) * 0.03); });
      tents.instanceMatrix.needsUpdate = horses.instanceMatrix.needsUpdate = true;
      flag.scale.setScalar(camp); cloth.rotation.y = Math.sin(time * 2.4) * 0.25;
    }
    const war = inExp && s === 6 ? win(P, 0, 0.15) * (1 - win(P, 3.0, 3.4)) : 0;
    cannons.forEach((cn, i) => { cn.g.visible = war > 0.001; cn.g.scale.setScalar(Math.max(0.001, war)); const ph = (time * 0.5 + i * 0.5) % 1; cn.barrel.position.x = 0.3 - (ph < 0.08 ? (1 - ph / 0.08) * 0.35 : 0); });
    flash.p.visible = war > 0.01 && P < 2.0;
    if (flash.p.visible) { cannons.forEach((cn, i) => { const ph = (time * 0.5 + i * 0.5) % 1, on = ph < 0.1 ? 1 - ph / 0.1 : 0; for (let j = 0; j < 20; j++) { const idx = i * 20 + j, a = j * 0.9; flash.pos[idx * 3] = cn.g.position.x + Math.cos(a) * on * 1.2; flash.pos[idx * 3 + 1] = 1.4 + Math.sin(a) * on; flash.pos[idx * 3 + 2] = cn.g.position.z + 1.6 + (j % 3) * 0.3 * on; } }); flash.mat.opacity = 1; flash.geo.attributes.position.needsUpdate = true; }
    const sm = Math.max(war * 0.8, camp);
    smoke.p.visible = sm > 0.01;
    if (smoke.p.visible) { const src = [[-6, 18], [5, 19], [-13, 11], [13, 11], [21, 17]]; for (let i = 0; i < smoke.n; i++) { const f = src[i % 5], u = (((i * 0.618) % 1) + time * 0.09) % 1; smoke.pos[i * 3] = f[0] + Math.sin(u * 5 + i) * 1.2 * u + u * 3; smoke.pos[i * 3 + 1] = 0.8 + u * 12; smoke.pos[i * 3 + 2] = f[1] + (((i * 0.37) % 1) - 0.5) * 2 * u; } smoke.mat.opacity = 0.32 * sm; smoke.geo.attributes.position.needsUpdate = true; }
    const closed = inExp && s === 6 ? win(P, 2.62, 2.75) * (1 - win(P, 3.05, 3.2)) : 0;
    planks.forEach(p => { p.visible = closed > 0.001; p.scale.set(Math.max(0.001, closed), 1, 1); });
  }

  /* ================= escena 7: barrido de restauración, onda de patrimonio, pectoral de oro ================= */
  const sweepTex = (() => { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 8; const g = cv.getContext('2d'); const gr = g.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, 'rgba(255,240,200,0)'); gr.addColorStop(0.5, 'rgba(255,245,215,.9)'); gr.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 8); return new T.CanvasTexture(cv); })();
  const sweep = new T.Mesh(new T.PlaneGeometry(5, 38).translate(0, 19, 0), new T.MeshBasicMaterial({ map: sweepTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
  sweep.position.z = 1.6; sweep.renderOrder = 7; add(sweep);
  const ripple = new T.Mesh(new T.RingGeometry(0.92, 1, 96).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffd27a, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false }));
  ripple.position.set(5, 0.2, -12); ripple.renderOrder = 7; add(ripple);
  const ripple2 = ripple.clone(); ripple2.material = ripple.material.clone(); add(ripple2);
  const pect = new T.Group(); pect.position.set(27, 10.2, 4); add(pect);
  const pectMat = new T.MeshStandardMaterial({ color: 0xe8b84a, metalness: 0.95, roughness: 0.25, emissive: 0x5a3c08 });
  pect.add(new T.Mesh(new T.CylinderGeometry(1.1, 1.1, 0.16, 32).rotateX(Math.PI / 2), pectMat));
  const ringP = new T.Mesh(new T.TorusGeometry(1.25, 0.12, 8, 32), pectMat); pect.add(ringP);
  [[-0.9, -1.6], [0, -1.8], [0.9, -1.6]].forEach(([x, y]) => { const b = new T.Mesh(new T.BoxGeometry(0.35, 0.9, 0.1), pectMat); b.position.set(x, y, 0); pect.add(b); });
  const pectGlow = new T.Sprite(new T.SpriteMaterial({ map: spriteSoft, color: 0xffd27a, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); pectGlow.scale.set(6, 6, 1); pect.add(pectGlow);
  const rise = points(420, 0xffd98a, 0.55, true, spriteHard);
  function updateToday(c) {
    const { s, P, inExp, time } = c;
    const sw = inExp && s === 7 ? band(P, 0.35, 1.0, 0.1) : 0;
    sweep.visible = sw > 0.001; if (sweep.visible) { sweep.position.x = lerp(-16, 16, clamp((P - 0.35) / 0.65)); sweep.material.opacity = sw; }
    const rp = inExp && s === 7 ? band(P, 1.0, 2.0, 0.08) : 0;
    [ripple, ripple2].forEach((r, i) => { r.visible = rp > 0.001; if (!r.visible) return; const u = ((P - 1.0) * 1.6 + i * 0.5) % 1; r.scale.setScalar(6 + u * 70); r.material.opacity = rp * (1 - u) * 0.9; });
    const pk = inExp && s === 7 ? band(P, 2.0, 3.1, 0.15) : 0;
    pect.visible = pk > 0.001; if (pect.visible) { pect.scale.setScalar(pk * 1.2); pect.rotation.y = time * 1.2; pect.position.y = 10.2 + Math.sin(time * 1.6) * 0.4; pectGlow.material.opacity = 0.6 * pk; }
    const rk = inExp && s === 7 ? band(P, 3.0, 3.9, 0.15) : 0;
    rise.p.visible = rk > 0.001;
    if (rise.p.visible) { const u0 = clamp((P - 3.0) / 0.9); for (let i = 0; i < rise.n; i++) { const r1 = (i * 0.618) % 1, r2 = (i * 0.377) % 1, r3 = (i * 0.123) % 1, part = i % 3; const x = part === 0 ? -5 + r1 * 10 : part === 1 ? -13 + r1 * 8 : 5 + r1 * 8, y0 = r2 * (part === 0 ? 25 : 33), u = (u0 * 1.4 + r3 * 0.6) % 1.2; rise.pos[i * 3] = x + Math.sin(u * 4 + i) * 0.6; rise.pos[i * 3 + 1] = y0 + u * 9; rise.pos[i * 3 + 2] = (part === 0 ? 0.8 : -3.2 + 4.3) + (r3 - 0.5); } rise.mat.opacity = rk; rise.geo.attributes.position.needsUpdate = true; }
  }

  /* ================= pájaros en todas las épocas ================= */
  const birdGeo = new T.BufferGeometry(); birdGeo.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0.25, -1, 0.35, 0, 0, 0, -0.25, 0, 0, 0.25, 1, 0.35, 0, 0, 0, -0.25], 3)); birdGeo.computeVertexNormals();
  const BIRDS = Array.from({ length: 16 }, () => ({ cx: -15 + R() * 30, cz: -15 + R() * 20, r: 18 + R() * 30, y: 30 + R() * 16, sp: (0.12 + R() * 0.1) * (R() < 0.5 ? 1 : -1), ph: R() * 6.28, fl: 7 + R() * 4 }));
  const birds = inst(birdGeo, new T.MeshBasicMaterial({ color: 0x2a2724, side: T.DoubleSide }), BIRDS.length, false);
  function updateBirds(c) {
    const { inExp, time, s } = c;
    birds.visible = inExp && s !== 6; if (!birds.visible) return;
    BIRDS.forEach((b, i) => { const a = b.ph + time * b.sp, flap = 0.35 + 0.65 * Math.abs(Math.sin(time * b.fl + i)); put(birds, i, b.cx + Math.cos(a) * b.r, b.y + Math.sin(time * 0.7 + i) * 1.5, b.cz + Math.sin(a) * b.r, -a + (b.sp > 0 ? 0 : Math.PI), 0.9, 0.9 * flap, 0.9); });
    birds.instanceMatrix.needsUpdate = true;
  }

  function update(c) {
    for (const o of pointsList) o.mat.size = o.base * (c.k || 1);
    for (const name of Object.keys(masonry)) updateMasonry(name, c.h[name] || 0, c.hs[name] || 0, c.inExp && c.s <= 5);
    updatePeople(c); updateTrees(c); updateVillage(c); updateParch(c); updateTraza(c); updateWater(c); updateCrane(c);
    updateSanPablo(c); updateDust(c); updateFireworks(c); updateRays(c); updateBells(c); updateGold(c); updateCamp(c); updateToday(c); updateBirds(c);
  }
  return { update, quakes: QUAKES };
};
