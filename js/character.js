// Pixel-Art-Athlet: wird auf ein 80×80-Raster gezeichnet und per CSS hochskaliert.
// Kraft-Level-Zyklus: Muskeln wachsen → Curls → Bankdrücken → Latzug → Beinpresse → Trizeps → Muskeln wachsen …

const PIX = 80;
const MAX_MUSCLE = 10; // ab hier sieht der Athlet nicht mehr anders aus

const PAL = {
  outline: '#1a1210',
  skin: '#f2b98a', skinShade: '#cf8a5a', skinDark: '#a96b41', skinLight: '#ffd9b3',
  hair: '#3b2416', band: '#ff7a1a', eye: '#1a1210',
  shorts: '#2f6fed', shortsShade: '#1f4fb8',
  shoe: '#2b2f36', shoeDark: '#1d2025',
  steel: '#b4bcc7', steelDark: '#6b737e',
  frame: '#454b55',
  pad: '#9b2f2f', padShade: '#6e1f1f',
  plate: '#d83a3a', plateShade: '#9c2424', plateHole: '#2b2f36',
  plateBlack: '#202329', plateRing: '#555c68',
  cable: '#15171b',
  shadow: '#00000066',
  spark: '#fff3a0',
};

const EXERCISE_CYCLE = ['posing', 'curls', 'bench', 'lat', 'legpress', 'triceps'];

const EXERCISES = {
  posing:   { name: 'Posing',             icon: '💪', kg: null },
  curls:    { name: 'Hantel-Curls',       icon: '🏋️', kg: m => 8 + 2 * m },
  bench:    { name: 'Bankdrücken',        icon: '🛏️', kg: m => 40 + 10 * m },
  lat:      { name: 'Latzug',             icon: '⬇️', kg: m => 35 + 7.5 * m },
  legpress: { name: 'Beinpresse',         icon: '🦵', kg: m => 80 + 20 * m },
  triceps:  { name: 'Trizeps-Extensions', icon: '💥', kg: m => 15 + 5 * m },
  squat:    { name: 'Kniebeugen',         icon: '🦵', kg: m => 60 + 15 * m }, // nur mit "Leg Day Lover"
};

const lerp = (a, b, f) => a + (b - a) * f;
const lerpPt = (a, b, f) => [lerp(a[0], b[0], f), lerp(a[1], b[1], f)];

// --- Pixel-Leinwand -------------------------------------------------------
// Jedes Körperteil wird mit part() auf eine eigene Ebene gezeichnet und bekommt
// automatisch eine dunkle 1-Pixel-Umrandung – das gibt den typischen Pixel-Art-Look.

class PixelSprite {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.base = new Array(w * h).fill(null);
    this.layer = null;
  }

  get target() { return this.layer || this.base; }

  set(x, y, c) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.target[y * this.w + x] = c;
  }

  rect(x, y, w, h, c) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
  }

  disc(cx, cy, r, c) {
    const r2 = r * r + 0.3;
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        if ((x - cx) ** 2 + (y - cy) ** 2 <= r2) this.set(x, y, c);
      }
    }
  }

  // Dicke Linie mit Radius r0 am Anfang und r1 am Ende (für Arme, Beine, Rumpf)
  limb(x0, y0, x1, y1, r0, r1, c) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      this.disc(lerp(x0, x1, t), lerp(y0, y1, t), lerp(r0, r1, t), c);
    }
  }

  // Licht von oben links: Schattenfarbe bleibt unten rechts sichtbar
  limbShaded(x0, y0, x1, y1, r0, r1, base, shade) {
    this.limb(x0, y0, x1, y1, r0, r1, shade);
    this.limb(x0 - 0.7, y0 - 0.7, x1 - 0.7, y1 - 0.7, Math.max(r0 - 0.7, 0.5), Math.max(r1 - 0.7, 0.5), base);
  }

  discShaded(cx, cy, r, base, shade) {
    this.disc(cx, cy, r, shade);
    this.disc(cx - 0.7, cy - 0.7, Math.max(r - 0.7, 0.5), base);
  }

  // Färbt nur bereits gezeichnete Pixel der aktuellen Ebene um
  recolor(x, y, w, h, c) {
    const t = this.target;
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const px = Math.round(x) + i, py = Math.round(y) + j;
        if (px < 0 || py < 0 || px >= this.w || py >= this.h) continue;
        if (t[py * this.w + px]) t[py * this.w + px] = c;
      }
    }
  }

  line(x0, y0, x1, y1, c) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= n; i++) this.set(lerp(x0, x1, i / n), lerp(y0, y1, i / n), c);
  }

  part(draw, outline = PAL.outline) {
    const { w, h } = this;
    this.layer = new Array(w * h).fill(null);
    draw();
    const L = this.layer;
    this.layer = null;
    if (outline) {
      const edge = [];
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          if (L[i]) continue;
          if ((x > 0 && L[i - 1]) || (x < w - 1 && L[i + 1]) || (y > 0 && L[i - w]) || (y < h - 1 && L[i + w])) edge.push(i);
        }
      }
      for (const i of edge) L[i] = outline;
    }
    for (let i = 0; i < L.length; i++) if (L[i]) this.base[i] = L[i];
  }

  paint(ctx) {
    const img = ctx.createImageData(this.w, this.h);
    for (let i = 0; i < this.base.length; i++) {
      const c = this.base[i];
      if (!c) continue;
      const [r, g, b, a] = hexToRgba(c);
      img.data.set([r, g, b, a], i * 4);
    }
    ctx.putImageData(img, 0, 0);
  }
}

