// Pixel-Art-Athlet: wird auf ein 80×80-Raster gezeichnet und per CSS hochskaliert.
// Kraft-Level-Zyklus: Curls → Bankdrücken → Latzug → Beinpresse → Trizeps → (Muskeln wachsen) → Curls …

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
};

// Nach einem kompletten Durchgang wachsen die Muskeln und es geht wieder von vorne los
const EXERCISE_CYCLE = ['curls', 'bench', 'lat', 'legpress', 'triceps'];

const EXERCISES = {
  curls:    { icon: '🏋️', kg: m => 8 + 2 * m },
  bench:    { icon: '🛏️', kg: m => 40 + 10 * m },
  lat:      { icon: '⬇️', kg: m => 35 + 7.5 * m },
  legpress: { icon: '🦵', kg: m => 80 + 20 * m },
  triceps:  { icon: '💥', kg: m => 15 + 5 * m },
  squat:    { icon: '🦵', kg: m => 60 + 15 * m }, // nur mit "Leg Day Lover"
};
for (const [id, ex] of Object.entries(EXERCISES)) ex.name = TX.exercises[id]; // Name aus dem Sprachpaket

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
    // Spanne bewusst groß: vom schmalen Anfänger (t = 0) bis zum Bodybuilder am Spielende (t = 1)
    ua: 2 + 3.0 * t,      // Oberarm
    fa: 1.6 + 1.6 * t,    // Unterarm
    th: 2.6 + 2.4 * t,    // Oberschenkel
    ca: 2 + 1.5 * t,      // Wade
    depth: 5 + 4.5 * t,   // Brusttiefe (seitlich)
    waistR: 4 + 0.6 * t,  // Taille (seitlich) – wächst kaum mit, das gibt die V-Form
    neck: 2 + 1.6 * t,
  };
  if (legMode === 'chicken') { d.th = 1.6; d.ca = 1.2; }
  if (legMode === 'big') { d.th += 1.6; d.ca += 1.2; }
  return d;
}

// --- Körperteile ----------------------------------------------------------

function floorShadow(s, cx, half) {
  s.rect(cx - half, 77, half * 2 + 1, 2, PAL.shadow);
}

// Schweiß: null = trocken, sonst Animationsbild 0–3 (wird von renderPixelCharacter gesetzt)
let SWEAT_FRAME = null;

function drawSweat(s, cx, cy) {
  if (SWEAT_FRAME === null) return;
  const drops = [[7, -3, 0], [-6, -1, 2], [5, 3, 1], [-3, -6, 3]]; // Versatz zum Kopf + Phase
  for (const [dx, dy, phase] of drops) {
    const fall = ((SWEAT_FRAME + phase) % 4) * 2; // Tropfen rutschen nach unten
    s.part(() => {
      s.set(cx + dx, cy + dy + fall, '#9fd8ff');
      s.set(cx + dx, cy + dy + fall + 1, '#5fb4f0');
    }, '#2f6fa5');
  }
}

