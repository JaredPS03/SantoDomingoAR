/* Cantera · motor de realidad aumentada (Three.js r149, sin dependencias extra)
   Todo lo que se ve es función de (escena, progreso): se puede pausar, saltar y capturar.
   AR por alineación: el usuario empata la silueta con la fachada real (esa es la referencia
   de tamaño) y desde ahí el giroscopio mantiene el modelo anclado (3 grados de libertad). */
(() => {
  'use strict';
  const C = window.CANTERA, T = window.THREE;
  if (!T) { document.body.insertAdjacentHTML('beforeend', '<p style="position:fixed;inset:auto 16px 16px;z-index:99">No se pudo cargar el motor 3D. Revisa tu conexión.</p>'); return; }

  const $ = s => document.querySelector(s);
  const body = document.body;
  const QS = new URLSearchParams(location.search);
  const SHOT = QS.has('shot');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
  const win = (p, a, b) => smooth((p - a) / (b - a));
  const easeIO = t => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  const rng = seed => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } } };

  /* ======================= idioma ======================= */
  let lang = QS.get('lang') || store.get('cantera.lang') || (navigator.language || 'es').slice(0, 2).toLowerCase();
  if (!C.langs[lang]) lang = 'es';
  const tr = o => (o ? (o[lang] || o.es) : '');
  const ui = k => tr(C.ui[k]) || k;
  const sentencesOf = txt => (txt.match(/[^.!?]+[.!?]+[»”"]?\s*|[^.!?]+$/g) || [txt]).map(s => s.trim()).filter(Boolean);

  /* ======================= estado ======================= */
  const app = { state: 'intro', mode: null, scene: 0, p: 0, t: 0, dur: 16, playing: false, muted: false, voiceDone: true, sentence: 0, time: 0, lapse: 0, yr: null };
  const POSE_CAMERA = { pos: [0, 1.6, 55], target: [0, 13, 0], yaw: 0, pitch: 0, scale: 1 };
  // Pose de la foto demo: calculada ajustando 11 puntos del modelo a la foto (error medio ≈ 14 px de 1080)
  const POSE_DEMO = { pos: [35.14, 3, 47.57], target: [7.17, 20.59, 0], yaw: 0, pitch: 0, scale: 1 };
  const DEMO = { img: 1080, fovSide: 46.7, centerX: 445, panX: 735, zoom: 0.92, top: -0.17 };
  const CAM_FOV_LONG = 66;                                 // FOV típico del lado largo de una cámara de teléfono
  const clonePose = p => JSON.parse(JSON.stringify(p));
  let pose = clonePose(POSE_CAMERA);
  if (QS.get('pose')) { const v = QS.get('pose').split(',').map(Number); if (v.length >= 6) { POSE_DEMO.pos = v.slice(0, 3); POSE_DEMO.target = v.slice(3, 6); if (v[6]) DEMO.fovSide = v[6]; if (v[7]) POSE_DEMO.scale = v[7]; } }

  /* ======================= render ======================= */
  const canvas = $('#gl');
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: SHOT, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.localClippingEnabled = true;
  renderer.autoClear = false;
  renderer.setClearColor(0x000000, 0);

  const scene = new T.Scene(), bgScene = new T.Scene();
  const camera = new T.PerspectiveCamera(60, 1, 0.5, 4000);
  const site = new T.Group(); scene.add(site);

  const hemi = new T.HemisphereLight(0xdfe8ff, 0x7d6b4a, 0.6); scene.add(hemi);
  const sun = new T.DirectionalLight(0xfff0d8, 2.3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, near: 1, far: 520 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);

  const MODEL = window.CanteraModel(T, { anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()) });

  /* ======================= partes del templo ======================= */
  // Cada parte sube por etapas: { s: escena, a..b: ventana del progreso, to: altura alcanzada (m) }
  const PLAN = {
    nave:    { base: 0,    max: 19.4, planned: 1, stages: [{ s: 2, a: 0.08, b: 0.95, to: 8 }, { s: 3, a: 0.25, b: 0.75, to: 19.4 }], scaffold: ['left', 'right'] },
    wingL:   { base: 0,    max: 13.5, planned: 1, stages: [{ s: 2, a: 0.3, b: 1, to: 7 }, { s: 3, a: 0.2, b: 0.8, to: 13.5 }], scaffold: ['front'] },
    towerL:  { base: 0,    max: 35.1, planned: 1, stages: [{ s: 2, a: 0.2, b: 0.9, to: 5 }, { s: 3, a: 0.3, b: 0.9, to: 13 }, { s: 4, a: 0.02, b: 0.72, to: 35.1 }], scaffold: ['front', 'left'] },
    towerR:  { base: 0,    max: 35.1, planned: 1, stages: [{ s: 2, a: 0.25, b: 0.95, to: 4 }, { s: 3, a: 0.35, b: 0.95, to: 12 }, { s: 4, a: 0.06, b: 0.76, to: 35.1 }], scaffold: ['front', 'right'] },
    facade:  { base: 0,    max: 26,   planned: 1, stages: [{ s: 2, a: 0.25, b: 0.9, to: 2.4 }, { s: 3, a: 0.35, b: 0.95, to: 8 }, { s: 4, a: 0.05, b: 0.62, to: 26 }], scaffold: ['front'] },
    convent: { base: 0,    max: 15.4, planned: 1, stages: [{ s: 2, a: 0.5, b: 1, to: 4 }, { s: 3, a: 0.3, b: 1, to: 15.4 }], scaffold: ['front'] },
    rosario: { base: 13.8, max: 24.5, planned: 5, stages: [{ s: 5, a: 0.12, b: 0.75, to: 24.5 }] }
  };
  const parts = [];
  const GHOST_VS = 'varying float vY; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }';
  const GHOST_FS = 'uniform vec3 uColor; uniform float uOpacity; uniform float uFront; uniform float uGlow; uniform float uBelow; varying float vY;\n' +
    'void main(){ float above = smoothstep(uFront - 0.1, uFront + 0.5, vY); float glow = exp(-abs(vY - uFront) * 1.3) * uGlow;\n' +
    ' float a = uOpacity * mix(uBelow, 1.0, above) + glow * 0.9; if (a < 0.004) discard; gl_FragColor = vec4(uColor * (1.0 + glow * 1.3), min(a, 1.0)); }';

  function makeGhost(group) {
    group.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(group.matrixWorld).invert(), m = new T.Matrix4(), v = new T.Vector3(), pos = [];
    group.traverse(o => {
      if (!o.isMesh || o.userData.noGhost) return;
      const eg = o.userData.ghostGeo || new T.EdgesGeometry(o.geometry, 28);
      m.multiplyMatrices(inv, o.matrixWorld);
      const a = eg.attributes.position;
      for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m); pos.push(v.x, v.y, v.z); }
    });
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    const mat = new T.ShaderMaterial({
      uniforms: { uColor: { value: new T.Color(0xffd27a) }, uOpacity: { value: 0 }, uFront: { value: 0 }, uGlow: { value: 0 }, uBelow: { value: 0.2 } },
      vertexShader: GHOST_VS, fragmentShader: GHOST_FS, transparent: true, depthWrite: false, blending: T.AdditiveBlending
    });
    const ls = new T.LineSegments(geo, mat); ls.renderOrder = 5; ls.frustumCulled = false; return ls;
  }

  function makeScaffold(pt, faces) {
    const b = new T.Box3().setFromObject(pt.group), pad = 1.1, step = 2.6, lvl = 2.1;
    const x0 = b.min.x - pad, x1 = b.max.x + pad, z0 = b.min.z - pad, z1 = b.max.z + pad, H = pt.max + 1.6;
    const posts = [], rails = [];
    const line = (ax, az, bx, bz) => {
      const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / step));
      for (let i = 0; i <= n; i++) posts.push([lerp(ax, bx, i / n), lerp(az, bz, i / n)]);
      for (let y = lvl; y < H; y += lvl) rails.push([(ax + bx) / 2, y, (az + bz) / 2, len, Math.atan2(-(bz - az), bx - ax)]);
    };
    if (faces.includes('front')) line(x0, z1, x1, z1);
    if (faces.includes('left')) line(x0, Math.max(z0, -40), x0, z1);
    if (faces.includes('right')) line(x1, Math.max(z0, -40), x1, z1);
    const plane = new T.Plane(new T.Vector3(0, -1, 0), 0);
    const mat = new T.MeshStandardMaterial({ color: 0x8c6a42, roughness: 1, clippingPlanes: [plane], clipShadows: true });
    const pg = new T.BoxGeometry(0.13, 1, 0.13); pg.translate(0, 0.5, 0);
    const im = new T.InstancedMesh(pg, mat, posts.length), mx = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler();
    posts.forEach(([x, z], i) => im.setMatrixAt(i, mx.compose(new T.Vector3(x, 0, z), q.identity(), new T.Vector3(1, H, 1))));
    const rg = new T.BoxGeometry(1, 0.1, 0.1);
    const ir = new T.InstancedMesh(rg, mat, rails.length);
    rails.forEach(([x, y, z, len, r], i) => ir.setMatrixAt(i, mx.compose(new T.Vector3(x, y, z), q.setFromEuler(e.set(0, r, 0)), new T.Vector3(len, 1, 1))));
    const group = new T.Group(); group.add(im, ir); im.castShadow = ir.castShadow = true; site.add(group);
    return { group, plane };
  }

  for (const [name, cfg] of Object.entries(PLAN)) {
    const group = MODEL.parts[name]; site.add(group);
    const plane = new T.Plane(new T.Vector3(0, -1, 0), 1e5);
    const pt = Object.assign({ name, group, plane, mats: [], meshes: [], look: 'solid' }, cfg);
    group.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = o.receiveShadow = true; pt.meshes.push(o);
      const conv = m => { const c = m.clone(); Object.assign(c, { clippingPlanes: [plane], clipShadows: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }); pt.mats.push(c); return c; };
      o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material);
    });
    pt.ghost = makeGhost(group); site.add(pt.ghost);
    if (cfg.scaffold) pt.scaffold = makeScaffold(pt, cfg.scaffold);
    parts.push(pt);
  }
  function partHeight(pt, s, p) {
    let h = pt.base;
    for (const st of pt.stages) {
      if (s > st.s) h = st.to;
      else if (s === st.s) { h = lerp(h, st.to, win(p, st.a, st.b)); break; } else break;
    }
    return h;
  }
  const partBuilding = (pt, s, p) => pt.stages.some(st => st.s === s && p > st.a && p < st.b);
  function setLook(pt, look, op = 1) {
    if (pt.look !== look) {
      for (const m of pt.mats) { m.transparent = look === 'fade'; m.colorWrite = look !== 'depth'; m.depthWrite = true; m.needsUpdate = true; }
      for (const o of pt.meshes) o.castShadow = look === 'solid';
      pt.look = look;
    }
    if (look === 'fade') for (const m of pt.mats) m.opacity = op;
  }

  /* ======================= cortina de cielo (oculta la iglesia real mientras no existe) ======================= */
  const curtainG = new T.Group(); bgScene.add(curtainG);
  const curtainMat = new T.MeshBasicMaterial({ map: MODEL.curtainTexture(), transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
  const curtain = new T.Mesh(new T.PlaneGeometry(100, 56).translate(6, 28, 0), curtainMat);
  curtain.position.z = -3; curtainG.add(curtain);

  const ground = new T.Mesh(new T.PlaneGeometry(300, 300).rotateX(-Math.PI / 2), new T.ShadowMaterial({ opacity: 0.3 }));
  ground.position.y = 0.02; ground.receiveShadow = true; site.add(ground);

  /* ======================= extras: guajes, traza, obreros, campamento, partículas ======================= */
  const R0 = rng(2026), V = new T.Vector3(), Q = new T.Quaternion(), E = new T.Euler(), MX = new T.Matrix4(), ONE = new T.Vector3(1, 1, 1);
  // Guajes de Huaxyácac
  const trees = [];
  for (let i = 0; i < 26; i++) {
    let x, z; do { x = -46 + R0() * 104; z = -75 + R0() * 100; } while (z > 18 && Math.abs(x) < 9);
    trees.push({ x, z, h: 6 + R0() * 5, d: R0(), lobes: Array.from({ length: 4 }, () => [(R0() - 0.5) * 3, 0.55 + R0() * 0.3, (R0() - 0.5) * 3, 2 + R0() * 1.4, 0.8 + R0() * 0.5]) });
  }
  const trunkGeo = new T.CylinderGeometry(0.16, 0.3, 1, 6); trunkGeo.translate(0, 0.5, 0);
  const trunks = new T.InstancedMesh(trunkGeo, new T.MeshStandardMaterial({ color: 0x6b4f35, roughness: 1 }), trees.length);
  const lobes = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true }), trees.length * 4);
  trees.forEach((t, i) => t.lobes.forEach((_, k) => lobes.setColorAt(i * 4 + k, new T.Color().setHSL(0.21 + R0() * 0.06, 0.42, 0.3 + R0() * 0.1))));
  trunks.castShadow = lobes.castShadow = true; site.add(trunks, lobes);
  let treeG = -1;
  function setTrees(g) {
    if (Math.abs(g - treeG) < 0.002) return; treeG = g;
    trunks.visible = lobes.visible = g > 0.001;
    trees.forEach((t, i) => {
      const k = smooth(g * 1.5 - t.d * 0.5);
      trunks.setMatrixAt(i, MX.compose(V.set(t.x, 0, t.z), Q.identity(), new T.Vector3(k, t.h * 0.6 * k, k)));
      t.lobes.forEach(([ox, oy, oz, s, sy], j) => lobes.setMatrixAt(i * 4 + j, MX.compose(V.set(t.x + ox * k, t.h * oy * k + 1, t.z + oz * k), Q.setFromEuler(E.set(0, j, 0)), new T.Vector3(s * k, s * sy * 0.6 * k, s * k))));
    });
    trunks.instanceMatrix.needsUpdate = lobes.instanceMatrix.needsUpdate = true;
  }

  // Traza: líneas doradas en el suelo y una cortina de luz baja
  const TRAZA = [
    [[-13, 0.8], [13, 0.8], [13, -7.2], [10, -7.2], [10, -72], [-10, -72], [-10, -7.2], [-13, -7.2], [-13, 0.8]],
    [[-34, -0.4], [-13, -0.4], [-13, -16], [-34, -16], [-34, -0.4]],
    [[21, 2], [48, 2], [48, -70], [13, -70], [13, -16], [21, -16], [21, 2]],
    [[24, -30], [44, -30], [44, -58], [24, -58], [24, -30]]
  ];
  const lineMat = new T.MeshBasicMaterial({ color: 0xffc766, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
  const fenceMat = new T.MeshBasicMaterial({ color: 0xffc766, map: MODEL.fenceTexture(), transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false });
  const stakeMat = new T.MeshStandardMaterial({ color: 0x9b7a4c });
  const trazaG = new T.Group(); site.add(trazaG);
  const segs = []; let total = 0;
  for (const poly of TRAZA) for (let i = 0; i < poly.length - 1; i++) {
    const [ax, az] = poly[i], [bx, bz] = poly[i + 1], len = Math.hypot(bx - ax, bz - az), rot = Math.atan2(-(bz - az), bx - ax);
    const strip = new T.Mesh(new T.PlaneGeometry(1, 0.45).rotateX(-Math.PI / 2).translate(0.5, 0, 0), lineMat);
    const fence = new T.Mesh(new T.PlaneGeometry(1, 1.6).translate(0.5, 0.8, 0), fenceMat);
    const stake = new T.Mesh(new T.BoxGeometry(0.14, 1.1, 0.14).translate(0, 0.55, 0), stakeMat);
    for (const m of [strip, fence]) { m.position.set(ax, 0.04, az); m.rotation.y = rot; trazaG.add(m); }
    stake.position.set(ax, 0, az); trazaG.add(stake);
    segs.push({ strip, fence, stake, start: total, len }); total += len;
  }
  let trazaKey = '';
  function setTraza(q, alpha) {
    const key = q.toFixed(3) + alpha.toFixed(3); if (key === trazaKey) return; trazaKey = key;
    trazaG.visible = alpha > 0.001 && q > 0.001;
    lineMat.opacity = 0.9 * alpha; fenceMat.opacity = 0.55 * alpha;
    const D = q * total;
    for (const s of segs) { const shown = clamp(D - s.start, 0, s.len); s.strip.visible = s.fence.visible = shown > 0.01; s.strip.scale.x = s.fence.scale.x = Math.max(0.001, shown); s.stake.visible = D > s.start; }
  }

  // Canteros y albañiles en cámara rápida
  const WK = 18, workers = [];
  for (let i = 0; i < WK; i++) { const xa = -32 + R0() * 70; workers.push({ xa, xb: xa + 5 + R0() * 12, z: 2.5 + R0() * 7, sp: 0.18 + R0() * 0.25, ph: R0() * 2, load: R0() < 0.55 }); }
  const wBodyGeo = new T.CylinderGeometry(0.2, 0.3, 1.05, 7); wBodyGeo.translate(0, 0.52, 0);
  const wMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
  const wBody = new T.InstancedMesh(wBodyGeo, wMat, WK), wHead = new T.InstancedMesh(new T.SphereGeometry(0.16, 8, 6), new T.MeshStandardMaterial({ color: 0x6b4630 }), WK);
  const wHat = new T.InstancedMesh(new T.CylinderGeometry(0.36, 0.36, 0.05, 10), new T.MeshStandardMaterial({ color: 0xc9a865 }), WK);
  const wLoad = new T.InstancedMesh(new T.BoxGeometry(0.55, 0.3, 0.38), new T.MeshStandardMaterial({ color: 0xcfc29a }), WK);
  workers.forEach((w, i) => wBody.setColorAt(i, new T.Color(i % 4 === 0 ? 0xb5523a : 0xe9e1cc)));
  site.add(wBody, wHead, wHat, wLoad);
  function setWorkers(vis, time) {
    const on = vis > 0.001; wBody.visible = wHead.visible = wHat.visible = wLoad.visible = on; if (!on) return;
    workers.forEach((w, i) => {
      let u = (time * w.sp + w.ph) % 2; u = u > 1 ? 2 - u : u;
      const x = lerp(w.xa, w.xb, u), bob = Math.abs(Math.sin(time * 14 + i)) * 0.07, s = vis;
      wBody.setMatrixAt(i, MX.compose(V.set(x, bob, w.z), Q.identity(), new T.Vector3(s, s, s)));
      wHead.setMatrixAt(i, MX.compose(V.set(x, 1.2 * s + bob, w.z), Q.identity(), new T.Vector3(s, s, s)));
      wHat.setMatrixAt(i, MX.compose(V.set(x, 1.34 * s + bob, w.z), Q.identity(), new T.Vector3(s, s, s)));
      const ls = w.load ? s : 0;
      wLoad.setMatrixAt(i, MX.compose(V.set(x, 1.5 * s + bob, w.z), Q.identity(), new T.Vector3(ls, ls, ls)));
    });
    for (const m of [wBody, wHead, wHat, wLoad]) m.instanceMatrix.needsUpdate = true;
  }

  // Campamento militar (siglo XIX)
  const tentGeo = new T.ConeGeometry(1.5, 2.0, 4); tentGeo.translate(0, 1.0, 0); tentGeo.rotateY(Math.PI / 4);
  const tents = new T.InstancedMesh(tentGeo, new T.MeshStandardMaterial({ color: 0xa99a78, roughness: 1, flatShading: true }), 10);
  const tentPos = []; for (const z of [8, 15]) for (const x of [-17, -10, 10, 17, 24]) tentPos.push([x + (R0() - 0.5) * 2, z + (R0() - 0.5) * 2]);
  tents.castShadow = true; site.add(tents);
  const flag = new T.Group();
  const pole = new T.Mesh(new T.CylinderGeometry(0.06, 0.08, 9, 6).translate(0, 4.5, 0), new T.MeshStandardMaterial({ color: 0x5a4a36 }));
  const cloth = new T.Mesh(new T.PlaneGeometry(2.6, 1.5, 8, 1).translate(1.3, 7.9, 0), new T.MeshStandardMaterial({ color: 0x8e2a22, side: T.DoubleSide, roughness: 1 }));
  flag.add(pole, cloth); flag.position.set(-4, 0, 12); site.add(flag);
  let tentK = -1;
  function setCamp(k, time) {
    tents.visible = flag.visible = k > 0.001; if (!tents.visible) return;
    if (Math.abs(k - tentK) > 0.002) { tentK = k; tentPos.forEach(([x, z], i) => { const g = smooth(k * 1.6 - i * 0.06); tents.setMatrixAt(i, MX.compose(V.set(x, 0, z), Q.identity(), new T.Vector3(g, g, g) )); }); tents.instanceMatrix.needsUpdate = true; }
    flag.scale.setScalar(k); cloth.rotation.y = Math.sin(time * 2.4) * 0.25;
  }

  // Partículas
  const spriteHard = MODEL.spriteTexture(false), spriteSoft = MODEL.spriteTexture(true);
  function particles(n, color, size, additive, sprite, seedFn) {
    const geo = new T.BufferGeometry(), pos = new Float32Array(n * 3), seed = new Float32Array(n * 4), R = rng(n * 7 + 1);
    for (let i = 0; i < n * 4; i++) seed[i] = R();
    if (seedFn) seedFn(seed, n);
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    const mat = new T.PointsMaterial({ color, size, map: sprite, transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: true, blending: additive ? T.AdditiveBlending : T.NormalBlending });
    const pts = new T.Points(geo, mat); pts.frustumCulled = false; pts.visible = false; site.add(pts);
    return { pts, pos, seed, n, mat, geo };
  }
  const dust = particles(520, 0xcbb894, 2.2, false, spriteSoft);
  const gold = particles(300, 0xffcf6e, 0.7, true, spriteHard);
  const smoke = particles(120, 0x9c968c, 3.2, false, spriteSoft);
  function setDust(k) {
    dust.pts.visible = k > 0 && k < 1; if (!dust.pts.visible) return;
    const { pos, seed, n } = dust;
    for (let i = 0; i < n; i++) { const s = i * 4, bx = -36 + seed[s] * 86, bz = -8 + seed[s + 1] * 14, a = seed[s + 2] * Math.PI * 2, sp = 4 + seed[s + 3] * 9; pos[i * 3] = bx + Math.cos(a) * sp * k; pos[i * 3 + 1] = 0.3 + seed[s + 3] * 6 * k + k * 3; pos[i * 3 + 2] = bz + Math.sin(a) * sp * k; }
    dust.mat.opacity = 0.6 * (1 - k) * smooth(k * 8); dust.geo.attributes.position.needsUpdate = true;
  }
  function setGold(vis, time) {
    gold.pts.visible = vis > 0.001; if (!gold.pts.visible) return;
    const { pos, seed, n } = gold;
    for (let i = 0; i < n; i++) { const s = i * 4, a = seed[s] * 6.283 + time * (0.2 + seed[s + 1] * 0.3), r = 2.5 + seed[s + 2] * 6.5, y = 14 + ((seed[s + 3] + time * 0.08) % 1) * 12; pos[i * 3] = 24 + Math.cos(a) * r; pos[i * 3 + 1] = y; pos[i * 3 + 2] = -11 + Math.sin(a) * r; }
    gold.mat.opacity = vis; gold.geo.attributes.position.needsUpdate = true;
  }
  const FIRES = [[-13, 11], [13, 11], [21, 17]];
  function setSmoke(vis, time) {
    smoke.pts.visible = vis > 0.001; if (!smoke.pts.visible) return;
    const { pos, seed, n } = smoke;
    for (let i = 0; i < n; i++) { const s = i * 4, f = FIRES[i % 3], u = (seed[s] + time * 0.09) % 1; pos[i * 3] = f[0] + Math.sin(u * 5 + seed[s + 1] * 6) * 1.2 * u + u * 3; pos[i * 3 + 1] = 0.5 + u * 11; pos[i * 3 + 2] = f[1] + (seed[s + 2] - 0.5) * 2 * u; }
    smoke.mat.opacity = 0.3 * vis; smoke.geo.attributes.position.needsUpdate = true;
  }

  /* ======================= fondo: cámara o foto ======================= */
  const video = $('#cam'), photo = $('#photo'), bg = $('#bg');
  const view = { W: 1, H: 1, f: 800, s: 1, cx: 445, py: 0, half: 540, swayX: 0, swayY: 0 };
  function layout() {
    const W = window.innerWidth, H = window.innerHeight; view.W = W; view.H = H;
    renderer.setSize(W, H, false);
    if (app.mode === 'camera') {
      const vw = video.videoWidth || 1080, vh = video.videoHeight || 1920, s = Math.max(W / vw, H / vh);
      view.f = (Math.max(vw, vh) / 2) / Math.tan((CAM_FOV_LONG * Math.PI) / 360) * s;
      view.shiftX = 0;
    } else if (app.mode === 'demo' && app.state !== 'intro') {
      // la foto se sube para que la iglesia quede por encima de los controles
      const s = (H * DEMO.zoom) / DEMO.img, size = DEMO.img * s;
      view.f = (DEMO.img / 2) / Math.tan((DEMO.fovSide * Math.PI) / 360) * s;
      view.s = s; view.py = H * DEMO.top; view.half = size / 2;
      photo.style.width = photo.style.height = size + 'px'; photo.style.objectFit = 'fill';
      bg.classList.add('fit');
    }
    if (app.mode !== 'demo' || app.state === 'intro') { photo.style.width = photo.style.height = ''; photo.style.objectFit = ''; photo.style.transform = ''; bg.classList.remove('fit'); }
    camera.aspect = W / H;
    camera.fov = (2 * Math.atan(H / 2 / view.f) * 180) / Math.PI;
    camera.updateProjectionMatrix();
  }
  function placePhoto() {
    if (app.mode !== 'demo' || app.state === 'intro') { camera.clearViewOffset(); return; }
    const left = view.W / 2 - view.cx * view.s + view.swayX, top = view.py + view.swayY;
    photo.style.transform = `translate3d(${left.toFixed(2)}px, ${top.toFixed(2)}px, 0)`;
    const dx = left + view.half - view.W / 2, dy = top + view.half - view.H / 2;   // centro óptico de la foto
    camera.setViewOffset(view.W, view.H, -dx, -dy, view.W, view.H);
  }
  window.addEventListener('resize', () => layout());
  video.addEventListener('resize', () => layout());
  video.addEventListener('loadedmetadata', () => layout());

  let stream = null;
  async function openCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('no-media');
    stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
    video.srcObject = stream;
    await video.play().catch(() => {});
  }
  function closeCamera() { if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; video.srcObject = null; }

  /* ======================= giroscopio (3DoF relativo al momento de fijar) ======================= */
  const gyro = { q: new T.Quaternion(), has: false, listening: false, lockInv: null };
  const Z = new T.Vector3(0, 0, 1), QX = new T.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2), EO = new T.Euler(), QO = new T.Quaternion();
  function onOrient(e) {
    if (e.alpha == null && e.beta == null) return;
    gyro.has = true;
    const d = T.MathUtils.degToRad, orient = d((screen.orientation && screen.orientation.angle) || window.orientation || 0);
    EO.set(d(e.beta || 0), d(e.alpha || 0), -d(e.gamma || 0), 'YXZ');
    gyro.q.setFromEuler(EO).multiply(QX).multiply(QO.setFromAxisAngle(Z, -orient));
  }
  function listenOrient() { if (gyro.listening) return; gyro.listening = true; window.addEventListener('deviceorientation', onOrient, true); }
  function requestMotion() {
    const DOE = window.DeviceOrientationEvent;
    if (DOE && typeof DOE.requestPermission === 'function') return DOE.requestPermission().then(r => { if (r === 'granted') listenOrient(); }).catch(() => {});
    listenOrient(); return Promise.resolve();
  }
  const lockGyro = () => { gyro.lockInv = gyro.has && app.mode === 'camera' ? gyro.q.clone().invert() : null; };

  const UP = new T.Vector3(0, 1, 0), qBase = new T.Quaternion(), qTmp = new T.Quaternion(), qShake = new T.Quaternion(), mLook = new T.Matrix4();
  function updateCamera() {
    camera.position.fromArray(pose.pos);
    mLook.lookAt(camera.position, V.fromArray(pose.target), UP);
    qBase.setFromRotationMatrix(mLook).multiply(qTmp.setFromEuler(E.set(pose.pitch, pose.yaw, 0, 'YXZ')));
    const tracking = app.state !== 'align' && gyro.lockInv;
    if (tracking) qBase.multiply(qTmp.multiplyQuaternions(gyro.lockInv, gyro.q));
    if ((app.state === 'exp') && app.scene === 3 && app.p < 0.22 && !SHOT) {
      const a = (1 - app.p / 0.22) * 0.011, t = app.time;
      qBase.multiply(qShake.setFromEuler(E.set(Math.sin(t * 51) * a, Math.sin(t * 43 + 1) * a * 0.8, Math.sin(t * 57 + 2) * a * 0.5)));
    }
    if (tracking) camera.quaternion.slerp(qBase, 0.6); else camera.quaternion.copy(qBase);
  }

  /* ======================= gestos de ajuste ======================= */
  const ptrs = new Map(); let g0 = null;
  const snap = () => { const a = [...ptrs.values()]; const cx = a.reduce((s, p) => s + p.x, 0) / a.length, cy = a.reduce((s, p) => s + p.y, 0) / a.length; return { n: a.length, cx, cy, d: a.length > 1 ? Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) : 0 }; };
  canvas.addEventListener('pointerdown', e => { if (app.state !== 'align' && app.state !== 'exp') return; canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); g0 = snap(); });
  canvas.addEventListener('pointermove', e => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = snap(); if (!g0 || g.n !== g0.n) { g0 = g; return; }
    const k = 1 / view.f;
    pose.yaw += (g.cx - g0.cx) * k; pose.pitch += (g.cy - g0.cy) * k;
    if (g.n > 1 && g0.d > 10) pose.scale = clamp(pose.scale * (g.d / g0.d), 0.35, 3);
    g0 = g;
  });
  const up = e => { ptrs.delete(e.pointerId); g0 = ptrs.size ? snap() : null; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { if (app.state !== 'align' && app.state !== 'exp') return; e.preventDefault(); pose.scale = clamp(pose.scale * Math.exp(-e.deltaY * 0.0012), 0.35, 3); }, { passive: false });

  /* ======================= voz ======================= */
  const synth = window.speechSynthesis || null;
  let voices = [], vTok = 0;
  const loadVoices = () => { try { voices = synth ? synth.getVoices() : []; } catch (e) { voices = []; } };
  if (synth) { loadVoices(); synth.onvoiceschanged = loadVoices; }
  function pickVoice() {
    const bcp = C.langs[lang].bcp.toLowerCase();
    const list = voices.filter(v => (v.lang || '').toLowerCase().replace('_', '-').startsWith(lang));
    const score = v => { const n = (v.name || '').toLowerCase(), l = (v.lang || '').toLowerCase().replace('_', '-'); let s = 0; if (l === bcp) s += 4; if (/natural|neural|premium|enhanced|online/.test(n)) s += 6; if (/google/.test(n)) s += 3; if (/paulina|m[oó]nica|sabina|dalia|jorge|samantha|aria|jenny|thomas|am[eé]lie|anna|alice|luciana|francisca/.test(n)) s += 2; return s; };
    return list.sort((a, b) => score(b) - score(a))[0] || null;
  }
  const voiceOn = () => !!synth && !app.muted && !SHOT;
  function stopVoice() { vTok++; try { if (synth) synth.cancel(); } catch (e) { /* nada */ } }
  function speakFrom(i, k) {
    stopVoice(); const tok = vTok, sents = sentencesOf(tr(C.scenes[i].text));
    app.sentence = clamp(k, 0, sents.length - 1); app.voiceDone = false;
    if (!voiceOn()) { app.voiceDone = true; return; }
    const v = pickVoice();
    sents.slice(app.sentence).forEach((s, j) => {
      const u = new SpeechSynthesisUtterance(s); u.lang = C.langs[lang].bcp; if (v) u.voice = v; u.rate = 1;
      u.onstart = () => { if (tok === vTok) { app.sentence = app.sentence > k + j ? app.sentence : k + j; setCaption(s); } };
      if (k + j === sents.length - 1) u.onend = u.onerror = () => { if (tok === vTok) app.voiceDone = true; };
      synth.speak(u);
    });
    const est = (sents.slice(app.sentence).join(' ').length / 12) * 1000 * 1.8 + 4000;
    setTimeout(() => { if (tok === vTok) app.voiceDone = true; }, est);
  }
  function unlockAudio() { if (!synth) return; try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); } catch (e) { /* nada */ } }

  /* ======================= UI ======================= */
  const cap = $('#caption');
  function setCaption(s) { if (cap.textContent !== s) cap.textContent = s; }
  function captionByProgress() {
    const sents = sentencesOf(tr(C.scenes[app.scene].text)), tot = sents.reduce((a, s) => a + s.length, 0);
    let acc = 0, k = 0; for (; k < sents.length; k++) { acc += sents[k].length; if (acc / tot >= app.p - 1e-6) break; }
    k = Math.min(k, sents.length - 1); app.sentence = k; setCaption(sents[k]);
  }
  function updateEra(force) {
    const sc = C.scenes[app.scene], y1 = sc.y1 || new Date().getFullYear();
    const yr = Math.round(lerp(sc.y0, y1, easeIO(app.p)));
    if (force || yr !== app.yr) { $('#year').textContent = yr; app.yr = yr; }
    if (force) { $('#eraTitle').textContent = tr(sc.title); $('#eraSub').textContent = tr(sc.sub); }
  }
  function buildLangs(el, long) {
    el.innerHTML = '';
    for (const [k, L] of Object.entries(C.langs)) {
      const b = document.createElement('button'); b.type = 'button'; b.dataset.lang = k; b.setAttribute('role', 'radio');
      b.textContent = long ? L.name : k.toUpperCase(); b.title = L.name;
      b.addEventListener('click', () => { setLang(k); if (long) $('#langSheet').hidden = true; });
      el.appendChild(b);
    }
  }
  function buildTimeline() {
    const tl = $('#timeline'); tl.innerHTML = '<div class="fill"></div>';
    C.scenes.forEach((s, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'tick'; b.innerHTML = '<i></i><span></span>';
      b.querySelector('span').textContent = s.y0; b.setAttribute('aria-label', tr(s.title));
      b.addEventListener('click', () => { if (app.state === 'end') setState('exp'); goScene(i); });
      tl.appendChild(b);
    });
    markTimeline();
  }
  function markTimeline() {
    document.querySelectorAll('.tick').forEach((t, i) => { t.classList.toggle('done', i < app.scene); t.classList.toggle('on', i === app.scene); });
    const fill = $('#timeline .fill'); if (fill) fill.style.width = `calc(87.5% * ${clamp((app.scene + app.p) / (C.scenes.length - 1))})`;
  }
  function applyI18n() {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-t]').forEach(el => { el.textContent = ui(el.dataset.t); });
    $('#langCode').textContent = lang.toUpperCase();
    document.querySelectorAll('.langs button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.lang === lang)));
    buildTimeline(); updateEra(true);
    for (const [k, el] of Object.entries(pinEls)) el.querySelector('b').textContent = tr(C.pins[k].title);
    if (app.state === 'exp' || SHOT) captionByProgress();
  }
  function setLang(l) {
    if (!C.langs[l]) return; lang = l; store.set('cantera.lang', l); applyI18n();
    if (app.state === 'exp' && app.playing) speakFrom(app.scene, app.sentence);
  }
  let toastT = 0;
  function toast(msg) { if (!msg) return; const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2800); }

  // Pines anclados
  const pinEls = {};
  for (const k of Object.keys(C.pins)) {
    const el = document.createElement('button'); el.type = 'button'; el.className = 'pin'; el.hidden = true; el.innerHTML = '<i></i><b></b>';
    el.addEventListener('click', () => openPin(k)); $('#pins').appendChild(el); pinEls[k] = el;
  }
  function openPin(k) { $('#pinTitle').textContent = tr(C.pins[k].title); $('#pinText').textContent = tr(C.pins[k].text); $('#pinCard').hidden = false; }
  function updatePins() {
    let keys = [];
    if (app.state === 'exp') { const list = C.scenePins[app.scene] || [], thr = { 4: 0.66, 5: 0.6, 7: 0.45 }[app.scene] || 0; if (app.p >= thr) keys = list; }
    for (const [k, el] of Object.entries(pinEls)) {
      if (!keys.includes(k)) { el.hidden = true; continue; }
      V.fromArray(C.pins[k].at); site.localToWorld(V); V.project(camera);
      if (V.z > 1 || Math.abs(V.y) > 0.97) { el.hidden = true; continue; }
      // fuera de cuadro: se queda en el borde con una flecha que indica hacia dónde girar
      const edge = V.x > 0.94 ? 'r' : V.x < -0.94 ? 'l' : '';
      if (edge && Math.abs(V.x) > 4) { el.hidden = true; continue; }
      let x = ((V.x + 1) / 2) * view.W; const y = ((1 - V.y) / 2) * view.H;
      if (edge === 'r') x = view.W - 22; else if (edge === 'l') x = 22;
      el.hidden = false; el.style.setProperty('--x', x.toFixed(1) + 'px'); el.style.setProperty('--y', y.toFixed(1) + 'px');
      if (el.dataset.edge !== edge) { if (edge) el.dataset.edge = edge; else delete el.dataset.edge; }
      el.classList.toggle('left', x > view.W * 0.58);
    }
  }

  /* ======================= escenas ======================= */
  const sceneDur = i => Math.max(15, tr(C.scenes[i].text).length / 14.5 + 1.5);
  function goScene(i) {
    app.scene = clamp(i, 0, C.scenes.length - 1); app.t = 0; app.p = 0; app.dur = sceneDur(app.scene); app.sentence = 0;
    $('#pinCard').hidden = true;
    updateEra(true); setCaption(sentencesOf(tr(C.scenes[app.scene].text))[0]); markTimeline();
    if (app.playing) speakFrom(app.scene, 0); else { stopVoice(); app.voiceDone = true; }
    if (app.scene === 3 && navigator.vibrate) { try { navigator.vibrate([90, 40, 140, 60, 220]); } catch (e) { /* nada */ } }
    if (app.scene === 7) { const f = $('#flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
  }
  function next() { if (app.scene < C.scenes.length - 1) goScene(app.scene + 1); else finish(); }
  function finish() { app.playing = false; stopVoice(); setState('end'); }
  function setPlaying(on) {
    app.playing = on; body.classList.toggle('paused', !on);
    if (on) { if (app.p >= 1 && app.voiceDone) next(); else speakFrom(app.scene, app.sentence); } else stopVoice();
  }
  function tick(dt) {
    if (app.state !== 'exp' || !app.playing) return;
    app.t += dt; app.p = clamp(app.t / app.dur);
    if (!voiceOn()) captionByProgress();
    updateEra(false); markTimeline();
    if (app.t >= app.dur + 0.6 && (app.voiceDone || !voiceOn())) next();
  }

  /* ======================= mundo = f(escena, progreso) ======================= */
  const VEIL = [1, 0.95, 0.85, 0.85, 0.78, 0.72, 0.92, 0.6];
  let veilKey = '';
  function setVeil(v, gray) {
    const key = v.toFixed(3) + gray.toFixed(3); if (key === veilKey) return; veilKey = key;
    bg.style.filter = v < 0.002 ? '' : `sepia(${(0.5 * v).toFixed(3)}) saturate(${(1 - 0.35 * v).toFixed(3)}) brightness(${(1 - 0.42 * v).toFixed(3)}) contrast(${(1 - 0.06 * v).toFixed(3)}) grayscale(${gray.toFixed(3)})`;
  }
  const WARM = new T.Color(0xffb56e), NOON = new T.Color(0xfff2dc);
  function applyWorld(dt) {
    const st = app.state, S = pose.scale, inExp = st === 'exp' || st === 'end';
    const s = st === 'end' ? 7 : app.scene, p = st === 'end' ? 1 : app.p;
    site.visible = st !== 'intro'; site.scale.setScalar(S); curtainG.scale.setScalar(S);

    for (const pt of parts) {
      const gu = pt.ghost.material.uniforms;
      if (!inExp) {
        pt.group.visible = st === 'align'; pt.plane.constant = 1e5; setLook(pt, 'fade', 0.3);
        pt.ghost.visible = st === 'align'; gu.uOpacity.value = 0.95; gu.uBelow.value = 1; gu.uFront.value = S * ((app.time * 9) % 44 - 2); gu.uGlow.value = 0.7;
        if (pt.scaffold) pt.scaffold.group.visible = false;
        continue;
      }
      const h = partHeight(pt, s, p);
      pt.group.visible = h > pt.base + 0.02; pt.plane.constant = S * h + 0.001;
      const fade = s === 7 ? win(p, 0.06, 0.42) : 0;
      if (fade >= 0.999) setLook(pt, 'depth'); else if (fade > 0) setLook(pt, 'fade', 1 - fade); else setLook(pt, 'solid');
      let go = 0;
      if (s === 7) go = 0.9 * win(p, 0.08, 0.38) * (1 - 0.62 * win(p, 0.55, 0.95));
      else if (s >= pt.planned && h < pt.max - 0.05) go = 0.5 * (s === pt.planned ? win(p, pt.planned === 1 ? 0.55 : 0, pt.planned === 1 ? 0.95 : 0.2) : 1);
      gu.uOpacity.value = go; gu.uFront.value = S * h; gu.uGlow.value = partBuilding(pt, s, p) ? 1 : 0; gu.uBelow.value = s === 7 ? 1 : 0.12;
      pt.ghost.visible = go > 0.003 || gu.uGlow.value > 0;
      if (pt.scaffold) { pt.scaffold.group.visible = s <= 4 && h > pt.base + 0.05 && h < pt.max - 0.05; pt.scaffold.plane.constant = S * (h + 2.2); }
    }

    // cortina, velo de época y sombras
    const cur = !inExp ? 0 : s < 7 ? 1 : 1 - win(p, 0.05, 0.4);
    curtainMat.opacity = cur; curtainG.visible = cur > 0.001;
    let v = inExp ? VEIL[s] : 0; if (s === 7 && inExp) v = 0.6 * (1 - win(p, 0.05, 0.4));
    setVeil(v, inExp && s === 6 ? 0.65 * v : 0);
    const glf = inExp && s === 6 ? 'grayscale(.45) sepia(.3) brightness(.9) contrast(1.05)' : '';
    if (canvas.style.filter !== glf) canvas.style.filter = glf;
    ground.material.opacity = !inExp ? 0 : s === 7 ? 0.3 * (1 - win(p, 0.05, 0.4)) : 0.3;
    ground.visible = ground.material.opacity > 0.001;

    // sol en cámara rápida
    if (inExp && app.playing && s < 7 && !SHOT) app.lapse += dt;
    const fr = (app.lapse / 6) % 1, still = SHOT || s >= 7 || !inExp;
    const th = still ? -0.6 : -1.15 + 2.3 * fr;
    sun.position.set(130 * Math.sin(th), 30 + 95 * Math.cos(th), 90).multiplyScalar(S);
    sun.target.position.set(0, 0, -20).multiplyScalar(S);
    sun.intensity = (s === 6 ? 1.15 : 1.75) * (still ? 1 : 0.5 + 0.5 * smooth(Math.min(fr, 1 - fr) * 7));
    sun.color.copy(WARM).lerp(NOON, clamp(Math.cos(th) * 1.3 - 0.2));
    hemi.intensity = s === 6 ? 0.45 : 0.6;

    // extras
    const time = app.time;
    setTrees(!inExp ? 0 : s === 0 ? win(p, 0, 0.35) : s === 1 ? 1 - win(p, 0.05, 0.45) : 0);
    setTraza(!inExp ? 0 : s === 1 ? win(p, 0.28, 0.85) : s === 2 ? 1 : 0, !inExp ? 0 : s === 1 ? 1 : s === 2 ? 1 - win(p, 0.2, 0.55) : 0);
    setWorkers(!inExp ? 0 : s === 2 ? win(p, 0, 0.15) : s === 3 ? 1 : s === 4 ? 1 - win(p, 0.7, 0.92) : 0, time);
    setDust(inExp && s === 3 ? clamp(p / 0.32) : 0);
    setGold(inExp && s === 5 ? win(p, 0.08, 0.25) * (1 - 0.5 * win(p, 0.8, 1)) : 0, time);
    const camp = inExp && s === 6 ? win(p, 0.05, 0.3) : 0;
    setCamp(camp, time); setSmoke(camp, time);
  }

  function render() {
    renderer.clear();
    if (app.state === 'intro') return;
    if (curtainG.visible) renderer.render(bgScene, camera);
    renderer.render(scene, camera);
  }

  /* ======================= estados ======================= */
  function setState(s) { app.state = s; body.dataset.state = s; layout(); }
  function setMode(m) { app.mode = m; if (m) body.dataset.mode = m; else delete body.dataset.mode; }
  let wake = null;
  async function keepAwake() { try { wake = navigator.wakeLock ? await navigator.wakeLock.request('screen') : null; } catch (e) { wake = null; } }

  $('#btnStart').addEventListener('click', async () => {
    unlockAudio();
    const motion = requestMotion();
    $('#camErr').hidden = true;
    try { await openCamera(); } catch (e) { $('#camErr').textContent = ui('camError'); $('#camErr').hidden = false; return; }
    await motion;
    setMode('camera'); pose = clonePose(POSE_CAMERA); setState('align');
  });
  $('#btnDemo').addEventListener('click', () => { unlockAudio(); setMode('demo'); pose = clonePose(POSE_DEMO); setState('align'); });
  $('#btnReset').addEventListener('click', () => { pose = clonePose(app.mode === 'demo' ? POSE_DEMO : POSE_CAMERA); });
  $('#btnLock').addEventListener('click', () => {
    unlockAudio(); lockGyro(); keepAwake();
    setState('exp'); app.playing = true; body.classList.remove('paused'); goScene(0);
    if (app.mode === 'camera') toast(gyro.lockInv ? ui('tracking') : ui('noGyro'));
  });
  $('#btnPlay').addEventListener('click', () => setPlaying(!app.playing));
  $('#btnPrev').addEventListener('click', () => goScene(app.scene - 1));
  $('#btnNext').addEventListener('click', () => next());
  $('#btnVoice').addEventListener('click', () => {
    app.muted = !app.muted; body.classList.toggle('muted', app.muted);
    if (app.muted) { stopVoice(); app.voiceDone = true; } else if (app.playing) speakFrom(app.scene, app.sentence);
  });
  $('#btnLang').addEventListener('click', () => { $('#langSheet').hidden = false; });
  $('#langClose').addEventListener('click', () => { $('#langSheet').hidden = true; });
  $('#pinClose').addEventListener('click', () => { $('#pinCard').hidden = true; });
  for (const id of ['#pinCard', '#langSheet']) $(id).addEventListener('click', e => { if (e.target === e.currentTarget) e.currentTarget.hidden = true; });
  function exitToIntro() { app.playing = false; stopVoice(); closeCamera(); setMode(null); setState('intro'); pose = clonePose(POSE_CAMERA); gyro.lockInv = null; setVeil(0, 0); if (wake) { wake.release().catch(() => {}); wake = null; } }
  $('#btnExit').addEventListener('click', exitToIntro);
  $('#btnEndExit').addEventListener('click', exitToIntro);
  $('#btnReplay').addEventListener('click', () => { setState('exp'); app.playing = true; body.classList.remove('paused'); goScene(0); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && app.playing) setPlaying(false); });

  /* ======================= arranque ======================= */
  buildLangs($('#langsIntro'), false); buildLangs($('#langsSheet'), true);
  applyI18n();

  if (SHOT) {
    setMode('demo'); pose = clonePose(POSE_DEMO); app.muted = true; body.classList.add('muted', 'shot');
    const st = QS.get('state') || 'exp';
    app.scene = clamp(+(QS.get('scene') || 0), 0, 7); app.p = clamp(+(QS.get('p') || 0.6)); app.dur = sceneDur(app.scene); app.t = app.p * app.dur;
    app.time = +(QS.get('time') || 12.4);
    setState(st);
    if (st === 'exp') { captionByProgress(); updateEra(true); markTimeline(); }
    if (QS.get('card')) openPin(QS.get('card'));
    if (QS.get('sheet') === 'lang') $('#langSheet').hidden = false;
  } else {
    setState('intro');
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!SHOT) app.time += dt;
    tick(dt);
    if (app.mode === 'demo' && app.state !== 'intro' && !SHOT) { view.swayX = Math.sin(app.time * 0.45) * 7 + Math.sin(app.time * 1.3) * 1.5; view.swayY = Math.sin(app.time * 0.33 + 1) * 5; }
    else { view.swayX = view.swayY = 0; }
    // demo: en la escena del Rosario la "cámara" voltea a la derecha, como lo haría el visitante
    const panTo = app.state === 'exp' && app.scene === 5 && (app.p > 0.04 || SHOT) ? DEMO.panX : DEMO.centerX;
    view.cx = SHOT ? panTo : view.cx + (panTo - view.cx) * Math.min(1, dt * 1.6);
    placePhoto();
    updateCamera();
    applyWorld(dt);
    render();
    updatePins();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.__cantera = { app, pose, view, goScene, setPlaying };
})();