const RGBA_CACHE = {};
function hexToRgba(hex) {
  if (!RGBA_CACHE[hex]) {
    const h = hex.slice(1);
    RGBA_CACHE[hex] = [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16),
      h.length >= 8 ? parseInt(h.slice(6, 8), 16) : 255,
    ];
  }
  return RGBA_CACHE[hex];
}

// --- Körperproportionen ---------------------------------------------------

// legMode: 'normal', 'chicken' (Skip Leg Day) oder 'big' (Leg Day Lover)
function bodyDims(muscle, legMode = 'normal') {
  const t = Math.min(muscle, MAX_MUSCLE) / MAX_MUSCLE;
  const d = {
    t,
    sh: 8 + 5 * t,        // halbe Schulterbreite (vorne)
    wh: 5.5 + 1.5 * t,    // halbe Taillenbreite (vorne)
    ua: 2 + 1.7 * t,      // Oberarm
    fa: 1.6 + 1.0 * t,    // Unterarm
    th: 2.6 + 1.4 * t,    // Oberschenkel
    ca: 2 + 1.0 * t,      // Wade
    depth: 5 + 2.5 * t,   // Brusttiefe (seitlich)
    waistR: 4 + 1.0 * t,  // Taille (seitlich)
    neck: 2 + 1.0 * t,
  };
  if (legMode === 'chicken') { d.th = 1.6; d.ca = 1.2; }
  if (legMode === 'big') { d.th += 1.6; d.ca += 1.2; }
  return d;
}

// --- Körperteile ----------------------------------------------------------

function floorShadow(s, cx, half) {
  s.rect(cx - half, 77, half * 2 + 1, 2, PAL.shadow);
}

function sparkles(s, points) {
  for (const [x, y] of points) {
    s.set(x, y, PAL.spark);
    s.set(x - 1, y, PAL.spark); s.set(x + 1, y, PAL.spark);
    s.set(x, y - 1, PAL.spark); s.set(x, y + 1, PAL.spark);
  }
}

function drawHead(s, cx, cy, facing) {
  s.part(() => {
    s.discShaded(cx, cy, 6, PAL.skin, PAL.skinShade);
    if (facing === 'front') {
      s.recolor(cx - 7, cy - 7, 15, 4, PAL.hair);
      s.recolor(cx - 7, cy - 3, 15, 2, PAL.band);
      s.set(cx + 6, cy - 2, PAL.band); s.set(cx + 7, cy - 1, PAL.band); s.set(cx + 7, cy - 3, PAL.band);
      s.set(cx - 2, cy, PAL.eye); s.set(cx + 2, cy, PAL.eye);
      s.set(cx - 2, cy + 2, PAL.skinShade); s.rect(cx - 1, cy + 3, 3, 1, PAL.skinShade); s.set(cx + 2, cy + 2, PAL.skinShade);
    } else if (facing === 'right') {
      s.recolor(cx - 7, cy - 7, 15, 4, PAL.hair);
      s.recolor(cx - 7, cy - 7, 4, 11, PAL.hair);
      s.recolor(cx - 7, cy - 3, 15, 2, PAL.band);
      s.set(cx - 7, cy - 2, PAL.band); s.set(cx - 8, cy - 1, PAL.band);
      s.set(cx + 3, cy, PAL.eye);
      s.set(cx + 6, cy + 1, PAL.skin);
      s.rect(cx + 3, cy + 3, 2, 1, PAL.skinShade);
    } else { // 'up': liegt auf dem Rücken, Scheitel links, Gesicht nach oben
      s.recolor(cx - 7, cy - 7, 4, 15, PAL.hair);
      s.recolor(cx - 3, cy - 7, 2, 15, PAL.band);
      s.set(cx, cy - 3, PAL.eye);
      s.set(cx + 1, cy - 7, PAL.skin);
      s.rect(cx + 3, cy - 4, 1, 2, PAL.skinShade);
    }
  });
}