// facing: 'right' (Profil, Blick nach rechts) oder 'up' (liegt auf dem Rücken)
function drawHead(s, cx, cy, facing) {
  s.part(() => {
    s.discShaded(cx, cy, 6, PAL.skin, PAL.skinShade);
    if (facing === 'right') {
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
  drawSweat(s, cx, cy);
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

// --- Szenen (f: 0 = Ruhe, 1 = Wiederholung) -------------------------------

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
    drawChest(s, d, shoulder, hip);
  });
  drawLegSide(s, d, hip, [38, 62], [39, 74]);
  s.part(() => s.limbShaded(hip[0], hip[1] - 2, hip[0] + 1.5, hip[1] + 6, d.waistR + 0.3, d.th + 0.6, PAL.shorts, PAL.shortsShade));
  drawHead(s, head[0], head[1], 'right');
  return { hip, shoulder, head };
}

// Brustmuskel: sitzt hoch und vorne an der Schulter (nicht wie ein Bauch) und wächst mit der Brusttiefe.
// Ab mittlerer Masse kommen Muskel-Kanten dazu: Unterkante der Brust und angedeutete Bauchmuskeln –
// so liest man den großen Oberkörper als Muskeln statt als Bauch. (Läuft innerhalb von s.part().)
function drawChest(s, d, shoulder, hip) {
  const cx = shoulder[0] + 2 + d.t, cy = shoulder[1] + 3 + d.t * 0.5, r = d.depth * 0.72;
  s.discShaded(cx, cy, r, PAL.skin, PAL.skinShade);
  if (d.t < 0.3) return;
  for (let a = 0.25; a <= 0.85; a += 0.08) s.set(cx + Math.cos(a * Math.PI) * (r - 0.5), cy + Math.sin(a * Math.PI) * (r - 0.5), PAL.skinShade);
  if (!hip) return;
  const top = cy + r + 1.5, bottom = hip[1] - 3;
  for (let y = top; y <= bottom; y += 3) {
    const k = (y - shoulder[1]) / (hip[1] - shoulder[1]);
    const front = lerp(shoulder[0] + d.depth, hip[0] + d.waistR, k) - 2.5; // knapp hinter der Bauch-Vorderkante
    s.set(front, y, PAL.skinShade);
    s.set(front - 1, y, PAL.skinShade);
  }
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

// --- Gewichte wachsen mit der Muskelmasse ----------------------------------
// Von der Seite schaut man auf die Stirnseite der Stange: Mehrere Scheiben liegen hintereinander,
// die größte hinten, die kleineren davor – man sieht sie als farbige Ringe (wie Bumper-Plates).
// Am Anfang hängt nur eine kleine Scheibe dran, als Bodybuilder vier.
const PLATES = {
  xs: { r: 3.6, c: '#3fa56f', ring: '#2b7a4f' },   // grün – leicht
  m:  { r: 5.1, c: '#e8b400', ring: '#a87f00' },   // gelb
  l:  { r: 6.6, c: '#2f6fed', ring: '#1f4fb0' },   // blau
  xl: { r: 8.1, c: '#d83a3a', ring: '#9c2424' },   // rot – schwer
};
// [ab Muskelmasse, Scheiben von hinten nach vorne]
const PLATE_LOADOUTS = [
  [0, ['xs']],
  [1, ['m']],
  [2.5, ['l']],
  [4, ['l', 'xs']],
  [5.5, ['l', 'm']],
  [7, ['xl', 'l']],
  [8.5, ['xl', 'l', 'm']],
  [10, ['xl', 'l', 'm', 'xs']],
];

function plateLoadout(t) {
  const mass = t * MAX_MUSCLE + 1e-9;
  let plates = PLATE_LOADOUTS[0][1];
  for (const [min, set] of PLATE_LOADOUTS) if (mass >= min) plates = set;
  return plates;
}

// scale: kleiner bei der Kurzhantel; far: hintere Hand (dunkler, liegt im Schatten)
// Alle Scheiben sitzen genau mittig auf dem Stangenende: hinten die größte, davor die kleineren.
// Die hinteren sieht man als farbige Ringe, nur die vorderste hat die Details (Innenring, Stangenende).
function drawLoadedPlates(s, x, y, d, scale = 1, far = false) {
  const plates = plateLoadout(d.t);
  const col = c => (far ? darken(c, 0.6) : c);
  // Ein einziges Teil → nur ein dunkler Außenrand um den ganzen Stapel; zwischen den Scheiben trennt
  // eine feine Kante in der dunkleren Farbe der jeweils vorderen Scheibe.
  s.part(() => {
    plates.forEach((id, i) => {
      const p = PLATES[id], r = p.r * scale;
      s.disc(x, y, r, col(p.c));
      if (i > 0) drawRing(s, x, y, r, col(p.ring));
    });
    const front = PLATES[plates[plates.length - 1]], r = front.r * scale;
    if (r >= 3) drawRing(s, x, y, r * 0.55, col(front.ring)); // Innenring der vordersten Scheibe
    s.disc(x, y, Math.max(1, r * 0.22), PAL.steel);           // Stangenende
  });
}

// Kurzhantel von der Seite: man sieht die runden Scheiben (die vordere verdeckt die Hand)
function drawSideDumbbell(s, d, [x, y], far = false) {
  drawLoadedPlates(s, x, y, d, 0.62, far);
}

// Gewichtsblock im Kabelturm: 10 dünne Platten. Der Stift steckt in der untersten ausgewählten Platte –
// mit mehr Muskelmasse immer tiefer (1 bis 10 Platten). Nur die ausgewählten fahren beim Ziehen hoch.
const STACK_PLATES = 10;
const STACK_TOP = 47;      // Oberkante der obersten Platte in Ruhe; je Platte 2 px + 1 px Lücke
const stackSelected = d => Math.max(1, Math.min(STACK_PLATES, 1 + Math.round(d.t * (STACK_PLATES - 1))));

function drawWeightStack(s, x, d, lift) {
  const k = stackSelected(d);
  s.part(() => { // liegen bleibende Platten
    for (let i = k; i < STACK_PLATES; i++) s.rect(x, STACK_TOP + i * 3, 10, 2, '#5a606b');
  });
  s.part(() => { // ausgewählte Platten fahren hoch, rechts schaut der Stift heraus
    for (let i = 0; i < k; i++) s.rect(x, STACK_TOP + i * 3 - lift, 10, 2, PAL.plate);
    s.rect(x + 10, STACK_TOP + (k - 1) * 3 - lift, 2, 2, PAL.steel);
  });
}

// Sitzende Kurzhantel-Curls von der Seite: sitzt auf einer Hantelbank (Blick nach rechts),
// der Oberarm bleibt senkrecht am Körper, der Unterarm hebt die Hantel bis zum rechten Winkel.
function sceneCurls(s, d, f) {
  const hip = [33, 57];
  const shoulder = [33.5, 38];
  const head = [35, 27];
  // Mit viel Masse wandert der Arm nach vorne an die Brust – sonst verschwindet er im breiten Oberkörper
  const shoulderJoint = [34 + 3 * d.t, 39];
  const elbow = [35 + 5 * d.t, 50];
  const angle = f * Math.PI / 2; // 0 = Arm hängt neben der Bank, 90° = Unterarm waagrecht
  const hand = [elbow[0] + Math.sin(angle) * 11, elbow[1] + Math.cos(angle) * 11];
  const back = p => [p[0] - 1.5, p[1]];

  floorShadow(s, 34, 17);
  // hinterer Arm mit Hantel (liegt hinter Bank und Körper)
  drawSideDumbbell(s, d, back(hand), true);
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
    drawChest(s, d, shoulder, hip);
  });
  drawLegSide(s, d, hip, [45, 57], [47, 74]);
  s.part(() => s.limbShaded(hip[0] - 1, hip[1], lerp(hip[0], 45, 0.4), hip[1], d.waistR + 0.6, d.th + 0.8, PAL.shorts, PAL.shortsShade));
  drawHead(s, head[0], head[1], 'right');

  // vorderer Arm, die Hantelscheibe liegt über der Hand (näher an der Kamera)
  drawArm(s, d, shoulderJoint, elbow, hand, f * 1.2);
  drawSideDumbbell(s, d, hand);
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
  s.line(65, 7, 65, STACK_TOP - lift, PAL.cable);
  drawWeightStack(s, 60, d, lift);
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
  s.line(stackX + 5, 6, stackX + 5, STACK_TOP - lift, PAL.cable);
  drawWeightStack(s, stackX, d, lift);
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
    drawChest(s, d, shoulder, hip);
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
  drawHead(s, 17 - 2.5 * d.t, 58, 'up'); // mit viel Masse rückt der Kopf etwas weg von der breiten Schulter

  const ha = lerpPt([32, back - 2 * d.depth - 3], [31, back - d.depth - 23], f);
  const el = lerpPt([40, back - d.depth + 2], [31, back - d.depth - 11], f);
  drawArm(s, d, sh, el, ha);
  // Die Scheibe ist näher an der Kamera als die Hand → liegt über der Hand
  drawLoadedPlates(s, ha[0], ha[1], d);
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
  drawLoadedPlates(s, px, py, d, 0.85);            // Hantelscheiben auf dem Schlitten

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

// Kniebeugen von der Seite: Das Rack steht vor ihm (rechts), er ist mit der Stange einen Schritt
// zurückgetreten. Die vordere Hantelscheibe ist am nächsten an der Kamera und liegt über Händen und Gesicht.
function sceneSquat(s, d, f) {
  floorShadow(s, 40, 22);
  // Rack in Seitenansicht: hintere Stütze (dunkler), vordere Stütze mit J-Haken, Sicherheitsablage
  s.part(() => {
    s.rect(60, 6, 3, 71, PAL.steelDark);
    s.rect(48, 6, 15, 2, PAL.steelDark);
  });
  s.part(() => {
    s.rect(48, 6, 3, 71, PAL.frame);
    s.rect(44, 76, 23, 2, PAL.frame);
  });
  s.part(() => {
    s.rect(45, 27, 3, 2, PAL.steel);   // J-Haken (hier lag die Stange)
    s.rect(45, 25, 1, 2, PAL.steel);
    s.rect(48, 52, 13, 2, PAL.steel);  // Sicherheitsablage
  });

  const ankle = [32, 74];
  const knee = lerpPt([33, 62], [37, 62], f);
  const hip = lerpPt([31, 50], [23, 60], f);
  const shoulder = lerpPt([32, 30], [30, 41], f);
  const head = lerpPt([33, 20], [34, 31], f);

  drawLegSide(s, d, [hip[0] - 1.5, hip[1]], [knee[0] - 1.5, knee[1]], [ankle[0] - 1.5, ankle[1]], { far: true });
  s.part(() => s.limb(shoulder[0], shoulder[1], head[0], head[1], d.neck + 0.5, d.neck + 0.5, PAL.skin));
  s.part(() => {
    s.limbShaded(shoulder[0], shoulder[1], hip[0], hip[1], d.depth, d.waistR, PAL.skin, PAL.skinShade);
    drawChest(s, d, shoulder, hip);
  });
  drawLegSide(s, d, hip, knee, ankle);
  s.part(() => s.limbShaded(hip[0] - 1, hip[1], lerp(hip[0], knee[0], 0.4), lerp(hip[1], knee[1], 0.4), d.waistR + 1, d.th + 0.8, PAL.shorts, PAL.shortsShade));
  drawHead(s, head[0], head[1], 'right');
  drawArm(s, d, [shoulder[0] + 0.5, shoulder[1] + 1], [shoulder[0] - 4, shoulder[1] + 7], [shoulder[0] - 2, shoulder[1] - 2]);
  // Langhantel liegt hinten auf den Schultern – die vordere Scheibe verdeckt Hände und einen Teil des Gesichts
  drawLoadedPlates(s, shoulder[0] - 1, shoulder[1] - 3, d);
}

const SCENES = {
  curls: sceneCurls,
  bench: sceneBench,
  lat: sceneLat,
  legpress: sceneLegPress,
  triceps: sceneTriceps,
  squat: sceneSquat,
};

// Farben des Gegners beim Wettkampf (andere Haut, Haare, Stirnband und rote Shorts)
const OPPONENT_PAL = {
  skin: '#c99470', skinShade: '#a0704a', skinDark: '#7d5434', skinLight: '#e0b08a',
  hair: '#111111', band: '#3fa56f', shorts: '#d83a3a', shortsShade: '#9c2424',
};

// opts.sweat: Schweiß-Animationsbild (0–3) oder null, opts.pal: andere Farben (z. B. OPPONENT_PAL)
function renderPixelCharacter(canvas, exercise, muscle, f, legMode = 'normal', opts = {}) {
  const saved = { ...PAL };
  if (opts.pal) Object.assign(PAL, opts.pal);
  SWEAT_FRAME = opts.sweat == null ? null : opts.sweat;
  try {
    const s = new PixelSprite(PIX, PIX);
    SCENES[exercise](s, bodyDims(muscle, legMode), f);
    s.paint(canvas.getContext('2d'));
  } finally {
    Object.assign(PAL, saved);
    SWEAT_FRAME = null;
  }
}
