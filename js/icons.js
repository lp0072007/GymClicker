// Pixel-Icons (20×20) für Upgrades, Erfolge, Trophäen-Shop und Skill-Tree – im Stil des Athleten.
// Ein Icon wird beschrieben als:
//   ['motiv', farbe?]                    → eines der Motive unten (Farbe optional)
//   { building: id, tier?, synergy? }    → Gebäude-Sprite, mit farbigem Rahmen je Upgrade-Stufe

const ICON_SIZE = 20;
const TIER_COLORS = ['#cd7f32', '#c0c0c0', '#ffd34d', '#4cd18a', '#ff4d6d', '#7fe8ff', '#c77dff', '#ffffff'];

// Etwas dunklere Variante einer Farbe (für Ränder und Prägungen)
function darken(hex, factor = 0.72) {
  const [r, g, b] = hexToRgba(hex);
  return '#' + [r, g, b].map(v => Math.round(v * factor).toString(16).padStart(2, '0')).join('');
}

// Etwas hellere Variante einer Farbe (Lichtkanten)
function lighten(hex, amount = 0.4) {
  const [r, g, b] = hexToRgba(hex);
  return '#' + [r, g, b].map(v => Math.round(v + (255 - v) * amount).toString(16).padStart(2, '0')).join('');
}

// Zeichnet ein Pixel-Raster (eine Zeile pro String, '.' = leer) als ein Teil – bekommt also die Umrandung
function drawPixelGrid(s, rows, colors) {
  s.part(() => {
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) if (colors[row[x]]) s.set(x, y, colors[row[x]]);
    });
  });
}

// 20 × 20: Faust oben, Unterarm senkrecht, runde Bizeps-Kuppe mit Licht, Ellbogen-Falte (d) zwischen
// Bizeps und Unterarm, Oberarm läuft links aus dem Bild.
const ARM_GRID = [
  '....................',
  '..........sssss.....',
  '.........sssssssd...',
  '.........skkksssd...',
  '.........sssssssd...',
  '.........skkksssd...',
  '..........sssssd....',
  '...hhh.....ssssd....',
  '..hhsss....ssssd....',
  '.hssssss...sssssd...',
  '.hsssssss.ssssssd...',
  'hsssssssssdssssssd..',
  'sssssssssssssssssd..',
  'sssssssssssssssssd..',
  'ssssssssssssssssd...',
  'dssssssssssssssdd...',
  '.ddssssssssssdd.....',
  '...dddddddddd.......',
  '....................',
  '....................',
];

// Sanduhr, Pokal, Geldsack, Bein: Pixel für Pixel (20 × 20). Buchstaben = Farben, siehe die jeweilige Funktion.
const HOURGLASS_GRID = [
  '....................',
  '..wwwwwwwwwwwwwwww..',
  '..WWWWWWWWWWWWWWWW..',
  '...giiiiiiiiiiiig...',
  '...giiiiiiiiiiiig...',
  '....gssssssssssg....',
  '.....gssssssssg.....',
  '......gssssssg......',
  '.......gssssg.......',
  '........gssg........',
  '........gisg........',
  '.......giisig.......',
  '......giiisiig......',
  '.....giiiisiiig.....',
  '....giiiissiiiig....',
  '...gisssssssssssg...',
  '...gSSSSSSSSSSSSg...',
  '..WWWWWWWWWWWWWWWW..',
  '..wwwwwwwwwwwwwwww..',
  '....................',
];
const TROPHY_GRID = [
  '....................',
  '...gggggggggggggg...',
  '.gggghhgggggggggGgg.',
  'g..ghhggggggggggG..g',
  'g..ghhggggggggggG..g',
  'g..ghhggggggggggG..g',
  '.g..ghggggggggggG.g.',
  '..g.ghgggggggggGG.g.',
  '...ggghggggggggGgg..',
  '.....ghgggggggGG....',
  '......gggggggGG.....',
  '........gggGG.......',
  '.........gG.........',
  '.........gG.........',
  '........gggG........',
  '......gggggGGG......',
  '.....bbbbbbbbbb.....',
  '.....bBBBpBBBBb.....',
  '.....bbbbbbbbbb.....',
  '....................',
];
const BAG_GRID = [
  '....................',
  '.......bb...bb......',
  '........bbbbb.......',
  '.........rrr........',
  '........rrrrr.......',
  '.......bbbbbbb......',
  '.....bbbbbbbbbbb....',
  '....bhhbbbbbbbbbB...',
  '...bhhbbbbbbbbbbBB..',
  '...bhbbbbbbbbbbbbB..',
  '..bhbbbbbbbbbbbbbBB.',
  '..bhbbbbbbbbbbbbbBB.',
  '..bbbbbbbbbbbbbbbBB.',
  '..bbbbbbbbbbbbbbbBB.',
  '...bbbbbbbbbbbbbBB..',
  '...bbbbbbbbbbbbbBB..',
  '....bbbbbbbbbbbBB...',
  '......BBBBBBBBB.....',
  '....................',
  '....................',
];
const DOLLAR_GRID = [
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '..........d.........',
  '.........dddd.......',
  '........d.d.........',
  '........d.d.........',
  '.........ddd........',
  '..........d.d.......',
  '..........d.d.......',
  '........dddd........',
  '..........d.........',
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
];
const LEG_GRID = [
  '....................',
  '....ppppppppp.......',
  '....ppppppppP.......',
  '....pppppppPP.......',
  '....hsssssssS.......',
  '....hsssssssS.......',
  '.....hssssssS.......',
  '.....hsssssS........',
  '......sssssS........',
  '.....hssssssS.......',
  '....hsssssssS.......',
  '....hsssssssS.......',
  '.....hssssssS.......',
  '......hssssS........',
  '.......sssS.........',
  '.......kkkk.........',
  '......ccccclccc.....',
  '......ccccccccccc...',
  '......wwwwwwwwwww...',
  '....................',
];

