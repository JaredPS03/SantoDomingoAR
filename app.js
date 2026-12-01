/* Cantera · motor de realidad aumentada (Three.js r149 + MindAR para rastrear la foto impresa)
   Modos:
   · print — la cámara busca la foto de la fachada (impresa o en otra pantalla) y ancla el modelo encima (6 grados de libertad).
   · site  — frente a la iglesia real: se alinea la silueta a mano y el giroscopio la mantiene (3 grados de libertad).
   · demo  — simulación: un teléfono virtual apunta a la foto impresa pegada en un muro.
   La foto se trata como una ventana: visto desde donde se tomó, el modelo 3D coincide con la iglesia de la foto;
   al mover el teléfono aparece la profundidad real del conjunto.
   Todo lo que se ve depende de (escena, P), donde P avanza al ritmo de las frases de la narración. */
(() => {
  'use strict';
  const C = window.CANTERA, T = window.THREE;
  if (!T) { document.body.insertAdjacentHTML('beforeend', '<p style="position:fixed;inset:auto 16px 16px;z-index:99">No se pudo cargar el motor 3D. Revisa tu conexión.</p>'); return; }

  const $ = s => document.querySelector(s);
  const body = document.body;
  const QS = new URLSearchParams(location.search);
  const SHOT = QS.has('shot'), SIMCAM = QS.has('simcam');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
  const win = (p, a, b) => smooth((p - a) / (b - a));
  const band = (p, a, b, f = 0.12) => win(p, a, a + f) * (1 - win(p, b - f, b));
  const easeIO = t => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } } };

  /* ======================= idioma ======================= */
  let lang = QS.get('lang') || store.get('cantera.lang') || (navigator.language || 'es').slice(0, 2).toLowerCase();
  if (!C.langs[lang]) lang = 'es';
  const tr = o => (o ? (o[lang] || o.es) : '');
  const ui = k => tr(C.ui[k]) || k;
  const sentencesOf = txt => (txt.match(/[^.!?]+[.!?]+[»”"]?\s*|[^.!?]+$/g) || [txt]).map(s => s.trim()).filter(Boolean);

  /* ======================= estado ======================= */
  const CPS = 14.5;
  const app = { state: 'intro', mode: null, scene: 0, P: 0, prevP: 0, t: 0, playing: false, muted: false, voiceDone: true, sentence: 0, sentT0: 0, time: 0, lapse: 0, yr: null, hold: 0, tracked: false, everTracked: false, lostT: 0 };
  const POSE_SITE = { pos: [0, 1.6, 55], target: [0, 13, 0], yaw: 0, pitch: 0, scale: 1 };
  const PHOTO = { pos: [35.14, 3, 47.57], target: [7.17, 20.59, 0], fov: 46.7 };   // cámara de la foto, ajustada con 11 puntos
  const CAM_FOV_LONG = 66;
  const clonePose = p => JSON.parse(JSON.stringify(p));
  let pose = clonePose(POSE_SITE);
  let SI = null;

  /* ======================= render ======================= */
  const canvas = $('#gl');
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: SHOT, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, matchMedia('(pointer:coarse)').matches ? 1.6 : 2));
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
  const sun = new T.DirectionalLight(0xfff0d8, 1.75);
  const COARSE = matchMedia('(pointer:coarse)').matches;
  sun.castShadow = true; sun.shadow.mapSize.set(COARSE ? 1024 : 2048, COARSE ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, near: 1, far: 520 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);

  const MODEL = window.CanteraModel(T, { anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()) });
  const PROPS = window.CanteraProps(T, site, MODEL);

  /* ======================= partes del templo y etapas de obra (en frases) ======================= */
  const PLAN = {
    nave:    { base: 0, max: 19.4, planned: 1, stages: [[2, 0.15, 0.95, 2.5], [2, 2.0, 2.95, 8], [3, 1.05, 1.95, 19.4]], scaffold: ['left', 'right'] },
    wingL:   { base: 0, max: 13.5, planned: 1, stages: [[2, 0.3, 0.95, 1.5], [2, 2.05, 2.95, 7], [3, 1.1, 1.9, 13.5]], scaffold: ['front'] },
    towerL:  { base: 0, max: 35.1, planned: 1, stages: [[2, 0.2, 0.95, 2], [2, 2.1, 2.95, 5], [3, 1.1, 1.95, 13], [4, 2.0, 2.85, 35.1]], scaffold: ['front', 'left'] },
    towerR:  { base: 0, max: 35.1, planned: 1, stages: [[2, 0.25, 0.95, 2], [2, 2.15, 3.0, 4.5], [3, 1.15, 2.0, 12], [4, 2.05, 2.9, 35.1]], scaffold: ['front', 'right'] },
    facade:  { base: 0, max: 26, planned: 1, stages: [[2, 2.2, 3.0, 2], [3, 1.2, 2.0, 8], [4, 0.1, 0.95, 26]], scaffold: ['front'] },
    convent: { base: 0, max: 15.4, planned: 1, stages: [[2, 0.5, 0.95, 2], [2, 2.2, 3.0, 6], [3, 1.2, 2.0, 15.4]], scaffold: ['front'] },
    rosario: { base: 13.8, max: 24.5, planned: 5, stages: [[5, 0.12, 0.9, 24.5]] }
  };
  const BAND_H = 2.2;   // franja de bloques sueltos sobre la parte ya labrada
  const parts = [];
  const GHOST_VS = '#include <clipping_planes_pars_vertex>\nvarying float vY; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vY = w.y; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}';
  const GHOST_FS = '#include <clipping_planes_pars_fragment>\nuniform vec3 uColor; uniform float uOpacity; uniform float uFront; uniform float uGlow; uniform float uBelow; varying float vY;\n' +
    'void main(){\n#include <clipping_planes_fragment>\n float above = smoothstep(uFront - 0.1, uFront + 0.5, vY); float glow = exp(-abs(vY - uFront) * 1.3) * uGlow;\n' +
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
    const mat = new T.ShaderMaterial({ uniforms: { uColor: { value: new T.Color(0xffd27a) }, uOpacity: { value: 0 }, uFront: { value: 0 }, uGlow: { value: 0 }, uBelow: { value: 0.2 } }, vertexShader: GHOST_VS, fragmentShader: GHOST_FS, transparent: true, depthWrite: false, blending: T.AdditiveBlending, clipping: true });
    const ls = new T.LineSegments(geo, mat); ls.renderOrder = 5; ls.frustumCulled = false; return ls;
  }
  function makeScaffold(pt, faces) {
    const b = new T.Box3().setFromObject(pt.group), pad = 1.1, step = 2.6, lvl = 2.1;
    const x0 = b.min.x - pad, x1 = b.max.x + pad, z0 = b.min.z - pad, z1 = b.max.z + pad, H = pt.max + 1.6, posts = [], rails = [];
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
    const ir = new T.InstancedMesh(new T.BoxGeometry(1, 0.1, 0.1), mat, rails.length);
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
  function partHeight(pt, s, P) {
    let h = pt.base;
    for (const [ss, a, b, to] of pt.stages) {
      if (s > ss || (s === ss && P >= b)) h = to;
      else if (s === ss && P > a) { h = lerp(h, to, (P - a) / (b - a)); break; } else break;
    }
    return h;
  }
  const partBuilding = (pt, s, P) => pt.stages.some(([ss, a, b]) => ss === s && P > a && P < b);
  function setLook(pt, look, op = 1) {
    if (pt.look !== look) {
      for (const m of pt.mats) { m.transparent = look === 'fade'; m.colorWrite = look !== 'depth'; m.depthWrite = true; m.needsUpdate = true; }
      for (const o of pt.meshes) o.castShadow = look === 'solid';
      pt.look = look;
    }
    if (look === 'fade') for (const m of pt.mats) m.opacity = op;
  }

  /* ======================= la foto como ventana: mundo (m) → coordenadas de la foto (ancho = 1) ======================= */
  const photoCam = new T.PerspectiveCamera(PHOTO.fov, 1, 0.1, 1000);
  photoCam.position.fromArray(PHOTO.pos); photoCam.lookAt(new T.Vector3().fromArray(PHOTO.target)); photoCam.updateMatrixWorld(true);
  const dEye = 0.5 / Math.tan((PHOTO.fov * Math.PI) / 360);
  const zFacade = -new T.Vector3(0, 12, 0).applyMatrix4(photoCam.matrixWorldInverse).z;
  const kWin = dEye / zFacade;
  const M_WIN = new T.Matrix4().makeTranslation(0, 0, dEye).multiply(new T.Matrix4().makeScale(kWin, kWin, kWin)).multiply(photoCam.matrixWorldInverse);
  const M_WIN_INV = M_WIN.clone().invert();
  // planos del marco de la foto: fuera de la ventana no se dibuja nada
  const WIN_CLIP = new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(photoCam.projectionMatrix, photoCam.matrixWorldInverse)).planes.slice(0, 4);
  const NO_CLIP = [];

  /* ======================= velo temporal: la iglesia real queda visible como un fantasma del futuro ======================= */
  // El velo usa la geometría completa del modelo: cubre exactamente la silueta de la iglesia real (foto o edificio)
  // y deja el resto del fondo intacto. Primero escribe profundidad y luego pinta una sola capa translúcida.
  const veilG = new T.Group(); bgScene.add(veilG);
  const VEIL_VS = '#include <clipping_planes_pars_vertex>\nvarying float vY; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vY = w.y; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}';
  const VEIL_FS = '#include <clipping_planes_pars_fragment>\nuniform float uAmt; uniform float uTime; uniform float uSweep; uniform vec3 uTop; uniform vec3 uLow; varying float vY;\n' +
    'void main(){\n#include <clipping_planes_fragment>\n float h = clamp(vY / 36.0, 0.0, 1.0); vec3 c = mix(uLow, uTop, h);\n' +
    ' float lines = 0.5 + 0.5 * sin(vY * 4.0 - uTime * 2.4); float a = uAmt * (0.84 + 0.16 * lines);\n' +
    ' float sw = exp(-pow((vY - uSweep) * 0.55, 2.0)); c = mix(c, vec3(1.0, 0.86, 0.55), sw * 0.9); a = max(a, sw * 0.8);\n' +
    ' if (a < 0.004) discard; gl_FragColor = vec4(c, a); }';
  const veilMat = new T.ShaderMaterial({ uniforms: { uAmt: { value: 0 }, uTime: { value: 0 }, uSweep: { value: -99 }, uTop: { value: new T.Color(0xa9bccb) }, uLow: { value: new T.Color(0xcdbfa2) } }, vertexShader: VEIL_VS, fragmentShader: VEIL_FS, transparent: true, depthWrite: false, depthFunc: T.LessEqualDepth, clipping: true });
  const veilDepth = new T.MeshBasicMaterial({ colorWrite: false });
  site.updateMatrixWorld(true);
  for (const g of Object.values(MODEL.parts)) g.traverse(o => {
    if (!o.isMesh) return;
    for (const [m, ro] of [[veilDepth, 0], [veilMat, 1]]) { const v = new T.Mesh(o.geometry, m); v.matrixAutoUpdate = false; v.matrix.copy(o.matrixWorld); v.renderOrder = ro; v.frustumCulled = false; veilG.add(v); }
  });
  const VEIL_AMT = [0.5, 0.48, 0.45, 0.45, 0.42, 0.4, 0.44];
  // retícula que se pega a las esquinas de la foto rastreada
  const RC = [[-0.5, 0.5], [0.5, 0.5], [-0.5, -0.5], [0.5, -0.5]].map(([x, y]) => new T.Vector3(x, y, 0).applyMatrix4(M_WIN_INV));

  const ground = new T.Mesh(new T.PlaneGeometry(300, 300).rotateX(-Math.PI / 2), new T.ShadowMaterial({ opacity: 0.3 }));
  ground.position.y = 0.02; ground.receiveShadow = true; site.add(ground);

  /* ======================= fondo: video, foto o simulación ======================= */
  const video = $('#cam'), photo = $('#photo'), bg = $('#bg');
  const view = { W: 1, H: 1, f: 800, k: 1 };
  const sim = (() => {
    const cvs = document.createElement('canvas'); cvs.id = 'sim'; bg.appendChild(cvs);
    let r = null, sc = null, cam = null, sheetMat = null, panX = 0;
    function init() {
      if (r) return;
      r = new T.WebGLRenderer({ canvas: cvs, antialias: true, preserveDrawingBuffer: true });
      r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
      sc = new T.Scene(); sc.background = new T.Color(0x8d8473);
      const wall = new T.Mesh(new T.PlaneGeometry(16, 12), new T.MeshStandardMaterial({ map: MODEL.wallTexture(), roughness: 1 })); wall.position.z = -0.02; sc.add(wall);
      const shadow = new T.Mesh(new T.PlaneGeometry(1.3, 1.8), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22 })); shadow.position.set(0.03, -0.29, -0.01); sc.add(shadow);
      sheetMat = new T.MeshStandardMaterial({ map: MODEL.sheetTexture(photo), roughness: 0.8 });
      const sheet = new T.Mesh(new T.PlaneGeometry(1.2, 1.7), sheetMat); sheet.position.set(0, -0.26, 0); sc.add(sheet);
      [[-0.5, 0.58, 0.4], [0.5, 0.58, -0.4]].forEach(([x, y, rz]) => { const tape = new T.Mesh(new T.PlaneGeometry(0.28, 0.08), new T.MeshBasicMaterial({ color: 0xf1e7c8, transparent: true, opacity: 0.75 })); tape.position.set(x, y, 0.002); tape.rotation.z = rz; sc.add(tape); });
      sc.add(new T.HemisphereLight(0xffffff, 0x8a7a66, 1.1));
      const dl = new T.DirectionalLight(0xfff4e0, 0.7); dl.position.set(-1, 2, 3); sc.add(dl);
      cam = new T.PerspectiveCamera(58, 1, 0.01, 60);
      if (!photo.complete) photo.addEventListener('load', () => { sheetMat.map = MODEL.sheetTexture(photo); sheetMat.needsUpdate = true; }, { once: true });
    }
    function update(time, W, H) {
      init();
      r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); r.setSize(W, H, false);
      cam.aspect = W / H;
      const t = SHOT ? +(QS.get('cam') || 0.8) : time, tv = Math.tan((cam.fov * Math.PI) / 360);
      const D = 0.42 / Math.min(tv * cam.aspect * 0.98, tv * 0.6);
      cam.position.set(Math.sin(t * 0.29) * 0.14 * D, -0.1 + Math.sin(t * 0.21 + 1) * 0.06 * D, D * (1 + Math.sin(t * 0.17) * 0.06));
      panX += ((app.state === 'exp' && app.scene === 5 && app.P > 0.05 ? 0.27 : 0) - panX) * (SHOT ? 1 : 0.03);
      cam.position.x += panX * 0.6;
      cam.lookAt(Math.sin(t * 0.23) * 0.03 + panX, -0.1, 0); cam.rotateZ(Math.sin(t * 0.31) * 0.025);
      cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
      r.render(sc, cam);
    }
    return { cvs, update, get cam() { return cam; } };
  })();

  function layout() {
    const W = window.innerWidth, H = window.innerHeight; view.W = W; view.H = H;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    if (app.mode === 'site') {
      const vw = video.videoWidth || 1080, vh = video.videoHeight || 1920, s = Math.max(W / vw, H / vh);
      view.f = (Math.max(vw, vh) / 2) / Math.tan((CAM_FOV_LONG * Math.PI) / 360) * s;
      camera.fov = (2 * Math.atan(H / 2 / view.f) * 180) / Math.PI; camera.near = 0.5; camera.far = 4000;
    } else if (app.mode === 'print' && mindar) {
      const s = SIMCAM ? W / mindar.iw : Math.max(W / mindar.iw, H / mindar.ih);
      const f = (mindar.ih / 2) / Math.tan((22.5 * Math.PI) / 180) * s, p = mindar.proj;
      camera.fov = (2 * Math.atan(H / 2 / f) * 180) / Math.PI; camera.near = p[14] / (p[10] - 1); camera.far = p[14] / (p[10] + 1);
    }
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', () => layout());
  video.addEventListener('loadedmetadata', () => layout());

  let stream = null;
  async function openCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('no-media');
    stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } });
    video.srcObject = stream;
    await video.play().catch(() => {});
    if (!video.videoWidth) await new Promise(r => video.addEventListener('loadedmetadata', r, { once: true }));
  }
  function closeCamera() { if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; video.srcObject = null; }

  /* ======================= rastreo de la foto (MindAR) ======================= */
  let mindar = null;
  async function startTracking(input, iw, ih) {
    await import('./vendor/mindar-image.prod.js');
    const Ctrl = window.MINDAR.IMAGE.Controller;
    const A = new T.Matrix4(), W0 = new T.Matrix4(), post = new T.Matrix4();
    const ctrl = new Ctrl({
      inputWidth: iw, inputHeight: ih, maxTrack: 1, filterMinCF: 0.0005, filterBeta: 6, warmupTolerance: 3, missTolerance: 8,
      onUpdate: d => {
        if (d.type !== 'updateMatrix') return;
        if (d.worldMatrix) { W0.fromArray(d.worldMatrix); A.multiplyMatrices(W0, post); onTracked(true); } else onTracked(false);
      }
    });
    const { dimensions } = await ctrl.addImageTargets('assets/fachada.mind');
    const [mw, mh] = dimensions[0];
    post.compose(new T.Vector3(mw / 2, mh / 2, 0), new T.Quaternion(), new T.Vector3(mw, mw, mw));
    mindar = { ctrl, A, proj: ctrl.getProjectionMatrix(), iw, ih };
    layout();
    await ctrl.dummyRun(input);
    ctrl.processVideo(input);
  }
  function stopTracking() { if (mindar) { try { mindar.ctrl.stopProcessVideo(); } catch (e) { /* nada */ } } mindar = null; app.tracked = false; }
  function onTracked(found) {
    if (found && !app.tracked) { app.tracked = true; if (!app.everTracked) { app.everTracked = true; toast(ui('found')); beginTour(); } }
    if (!found && app.tracked) { app.tracked = false; app.lostT = app.time; }
  }

  /* ======================= cámara virtual ======================= */
  const gyro = { q: new T.Quaternion(), has: false, listening: false, lockInv: null };
  const Z = new T.Vector3(0, 0, 1), QX = new T.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2), EO = new T.Euler(), QO = new T.Quaternion();
  function onOrient(e) {
    if (e.alpha == null && e.beta == null) return;
    gyro.has = true;
    const d = T.MathUtils.degToRad, orient = d((screen.orientation && screen.orientation.angle) || window.orientation || 0);
    EO.set(d(e.beta || 0), d(e.alpha || 0), -d(e.gamma || 0), 'YXZ');
    gyro.q.setFromEuler(EO).multiply(QX).multiply(QO.setFromAxisAngle(Z, -orient));
  }
  function requestMotion() {
    const go = () => { if (!gyro.listening) { gyro.listening = true; window.addEventListener('deviceorientation', onOrient, true); } };
    const DOE = window.DeviceOrientationEvent;
    if (DOE && typeof DOE.requestPermission === 'function') return DOE.requestPermission().then(r => { if (r === 'granted') go(); }).catch(() => {});
    go(); return Promise.resolve();
  }
  const V = new T.Vector3(), E = new T.Euler(), UP = new T.Vector3(0, 1, 0);
  const qBase = new T.Quaternion(), qTmp = new T.Quaternion(), mLook = new T.Matrix4(), VM = new T.Matrix4(), CW = new T.Matrix4(), MS = new T.Matrix4();
  function shakeAmount() {
    if (app.state !== 'exp' || app.scene !== 3 || SHOT) return 0;
    let a = 0; for (const q of PROPS.quakes) if (app.P >= q && app.P < q + 0.2) a = Math.max(a, 1 - (app.P - q) / 0.2);
    return a * 0.012;
  }
  function viewFromAnchor(A) {
    VM.multiplyMatrices(A, M_WIN); CW.copy(VM).invert();
    const sh = shakeAmount();
    if (sh) { CW.multiply(MS.makeRotationFromEuler(E.set(Math.sin(app.time * 51) * sh, Math.sin(app.time * 43 + 1) * sh * 0.8, Math.sin(app.time * 57 + 2) * sh * 0.5))); VM.copy(CW).invert(); }
    camera.matrixAutoUpdate = false; camera.matrix.copy(CW); camera.matrixWorld.copy(CW); camera.matrixWorldInverse.copy(VM);
    view.k = V.setFromMatrixColumn(VM, 0).length();
  }
  function viewSite() {
    camera.matrixAutoUpdate = true; view.k = 1;
    camera.position.fromArray(pose.pos);
    mLook.lookAt(camera.position, V.fromArray(pose.target), UP);
    qBase.setFromRotationMatrix(mLook).multiply(qTmp.setFromEuler(E.set(pose.pitch, pose.yaw, 0, 'YXZ')));
    const tracking = app.state !== 'align' && gyro.lockInv;
    if (tracking) qBase.multiply(qTmp.multiplyQuaternions(gyro.lockInv, gyro.q));
    const sh = shakeAmount(); if (sh) qBase.multiply(qTmp.setFromEuler(E.set(Math.sin(app.time * 51) * sh, Math.sin(app.time * 43 + 1) * sh * 0.8, 0)));
    if (tracking) camera.quaternion.slerp(qBase, 0.6); else camera.quaternion.copy(qBase);
    camera.updateMatrixWorld(true);
  }
  function updateView() {
    const W = view.W, H = view.H;
    if (app.mode === 'demo' || (app.mode === 'print' && SIMCAM)) sim.update(app.time, W, H);
    if (app.mode === 'demo') {
      const c = sim.cam; camera.fov = c.fov; camera.near = 0.01; camera.far = 100; camera.aspect = W / H; camera.updateProjectionMatrix();
      viewFromAnchor(c.matrixWorldInverse);
    } else if (app.mode === 'print') {
      if (mindar && app.tracked) viewFromAnchor(mindar.A);
    } else if (app.mode === 'site') viewSite();
  }

  /* ======================= gestos (solo frente a la iglesia) ======================= */
  const ptrs = new Map(); let g0 = null;
  const snap = () => { const a = [...ptrs.values()]; const cx = a.reduce((s, p) => s + p.x, 0) / a.length, cy = a.reduce((s, p) => s + p.y, 0) / a.length; return { n: a.length, cx, cy, d: a.length > 1 ? Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) : 0 }; };
  const canAdjust = () => app.mode === 'site' && (app.state === 'align' || app.state === 'exp');
  canvas.addEventListener('pointerdown', e => { if (!canAdjust()) return; canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); g0 = snap(); });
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
    stopVoice(); const tok = vTok, sents = SI.sents;
    app.sentence = clamp(k, 0, sents.length - 1); app.sentT0 = app.time; app.voiceDone = false;
    if (!voiceOn()) { app.voiceDone = true; return; }
    const v = pickVoice();
    sents.slice(app.sentence).forEach((s, j) => {
      const idx = app.sentence + j;
      const u = new SpeechSynthesisUtterance(s); u.lang = C.langs[lang].bcp; if (v) u.voice = v; u.rate = 1;
      u.onstart = () => { if (tok === vTok) { app.sentence = idx; app.sentT0 = app.time; setCaption(s); } };
      if (idx === sents.length - 1) u.onend = u.onerror = () => { if (tok === vTok) app.voiceDone = true; };
      synth.speak(u);
    });
    const est = SI.est.slice(app.sentence).reduce((a, b) => a + b, 0) * 1.8 + 4;
    setTimeout(() => { if (tok === vTok) app.voiceDone = true; }, est * 1000);
  }
  function unlockAudio() { if (!synth) return; try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); } catch (e) { /* nada */ } }

  /* ======================= UI ======================= */
  const cap = $('#caption');
  function setCaption(s) { if (cap.textContent !== s) cap.textContent = s; }
  function updateEra(force) {
    const sc = C.scenes[app.scene], y1 = sc.y1 || new Date().getFullYear();
    const yr = Math.round(lerp(sc.y0, y1, easeIO(app.P / (SI ? SI.n : 1))));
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
    const fill = $('#timeline .fill'); if (fill && SI) fill.style.width = `calc(87.5% * ${clamp((app.scene + app.P / SI.n) / (C.scenes.length - 1))})`;
  }
  const ICONS = {
    tree: 'M12 21v-6M7 15h10l-5-11z', people: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-3 2.5-5 5-5s5 2 5 5M11 20c0-3 2.5-5 5-5s5 2 5 5',
    pyramid: 'M3 20h18M5 20l2-5h10l2 5M8 15l1.5-5h5L16 15M10.5 10 12 6l1.5 4', cross: 'M12 3v18M7 8h10', scroll: 'M7 4h10v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-1h10M7 4a2 2 0 0 0-2 2v11M10 8h4M10 12h4',
    hourglass: 'M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9', map: 'M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14', coin: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9 10c0-1 1-2 3-2s3 1 3 2-1 1.6-3 2-3 1-3 2 1 2 3 2 3-1 3-2M12 6v2M12 16v2',
    water: 'M12 3c3 4 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 3-7 6-11z', hammer: 'M14 6l4 4M5 20l9-9M12 4l6 6-2 2-6-6z', ruin: 'M4 20h16M6 20v-8l3-2v10M12 20v-6M15 20V9l3 2v9',
    quake: 'M2 12h4l2-5 3 10 3-8 2 3h6', wall: 'M3 20h18M3 15h18M3 10h18M3 5h18M8 5v5M15 10v5M8 15v5', star: 'M12 3l2.6 5.6 6 .7-4.5 4 1.3 6-5.4-3.1L6.6 19.3l1.3-6-4.5-4 6-.7z',
    layers: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5', sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2', dome: 'M4 20h16M5 20v-6a7 7 0 0 1 14 0v6M12 7V3M10 5h4',
    cap: 'M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5', bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0', gold: 'M12 3l3 6 6 1-4.5 4 1 6L12 17l-5.5 3 1-6L3 10l6-1z',
    sword: 'M14 4h6v6L9 21l-3-3zM5 15l4 4M3 21l3-3', flag: 'M5 21V4M5 4h12l-2 4 2 4H5', tent: 'M3 20L12 4l9 16zM12 4v16M9 20l3-6 3 6', lock: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3',
    return: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18', gem: 'M6 3h12l3 6-9 12L3 9zM3 9h18M9 3l3 6 3-6M12 9v12', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'
  };
  const evEls = C.events.map(ev => {
    const el = document.createElement('div'); el.className = 'ev'; el.hidden = true;
    el.innerHTML = `<s></s><div class="card"><i><svg viewBox="0 0 24 24"><path d="${ICONS[ev.i] || ICONS.star}"/></svg></i><span></span></div>`;
    $('#chips').appendChild(el); return el;
  });
  const pinEls = {};
  for (const k of Object.keys(C.pins)) {
    const el = document.createElement('button'); el.type = 'button'; el.className = 'pin'; el.hidden = true; el.innerHTML = '<i></i><b></b>';
    el.addEventListener('click', () => openPin(k)); $('#pins').appendChild(el); pinEls[k] = el;
  }
  function openPin(k) { $('#pinTitle').textContent = tr(C.pins[k].title); $('#pinText').textContent = tr(C.pins[k].text); $('#pinCard').hidden = false; }
  const visible3D = () => (app.state === 'exp') && (app.mode !== 'print' || app.tracked);
  function place(el, at, edgeOk) {
    V.fromArray(at); V.project(camera);
    if (V.z > 1 || Math.abs(V.y) > 0.95 || (!edgeOk && Math.abs(V.x) > 0.95)) { el.hidden = true; return false; }
    const edge = edgeOk ? (V.x > 0.94 ? 'r' : V.x < -0.94 ? 'l' : '') : '';
    if (edge && Math.abs(V.x) > 4) { el.hidden = true; return false; }
    let x = ((V.x + 1) / 2) * view.W; const y = ((1 - V.y) / 2) * view.H;
    if (edge === 'r') x = view.W - 22; else if (edge === 'l') x = 22;
    if (!edgeOk && el.offsetWidth) { const hw = el.offsetWidth / 2 + 10; x = clamp(x, hw, view.W - hw); }
    el.hidden = false; el.style.setProperty('--x', x.toFixed(1) + 'px'); el.style.setProperty('--y', y.toFixed(1) + 'px');
    if (el.dataset.edge !== edge) { if (edge) el.dataset.edge = edge; else delete el.dataset.edge; }
    el.classList.toggle('left', x > view.W * 0.58);
    return true;
  }
  function placeEv(el, at) {
    V.fromArray(at); V.project(camera);
    if (V.z > 1 || Math.abs(V.y) > 0.98 || Math.abs(V.x) > 1.05) { el.hidden = true; return; }
    const x = ((V.x + 1) / 2) * view.W, y = ((1 - V.y) / 2) * view.H;
    el.hidden = false; el.style.setProperty('--x', x.toFixed(1) + 'px'); el.style.setProperty('--y', y.toFixed(1) + 'px');
    const card = el.lastElementChild, hw = card.offsetWidth / 2 + 12;
    el.style.setProperty('--dx', (clamp(x, hw, view.W - hw) - x).toFixed(1) + 'px');
    el.classList.toggle('down', y < view.H * 0.24);
  }
  const retEl = $('#reticle'), retCorners = [...retEl.children];
  function updateReticle() {
    const on = (app.mode === 'print' || app.mode === 'demo') && visible3D();
    retEl.hidden = !on; if (!on) return;
    RC.forEach((p, i) => { V.copy(p).project(camera); retCorners[i].style.transform = `translate(${(((V.x + 1) / 2) * view.W).toFixed(1)}px, ${(((1 - V.y) / 2) * view.H).toFixed(1)}px)`; });
  }
  function updateLabels() {
    updateReticle();
    const show = visible3D();
    C.events.forEach((ev, j) => { const el = evEls[j]; if (!show || ev.s !== app.scene || app.P < ev.from || app.P >= ev.to) { el.hidden = true; return; } placeEv(el, ev.at); });
    const keys = show && app.scene === 7 && app.P >= 3.5 ? (C.scenePins[7] || []) : [];
    for (const [k, el] of Object.entries(pinEls)) { if (!keys.includes(k)) { el.hidden = true; continue; } place(el, C.pins[k].at, true); }
  }
  function applyI18n() {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-t]').forEach(el => { el.textContent = ui(el.dataset.t); });
    $('#langCode').textContent = lang.toUpperCase();
    document.querySelectorAll('.langs button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.lang === lang)));
    C.events.forEach((ev, j) => { evEls[j].querySelector('span').textContent = tr(ev.t); });
    for (const [k, el] of Object.entries(pinEls)) el.querySelector('b').textContent = tr(C.pins[k].title);
    SI = sceneInfo(app.scene);
    buildTimeline(); updateEra(true);
    setCaption(SI.sents[Math.min(app.sentence, SI.n - 1)]);
  }
  function setLang(l) {
    if (!C.langs[l]) return; lang = l; store.set('cantera.lang', l); applyI18n();
    if (app.state === 'exp' && app.playing) speakFrom(app.scene, app.sentence);
  }
  let toastT = 0;
  function toast(msg) { if (!msg) return; const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600); }

  /* ======================= escenas al ritmo de la voz ======================= */
  function sceneInfo(i) {
    const sents = sentencesOf(tr(C.scenes[i].text)), est = sents.map(s => Math.max(2.4, s.length / CPS + 0.4)), cum = [0];
    for (const e of est) cum.push(cum[cum.length - 1] + e);
    return { sents, est, cum, n: sents.length };
  }
  function goScene(i) {
    app.scene = clamp(i, 0, C.scenes.length - 1); SI = sceneInfo(app.scene);
    app.t = 0; app.P = 0; app.prevP = 0; app.sentence = 0; app.sentT0 = app.time; app.hold = 0;
    $('#pinCard').hidden = true;
    updateEra(true); setCaption(SI.sents[0]); markTimeline();
    if (app.playing) speakFrom(app.scene, 0); else { stopVoice(); app.voiceDone = true; }
    showChapter();
  }
  function showChapter() {
    const sc = C.scenes[app.scene], ch = $('#chapter');
    ch.querySelector('small').textContent = `${String(app.scene + 1).padStart(2, '0')} / ${String(C.scenes.length).padStart(2, '0')} · ${sc.y0} — ${sc.y1 || ui('today')}`;
    ch.querySelector('b').textContent = tr(sc.title); ch.querySelector('em').textContent = tr(sc.sub);
    ch.classList.remove('show'); void ch.offsetWidth; if (!SHOT) ch.classList.add('show');
  }
  function next() { if (app.scene < C.scenes.length - 1) goScene(app.scene + 1); else finish(); }
  function finish() { app.playing = false; stopVoice(); setState('end'); }
  function setPlaying(on) {
    app.playing = on; body.classList.toggle('paused', !on);
    if (on) { if (app.P >= SI.n - 1e-3) next(); else speakFrom(app.scene, Math.floor(app.P)); } else stopVoice();
  }
  function tick(dt) {
    if (app.state !== 'exp' || !app.playing) return;
    app.t += dt; app.prevP = app.P;
    if (voiceOn()) {
      const k = Math.min(app.sentence, SI.n - 1), el = (app.time - app.sentT0) / SI.est[k];
      const target = app.voiceDone ? SI.n : k + Math.min(0.97, el);
      if (target > app.P) app.P = Math.min(target, app.P + dt * Math.max(1 / SI.est[k], (target - app.P) * 3));
    } else {
      let P = SI.n; for (let k = 0; k < SI.n; k++) if (app.t < SI.cum[k + 1]) { P = k + (app.t - SI.cum[k]) / SI.est[k]; break; }
      app.P = P; const k = Math.min(SI.n - 1, Math.floor(P));
      if (k !== app.sentence) { app.sentence = k; setCaption(SI.sents[k]); }
    }
    if (app.scene === 3) for (const q of PROPS.quakes) if (app.prevP < q && app.P >= q) { if (navigator.vibrate) { try { navigator.vibrate([90, 40, 160, 60, 220]); } catch (e) { /* nada */ } } const f = $('#flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
    if (app.P >= SI.n - 1e-3 && (app.voiceDone || !voiceOn())) { app.hold += dt; if (app.hold > 1.3) next(); }
    updateEra(false); markTimeline();
    cap.style.setProperty('--sp', (app.P - Math.floor(app.P)).toFixed(3));
  }

  /* ======================= mundo = f(escena, P) ======================= */
  const VEIL = [1, 0.95, 0.85, 0.85, 0.78, 0.72, 0.92, 0.6];
  let veilKey = '';
  function setVeil(v, gray) {
    const key = v.toFixed(3) + gray.toFixed(3); if (key === veilKey) return; veilKey = key;
    bg.style.filter = v < 0.002 ? '' : `sepia(${(0.3 * v).toFixed(3)}) saturate(${(1 - 0.2 * v).toFixed(3)}) brightness(${(1 - 0.1 * v).toFixed(3)}) grayscale(${gray.toFixed(3)})`;
  }
  const WARM = new T.Color(0xffb56e), NOON = new T.Color(0xfff2dc), H = {}, HS = {}, CAMPOS = new T.Vector3();
  function applyWorld(dt) {
    const st = app.state, S = app.mode === 'site' ? pose.scale : 1;
    const inExp = st === 'exp' || st === 'end', s = st === 'end' ? 7 : app.scene, n = SI ? SI.n : 4, P = st === 'end' ? n : app.P;
    const show3D = st !== 'intro' && st !== 'scan' && (app.mode !== 'print' || app.tracked || (app.time - app.lostT < 0.4));
    site.visible = show3D; site.scale.setScalar(S); veilG.scale.setScalar(S);
    const lockK = app.lockT ? clamp(1 - (app.time - app.lockT) / 2.6) : 0;
    const fadeAll = s === 7 ? win(P, 3.0, 3.5) : 0;
    for (const pt of parts) {
      const gu = pt.ghost.material.uniforms;
      if (!inExp) {
        pt.group.visible = st === 'align'; pt.plane.constant = 1e5; setLook(pt, 'fade', 0.3);
        pt.ghost.visible = st === 'align'; gu.uOpacity.value = 0.95; gu.uBelow.value = 1; gu.uFront.value = S * ((app.time * 9) % 44 - 2); gu.uGlow.value = 0.7;
        if (pt.scaffold) pt.scaffold.group.visible = false; H[pt.name] = HS[pt.name] = 0;
        continue;
      }
      const h = partHeight(pt, s, P), hs = h >= pt.max - 1e-3 ? pt.max + 5 : Math.max(pt.base, h - BAND_H);
      H[pt.name] = h; HS[pt.name] = hs;
      pt.group.visible = hs > pt.base + 0.02; pt.plane.constant = S * hs + 0.001;
      const glass = pt.name === 'rosario' && s === 5 ? band(P, 1.0, 2.1, 0.2) : 0;
      if (fadeAll >= 0.999) setLook(pt, 'depth'); else if (fadeAll > 0) setLook(pt, 'fade', 1 - fadeAll); else if (glass > 0) setLook(pt, 'fade', 1 - glass * 0.8); else setLook(pt, 'solid');
      let go = 0;
      if (s === 7) go = 0.95 * win(P, 3.0, 3.3) * (1 - 0.65 * win(P, 3.5, 4.0));
      else if (s >= pt.planned && h < pt.max - 0.05) go = 0.5 * (s === pt.planned ? win(P, pt.planned === 1 ? 2.3 : 0, pt.planned === 1 ? 2.9 : 0.3) : 1);
      if (s === 5 && P > 2.0 && P < 3.0) go = Math.max(go, 0.7 * band(P, 2.0, 3.0, 0.2));
      if (lockK > 0 && s <= 1) go = Math.max(go, 0.95 * lockK);
      gu.uOpacity.value = go; gu.uFront.value = S * h; gu.uGlow.value = partBuilding(pt, s, P) ? 1 : 0; gu.uBelow.value = s === 7 || s === 5 || lockK > 0 ? 1 : 0.12;
      pt.ghost.visible = go > 0.003 || gu.uGlow.value > 0;
      if (pt.scaffold) { pt.scaffold.group.visible = s <= 4 && h > pt.base + 0.05 && h < pt.max - 0.05; pt.scaffold.plane.constant = S * (h + 2.2); }
    }

    // cortina, nubes, velo de época y sombras
    const cur = !inExp ? 0 : s < 7 ? 1 : 1 - fadeAll;
    const onPaper = app.mode === 'print' || app.mode === 'demo';
    const wantClip = onPaper ? WIN_CLIP : NO_CLIP; if (renderer.clippingPlanes !== wantClip) renderer.clippingPlanes = wantClip;
    const vAmt = !inExp ? 0 : s < 7 ? VEIL_AMT[s] : 0.48 * (1 - fadeAll);
    const vu = veilMat.uniforms; vu.uAmt.value = vAmt * cur; vu.uTime.value = app.time; vu.uSweep.value = lockK > 0 ? lerp(-6, 44, 1 - lockK) : -99;
    veilG.visible = show3D && (vu.uAmt.value > 0.002 || lockK > 0);
    let v = inExp ? VEIL[s] : 0; if (s === 7 && inExp) v = 0.6 * (1 - fadeAll);
    if (s === 6 && inExp) v = lerp(0.92, 0.75, win(P, 3.0, 3.6));
    setVeil(v, inExp && s === 6 ? 0.65 * v * (1 - win(P, 3.0, 3.6)) : 0);
    const glf = inExp && s === 6 ? `grayscale(${(0.45 * (1 - win(P, 3.0, 3.6))).toFixed(3)}) sepia(.25) brightness(.92)` : '';
    if (canvas.style.filter !== glf) canvas.style.filter = glf;
    ground.material.opacity = !inExp || onPaper ? 0 : 0.3 * (1 - fadeAll);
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

    CAMPOS.setFromMatrixPosition(camera.matrixWorld);
    PROPS.update({ s, P, time: app.time, inExp: inExp && show3D, h: H, hs: HS, k: view.k, camPos: CAMPOS });
  }
  function render() {
    renderer.clear();
    if (app.state === 'intro' || app.state === 'scan') return;
    if (!site.visible) return;
    if (veilG.visible) { renderer.render(bgScene, camera); renderer.clearDepth(); }
    renderer.render(scene, camera);
  }

  /* ======================= estados ======================= */
  function setState(s) { app.state = s; body.dataset.state = s; layout(); }
  function setMode(m) { app.mode = m; if (m) body.dataset.mode = m; else delete body.dataset.mode; body.classList.toggle('simcam', SIMCAM && m === 'print'); }
  let wake = null;
  async function keepAwake() { try { wake = navigator.wakeLock ? await navigator.wakeLock.request('screen') : null; } catch (e) { wake = null; } }
  function beginTour() {
    app.lockT = app.time; retEl.classList.remove('lock'); void retEl.offsetWidth; retEl.classList.add('lock');
    keepAwake(); setState('exp'); app.playing = true; body.classList.remove('paused'); goScene(+(QS.get('scene') || 0));
  }
  function scanStatus(t) { $('#scanStatus').textContent = t; }

  $('#btnPrint').addEventListener('click', async () => {
    unlockAudio(); $('#camErr').hidden = true;
    setMode('print'); app.everTracked = false; setState('scan'); scanStatus(ui('loadingAR'));
    try {
      if (SIMCAM) { sim.update(app.time, view.W, view.H); await startTracking(sim.cvs, sim.cvs.width, sim.cvs.height); }
      else { await openCamera(); layout(); await startTracking(video, video.videoWidth, video.videoHeight); }
      scanStatus(ui('scanHint'));
      setTimeout(() => { if (app.mode === 'print' && app.state === 'scan' && !app.everTracked) $('#btnManual').hidden = false; }, 8000);
    } catch (e) { console.error(e); exitToIntro(); $('#camErr').textContent = ui('camError'); $('#camErr').hidden = false; }
  });
  $('#btnManual').addEventListener('click', () => {
    // respaldo: misma perspectiva de la foto, alineación con arrastrar/pellizcar y giroscopio
    $('#btnManual').hidden = true; stopTracking(); requestMotion();
    app.manualPhoto = true; setMode('site'); pose = { pos: PHOTO.pos.slice(), target: PHOTO.target.slice(), yaw: 0, pitch: 0, scale: 1 }; setState('align');
  });
  $('#btnSite').addEventListener('click', async () => {
    unlockAudio(); const motion = requestMotion(); $('#camErr').hidden = true;
    try { await openCamera(); } catch (e) { $('#camErr').textContent = ui('camError'); $('#camErr').hidden = false; return; }
    await motion; app.manualPhoto = false; setMode('site'); pose = clonePose(POSE_SITE); setState('align');
  });
  $('#btnDemo').addEventListener('click', () => {
    unlockAudio(); setMode('demo'); setState('scan'); scanStatus(ui('simChip'));
    setTimeout(() => { if (app.mode === 'demo' && app.state === 'scan') { toast(ui('found')); beginTour(); } }, 1700);
  });
  $('#btnReset').addEventListener('click', () => { pose = Object.assign(clonePose(POSE_SITE), app.manualPhoto ? { pos: PHOTO.pos.slice(), target: PHOTO.target.slice() } : {}); });
  $('#btnLock').addEventListener('click', () => {
    unlockAudio(); gyro.lockInv = gyro.has ? gyro.q.clone().invert() : null;
    beginTour(); toast(gyro.lockInv ? ui('tracking') : ui('noGyro'));
  });
  $('#btnPlay').addEventListener('click', () => setPlaying(!app.playing));
  $('#btnPrev').addEventListener('click', () => goScene(app.scene - 1));
  $('#btnNext').addEventListener('click', () => next());
  $('#btnVoice').addEventListener('click', () => {
    app.muted = !app.muted; body.classList.toggle('muted', app.muted);
    if (app.muted) { stopVoice(); app.voiceDone = true; } else if (app.playing) speakFrom(app.scene, Math.floor(app.P));
  });
  $('#btnLang').addEventListener('click', () => { $('#langSheet').hidden = false; });
  $('#langClose').addEventListener('click', () => { $('#langSheet').hidden = true; });
  $('#pinClose').addEventListener('click', () => { $('#pinCard').hidden = true; });
  for (const id of ['#pinCard', '#langSheet']) $(id).addEventListener('click', e => { if (e.target === e.currentTarget) e.currentTarget.hidden = true; });
  function exitToIntro() {
    app.playing = false; stopVoice(); stopTracking(); closeCamera(); setMode(null); setState('intro');
    pose = clonePose(POSE_SITE); gyro.lockInv = null; setVeil(0, 0); canvas.style.filter = '';
    if (wake) { wake.release().catch(() => {}); wake = null; }
  }
  $('#btnExit').addEventListener('click', exitToIntro);
  $('#btnScanExit').addEventListener('click', exitToIntro);
  $('#btnEndExit').addEventListener('click', exitToIntro);
  $('#btnReplay').addEventListener('click', () => { setState('exp'); app.playing = true; body.classList.remove('paused'); goScene(0); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && app.playing) setPlaying(false); });

  /* ======================= arranque ======================= */
  buildLangs($('#langsIntro'), false); buildLangs($('#langsSheet'), true);
  SI = sceneInfo(0);
  applyI18n();

  if (SHOT) {
    setMode(QS.get('mode') || 'demo'); app.muted = true; body.classList.add('muted', 'shot');
    const st = QS.get('state') || 'exp';
    app.scene = clamp(+(QS.get('scene') || 0), 0, 7); SI = sceneInfo(app.scene);
    app.P = QS.has('P') ? +QS.get('P') : clamp(+(QS.get('p') || 0.6)) * SI.n;
    app.sentence = Math.min(SI.n - 1, Math.floor(app.P)); app.time = +(QS.get('time') || 12.4);
    if (app.mode === 'site') pose = clonePose(POSE_SITE);
    setState(st);
    if (st === 'exp') { setCaption(SI.sents[app.sentence]); updateEra(true); markTimeline(); }
    if (st === 'scan') scanStatus(ui('scanHint'));
    if (QS.get('card')) openPin(QS.get('card'));
    if (QS.get('sheet') === 'lang') $('#langSheet').hidden = false;
  } else setState('intro');

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!SHOT) app.time += dt;
    tick(dt);
    if (app.state !== 'intro') updateView();
    applyWorld(dt);
    render();
    updateLabels();
    const lost = app.mode === 'print' && app.state === 'exp' && !app.tracked;
    body.classList.toggle('lost', lost);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.__cantera = { app, goScene, setPlaying, get mindar() { return mindar; } };
})();