function drawTorsoFront(s, d, cx, top, bottom) {
  s.part(() => {
    for (let y = top - 3; y <= bottom; y++) {
      let half;
      if (y < top) half = d.sh - (top - y) * 1.7;
      else if (y <= top + 3) half = d.sh;
      else half = lerp(d.sh, d.wh, (y - top - 3) / (bottom - top - 3));
      const x0 = Math.round(cx - half), x1 = Math.round(cx + half);
      s.rect(x0, y, x1 - x0 + 1, 1, PAL.skin);
      s.set(x1, y, PAL.skinShade);
    }
    // Brust
    const py = top + 5 + Math.round(d.t * 1.5);
    const px0 = Math.round(cx - d.sh + 3), px1 = Math.round(cx + d.sh - 3);
    for (let x = px0; x <= px1; x++) if (x !== cx) s.set(x, py, PAL.skinShade);
    s.set(px0, py - 1, PAL.skinShade);
    s.set(px1, py - 1, PAL.skinShade);
    s.rect(cx - 5, py - 3, 2, 1, PAL.skinLight);
    s.rect(cx + 3, py - 3, 2, 1, PAL.skinLight);
    // Bauch
    for (let y = py + 1; y < bottom - 1; y++) s.set(cx, y, PAL.skinShade);
    if (d.t >= 0.2) {
      for (let y = py + 4; y < bottom - 1; y += 4) {
        s.rect(cx - 2, y, 2, 1, PAL.skinShade);
        s.rect(cx + 1, y, 2, 1, PAL.skinShade);
      }
    }
  });
}

function drawShortsFront(s, d, cx, top) {
  s.part(() => {
    const half = Math.round(d.wh + 1.5);
    s.rect(cx - half, top, half * 2 + 1, 6, PAL.shorts);
    for (const side of [-1, 1]) {
      const w = Math.round(d.th + 1);
      s.rect(Math.round(cx + side * 4.5) - w, top + 6, w * 2 + 1, 4, PAL.shorts);
    }
    s.rect(cx - half, top, half * 2 + 1, 1, PAL.shortsShade);
    s.rect(cx, top + 5, 1, 5, PAL.shortsShade);
  });
}

function drawLegFront(s, d, hip, knee, ankle) {
  s.part(() => {
    s.limbShaded(hip[0], hip[1], knee[0], knee[1], d.th, d.th * 0.8, PAL.skin, PAL.skinShade);
    s.limbShaded(knee[0], knee[1], ankle[0], ankle[1], d.ca, d.ca * 0.75, PAL.skin, PAL.skinShade);
  });
  s.part(() => s.rect(Math.round(ankle[0]) - 3, Math.round(ankle[1]), 7, 3, PAL.shoe));
}

function drawLegSide(s, d, hip, knee, ankle, { far = false, press = false } = {}) {
  const base = far ? PAL.skinShade : PAL.skin;
  const shade = far ? PAL.skinDark : PAL.skinShade;
  s.part(() => {
    s.limbShaded(hip[0], hip[1], knee[0], knee[1], d.th, d.th * 0.8, base, shade);
    s.limbShaded(knee[0], knee[1], ankle[0], ankle[1], d.ca, d.ca * 0.75, base, shade);
  });
  const shoe = far ? PAL.shoeDark : PAL.shoe;
  s.part(() => {
    if (press) s.limb(ankle[0] - 1.5, ankle[1] + 1.5, ankle[0] + 1, ankle[1] - 1, 2.2, 2.2, shoe);
    else s.rect(Math.round(ankle[0]) - 2, Math.round(ankle[1]), 7, 3, shoe);
  });
}