const CROWN_GRID = [
  '....................',
  '....................',
  '..w......ww......w..',
  '..g......gg......g..',
  '..gg....gggg....gg..',
  '..hgg..gggggg..ggG..',
  '..hgggggggggggggggG.',
  '..hggggggggggggggG..',
  '..hggggggggggggggG..',
  '..GGGGGGGGGGGGGGGG..',
  '..gggrrggbbggeeggg..',
  '..gggrrggbbggeeggg..',
  '..GGGGGGGGGGGGGGGG..',
  '..hggggggggggggggG..',
  '...GGGGGGGGGGGGGG...',
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
];

const DUMBBELL_GRID = [
  '....................',
  '....................',
  '....................',
  '....hcC......hcC....',
  '....hcC......hcC....',
  '....hcC......hcC....',
  '..cChcC......hcCcC..',
  '..cChcC......hcCcC..',
  '..cChcC......hcCcC..',
  'mmcChcCmmmmmmhcCcCmm',
  'MMcChcCMMMMMMhcCcCMM',
  '..cChcC......hcCcC..',
  '..cChcC......hcCcC..',
  '..cChcC......hcCcC..',
  '....hcC......hcC....',
  '....hcC......hcC....',
  '....hcC......hcC....',
  '....................',
  '....................',
  '....................',
];

