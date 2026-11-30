/* Cantera · modelo procedural del conjunto de Santo Domingo de Guzmán (Oaxaca).
   Unidades en metros. Origen: centro de la base de la portada; +z hacia el atrio; +x a la derecha
   de quien mira la fachada (lado de la Capilla del Rosario y el ex convento).
   Proporciones aproximadas, ajustadas a fotografías frontales de la fachada. */
window.CanteraModel = function (T, opts) {
  'use strict';
  const ANISO = (opts && opts.anisotropy) || 4;
  const STONE = [188, 171, 128];           // cantera (verde-dorada al sol)
  const rng = seed => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const rgb = (a, k = 1) => `rgb(${Math.min(255, a[0] * k) | 0},${Math.min(255, a[1] * k) | 0},${Math.min(255, a[2] * k) | 0})`;

  /* ---------- lienzo en metros, con y hacia arriba ---------- */
  function paint(wM, hM, ppm, fn) {
    const c = document.createElement('canvas');
    c.width = Math.max(4, Math.round(wM * ppm)); c.height = Math.max(4, Math.round(hM * ppm));
    const g = c.getContext('2d');
    g.setTransform(c.width / wM, 0, 0, -c.height / hM, 0, c.height);
    fn(g, wM, hM);
    return tex(c);
  }
  function tex(c) {
    const t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding; t.anisotropy = ANISO;
    return t;
  }

  /* ---------- pinceles de cantera ---------- */
  function stone(g, x0, y0, w, h, R, o = {}) {
    const base = o.base || STONE, ch = o.course || 0.45, bl = o.block || 1.15;
    g.fillStyle = rgb(base); g.fillRect(x0, y0, w, h);
    g.lineWidth = o.joint || 0.03; g.strokeStyle = 'rgba(80,64,38,.32)';
    let row = 0;
    for (let y = y0; y < y0 + h - 1e-6; y += ch, row++) {
      let x = x0 - (row % 2 ? bl * 0.5 : 0);
      const hh = Math.min(ch, y0 + h - y);
      while (x < x0 + w) {
        const bw = bl * (0.7 + R() * 0.6);
        const xa = Math.max(x, x0), xb = Math.min(x + bw, x0 + w);
        if (xb > xa) {
          g.fillStyle = rgb(base, 1 + (R() - 0.5) * 0.1); g.fillRect(xa, y, xb - xa, hh);
          g.beginPath(); g.moveTo(xb, y); g.lineTo(xb, y + hh); g.stroke();
        }
        x += bw;
      }
      g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + w, y); g.stroke();
    }
    const n = Math.min(2600, w * h * 1.4);
    for (let i = 0; i < n; i++) {
      g.fillStyle = R() < 0.5 ? 'rgba(70,56,30,.12)' : 'rgba(255,250,232,.12)';
      const s = 0.03 + R() * 0.07; g.fillRect(x0 + R() * w, y0 + R() * h, s, s);
    }
    const gr = g.createLinearGradient(0, y0, 0, y0 + Math.min(h, 4));
    gr.addColorStop(0, 'rgba(70,52,28,.22)'); gr.addColorStop(1, 'rgba(70,52,28,0)');
    g.fillStyle = gr; g.fillRect(x0, y0, w, Math.min(h, 4));
  }
  function band(g, x0, y, w, h) {
    g.fillStyle = 'rgba(55,40,20,.38)'; g.fillRect(x0, y - 0.14, w, 0.14);
    g.fillStyle = rgb(STONE, 1.07); g.fillRect(x0, y, w, h);
    g.fillStyle = 'rgba(255,252,238,.38)'; g.fillRect(x0, y + h * 0.7, w, h * 0.3);
    g.fillStyle = 'rgba(55,40,20,.28)'; g.fillRect(x0, y + h * 0.32, w, Math.min(0.05, h * 0.2));
  }
  function block(g, cx, y, w, h) {
    const x = cx - w / 2;
    g.fillStyle = 'rgba(55,40,20,.35)'; g.fillRect(x + 0.05, y - 0.06, w, h);
    g.fillStyle = rgb(STONE, 1.08); g.fillRect(x, y, w, h);
    g.fillStyle = 'rgba(255,252,238,.38)'; g.fillRect(x, y + h * 0.66, w, h * 0.34);
  }
  function column(g, cx, y0, y1, w) {
    const x = cx - w / 2;
    g.fillStyle = 'rgba(55,40,20,.32)'; g.fillRect(x + 0.07, y0, w, y1 - y0);
    const gr = g.createLinearGradient(x, 0, x + w, 0);
    gr.addColorStop(0, rgb(STONE, 1.12)); gr.addColorStop(0.45, rgb(STONE, 1.03)); gr.addColorStop(1, rgb(STONE, 0.76));
    g.fillStyle = gr; g.fillRect(x, y0, w, y1 - y0);
    g.strokeStyle = 'rgba(70,52,28,.38)'; g.lineWidth = 0.025;
    for (let i = 1; i < 4; i++) { const fx = x + (w * i) / 4; g.beginPath(); g.moveTo(fx, y0 + 0.4); g.lineTo(fx, y1 - 0.4); g.stroke(); }
    block(g, cx, y1 - 0.32, w * 1.55, 0.32);
    block(g, cx, y0, w * 1.45, 0.38);
  }
  const arch = (cx, y, w, h) => g => {
    const r = w / 2; g.beginPath(); g.moveTo(cx - r, y); g.lineTo(cx - r, y + h - r);
    g.arc(cx, y + h - r, r, Math.PI, 0, true); g.lineTo(cx + r, y); g.closePath();
  };
  function recess(g, path, x0, y0, x1, y1, deep = 0.75) {
    path(g);
    const gr = g.createLinearGradient(x0, y1, x1, y0);
    gr.addColorStop(0, `rgba(24,18,10,${deep})`); gr.addColorStop(1, `rgba(70,54,32,${deep * 0.85})`);
    g.fillStyle = rgb(STONE, 0.55); g.fill();
    g.fillStyle = gr; g.fill();
    g.strokeStyle = 'rgba(255,248,226,.35)'; g.lineWidth = 0.05; g.stroke();
  }
  function carved(g, path, fill, d) {
    g.save(); g.translate(d, -d); path(g); g.fillStyle = 'rgba(40,28,12,.7)'; g.fill(); g.restore();
    g.save(); g.translate(-d * 0.5, d * 0.5); path(g); g.fillStyle = 'rgba(255,252,238,.42)'; g.fill(); g.restore();
    path(g); g.fillStyle = fill; g.fill();
  }
  function saint(g, cx, y, h, o = {}) {
    const fig = gg => {
      gg.beginPath();
      gg.moveTo(cx - 0.22 * h, y);
      gg.bezierCurveTo(cx - 0.2 * h, y + 0.35 * h, cx - 0.19 * h, y + 0.62 * h, cx - 0.15 * h, y + 0.74 * h);
      gg.quadraticCurveTo(cx, y + 0.82 * h, cx + 0.15 * h, y + 0.74 * h);
      gg.bezierCurveTo(cx + 0.19 * h, y + 0.62 * h, cx + 0.2 * h, y + 0.35 * h, cx + 0.22 * h, y);
      gg.closePath();
      gg.moveTo(cx + 0.085 * h, y + 0.88 * h); gg.arc(cx, y + 0.88 * h, 0.085 * h, 0, Math.PI * 2);
      if (o.arm) { const s = o.arm; gg.moveTo(cx + s * 0.1 * h, y + 0.66 * h); gg.lineTo(cx + s * 0.42 * h, y + 0.72 * h); gg.lineTo(cx + s * 0.42 * h, y + 0.64 * h); gg.lineTo(cx + s * 0.1 * h, y + 0.56 * h); gg.closePath(); }
    };
    carved(g, fig, rgb(STONE, 1.08), Math.max(0.03, h * 0.02));
    g.strokeStyle = 'rgba(70,52,28,.38)'; g.lineWidth = Math.max(0.02, h * 0.012);
    for (const dx of [-0.09, 0, 0.09]) { g.beginPath(); g.moveTo(cx + dx * h, y + 0.04 * h); g.quadraticCurveTo(cx + dx * h * 1.4, y + 0.35 * h, cx + dx * h * 0.6, y + 0.66 * h); g.stroke(); }
    if (o.halo) { g.strokeStyle = 'rgba(255,248,226,.55)'; g.lineWidth = Math.max(0.03, h * 0.015); g.beginPath(); g.arc(cx, y + 0.9 * h, 0.15 * h, 0, Math.PI * 2); g.stroke(); }
  }
  function niche(g, cx, y, w, h) {
    recess(g, arch(cx, y, w, h), cx - w / 2, y, cx + w / 2, y + h, 0.8);
    const r = w / 2, cy = y + h - r;
    g.strokeStyle = 'rgba(255,248,226,.28)'; g.lineWidth = 0.025;
    for (let i = 1; i < 8; i++) { const a = (Math.PI * i) / 8; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92); g.stroke(); }
    block(g, cx, y, w * 0.8, 0.2);
    saint(g, cx, y + 0.2, (h - r * 0.4) * 0.8, { halo: true });
  }
  function frame(g, x, y, w, h) {
    g.fillStyle = 'rgba(55,40,20,.35)'; g.fillRect(x + 0.08, y - 0.08, w, h);
    g.fillStyle = rgb(STONE, 1.1); g.fillRect(x, y, w, h);
    g.fillStyle = rgb(STONE, 0.86); g.fillRect(x + 0.18, y + 0.18, w - 0.36, h - 0.36);
    g.strokeStyle = 'rgba(255,248,226,.4)'; g.lineWidth = 0.04; g.strokeRect(x + 0.18, y + 0.18, w - 0.36, h - 0.36);
  }
  function churchModel(g, cx, y, w) {
    const hw = w / 2, tw = w * 0.26;
    const f = gg => {
      gg.beginPath();
      gg.rect(cx - hw, y, w, w * 0.55);
      gg.rect(cx - hw, y, tw, w * 0.95); gg.rect(cx + hw - tw, y, tw, w * 0.95);
      gg.moveTo(cx - hw + tw, y + w * 0.55); gg.lineTo(cx, y + w * 0.82); gg.lineTo(cx + hw - tw, y + w * 0.55); gg.closePath();
      gg.moveTo(cx - hw + tw, y + w * 0.95); gg.arc(cx - hw + tw / 2, y + w * 0.95, tw / 2, 0, Math.PI);
      gg.moveTo(cx + hw, y + w * 0.95); gg.arc(cx + hw - tw / 2, y + w * 0.95, tw / 2, 0, Math.PI);
    };
    carved(g, f, rgb(STONE, 1.12), 0.05);
    g.fillStyle = 'rgba(40,28,14,.55)'; arch(cx, y, w * 0.16, w * 0.3)(g); g.fill();
  }
  function dove(g, cx, cy, s) {
    g.strokeStyle = 'rgba(255,246,220,.45)'; g.lineWidth = 0.05;
    for (let i = 0; i < 14; i++) { const a = -Math.PI / 2 + ((i - 6.5) / 14) * Math.PI * 1.1; g.beginPath(); g.moveTo(cx + Math.cos(a) * s * 0.7, cy + Math.sin(a) * s * 0.7); g.lineTo(cx + Math.cos(a) * s * 2.3, cy + Math.sin(a) * s * 2.3); g.stroke(); }
    const d = gg => {
      gg.beginPath(); gg.ellipse(cx, cy, s * 0.5, s * 0.22, 0, 0, Math.PI * 2);
      gg.moveTo(cx - s * 0.1, cy); gg.quadraticCurveTo(cx - s * 0.7, cy + s * 0.7, cx - s * 1.2, cy + s * 0.35); gg.quadraticCurveTo(cx - s * 0.6, cy + s * 0.05, cx - s * 0.1, cy);
      gg.moveTo(cx + s * 0.1, cy); gg.quadraticCurveTo(cx + s * 0.7, cy + s * 0.7, cx + s * 1.2, cy + s * 0.35); gg.quadraticCurveTo(cx + s * 0.6, cy + s * 0.05, cx + s * 0.1, cy);
    };
    carved(g, d, rgb(STONE, 1.15), 0.04);
  }
  function bell(g, cx, y, s) {
    g.beginPath(); g.moveTo(cx - s * 0.5, y); g.quadraticCurveTo(cx - s * 0.45, y + s * 0.2, cx - s * 0.3, y + s * 0.75);
    g.quadraticCurveTo(cx, y + s * 1.05, cx + s * 0.3, y + s * 0.75); g.quadraticCurveTo(cx + s * 0.45, y + s * 0.2, cx + s * 0.5, y); g.closePath();
    const gr = g.createLinearGradient(cx - s / 2, 0, cx + s / 2, 0); gr.addColorStop(0, '#8a6d34'); gr.addColorStop(0.4, '#c49a4e'); gr.addColorStop(1, '#4e3b18');
    g.fillStyle = gr; g.fill();
  }

  /* ---------- contorno de la portada (sirve al lienzo y a THREE.Shape) ---------- */
  function facadeOutline(p, ox) {
    p.moveTo(ox - 5, 0); p.lineTo(ox + 5, 0); p.lineTo(ox + 5, 19.3); p.lineTo(ox + 4.6, 19.3);
    p.bezierCurveTo(ox + 4.6, 20.6, ox + 3.0, 20.8, ox + 2.6, 22.2);
    p.bezierCurveTo(ox + 2.3, 23.4, ox + 1.2, 24.6, ox, 24.8);
    p.bezierCurveTo(ox - 1.2, 24.6, ox - 2.3, 23.4, ox - 2.6, 22.2);
    p.bezierCurveTo(ox - 3.0, 20.8, ox - 4.6, 20.6, ox - 4.6, 19.3);
    p.lineTo(ox - 5, 19.3); p.lineTo(ox - 5, 0);
  }

  /* ---------- texturas ---------- */
  const texFacade = paint(10, 24.8, 64, (g, W, H) => {
    const R = rng(11), cx = W / 2;
    stone(g, 0, 0, W, H, R, { course: 0.42, block: 1.0 });
    g.fillStyle = 'rgba(60,46,26,.2)'; g.fillRect(0, 0, W, 0.62); band(g, 0, 0.62, W, 0.18);
    // cuerpo bajo: portada con puerta de madera
    recess(g, arch(cx, 0, 3.4, 6.4), cx - 1.7, 0, cx + 1.7, 6.4, 0.5);
    g.strokeStyle = 'rgba(70,52,28,.45)'; g.lineWidth = 0.035;
    for (let i = 0; i <= 12; i++) { const a = (Math.PI * i) / 12; g.beginPath(); g.moveTo(cx + Math.cos(a) * 1.4, 4.7 + Math.sin(a) * 1.4); g.lineTo(cx + Math.cos(a) * 1.7, 4.7 + Math.sin(a) * 1.7); g.stroke(); }
    g.save(); arch(cx, 0, 2.7, 5.8)(g); g.clip();
    const wood = g.createLinearGradient(cx - 1.35, 0, cx + 1.35, 0);
    wood.addColorStop(0, '#5c2518'); wood.addColorStop(0.5, '#86392a'); wood.addColorStop(1, '#4b1d12');
    g.fillStyle = wood; g.fillRect(cx - 1.4, 0, 2.8, 6);
    g.strokeStyle = 'rgba(25,10,5,.45)'; g.lineWidth = 0.035;
    for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(cx + i * 0.38, 0); g.lineTo(cx + i * 0.38, 6); g.stroke(); }
    g.lineWidth = 0.07; g.beginPath(); g.moveTo(cx, 0); g.lineTo(cx, 6); g.stroke();
    g.fillStyle = 'rgba(232,204,140,.55)';
    for (let r = 0; r < 6; r++) for (let i = -3; i < 3; i++) { g.beginPath(); g.arc(cx + i * 0.38 + 0.19, 0.6 + r * 0.82, 0.035, 0, 7); g.fill(); }
    g.restore();
    for (const s of [-1, 1]) {
      column(g, cx + s * 2.15, 0.8, 7.3, 0.48); column(g, cx + s * 2.8, 0.8, 7.3, 0.48); column(g, cx + s * 4.55, 0.8, 7.3, 0.42);
      niche(g, cx + s * 3.67, 2.4, 1.05, 3.6);
    }
    band(g, 0, 7.3, W, 0.55); band(g, 0.2, 7.85, W - 0.4, 0.2);
    // cuerpo medio: tablero en relieve
    frame(g, cx - 1.5, 8.55, 3.0, 3.55);
    saint(g, cx - 0.62, 8.8, 2.75, { halo: true, arm: 1 }); saint(g, cx + 0.62, 8.8, 2.75, { halo: true, arm: -1 });
    carved(g, gg => { gg.beginPath(); gg.rect(cx - 0.05, 10.3, 0.1, 1.5); gg.rect(cx - 0.35, 11.3, 0.7, 0.1); }, rgb(STONE, 1.15), 0.03);
    for (const s of [-1, 1]) {
      column(g, cx + s * 1.95, 8.1, 12.4, 0.42); column(g, cx + s * 2.55, 8.1, 12.4, 0.42); column(g, cx + s * 4.55, 8.1, 12.4, 0.38);
      niche(g, cx + s * 3.55, 8.9, 0.95, 3.0);
    }
    band(g, 0, 12.4, W, 0.5); band(g, 0.3, 12.9, W - 0.6, 0.18);
    // cuerpo alto: ventana del coro
    recess(g, arch(cx, 14.2, 2.1, 3.9), cx - 1.05, 14.2, cx + 1.05, 18.1, 0.35);
    g.save(); arch(cx, 14.45, 1.6, 3.4)(g); g.clip();
    const gl = g.createLinearGradient(0, 14.4, 0, 17.9); gl.addColorStop(0, '#141a1f'); gl.addColorStop(0.7, '#27323b'); gl.addColorStop(1, '#3d4a52');
    g.fillStyle = gl; g.fillRect(cx - 1, 14.4, 2, 3.6);
    g.strokeStyle = 'rgba(200,190,160,.35)'; g.lineWidth = 0.04;
    for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(cx - 0.8, 14.45 + i * 0.75); g.lineTo(cx + 0.8, 14.45 + i * 0.75); g.stroke(); }
    g.beginPath(); g.moveTo(cx, 14.45); g.lineTo(cx, 17.9); g.stroke();
    g.restore();
    for (const s of [-1, 1]) {
      column(g, cx + s * 1.6, 13.1, 18.6, 0.38); column(g, cx + s * 2.2, 13.1, 18.6, 0.38); column(g, cx + s * 4.5, 13.1, 18.6, 0.34);
      niche(g, cx + s * 3.35, 13.9, 0.9, 2.9);
    }
    band(g, 0, 18.6, W, 0.5); band(g, 0.2, 19.1, W - 0.4, 0.2);
    // remate: Santo Domingo y San Hipólito sostienen el templo; desciende el Espíritu Santo
    saint(g, cx - 1.45, 19.55, 3.0, { halo: true, arm: 1 }); saint(g, cx + 1.45, 19.55, 3.0, { halo: true, arm: -1 });
    churchModel(g, cx, 20.55, 1.45);
    dove(g, cx, 23.55, 0.5);
    g.save(); facadeOutline(g, cx); g.strokeStyle = rgb(STONE, 1.12); g.lineWidth = 0.42; g.stroke();
    g.strokeStyle = 'rgba(60,44,22,.45)'; g.lineWidth = 0.06; g.stroke(); g.restore();
  });
  texFacade.repeat.set(1 / 10, 1 / 24.8); texFacade.offset.set(0.5, 0);

  const texTower = paint(8, 19.5, 48, (g, W, H) => {
    const R = rng(23);
    stone(g, 0, 0, W, H, R, { course: 0.48, block: 1.25 });
    for (const x of [0, W - 0.75]) {
      const gr = g.createLinearGradient(x, 0, x + 0.75, 0); gr.addColorStop(0, rgb(STONE, 1.1)); gr.addColorStop(1, rgb(STONE, 0.9));
      g.fillStyle = gr; g.globalAlpha = 0.55; g.fillRect(x, 0, 0.75, H); g.globalAlpha = 1;
      g.fillStyle = 'rgba(55,40,20,.3)'; g.fillRect(x === 0 ? 0.75 : x - 0.08, 0, 0.08, H);
    }
    band(g, 0, 8.7, W, 0.32);
    for (const s of [-1, 1]) recess(g, arch(W / 2 + s * 0.55, 9.3, 0.74, 1.95), W / 2 + s * 0.55 - 0.37, 9.3, W / 2 + s * 0.55 + 0.37, 11.25, 0.85);
    block(g, W / 2, 9.15, 2.4, 0.16);
    g.fillStyle = 'rgba(55,40,20,.35)'; g.fillRect(W / 2 - 0.08, 9.3, 0.16, 1.7);
    band(g, 0, H - 0.65, W, 0.65);
  });

  const texBell = paint(7.2, 7.2, 64, (g, W, H) => {
    const R = rng(37), cx = W / 2;
    stone(g, 0, 0, W, H, R, { course: 0.4, block: 0.9 });
    band(g, 0, 0, W, 0.5);
    recess(g, arch(cx, 0.85, 1.9, 4.9), cx - 0.95, 0.85, cx + 0.95, 5.75, 0.92);
    bell(g, cx, 3.0, 1.1);
    g.fillStyle = 'rgba(40,28,14,.7)'; g.fillRect(cx - 0.04, 4.0, 0.08, 1.4);
    for (const s of [-1, 1]) {
      recess(g, arch(cx + s * 2.3, 1.6, 0.8, 3.1), cx + s * 2.3 - 0.4, 1.6, cx + s * 2.3 + 0.4, 4.7, 0.9);
      column(g, cx + s * 1.3, 0.5, H - 0.85, 0.36); column(g, cx + s * 3.25, 0.5, H - 0.85, 0.4);
    }
    g.fillStyle = rgb(STONE, 1.06); g.fillRect(cx - 0.95, 0.85, 1.9, 0.75);
    g.fillStyle = 'rgba(40,28,14,.45)'; for (let i = 0; i < 7; i++) g.fillRect(cx - 0.85 + i * 0.27, 0.95, 0.1, 0.55);
    band(g, 0, H - 0.85, W, 0.85);
  });

  function tiles(colA, colB, grout, ribs, ribCol, seed) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); const R = rng(seed);
    g.fillStyle = grout; g.fillRect(0, 0, 512, 256);
    const cols = 32, rows = 12, cw = 512 / cols, rh = 256 / rows;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const x = i * cw + (j % 2 ? cw / 2 : 0), y = j * rh;
      g.fillStyle = ((i + j) % 2 ? colA : colB); g.globalAlpha = 0.88 + R() * 0.12;
      g.beginPath(); g.moveTo(x, y + rh / 2); g.lineTo(x + cw / 2, y + 1); g.lineTo(x + cw, y + rh / 2); g.lineTo(x + cw / 2, y + rh - 1); g.closePath(); g.fill();
    }
    g.globalAlpha = 1;
    if (ribs) { g.fillStyle = ribCol; for (let i = 0; i < ribs; i++) g.fillRect((i / ribs) * 512 - 4, 0, 8, 256); }
    const sh = g.createLinearGradient(0, 0, 0, 256); sh.addColorStop(0, 'rgba(255,255,255,.12)'); sh.addColorStop(1, 'rgba(0,0,0,.18)');
    g.fillStyle = sh; g.fillRect(0, 0, 512, 256);
    return tex(c);
  }
  const texDome = tiles('#efe7d4', '#9b8a6c', '#6f6250', 8, 'rgba(214,201,160,.95)', 5);
  const texDomeRed = tiles('#a5492f', '#8c3a24', '#5e2416', 8, 'rgba(226,214,186,.9)', 9);

  const texWingL = paint(21, 13.5, 32, (g, W, H) => {
    const R = rng(41);
    stone(g, 0, 0, W, H, R, { course: 0.5, block: 1.3 });
    recess(g, arch(9.6, 0, 3.2, 5.6), 8, 0, 11.2, 5.6, 0.75);
    for (const x of [3.2, 16.5]) recess(g, arch(x, 8.3, 1.1, 2.0), x - 0.55, 8.3, x + 0.55, 10.3, 0.8);
    band(g, 0, H - 0.7, W, 0.7);
  });
  const texConvent = paint(27, 13.8, 32, (g, W, H) => {
    const R = rng(53);
    stone(g, 0, 0, W, H, R, { course: 0.5, block: 1.3 });
    recess(g, arch(6.5, 0, 3.4, 5.9), 4.8, 0, 8.2, 5.9, 0.4);
    g.save(); arch(6.5, 0, 2.8, 5.5)(g); g.clip();
    const wood = g.createLinearGradient(5.1, 0, 7.9, 0); wood.addColorStop(0, '#6a2b1a'); wood.addColorStop(0.5, '#9a4a30'); wood.addColorStop(1, '#55200f');
    g.fillStyle = wood; g.fillRect(5, 0, 3, 6); g.restore();
    frame(g, 4.8, 7.4, 3.4, 3.6); saint(g, 6.5, 7.7, 2.9, { halo: true });
    carved(g, gg => { gg.beginPath(); gg.moveTo(4.4, 11.0); gg.lineTo(6.5, 12.4); gg.lineTo(8.6, 11.0); gg.closePath(); }, rgb(STONE, 1.1), 0.06);
    for (const x of [15, 21]) recess(g, arch(x, 7.6, 1.3, 2.3), x - 0.65, 7.6, x + 0.65, 9.9, 0.85);
    band(g, 0, H - 0.6, W, 0.6);
  });
  const texStone = (() => { const t = paint(6, 6, 40, (g, W, H) => stone(g, 0, 0, W, H, rng(7))); t.wrapS = t.wrapT = T.RepeatWrapping; return t; })();

  /* ---------- materiales ---------- */
  const std = o => new T.MeshStandardMaterial(Object.assign({ roughness: 0.93, metalness: 0 }, o));
  const M = {
    stone: std({ map: texStone }),
    roof: std({ color: 0xc4b592, roughness: 1 }),
    facade: std({ map: texFacade }),
    tower: std({ map: texTower }),
    bell: std({ map: texBell }),
    dome: std({ map: texDome, roughness: 0.55 }),
    domeRed: std({ map: texDomeRed, roughness: 0.65 }),
    wingL: std({ map: texWingL }),
    convent: std({ map: texConvent }),
    iron: std({ color: 0x2a2622, roughness: 0.6, metalness: 0.4 }),
    plain: std({ color: 0xc6b287 })
  };

  /* ---------- geometría ---------- */
  function meterUV(geo, w, h, d, faces, tile = 6) {
    const uv = geo.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (const f of faces) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, (uv.getX(i) * dims[f][0]) / tile, (uv.getY(i) * dims[f][1]) / tile); }
    uv.needsUpdate = true;
  }
  function box(parent, w, h, d, mat, x, y, z, tileFaces) {
    const geo = new T.BoxGeometry(w, h, d); geo.translate(0, h / 2, 0);
    if (tileFaces) meterUV(geo, w, h, d, tileFaces);
    const m = new T.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m;
  }
  function cyl(parent, r, h, seg, mat, x, y, z) {
    const geo = new T.CylinderGeometry(r, r, h, seg); geo.translate(0, h / 2, 0);
    const m = new T.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m;
  }
  function domeLines(r, segs = 10, rings = 3) {
    const p = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      for (let k = 0; k < 8; k++) {
        const t0 = (k / 8) * Math.PI / 2, t1 = ((k + 1) / 8) * Math.PI / 2;
        p.push(Math.cos(a) * Math.cos(t0) * r, Math.sin(t0) * r, Math.sin(a) * Math.cos(t0) * r, Math.cos(a) * Math.cos(t1) * r, Math.sin(t1) * r, Math.sin(a) * Math.cos(t1) * r);
      }
    }
    for (let j = 0; j < rings; j++) {
      const t = (j / rings) * Math.PI / 2, rr = Math.cos(t) * r, y = Math.sin(t) * r;
      for (let i = 0; i < 28; i++) { const a0 = (i / 28) * Math.PI * 2, a1 = ((i + 1) / 28) * Math.PI * 2; p.push(Math.cos(a0) * rr, y, Math.sin(a0) * rr, Math.cos(a1) * rr, y, Math.sin(a1) * rr); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); return g;
  }
  function dome(parent, r, sy, mat, x, y, z) {
    const geo = new T.SphereGeometry(r, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2);
    const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.scale.y = sy; m.userData.ghostGeo = domeLines(r); parent.add(m); return m;
  }
  function cross(parent, x, y, z, s = 1) {
    box(parent, 0.12 * s, 1.3 * s, 0.12 * s, M.iron, x, y, z).userData.noGhost = s < 1;
    box(parent, 0.65 * s, 0.11 * s, 0.11 * s, M.iron, x, y + 0.85 * s, z);
  }

  const parts = {};
  const G = name => (parts[name] = new T.Group());

  // Nave (con contrafuertes y bóveda elevada)
  const nave = G('nave');
  box(nave, 20, 17, 66, [M.stone, M.stone, M.roof, M.roof, M.stone, M.stone], 0, 0, -38, [0, 1, 4, 5]);
  box(nave, 12, 2.4, 64, [M.stone, M.stone, M.roof, M.roof, M.stone, M.stone], 0, 17, -38, [0, 1, 4, 5]);
  for (const s of [-1, 1]) for (let z = -12; z >= -66; z -= 9) box(nave, 1.8, 14, 2.4, [M.stone, M.stone, M.roof, M.roof, M.stone, M.stone], s * 10.9, 0, z, [0, 1, 4, 5]);

  // Torres: cuerpo, campanario, pináculos, cúpula de azulejo, linternilla y cruz
  function tower(name, sx) {
    const t = G(name), x = sx * 9, z = -3.2;
    box(t, 8, 19.5, 8, [M.tower, M.tower, M.roof, M.roof, M.tower, M.stone], x, 0, z, [5]);
    box(t, 8.7, 0.55, 8.7, M.plain, x, 19.5, z);
    box(t, 7.2, 7.2, 7.2, [M.bell, M.bell, M.roof, M.roof, M.bell, M.bell], x, 20.05, z);
    box(t, 7.9, 0.5, 7.9, M.plain, x, 27.25, z);
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      const geo = new T.ConeGeometry(0.34, 1.6, 4); geo.translate(0, 0.8, 0); geo.rotateY(Math.PI / 4);
      const m = new T.Mesh(geo, M.plain); m.position.set(x + a * 3.45, 27.75, z + b * 3.45); t.add(m);
      const ball = new T.Mesh(new T.SphereGeometry(0.2, 10, 8), M.plain); ball.position.set(x + a * 3.45, 29.5, z + b * 3.45); ball.userData.noGhost = true; t.add(ball);
    }
    cyl(t, 3.0, 0.75, 24, M.plain, x, 27.75, z);
    dome(t, 2.95, 1.05, M.dome, x, 28.5, z);
    cyl(t, 0.72, 1.55, 8, M.plain, x, 31.3, z);
    dome(t, 0.8, 0.9, M.dome, x, 32.85, z);
    const ball = new T.Mesh(new T.SphereGeometry(0.22, 10, 8), M.plain); ball.position.set(x, 33.75, z); ball.userData.noGhost = true; t.add(ball);
    cross(t, x, 33.9, z);
    return t;
  }
  tower('towerL', -1); tower('towerR', 1);

  // Portada central de tres cuerpos y remate
  const fac = G('facade');
  const shape = new T.Shape(); facadeOutline(shape, 0);
  const fgeo = new T.ExtrudeGeometry(shape, { depth: 1.6, bevelEnabled: false, curveSegments: 14 }); fgeo.translate(0, 0, -1.6);
  fac.add(new T.Mesh(fgeo, [M.facade, M.plain]));
  box(fac, 10.6, 0.45, 1.9, M.plain, 0, 7.3, -0.95).userData.noGhost = true;
  box(fac, 10.6, 0.45, 1.9, M.plain, 0, 12.4, -0.95).userData.noGhost = true;
  box(fac, 10.6, 0.45, 1.9, M.plain, 0, 18.65, -0.95);
  box(fac, 10, 6, 6, [M.stone, M.stone, M.roof, M.roof, M.stone, M.stone], 0, 17, -5, [0, 1, 4, 5]).userData.noGhost = true;
  cross(fac, 0, 24.6, -0.6, 0.9);

  // Ala izquierda (muro lateral del conjunto)
  const wingL = G('wingL');
  box(wingL, 21, 13.5, 15.6, [M.stone, M.stone, M.roof, M.roof, M.wingL, M.stone], -23.5, 0, -8.2, [0, 1, 5]);

  // Ex convento: cuerpo de enlace y frente con portada
  const conv = G('convent');
  box(conv, 8, 15, 12, [M.stone, M.stone, M.roof, M.roof, M.stone, M.stone], 17, 0, -10, [0, 1, 4, 5]);
  box(conv, 27, 13.8, 28, [M.stone, M.stone, M.roof, M.roof, M.convent, M.stone], 34.5, 0, -12, [0, 1, 5]);
  box(conv, 27.6, 0.5, 1.2, M.plain, 34.5, 13.8, 1.6);

  // Capilla del Rosario: tambor, cúpula de teja roja y linternilla
  const ros = G('rosario');
  const RX = 24, RZ = -11;
  cyl(ros, 4.9, 2.5, 28, M.stone, RX, 13.8, RZ);
  cyl(ros, 5.15, 0.35, 28, M.plain, RX, 16.3, RZ);
  dome(ros, 4.9, 0.92, M.domeRed, RX, 16.6, RZ);
  cyl(ros, 0.85, 1.7, 8, M.plain, RX, 20.8, RZ);
  dome(ros, 0.95, 0.9, M.domeRed, RX, 22.5, RZ);
  cross(ros, RX, 23.3, RZ);

  /* ---------- texturas auxiliares ---------- */
  function curtainTexture(opts) {
    opts = opts || {};
    const c = document.createElement('canvas'); c.width = 1024; c.height = opts.square ? 1024 : 576; const g = c.getContext('2d'); const R = rng(77);
    const H = c.height, horizon = H * (1 - (opts.horizon || 1.6 / 56));
    const sky = g.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#6f93b5'); sky.addColorStop(0.55, '#a9bfcf'); sky.addColorStop(1, '#e6dcc4');
    g.fillStyle = sky; g.fillRect(0, 0, 1024, H);
    for (let i = 0; i < 16; i++) {
      const x = R() * 1024, y = 40 + R() * horizon * 0.6, r = 50 + R() * 120;
      const cg = g.createRadialGradient(x, y, 0, x, y, r); cg.addColorStop(0, 'rgba(255,255,255,.55)'); cg.addColorStop(1, 'rgba(255,255,255,0)');
      g.save(); g.scale(1, 0.45); g.fillStyle = cg; g.beginPath(); g.arc(x, y / 0.45, r, 0, 7); g.fill(); g.restore();
    }
    const ridge = (base, amp, col, seed) => {
      const r = rng(seed); g.fillStyle = col; g.beginPath(); g.moveTo(0, H);
      let y = base; for (let x = 0; x <= 1024; x += 16) { y = base - amp * (0.5 + 0.5 * Math.sin(x / 140 + seed) * Math.sin(x / 57 + seed * 2)) - r() * amp * 0.15; g.lineTo(x, y); }
      g.lineTo(1024, H); g.closePath(); g.fill();
    };
    ridge(horizon - 8, 70, 'rgba(126,148,160,.85)', 3);
    ridge(horizon - 2, 38, 'rgba(110,124,98,.95)', 8);
    const gr = g.createLinearGradient(0, horizon, 0, H); gr.addColorStop(0, '#9b9370'); gr.addColorStop(1, '#7e7656');
    g.fillStyle = gr; g.fillRect(0, horizon, 1024, H - horizon);
    if (opts.square) {
      const vg = g.createRadialGradient(512, 560, 300, 512, 560, 760); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(40,30,20,.35)');
      g.fillStyle = vg; g.fillRect(0, 0, 1024, H); return tex(c);
    }
    g.globalCompositeOperation = 'destination-in';
    const mx = g.createLinearGradient(0, 0, 1024, 0); mx.addColorStop(0, 'rgba(0,0,0,0)'); mx.addColorStop(0.08, '#000'); mx.addColorStop(0.92, '#000'); mx.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = mx; g.fillRect(0, 0, 1024, H);
    const my = g.createLinearGradient(0, 0, 0, H); my.addColorStop(0, 'rgba(0,0,0,0)'); my.addColorStop(0.16, '#000'); my.addColorStop(1, '#000');
    g.fillStyle = my; g.fillRect(0, 0, 1024, H);
    return tex(c);
  }
  function spriteTexture(soft) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(soft ? 0.5 : 0.25, `rgba(255,255,255,${soft ? 0.45 : 0.6})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c);
  }
  function fenceTexture() {
    const c = document.createElement('canvas'); c.width = 8; c.height = 128; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 128, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.15, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 8, 128); return new T.CanvasTexture(c);
  }

  /* hoja impresa y muro para la simulación de cámara (unidades: ancho de la foto = 1) */
  function sheetTexture(img) {
    const c = document.createElement('canvas'); c.width = 1200; c.height = 1700; const g = c.getContext('2d');
    g.fillStyle = '#f7f5ef'; g.fillRect(0, 0, 1200, 1700);
    if (img && img.complete && img.naturalWidth) g.drawImage(img, 100, 90, 1000, 1000);
    g.fillStyle = '#1d2a22'; g.textAlign = 'left';
    g.font = '600 64px Georgia, serif'; g.fillText('Templo de Santo Domingo', 100, 1215);
    g.font = 'italic 44px Georgia, serif'; g.fillStyle = '#5a5f57'; g.fillText('de Guzmán · Oaxaca de Juárez', 100, 1280);
    g.fillStyle = '#a8782a'; g.font = '700 30px Arial, sans-serif'; g.fillText('CANTERA · APUNTA LA APP A ESTA FOTO', 100, 1420);
    g.fillStyle = '#8a8f87'; g.font = '28px Arial, sans-serif'; g.fillText('Marcador SD-01 · Realidad aumentada', 100, 1470);
    return tex(c);
  }
  function wallTexture() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d'); const R = rng(31);
    g.fillStyle = '#b9ad98'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9000; i++) { g.fillStyle = R() < 0.5 ? 'rgba(80,66,46,.08)' : 'rgba(255,248,232,.09)'; const s = 1 + R() * 3; g.fillRect(R() * 512, R() * 512, s, s); }
    const t = tex(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(4, 3); return t;
  }

  return { parts, M, curtainTexture, spriteTexture, fenceTexture, sheetTexture, wallTexture };
};