function drawArm(s, d, sh, el, ha, flex = 0) {
  s.part(() => {
    s.discShaded(sh[0], sh[1], d.ua + 0.9, PAL.skin, PAL.skinShade);                         // Schulter
    s.limbShaded(sh[0], sh[1], el[0], el[1], d.ua, d.fa + 0.3, PAL.skin, PAL.skinShade);     // Oberarm
    s.discShaded(lerp(sh[0], el[0], 0.5), lerp(sh[1], el[1], 0.5) - flex, d.ua + 0.3 + flex, PAL.skin, PAL.skinShade); // Bizeps
    s.limbShaded(el[0], el[1], ha[0], ha[1], d.fa, d.fa * 0.85, PAL.skin, PAL.skinShade);    // Unterarm
    s.discShaded(ha[0], ha[1], d.fa + 0.5, PAL.skin, PAL.skinShade);                          // Hand
  });
}

// Stehender Körper von vorne (ohne Arme)
function drawStandingBody(s, d) {
  const cx = 40, top = 27;
  floorShadow(s, cx, 12);
  for (const side of [-1, 1]) {
    drawLegFront(s, d, [cx + side * 3.5, 50], [cx + side * 4.5, 62], [cx + side * 5, 74]);
  }
  s.part(() => s.rect(cx - Math.round(d.neck), 19, Math.round(d.neck) * 2 + 1, 7, PAL.skin));
  drawTorsoFront(s, d, cx, top, 46);
  drawShortsFront(s, d, cx, 45);
  drawHead(s, cx, 14, 'front');
  return { cx, shoulder: side => [cx + side * (d.sh - 0.5), top + 1.5] };
}

// --- Szenen (f: 0 = Ruhe, 1 = Wiederholung) -------------------------------

function scenePosing(s, d, f) {
  const b = drawStandingBody(s, d);
  for (const side of [-1, 1]) {
    const sh = b.shoulder(side);
    const el = lerpPt([sh[0] + side * 2.5, sh[1] + 9], [sh[0] + side * 9, sh[1] - 1], f);
    const ha = lerpPt([sh[0] + side * 3, sh[1] + 18], [sh[0] + side * 8, sh[1] - 12], f);
    drawArm(s, d, sh, el, ha, f * 1.3);
  }
  if (f > 0.5) sparkles(s, [[12, 12], [68, 18], [16, 34], [64, 5]]);
}

// Stehender Körper von der Seite (Blick nach rechts). drawBehind() zeichnet Dinge,
// die hinter dem Oberkörper liegen (z. B. den hinteren Arm).
function drawStandingSideBody(s, d, drawBehind) {
  const hip = [35, 50];
  const shoulder = [38, 31];
  const head = [40, 20];
  floorShadow(s, 37, 11);
  drawLegSide(s, d, [hip[0] - 1, hip[1]], [33, 62], [31, 74], { far: true });
  if (drawBehind) drawBehind();
  s.part(() => s.limb(shoulder[0], shoulder[1], head[0], head[1], d.neck + 0.5, d.neck + 0.5, PAL.skin));
  s.part(() => {
    s.limbShaded(shoulder[0], shoulder[1], hip[0], hip[1], d.depth, d.waistR, PAL.skin, PAL.skinShade);
    s.discShaded(shoulder[0] + 2.5, shoulder[1] + 4, d.depth * 0.75, PAL.skin, PAL.skinShade); // Brust
  });
  drawLegSide(s, d, hip, [38, 62], [39, 74]);
  s.part(() => s.limbShaded(hip[0], hip[1] - 2, hip[0] + 1.5, hip[1] + 6, d.waistR + 0.3, d.th + 0.6, PAL.shorts, PAL.shortsShade));
  drawHead(s, head[0], head[1], 'right');
  return { hip, shoulder, head };
}

function drawFarArm(s, d, shoulder, elbow, hand) {
  s.part(() => {
    s.limb(shoulder[0], shoulder[1], elbow[0], elbow[1], d.ua, d.fa, PAL.skinShade);
    s.limb(elbow[0], elbow[1], hand[0], hand[1], d.fa, d.fa * 0.85, PAL.skinShade);
  });
}

function drawRing(s, x, y, r, c) {
  const steps = Math.ceil(r * 8);
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    s.set(x + Math.cos(a) * r, y + Math.sin(a) * r, c);
  }
}