const ICON_DRAW = {
  glove(s, c = '#8a5cff') {
    s.part(() => {
      for (const [x, top] of [[6, 3], [8, 2], [10, 2], [12, 3]]) s.rect(x, top, 2, 9 - top, c);
      s.rect(6, 8, 8, 8, c);
      s.rect(3, 10, 3, 3, c);
      s.rect(5, 15, 10, 3, '#3a3f49');
    });
    if (c === '#eeeeee') for (const [x, y] of [[3, 4], [16, 6], [15, 2], [2, 7]]) s.set(x, y, '#ffffff');
  },
  bolt(s, c = '#ffd34d') {
    s.part(() => {
      s.limb(12, 1, 6, 10, 1.6, 1.6, c);
      s.limb(6, 10, 13, 10, 1.6, 1.6, c);
      s.limb(13, 10, 7, 18, 1.6, 1.2, c);
    });
  },
  belt(s, c = '#8a5a2b') {
    s.part(() => {
      s.rect(1, 7, 18, 6, c);
      s.rect(7, 6, 6, 8, '#b4bcc7');
      s.rect(9, 8, 2, 4, '#3a3f49');
    });
  },
  bandage(s, c = '#e8c39e') {
    s.part(() => s.limb(4, 16, 16, 4, 3.2, 3.2, c));
    for (let i = 0; i < 5; i++) s.set(7 + i * 2, 13 - i * 2, '#b88a5e');
  },
  brain(s, c = '#ff9ec1') {
    s.part(() => { s.disc(7, 9, 5, c); s.disc(13, 9, 5, c); s.disc(10, 12, 4.5, c); });
    s.line(10, 5, 10, 15, '#d9789c');
    s.line(5, 8, 7, 11, '#d9789c');
    s.line(13, 7, 15, 10, '#d9789c');
  },
  rope(s, c = '#c9a227') {
    s.part(() => { for (let i = 0; i < 5; i++) s.limb(2 + i * 3, i % 2 ? 6 : 14, 5 + i * 3, i % 2 ? 14 : 6, 1.4, 1.4, c); });
  },
  bento(s) {
    s.part(() => {
      s.rect(2, 5, 16, 12, '#3a2410');
      s.rect(3, 6, 7, 10, '#f2f2f2');
      s.rect(11, 6, 6, 5, '#3fa56f');
      s.rect(11, 12, 6, 4, '#d83a3a');
    });
  },
  calendar(s) {
    s.part(() => {
      s.rect(3, 4, 14, 14, '#f2f2f2');
      s.rect(3, 4, 14, 4, '#d83a3a');
      s.rect(6, 2, 2, 4, '#9aa1ab');
      s.rect(12, 2, 2, 4, '#9aa1ab');
    });
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) s.set(5 + c * 3, 10 + r * 3, '#9aa1ab');
    s.rect(14, 15, 2, 2, '#d83a3a');
  },
  moon(s, c = '#ffe08a') {
    s.part(() => { s.disc(9, 10, 7, c); s.disc(13, 7, 6, null); });
    s.rect(15, 12, 3, 1, '#cfe8f0'); s.set(16, 13, '#cfe8f0'); s.rect(15, 14, 3, 1, '#cfe8f0');
  },
  foot(s, c = '#d83a3a') { // Bein von der Seite mit Sneaker (c = Schuhfarbe)
    drawPixelGrid(s, LEG_GRID, { p: '#2f6fed', P: '#1f4fb0', s: '#f2b98a', S: '#cf8a5a', h: '#f8d2ac', k: '#f2f2f2',
      c, l: '#ffffff', w: '#e6e6e6' });
  },
  flask(s, c = '#7fd3ff') {
    s.part(() => {
      s.rect(8, 2, 4, 6, '#cfe8f0');
      s.rect(7, 2, 6, 1, '#cfe8f0');
      s.disc(10, 13, 6, '#cfe8f0');
      s.recolor(0, 12, 20, 8, c);
    });
    s.set(9, 14, '#ffffff'); s.set(12, 13, '#ffffff'); s.set(10, 9, '#ffffff');
  },
  leaf(s, c = '#3fa56f') {
    s.part(() => { s.disc(9, 9, 6, c); s.disc(12, 12, 5, c); });
    s.line(5, 15, 14, 6, '#2a7a3c');
    s.line(2, 18, 5, 15, '#2a7a3c');
  },
  pillar(s, c = '#d9d2c0') {
    s.part(() => {
      for (let j = 0; j < 4; j++) s.rect(8 - j * 2, 2 + j, 4 + j * 4, 1, c);
      s.rect(2, 6, 16, 2, c);
      for (const x of [4, 9, 14]) s.rect(x, 8, 2, 8, c);
      s.rect(2, 16, 16, 2, c);
    });
  },
  star(s, c = '#ffd34d') {
    s.part(() => {
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i / 5) * Math.PI * 2;
        s.limb(10, 10.5, 10 + Math.cos(a) * 8.5, 10.5 + Math.sin(a) * 8.5, 2.6, 0.5, c);
      }
    });
  },
  link(s, c = '#9aa1ab') {
    s.part(() => {
      for (const x of [7, 13]) { drawRing(s, x, 10, 4.2, c); drawRing(s, x, 10, 3.5, c); }
    });
  },
  bar(s) { // goldener Proteinriegel
    s.part(() => {
      s.rect(2, 6, 16, 8, '#ffd34d');
      s.rect(2, 6, 16, 2, '#fff1a0');
      s.rect(2, 12, 16, 2, '#c9a227');
      s.rect(1, 7, 1, 6, '#c9a227');
      s.rect(18, 7, 1, 6, '#c9a227');
      s.rect(7, 8, 6, 4, '#8a5a2b');
    });
    s.set(9, 9, '#ffd34d'); s.set(10, 10, '#ffd34d');
  },
  tub(s, c = '#d83a3a') { // Pre-Workout-Dose
    s.part(() => {
      s.rect(4, 5, 12, 13, c);
      s.rect(3, 2, 14, 4, '#202329');
      s.rect(4, 9, 12, 6, '#202329');
    });
    for (const [x, y] of [[11, 10], [10, 11], [9, 12], [10, 12], [11, 12], [10, 13], [9, 14]]) s.set(x, y, '#ffd34d');
  },
  medal(s, c = '#ffd34d') {
    s.part(() => { s.limb(6, 1, 9, 9, 1.6, 1.6, '#d83a3a'); s.limb(14, 1, 11, 9, 1.6, 1.6, '#2f6fed'); });
    s.part(() => s.disc(10, 13, 5, c));
    drawRing(s, 10, 13, 3, darken(c));
  },
  crown(s) { // Krone mit drei Zacken, Perlen und drei Edelsteinen
    drawPixelGrid(s, CROWN_GRID, { g: '#ffd34d', G: '#c99a00', h: '#fff1a0', w: '#f4f4f4', r: '#e03a3a', b: '#2f6fed', e: '#3fc47a' });
  },
  chicken(s) {
    s.part(() => { s.disc(9, 11, 5, '#f2f2f2'); s.disc(13, 6, 3, '#f2f2f2'); s.rect(12, 2, 3, 2, '#d83a3a'); });
    s.set(16, 6, '#ffb347'); s.set(17, 6, '#ffb347'); s.set(14, 5, '#111111');
    s.line(8, 16, 7, 19, '#ffb347'); s.line(11, 16, 12, 19, '#ffb347');
  },
  // Angespannter Bizeps (wie 💪): Oberarm mit Bizeps-Kuppe, Unterarm nach oben, Faust. Pixel für Pixel gezeichnet.
  arm(s, c = '#f2b98a') {
    drawPixelGrid(s, ARM_GRID, {
      s: c,                  // Haut
      h: lighten(c, 0.45),   // Licht oben auf dem Bizeps
      d: darken(c, 0.82),    // Schatten unten / an der Seite
      k: darken(c, 0.68),    // Fingerlinien der Faust
      o: PAL.outline,        // Armbeuge: würde sonst als heller Punkt durchscheinen
    });
  },
  burger(s) {
    s.part(() => {
      s.rect(4, 4, 12, 1, '#d9a04a');
      s.rect(3, 5, 14, 3, '#d9a04a');
      s.rect(2, 8, 16, 2, '#3fa56f');
      s.rect(3, 10, 14, 3, '#6b3a1f');
      s.rect(3, 10, 14, 1, '#ffd34d');
      s.rect(3, 13, 14, 3, '#d9a04a');
    });
    s.set(7, 5, '#fff1c1'); s.set(11, 6, '#fff1c1'); s.set(14, 5, '#fff1c1');
  },
  heart(s, c = '#ff4d6d') {
    s.part(() => {
      s.disc(7, 8, 4, c);
      s.disc(13, 8, 4, c);
      for (let j = 0; j < 8; j++) s.rect(3 + j, 10 + j, 14 - 2 * j, 1, c);
    });
  },
  trophy(s, c = '#ffd34d') { // Pokal mit Henkeln, Stiel und Holzsockel
    drawPixelGrid(s, TROPHY_GRID, { g: c, G: darken(c, 0.78), h: lighten(c, 0.55), b: '#6b4423', B: '#8a5a2b', p: '#d9d2c0' });
  },
  // Römische Eins „I“ in Gold mit Serifen – für „Erste Wiederholung“
  roman1(s, c = '#ffd34d') {
    s.part(() => {
      s.rect(5, 3, 10, 3, c);   // Serife oben
      s.rect(8, 6, 4, 8, c);    // Stamm
      s.rect(5, 14, 10, 3, c);  // Serife unten
    });
    s.rect(5, 3, 10, 1, lighten(c, 0.5));
    s.rect(8, 6, 1, 8, lighten(c, 0.5));
    s.rect(5, 16, 10, 1, darken(c, 0.75));
  },
  flame(s, c = '#ff7a1a') {
    s.part(() => {
      s.disc(10, 13, 5, c);
      s.limb(10, 13, 10, 2, 4, 0.5, c);
      s.limb(10, 13, 5, 5, 3, 0.5, c);
      s.limb(10, 13, 15, 6, 3, 0.5, c);
    });
    s.disc(10, 14, 2.5, '#ffd34d');
    s.limb(10, 14, 10, 9, 1.8, 0.5, '#ffd34d');
  },
  coin(s, c = '#ffd34d') {
    s.part(() => s.disc(10, 10, 7, c));
    drawRing(s, 10, 10, 5, darken(c));
    s.rect(9, 7, 2, 6, darken(c));
  },
  bag(s) { // ovaler Geldsack, zugebunden, mit $-Zeichen
    drawPixelGrid(s, BAG_GRID, { b: '#d9a72a', B: '#b07f14', h: '#f5d77a', r: '#7a5226' });
    drawPixelGrid(s, DOLLAR_GRID, { d: '#5a3a0a' });
  },
  clock(s) {
    s.part(() => s.disc(10, 10, 7, '#f2f2f2'));
    s.line(10, 10, 10, 5, '#222222');
    s.line(10, 10, 13, 12, '#222222');
  },
  gear(s, c = '#9aa1ab') {
    s.part(() => {
      s.disc(10, 10, 5.5, c);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        s.rect(10 + Math.cos(a) * 7 - 1, 10 + Math.sin(a) * 7 - 1, 3, 3, c);
      }
      s.disc(10, 10, 2, null);
    });
  },
  factory(s) {
    s.part(() => {
      s.rect(2, 10, 16, 8, '#9aa1ab');
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) s.rect(2 + i * 5, 7 + j, 1 + j * 2, 1, '#9aa1ab');
      s.rect(14, 3, 3, 8, '#7a8290');
    });
    s.rect(4, 13, 2, 2, '#ffe08a'); s.rect(9, 13, 2, 2, '#ffe08a');
    s.disc(16, 2, 1.2, '#cfd3d8');
  },
  dumbbell(s, c = '#59606d') { // Hantel: große Scheiben innen, kleine außen, Stange mit Enden
    drawPixelGrid(s, DUMBBELL_GRID, { c, C: darken(c, 0.7), h: lighten(c, 0.35), m: '#c9cfd8', M: '#8a919c' });
  },
  tree(s) {
    s.part(() => {
      s.rect(9, 12, 3, 7, '#8a5a2b');
      s.disc(10, 8, 6, '#3fa56f');
      s.disc(6, 10, 4, '#3fa56f');
      s.disc(14, 10, 4, '#3fa56f');
    });
  },
  arrows(s, c = '#4aa3df') { // Kreis aus zwei Pfeilen (im Uhrzeigersinn) – berechnet, damit er schön rund ist
    const cx = 9.5, cy = 9.5, rIn = 5, rOut = 7.3, mid = (rIn + rOut) / 2;
    const deg = Math.PI / 180;
    // Bögen: [Start, Ende] in Grad, 0° = rechts, im Uhrzeigersinn (y zeigt nach unten)
    const arcs = [[235, 350], [55, 170]];
    const inArc = a => arcs.some(([a0, a1]) => (a >= a0 && a <= a1) || (a + 360 >= a0 && a + 360 <= a1));
    // Pfeilspitze am Ende jedes Bogens: Dreieck, das tangential im Uhrzeigersinn zeigt
    const heads = arcs.map(([, a1]) => {
      const e = a1 * deg, tip = (a1 + 30) * deg;
      return [[cx + Math.cos(e) * (rIn - 1.6), cy + Math.sin(e) * (rIn - 1.6)],
              [cx + Math.cos(e) * (rOut + 1.6), cy + Math.sin(e) * (rOut + 1.6)],
              [cx + Math.cos(tip) * mid, cy + Math.sin(tip) * mid]];
    });
    const inTri = (x, y, [a, b, t]) => {
      const sgn = (p, q, r) => (p[0] - r[0]) * (q[1] - r[1]) - (q[0] - r[0]) * (p[1] - r[1]);
      const d1 = sgn([x, y], a, b), d2 = sgn([x, y], b, t), d3 = sgn([x, y], t, a);
      return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
    };
    s.part(() => {
      for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) {
        const px = x + 0.5, py = y + 0.5, d = Math.hypot(px - cx, py - cy);
        let a = Math.atan2(py - cy, px - cx) / deg; if (a < 0) a += 360;
        if ((d >= rIn && d <= rOut && inArc(a)) || heads.some(h => inTri(px, py, h))) {
          s.set(x, y, d < mid - 0.6 ? lighten(c, 0.35) : c);
        }
      }
    });
  },
  brush(s) {
    s.part(() => { s.limb(3, 18, 11, 9, 1.4, 1.4, '#8a5a2b'); s.limb(11, 9, 16, 3, 2.4, 2, '#ff4d9a'); });
    s.rect(11, 9, 2, 2, '#b4bcc7');
  },
  target(s) {
    s.part(() => {
      s.disc(10, 10, 7, '#d83a3a');
      s.disc(10, 10, 5, '#f2f2f2');
      s.disc(10, 10, 3, '#d83a3a');
      s.disc(10, 10, 1.2, '#f2f2f2');
    });
  },
  mic(s) {
    s.part(() => { s.disc(10, 6, 4, '#9aa1ab'); s.rect(9, 10, 2, 7, '#202329'); s.rect(6, 17, 8, 2, '#202329'); });
    s.set(9, 5, '#cfd3d8'); s.set(11, 7, '#cfd3d8');
  },
  owl(s) {
    s.part(() => { s.disc(10, 11, 7, '#8a5a2b'); s.rect(4, 3, 2, 3, '#8a5a2b'); s.rect(14, 3, 2, 3, '#8a5a2b'); });
    s.disc(7, 9, 2.5, '#f2f2f2'); s.disc(13, 9, 2.5, '#f2f2f2');
    s.set(7, 9, '#111111'); s.set(13, 9, '#111111'); s.set(10, 12, '#ffb347');
  },
  sun(s) {
    s.part(() => s.disc(10, 13, 5, '#ffd34d'));
    for (const [x, y] of [[10, 3], [3, 8], [17, 8], [5, 4], [15, 4]]) s.limb(10, 13, x, y, 0.6, 0.6, '#ffd34d');
    s.part(() => s.rect(1, 15, 18, 4, '#2f8fd8'));
  },
  hourglass(s) { // Sanduhr: zwei Glaskolben, die sich in der Mitte treffen, Sand rieselt durch
    drawPixelGrid(s, HOURGLASS_GRID, { w: '#a0703a', W: '#7a5226', g: '#9fd3f0', i: '#e3f4fb', s: '#ffd34d', S: '#e0a800' });
  },
  dna(s) {
    s.part(() => {
      for (let y = 1; y <= 18; y++) {
        const dx = Math.round(4 * Math.sin(y * 0.55));
        if (y % 2 === 0) s.rect(Math.min(10 - dx, 10 + dx), y, Math.abs(2 * dx) + 1, 1, '#9aa1ab');
        s.set(10 + dx, y, '#4aa3df');
        s.set(10 - dx, y, '#ff4d6d');
      }
    });
  },
  lock(s) {
    s.part(() => {
      s.rect(5, 9, 10, 9, '#6b737e');
      s.rect(6, 4, 2, 6, '#6b737e'); s.rect(12, 4, 2, 6, '#6b737e'); s.rect(6, 3, 8, 2, '#6b737e');
    });
    s.rect(9, 12, 2, 3, '#202329');
  },
  // --- Symbole für die Knöpfe in der Kopfzeile ---
  globe(s) {
    s.part(() => s.disc(10, 10, 7.5, '#3d8fd6'));
    s.recolor(4, 5, 5, 4, '#4cd18a'); s.recolor(11, 9, 5, 5, '#4cd18a'); s.recolor(7, 14, 3, 2, '#4cd18a');
    s.line(10, 3, 10, 17, '#a8d4f5'); s.line(3, 10, 17, 10, '#a8d4f5');
  },
  speaker(s, c = '#cfd3d8') {
    s.part(() => {
      s.rect(3, 7, 4, 6, c);
      for (let j = 0; j < 4; j++) s.rect(7 + j, 6 - j, 1, 8 + 2 * j, c);
    });
    if (c === '#cfd3d8') { // Schallwellen – fehlen beim stummen Lautsprecher
      s.line(13, 7, 13, 12, '#ffd34d'); s.line(15, 5, 15, 14, '#ffd34d'); s.line(17, 4, 17, 15, '#ffd34d');
    }
  },
  mute(s) {
    ICON_DRAW.speaker(s, '#9aa1ab');
    for (let i = 0; i < 5; i++) { s.set(13 + i, 7 + i, '#ff4d4d'); s.set(17 - i, 7 + i, '#ff4d4d'); }
  },
  disk(s) {
    s.part(() => {
      s.rect(3, 3, 14, 14, '#3d6fd6');
      s.rect(6, 3, 8, 5, '#cfd3d8');
      s.rect(5, 11, 10, 6, '#f2f2f2');
    });
    s.rect(11, 4, 2, 3, '#3d6fd6');
    s.line(6, 13, 13, 13, '#9aa1ab'); s.line(6, 15, 13, 15, '#9aa1ab');
  },
  sunny(s) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      s.part(() => s.limb(10 + Math.cos(a) * 6, 10 + Math.sin(a) * 6, 10 + Math.cos(a) * 8.6, 10 + Math.sin(a) * 8.6, 0.9, 0.6, '#ffb000'));
    }
    s.part(() => s.disc(10, 10, 4.6, '#ffd34d'));
    s.set(8, 8, '#fff1a0'); s.set(9, 8, '#fff1a0'); s.set(8, 9, '#fff1a0');
  },
  bell(s) { // Glocke für den Meldungsverlauf
    s.part(() => {
      s.disc(10, 8, 5, '#ffd34d');
      s.rect(5, 8, 10, 6, '#ffd34d');
      s.rect(3, 14, 14, 2, '#ffd34d');
      s.rect(9, 2, 2, 2, '#c9a227');
    });
    s.part(() => s.disc(10, 17, 1.6, '#c9a227'));
    s.rect(7, 6, 1, 6, '#fff1a0');
  },
  info(s) { // kleines „i“ im Kreis
    s.part(() => s.disc(10, 10, 7, '#4aa3df'));
    s.rect(9, 5, 2, 2, '#ffffff');
    s.rect(9, 8, 2, 7, '#ffffff');
    s.rect(8, 14, 4, 1, '#ffffff');
  },
  question(s) {
    s.part(() => {
      s.rect(6, 3, 8, 2, '#9aa1ab'); s.rect(12, 5, 2, 4, '#9aa1ab');
      s.rect(9, 9, 4, 2, '#9aa1ab'); s.rect(9, 11, 2, 3, '#9aa1ab');
      s.rect(9, 16, 2, 2, '#9aa1ab'); s.rect(6, 5, 2, 2, '#9aa1ab');
    });
  },
};