// Hantelscheibe von der Seite: flach (keine Kugel-Schattierung), mit Rand,
// innerem Ring und dem Stangen-Ende in der Mitte
function drawPlateSide(s, x, y, r, color = PAL.plateBlack, ring = PAL.plateRing) {
  s.part(() => {
    s.disc(x, y, r, color);
    drawRing(s, x, y, r - 1.3, ring);
    if (r >= 5) drawRing(s, x, y, r * 0.5, ring);
    s.disc(x, y, Math.max(1, r * 0.22), PAL.steel);
  });
}

// Kurzhantel von der Seite: man sieht die runde Scheibe (die vordere verdeckt die Hand)
function drawSideDumbbell(s, [x, y], far = false) {
  drawPlateSide(s, x, y, 3.6, far ? PAL.plateShade : PAL.plate, far ? '#6e1818' : PAL.plateShade);
}

// Sitzende Kurzhantel-Curls von der Seite: sitzt auf einer Hantelbank (Blick nach rechts),
// der Oberarm bleibt senkrecht am Körper, der Unterarm hebt die Hantel bis zum rechten Winkel.
function sceneCurls(s, d, f) {
  const hip = [33, 57];
  const shoulder = [33.5, 38];
  const head = [35, 27];
  const shoulderJoint = [34, 39];
  const elbow = [35, 50];
  const angle = f * Math.PI / 2; // 0 = Arm hängt neben der Bank, 90° = Unterarm waagrecht
  const hand = [elbow[0] + Math.sin(angle) * 11, elbow[1] + Math.cos(angle) * 11];
  const back = p => [p[0] - 1.5, p[1]];

  floorShadow(s, 34, 17);
  // hinterer Arm mit Hantel (liegt hinter Bank und Körper)
  drawSideDumbbell(s, back(hand), true);
  drawFarArm(s, d, back(shoulderJoint), back(elbow), back(hand));

  // Hantelbank
  s.part(() => {
    s.rect(21, 64, 3, 12, PAL.frame); s.rect(43, 64, 3, 12, PAL.frame);
    s.rect(18, 76, 9, 2, PAL.frame); s.rect(40, 76, 9, 2, PAL.frame);
  });
  s.part(() => { s.rect(17, 60, 32, 4, PAL.pad); s.rect(17, 63, 32, 1, PAL.padShade); });

  // Körper (sitzend)
  drawLegSide(s, d, [hip[0] - 1, hip[1]], [43, 57.5], [44, 74], { far: true });
  s.part(() => s.limb(shoulder[0], shoulder[1], head[0], head[1], d.neck + 0.5, d.neck + 0.5, PAL.skin));
  s.part(() => {
    s.limbShaded(shoulder[0], shoulder[1], hip[0], hip[1], d.depth, d.waistR, PAL.skin, PAL.skinShade);
    s.discShaded(shoulder[0] + 2.5, shoulder[1] + 4, d.depth * 0.75, PAL.skin, PAL.skinShade); // Brust
  });
  drawLegSide(s, d, hip, [45, 57], [47, 74]);
  s.part(() => s.limbShaded(hip[0] - 1, hip[1], lerp(hip[0], 45, 0.4), hip[1], d.waistR + 0.6, d.th + 0.8, PAL.shorts, PAL.shortsShade));
  drawHead(s, head[0], head[1], 'right');

  // vorderer Arm, die Hantelscheibe liegt über der Hand (näher an der Kamera)
  drawArm(s, d, shoulderJoint, elbow, hand, f * 1.2);
  drawSideDumbbell(s, hand);
}

// Seitenansicht am Kabelturm: Ellbogen bleiben am Körper, der Griff wird von Brusthöhe
// bis zu den Oberschenkeln gedrückt – dabei fährt der Gewichtsblock im Turm hoch.
function sceneTriceps(s, d, f) {
  const lift = Math.round(f * 5);
  const pulley = [52, 10];

  // Kabelturm mit Führungsstangen und Gewichtsblock
  s.part(() => {
    s.rect(56, 2, 3, 76, PAL.frame);
    s.rect(72, 2, 3, 76, PAL.frame);
    s.rect(50, 2, 25, 3, PAL.frame);
    s.rect(54, 76, 23, 2, PAL.frame);
  });
  s.line(62, 5, 62, 76, PAL.steelDark);
  s.line(68, 5, 68, 76, PAL.steelDark);
  s.line(pulley[0], 7, 65, 7, PAL.cable);
  s.line(65, 7, 65, 57 - lift, PAL.cable);
  s.part(() => { for (let i = 0; i < 5; i++) s.rect(60, 57 - lift + i * 4, 10, 3, PAL.plate); });
  s.part(() => s.discShaded(pulley[0], pulley[1], 2.5, PAL.steel, PAL.steelDark));

  // Körper (Blick nach rechts zum Turm), hinterer Arm dunkler und verdeckt
  const shoulder = [38, 31];
  const elbow = [39, 44];
  const hand = lerpPt([47, 36], [42, 54], f);
  const back = p => [p[0] - 1.5, p[1]];
  drawStandingSideBody(s, d, () => drawFarArm(s, d, back(shoulder), back(elbow), back(hand)));

  // Kabel vom Turm zum Griff, dann der vordere Arm darüber
  s.line(pulley[0] - 1, pulley[1] + 2, hand[0] + 1, hand[1], PAL.cable);
  s.part(() => s.rect(Math.round(hand[0]) - 2, Math.round(hand[1]) + 1, 5, 2, PAL.steel));
  drawArm(s, d, [shoulder[0] + 0.5, shoulder[1] + 1], elbow, hand, f * 0.8);
}

// Seitenansicht: sitzt mit Blick zum Turm, Knie unter dem Polster. Die Stange wird von über dem
// Kopf bis zur Brust gezogen – dabei fährt der Gewichtsblock im Turm (dort, wohin er schaut) hoch.
function sceneLat(s, d, f) {
  const lift = Math.round(f * 6);
  const pulley = [43, 7];
  const stackX = 64;

  // Turm mit Gewichtsblock, Ausleger mit Umlenkrollen
  s.part(() => {
    s.rect(60, 2, 3, 76, PAL.frame);
    s.rect(75, 2, 3, 76, PAL.frame);
    s.rect(37, 2, 41, 3, PAL.frame);
    s.rect(58, 76, 22, 2, PAL.frame);
  });
  s.line(stackX + 2, 5, stackX + 2, 76, PAL.steelDark);
  s.line(stackX + 8, 5, stackX + 8, 76, PAL.steelDark);
  s.line(pulley[0] + 2, 6, stackX + 5, 6, PAL.cable);
  s.line(stackX + 5, 6, stackX + 5, 57 - lift, PAL.cable);
  s.part(() => { for (let i = 0; i < 5; i++) s.rect(stackX, 57 - lift + i * 4, 10, 3, PAL.plate); });
  s.part(() => s.discShaded(pulley[0], pulley[1], 2.5, PAL.steel, PAL.steelDark));

  // Sitz und Knie-Polster
  floorShadow(s, 38, 14);
  s.part(() => { s.rect(31, 64, 4, 12, PAL.frame); s.rect(25, 76, 16, 2, PAL.frame); s.rect(46, 50, 2, 26, PAL.frame); });
  s.part(() => { s.rect(24, 60, 16, 4, PAL.pad); s.rect(24, 63, 16, 1, PAL.padShade); });

  // Körper (sitzend)
  const hip = [32, 57];
  const shoulder = [32, 38];
  const head = [33.5, 27];
  const shoulderJoint = [32.5, 39];
  const elbow = lerpPt([42, 30], [35, 49], f);  // oben vor dem Kopf, damit das Gesicht frei bleibt
  const hand = lerpPt([43, 16], [39, 37], f);
  const back = p => [p[0] - 1.5, p[1]];

  drawLegSide(s, d, [hip[0] - 1, hip[1]], [42, 57.5], [42, 73], { far: true });
  drawFarArm(s, d, back(shoulderJoint), back(elbow), back(hand));
  s.part(() => s.limb(shoulder[0], shoulder[1], head[0], head[1], d.neck + 0.5, d.neck + 0.5, PAL.skin));
  s.part(() => {
    s.limbShaded(shoulder[0], shoulder[1], hip[0], hip[1], d.depth, d.waistR, PAL.skin, PAL.skinShade);
    s.discShaded(shoulder[0] + 2.5, shoulder[1] + 4, d.depth * 0.75, PAL.skin, PAL.skinShade); // Brust
  });
  drawLegSide(s, d, hip, [44, 57], [45, 73]);
  s.part(() => s.limbShaded(hip[0] - 1, hip[1], lerp(hip[0], 44, 0.4), hip[1], d.waistR + 0.6, d.th + 0.8, PAL.shorts, PAL.shortsShade));
  drawHead(s, head[0], head[1], 'right');
  s.part(() => { s.rect(39, 50, 10, 3, PAL.pad); s.rect(39, 52, 10, 1, PAL.padShade); });

  // Kabel zur Stange, Stange (von der Seite nur ein kurzes Stück) und vorderer Arm
  s.line(pulley[0], pulley[1] + 2, hand[0], hand[1], PAL.cable);
  s.part(() => s.rect(Math.round(hand[0]) - 1, Math.round(hand[1]) - 1, 3, 3, PAL.steel));
  drawArm(s, d, shoulderJoint, elbow, hand, f);
}