const ICON_CACHE = {};

function iconKey(px) {
  return Array.isArray(px) ? px.join('|') : `${px.building}|${px.tier}|${px.synergy}`;
}

function iconURL(px) {
  const key = iconKey(px);
  if (ICON_CACHE[key]) return ICON_CACHE[key];
  const c = document.createElement('canvas');
  c.width = ICON_SIZE;
  c.height = ICON_SIZE;
  const ctx = c.getContext('2d');
  if (Array.isArray(px)) {
    const s = new PixelSprite(ICON_SIZE, ICON_SIZE);
    const [motif, color] = px;
    (ICON_DRAW[motif] || ICON_DRAW.question)(s, color);
    s.paint(ctx);
  } else {
    // Gebäude-Sprite, bei Upgrades mit farbigem Rahmen (Stufe) bzw. grün (Synergie)
    const frame = px.synergy ? '#4cd18a' : px.tier != null ? TIER_COLORS[px.tier] : null;
    if (frame) {
      ctx.fillStyle = frame;
      ctx.fillRect(1, 0, 18, 20);
      ctx.fillRect(0, 1, 20, 18);
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(2, 1, 16, 18);
      ctx.fillRect(1, 2, 18, 16);
    }
    ctx.drawImage(buildingSprite(px.building, 0), 3, 1);
    if (px.synergy) {
      ctx.fillStyle = '#4cd18a';
      ctx.fillRect(14, 15, 5, 1);
      ctx.fillRect(16, 13, 1, 5);
    }
  }
  return (ICON_CACHE[key] = c.toDataURL());
}

function iconHTML(px, cls = '') {
  return `<img class="px-icon ${cls}" src="${iconURL(px)}" alt="">`;
}