function sceneBench(s, d, f) {
  const back = 64; // Oberkante der Bank
  floorShadow(s, 36, 26);
  s.part(() => {
    s.rect(14, 69, 3, 8, PAL.frame); s.rect(53, 69, 3, 8, PAL.frame);
    s.rect(11, 76, 9, 2, PAL.frame); s.rect(50, 76, 9, 2, PAL.frame);
  });
  s.part(() => { s.rect(10, 65, 50, 4, PAL.pad); s.rect(10, 68, 50, 1, PAL.padShade); });

  const sh = [27, back - d.depth + 1];
  const hip = [44, back - d.waistR + 0.5];
  drawLegSide(s, d, [hip[0] + 1, hip[1]], [57, 59], [60, 74], { far: true });
  s.part(() => {
    s.limbShaded(sh[0], sh[1], hip[0], hip[1], d.depth, d.waistR, PAL.skin, PAL.skinShade);
    s.discShaded(31, back - d.depth - 1, d.depth * 0.8, PAL.skin, PAL.skinShade); // Brust
  });
  drawLegSide(s, d, hip, [55, 59], [57, 74]);
  s.part(() => s.limbShaded(hip[0] - 3, hip[1], hip[0] + 5, hip[1] - 1.5, d.waistR + 0.6, d.th + 0.8, PAL.shorts, PAL.shortsShade));
  drawHead(s, 17, 58, 'up');

  const ha = lerpPt([32, back - 2 * d.depth - 3], [31, back - d.depth - 23], f);
  const el = lerpPt([40, back - d.depth + 2], [31, back - d.depth - 11], f);
  drawArm(s, d, sh, el, ha);
  // Die Scheibe ist näher an der Kamera als die Hand → liegt über der Hand
  drawPlateSide(s, ha[0], ha[1], 6.5);
}

function sceneLegPress(s, d, f) {
  floorShadow(s, 40, 34);
  s.part(() => s.rect(4, 75, 72, 3, PAL.frame));
  s.part(() => s.limb(30, 75, 73, 32, 1.3, 1.3, PAL.steelDark)); // Schiene

  const hip = [29, 61];
  const foot = lerpPt([41, 53], [49, 45], f);
  const knee = lerpPt([31, 48], [38, 51], f);

  // Schlitten: läuft schräg die Schiene hoch, vorne die Fußplatte, darauf die Hantelscheibe
  const c = [foot[0] + 1.8, foot[1] - 1.8];       // Mitte der Fußplatte
  const up = [Math.SQRT1_2, -Math.SQRT1_2];        // entlang der Schiene nach oben
  const out = [Math.SQRT1_2, Math.SQRT1_2];        // von der Fußplatte Richtung Schiene
  const at = (a, b) => [c[0] + up[0] * a + out[0] * b, c[1] + up[1] * a + out[1] * b];
  s.part(() => {
    const [x0, y0] = at(0, 4.5), [x1, y1] = at(17, 4.5);
    s.limb(x0, y0, x1, y1, 2.2, 2.2, PAL.steelDark); // Schlitten-Gestell
    const [hx, hy] = at(11, 4.5), [hx2, hy2] = at(11, 1);
    s.limb(hx, hy, hx2, hy2, 1, 1, PAL.steel);        // Stift für die Scheibe
  });
  s.part(() => {
    const [x0, y0] = at(0, -6), [x1, y1] = at(0, 7);
    s.limb(x0, y0, x1, y1, 1.4, 1.4, PAL.steel);   // Fußplatte
  });
  const [px, py] = at(11, 2.5);
  drawPlateSide(s, px, py, 6);                     // Hantelscheibe auf dem Schlitten

  const dir = [-0.46, -0.89];   // Richtung Hüfte → Schulter
  const back = [-0.89, 0.46];   // Richtung Rücken
  const shoulder = [hip[0] + dir[0] * 17, hip[1] + dir[1] * 17];
  const head = [shoulder[0] + dir[0] * 8, shoulder[1] + dir[1] * 8];
  const off = d.depth + 2;
  s.part(() => s.limb(
    shoulder[0] + back[0] * off + dir[0] * 10, shoulder[1] + back[1] * off + dir[1] * 10,
    hip[0] + back[0] * off, hip[1] + back[1] * off, 3, 3, PAL.pad));
  s.part(() => { s.rect(20, 64, 16, 4, PAL.pad); s.rect(26, 68, 3, 7, PAL.frame); });
  s.part(() => s.rect(29, 63, 4, 2, PAL.steel)); // Haltegriff

  drawLegSide(s, d, [hip[0] + 1.5, hip[1] - 0.5], [knee[0] + 2, knee[1] + 0.5], [foot[0] + 1.5, foot[1] + 0.5], { far: true, press: true });
  s.part(() => s.limb(shoulder[0], shoulder[1], head[0], head[1], d.neck + 0.5, d.neck + 0.5, PAL.skin));
  s.part(() => {
    s.limbShaded(shoulder[0], shoulder[1], hip[0], hip[1], d.depth, d.waistR, PAL.skin, PAL.skinShade);
    s.discShaded(shoulder[0] - dir[0] * 3 - back[0] * 1.5, shoulder[1] - dir[1] * 3 - back[1] * 1.5, d.depth * 0.8, PAL.skin, PAL.skinShade);
  });
  drawLegSide(s, d, hip, knee, foot, { press: true });
  s.part(() => s.limbShaded(hip[0], hip[1], lerp(hip[0], knee[0], 0.35), lerp(hip[1], knee[1], 0.35), d.waistR + 0.6, d.th + 0.8, PAL.shorts, PAL.shortsShade));
  drawHead(s, head[0], head[1], 'right');
  drawArm(s, d, [shoulder[0] + 1, shoulder[1] + 1], [shoulder[0] + 2, shoulder[1] + 11], [31, 64]);
}

function sceneSquat(s, d, f) {
  floorShadow(s, 40, 13);
  s.part(() => {
    s.rect(18, 14, 3, 63, PAL.frame);
    s.rect(60, 14, 3, 63, PAL.frame);
    s.rect(14, 76, 52, 2, PAL.frame);
    s.rect(16, 24, 7, 2, PAL.steelDark);
    s.rect(58, 24, 7, 2, PAL.steelDark);
  });

  const ankle = [40, 74];
  const knee = lerpPt([41, 62], [45, 62], f);
  const hip = lerpPt([39, 50], [31, 60], f);
  const shoulder = lerpPt([40, 30], [38, 41], f);
  const head = lerpPt([41, 20], [42, 31], f);

  drawLegSide(s, d, [hip[0] - 1.5, hip[1]], [knee[0] - 1.5, knee[1]], [ankle[0] - 1.5, ankle[1]], { far: true });
  s.part(() => s.limb(shoulder[0], shoulder[1], head[0], head[1], d.neck + 0.5, d.neck + 0.5, PAL.skin));
  s.part(() => {
    s.limbShaded(shoulder[0], shoulder[1], hip[0], hip[1], d.depth, d.waistR, PAL.skin, PAL.skinShade);
    s.discShaded(shoulder[0] + 2.5, shoulder[1] + 4, d.depth * 0.75, PAL.skin, PAL.skinShade); // Brust
  });
  drawLegSide(s, d, hip, knee, ankle);
  s.part(() => s.limbShaded(hip[0] - 1, hip[1], lerp(hip[0], knee[0], 0.4), lerp(hip[1], knee[1], 0.4), d.waistR + 1, d.th + 0.8, PAL.shorts, PAL.shortsShade));
  // Langhantel liegt hinten auf den Schultern
  drawPlateSide(s, shoulder[0] - 3, shoulder[1] - 2, 6.5);
  drawHead(s, head[0], head[1], 'right');
  drawArm(s, d, [shoulder[0] + 0.5, shoulder[1] + 1], [shoulder[0] - 4, shoulder[1] + 7], [shoulder[0] - 2, shoulder[1] - 2]);
}

const SCENES = {
  posing: scenePosing,
  curls: sceneCurls,
  bench: sceneBench,
  lat: sceneLat,
  legpress: sceneLegPress,
  triceps: sceneTriceps,
  squat: sceneSquat,
};

function renderPixelCharacter(canvas, exercise, muscle, f, legMode = 'normal') {
  const s = new PixelSprite(PIX, PIX);
  SCENES[exercise](s, bodyDims(muscle, legMode), f);
  s.paint(canvas.getContext('2d'));
}
