// Pixel-Gym im Hintergrund: statische Kulisse + kleine Endlos-Animationen
// (Leute laufen hinten vorbei, einer joggt am Laufband, einer macht Curls …).
// 80 Pixel hoch, die Breite passt sich der Bühne an. Der Athlet (80×80) steht immer in der Mitte.
//
// Das Gym wächst mit der Runde: Am Anfang stehen nur ein paar Kettlebells herum, jede gekaufte
// Gebäudeart bringt ein Gerät (EQUIPMENT) oder ein Ausstellungsstück auf einem Sockel (DECOR) mit,
// und je weiter ausgebaut, desto mehr Leute trainieren. Was nicht neben den Athleten passt, fehlt
// auf schmalen Bildschirmen – je breiter die Bühne, desto mehr sieht man.

const BG_H = 80;
const BG_MIN_W = 120;
const BG_FRAME_MS = 125; // 8 Bilder pro Sekunde – typischer Pixel-Loop-Look

const GYM = {
  ceiling: '#16181d', wall: '#2a2f3a', wallGlow: '#313746', brick: '#242833',
  trim: '#3a4150', floor: '#1d2027', floorLine: '#24272f', mat: '#21242b',
  mirrorFrame: '#3a4150', mirror: '#2f4254', mirrorShine: '#3f5970',
  lamp: '#fff1c1', lampOff: '#4a4a40',
  sign: '#ff7a1a', signText: '#2a1607',
  poster: '#d9d2c0', posterInk: '#6b6458',
  metal: '#454b55', metalDark: '#30353d', belt: '#15171b', beltStripe: '#2a2e36', screen: '#4cd18a',
};

// Wie voll ist das Gym? 0 = leer, 1 = Stoßzeit um 18 Uhr
const CROWD_BY_HOUR = [
  0.03, 0.02, 0.01, 0.01, 0.02, 0.08, // 0–5 Uhr
  0.25, 0.40, 0.35, 0.35, 0.35, 0.40, // 6–11 Uhr
  0.45, 0.40, 0.35, 0.45, 0.65, 0.85, // 12–17 Uhr
  1.00, 0.90, 0.70, 0.50, 0.30, 0.12, // 18–23 Uhr
];
const SENIOR_HOURS = [8, 13]; // vormittags bis mittags trainieren eher Ältere

// Echte Uhrzeit (zum Testen: window.GYM_TEST_HOUR = 18)
function gymTime() {
  const now = new Date();
  const h = window.GYM_TEST_HOUR != null ? window.GYM_TEST_HOUR : now.getHours();
  return { h, m: now.getMinutes(), s: now.getSeconds() };
}

const PEOPLE = {
  walkerA: { skin: '#c99470', hair: '#2a1c12', shirt: '#4a6fa5', shorts: '#2b2f36' },
  walkerB: { skin: '#e0b08a', hair: '#d8b04a', shirt: '#a54a6f', shorts: '#3a3f49' },
  walkerC: { skin: '#a8744c', hair: '#111111', shirt: '#e0603a', shorts: '#2b2f36' },
  walkerD: { skin: '#f2b98a', hair: '#8a3b1f', shirt: '#3fa56f', shorts: '#30353d' },
  walkerE: { skin: '#c99470', hair: '#3b2416', shirt: '#7a5cff', shorts: '#2b2f36' },
  runner:  { skin: '#b07a52', hair: '#111111', shirt: '#3fa56f', shorts: '#2b2f36' },
  runner2: { skin: '#f2b98a', hair: '#8a3b1f', shirt: '#7a5cff', shorts: '#30353d' },
  curler:  { skin: '#e8b88f', hair: '#6b3a1f', shirt: '#c9a227', shorts: '#30353d' },
  boxer:   { skin: '#c99470', hair: '#111111', shirt: '#30353d', shorts: '#d83a3a' },
  swinger: { skin: '#e0b08a', hair: '#3b2416', shirt: '#4aa3df', shorts: '#2b2f36' },
};

// Ältere Version einer Person: graue Haare, gedeckte Farben
const SENIOR_HAIR = ['#d9d9d9', '#bfbfbf', '#eeeeee'];
const SENIOR_SHIRTS = ['#8fa3b8', '#b8a28f', '#9fb89a', '#b89ab0'];
function asSenior(c, i) {
  return { ...c, senior: true, hair: SENIOR_HAIR[i % SENIOR_HAIR.length], shirt: SENIOR_SHIRTS[i % SENIOR_SHIRTS.length] };
}

// Leute, die hinten vorbeilaufen. crowd: ab welcher Auslastung sie da sind
const WALKERS = [
  { who: 'walkerA', crowd: 0.10, speed: 1.0,  y: 54, offset: 0,    dir: 1 },
  { who: 'walkerB', crowd: 0.35, speed: 0.75, y: 52, offset: 0.5,  dir: -1 },
  { who: 'walkerC', crowd: 0.60, speed: 0.6,  y: 53, offset: 0.33, dir: 1 },
  { who: 'walkerD', crowd: 0.80, speed: 0.9,  y: 51, offset: 0.7,  dir: -1 },
  { who: 'walkerE', crowd: 0.92, speed: 0.7,  y: 55, offset: 0.15, dir: 1 },
];

const GLYPHS = {
  G: ['###', '#..', '#.#', '#.#', '###'],
  Y: ['#.#', '#.#', '.#.', '.#.', '.#.'],
  M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'],
};

function drawPixelText(s, text, x, y, color) {
  for (const ch of text) {
    const g = GLYPHS[ch];
    g.forEach((row, j) => [...row].forEach((p, i) => { if (p === '#') s.set(x + i, y + j, color); }));
    x += g[0].length + 1;
  }
}

function spriteToCanvas(s) {
  const c = document.createElement('canvas');
  c.width = s.w;
  c.height = s.h;
  s.paint(c.getContext('2d'));
  return c;
}

// Wo was steht – abhängig von der Breite
function gymLayout(W) {
  const cx = W / 2;
  const zone = cx - 40; // freier Platz links bzw. rechts neben dem Athleten
  const lampCount = Math.max(3, Math.round(W / 44));
  const wide = zone >= 48;  // Boxsack, Wasserspender, zweites Poster
  return {
    W, cx, zone, wide,
    xwide: zone >= 85,      // zweites Laufband, Kettlebell-Swinger
    lamps: Array.from({ length: lampCount }, (_, i) => Math.round((i + 0.5) * W / lampCount) - 4),
    // Uhr: bei Platz zwischen Spiegel und Poster, sonst unter dem GYM-Schild
    clock: wide ? { x: Math.round((cx + 32 + W - 20) / 2), y: 20, r: 6 } : { x: 13, y: 30, r: 5 },
  };
}

// --- Statische Ebenen -----------------------------------------------------

function hexColor(c) {
  return '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
}

// Farbverlauf in groben Stufen (Pixel-Look statt weichem Verlauf)
function bandColor(from, to, t, steps = 5) {
  const a = hexToRgba(from), b = hexToRgba(to);
  const k = Math.round(t * steps) / steps;
  return hexColor([0, 1, 2].map(i => a[i] + (b[i] - a[i]) * k));
}

// Text in groß (jedes Pixel der Schrift wird zu einem scale×scale-Block)
function drawBigText(s, text, x, y, color, scale) {
  for (const ch of text) {
    const g = GLYPHS[ch];
    g.forEach((row, j) => [...row].forEach((p, i) => {
      if (p === '#') s.rect(x + i * scale, y + j * scale, scale, scale, color);
    }));
    x += (g[0].length + 1) * scale;
  }
}

function drawPalm(s, x, groundY, night) {
  const trunk = night ? '#4a3420' : '#8a5a2b';
  const leaf = night ? '#1d5a2e' : '#2f9e4a';
  s.part(() => {
    s.limb(x, groundY, x + 2, groundY - 14, 1.8, 1.5, trunk);
    s.limb(x + 2, groundY - 14, x + 5, groundY - 27, 1.5, 1.2, trunk);
  });
  const top = [x + 5, groundY - 28];
  s.part(() => {
    for (const [dx, dy] of [[-10, 4], [-7, -3], [0, -6], [8, -3], [11, 4]]) {
      s.limb(top[0], top[1], top[0] + dx, top[1] + dy, 1.3, 0.6, leaf);
    }
    s.disc(top[0] - 1, top[1] + 2, 1.2, '#5a3a1a');
    s.disc(top[0] + 1, top[1] + 2, 1.2, '#5a3a1a');
  });
}

// Hinten: Wand, Spiegel, Schilder, Boden – die Leute laufen davor vorbei. Je Hintergrund-Thema anders.
const THEME_BACKS = {
  classic: backClassic,

  // Kellergym: Beton, Rohre, nackte Glühbirnen und Graffiti
  basement(s, L) {
    const { W, cx } = L;
    s.rect(0, 0, W, 6, '#141414');
    s.rect(0, 2, W, 2, '#6b4a2b');
    for (let x = 10; x < W; x += 37) s.rect(x, 1, 2, 4, '#4a3018');
    s.rect(0, 6, W, 42, '#3b3b3e');
    for (let i = 0; i < W / 5; i++) s.rect((i * 37) % W, 10 + (i * 13) % 34, 3, 2, '#343437');
    for (let x0 = 15; x0 < W; x0 += 41) {
      s.line(x0, 8, x0 + 4, 20, '#2b2b2e');
      s.line(x0 + 4, 20, x0 + 2, 28, '#2b2b2e');
    }
    for (const lx of L.lamps) {
      const bx = lx + 4;
      for (let j = 0; j < 12; j++) s.rect(bx - (2 + j / 2), 13 + j, 4 + j, 1, '#454549');
      s.line(bx, 4, bx, 9, '#111111');
    }
    s.part(() => { for (const lx of L.lamps) s.disc(lx + 4, 11, 1.6, '#fff1c1'); });
    s.rect(0, 48, W, 3, '#2a2a2c');
    s.rect(0, 51, W, 29, '#262628');
    for (const y of [57, 66, 74]) s.rect(0, y, W, 1, '#2f2f32');
    s.line(cx + 20, 51, cx + 30, 62, '#1e1e20');
    s.rect(cx - 38, 58, 76, 22, '#1f1f21');
    // Graffiti an der Wand
    s.part(() => {
      for (const [dx, dy, c] of [[-24, 18, '#ff4d9a'], [22, 30, '#4aa3df'], [-28, 34, '#ffd34d']]) s.disc(cx + dx, dy, 2.5, c);
      drawBigText(s, 'GYM', cx - 19, 15, '#a6f04a', 3);
    });
    s.part(() => {
      s.rect(4, 8, 19, 9, '#c0392b');
      drawPixelText(s, 'GYM', 7, 10, '#ffffff');
    });
    // Kreidetafel mit Strichliste
    // Alter Traktorreifen an der Wand und eine Kette von der Decke
    s.part(() => { s.disc(cx + 50, 44, 6, '#1a1a1c'); s.disc(cx + 50, 44, 3, null); });
    for (let y = 5; y < 30; y += 2) s.rect(cx - 52, y, 1, 1, '#6b737e');
    s.part(() => s.disc(cx - 52, 32, 2.5, '#454b55'));
    s.part(() => {
      s.rect(W - 22, 9, 16, 14, '#1f3a2a');
      for (let i = 0; i < 4; i++) s.rect(W - 19 + i * 2, 12, 1, 5, '#e6e6e6');
      s.line(W - 20, 16, W - 12, 12, '#e6e6e6');
      s.rect(W - 19, 19, 8, 1, '#e6e6e6');
    });
  },

  // Muscle Beach: Himmel, Meer, Sand und Palmen – nachts mit Mond und Sternen
  beach(s, L, night) {
    const { W, cx } = L;
    for (let y = 0; y < 36; y++) {
      s.rect(0, y, W, 1, bandColor(night ? '#0b1026' : '#5fb3e8', night ? '#1c2a55' : '#b5e3f7', y / 35));
    }
    if (night) {
      for (let i = 0; i < W / 3; i++) s.set((i * 53) % W, (i * 17) % 32, '#ffffff');
      s.part(() => { s.disc(W - 30, 12, 5, '#f2f2d8'); s.set(W - 32, 11, '#d9d9b8'); s.set(W - 28, 14, '#d9d9b8'); });
    } else {
      s.part(() => s.disc(W - 30, 12, 6, '#ffd34d'));
      s.part(() => { s.rect(26, 8, 14, 3, '#ffffff'); s.rect(29, 6, 7, 2, '#ffffff'); });
      s.part(() => { s.rect(cx + 18, 5, 18, 3, '#ffffff'); s.rect(cx + 22, 3, 8, 2, '#ffffff'); });
    }
    s.rect(0, 36, W, 10, night ? '#14305a' : '#2f8fd8');
    for (let x = 0; x < W; x += 9) s.rect(x, 39 + (x % 3), 4, 1, night ? '#1f4a80' : '#7cc6f0');
    const sand = night ? '#8a7a52' : '#e8cf8f';
    s.rect(0, 46, W, 34, sand);
    for (let i = 0; i < W; i++) s.set((i * 29) % W, 48 + (i * 7) % 30, night ? '#7a6c48' : '#d9bf7f');
    s.rect(cx - 38, 58, 76, 22, night ? '#7a6c48' : '#dcc180');
    drawPalm(s, 30, 47, night);
    drawPalm(s, W - 38, 47, night);
    s.part(() => {
      s.rect(8, 16, 2, 30, '#8a5a2b');
      s.rect(17, 16, 2, 30, '#8a5a2b');
      s.rect(4, 8, 19, 9, '#a0703a');
      drawPixelText(s, 'GYM', 7, 10, '#3a2410');
    });
    const c = L.clock;
    s.part(() => s.rect(c.x - 1, c.y + c.r, 2, 46 - c.y - c.r, '#8a5a2b')); // Uhr auf einem Pfahl
    // Surfbrett im Sand und ein Handtuch
    s.part(() => { s.limb(cx + 52, 49, cx + 56, 26, 2.6, 2, night ? '#8a4a20' : '#ff7a1a'); });
    s.line(cx + 53, 46, cx + 56, 29, night ? '#2a4a80' : '#2f6fed');
    s.part(() => { for (let i = 0; i < 4; i++) s.rect(cx - 70 + i * 4, 50, 4, 3, i % 2 ? '#ffffff' : (night ? '#7a2a3a' : '#e84a6a')); });
  },

  // Profi-Arena: Tribüne voller Zuschauer, Scheinwerfer, Anzeigetafel und Holzboden
  arena(s, L) {
    const { W, cx } = L;
    const crowd = ['#d83a3a', '#2f6fed', '#ffd34d', '#4cd18a', '#e6e6e6', '#c77dff', '#ff7a1a'];
    s.rect(0, 0, W, 51, '#141a2e');
    for (let r = 0; r < 6; r++) {
      const y = 9 + r * 5;
      s.rect(0, y, W, 4, '#1d2540');
      for (let x = r % 2; x < W; x += 3) s.set(x, y + 1, crowd[(x * 7 + r * 13) % crowd.length]);
    }
    s.rect(0, 40, W, 2, '#3a4150');
    for (let x = 0; x < W; x += 20) s.rect(x, 43, 19, 6, ['#c0392b', '#1f4fb8', '#2f9e4a'][(x / 20) % 3]);
    for (const lx of L.lamps) {
      for (let j = 0; j < 36; j++) s.rect(lx + 4 - (1 + j / 3), 4 + j, 2 + (2 * j) / 3, 1, '#ffffff14'); // Scheinwerfer-Kegel
    }
    s.part(() => { for (const lx of L.lamps) s.rect(lx + 2, 1, 4, 3, '#fff1c1'); });
    s.part(() => {
      s.rect(cx - 20, 1, 40, 9, '#111111');
      drawPixelText(s, 'GYM', cx - 6, 3, '#ff7a1a');
    });
    for (const bx of [6, W - 14]) {
      s.part(() => { s.rect(bx, 10, 8, 18, '#c0392b'); s.rect(bx + 3, 15, 2, 2, '#ffd34d'); s.rect(bx + 2, 20, 4, 1, '#ffd34d'); });
    }
    s.rect(0, 51, W, 29, '#a8743f');
    for (let y = 54; y < 80; y += 4) {
      s.rect(0, y, W, 1, '#8f5f30');
      for (let x = (y % 8) * 3; x < W; x += 24) s.rect(x, y - 3, 1, 3, '#8f5f30');
    }
    s.rect(cx - 38, 58, 76, 22, '#3a3f49');
    s.rect(cx - 38, 58, 76, 1, '#ffd34d');
    // Siegerpodest 2 – 1 – 3 hinter der Bühne
    s.part(() => {
      s.rect(cx + 42, 44, 8, 7, '#c0c0c0');
      s.rect(cx + 50, 40, 8, 11, '#ffd34d');
      s.rect(cx + 58, 46, 8, 5, '#cd7f32');
    });
    s.set(cx + 45, 47, '#30353d'); s.set(cx + 53, 43, '#30353d'); s.set(cx + 61, 48, '#30353d');
  },

  // Raumstation: Metallwände, Fenster mit Erde und Sternen, Gitterboden
  station(s, L) {
    const { W, cx } = L;
    s.rect(0, 0, W, 5, '#1b2028');
    for (let x = 4; x < W; x += 30) s.rect(x, 3, 18, 1, '#7fe8ff');
    s.rect(0, 5, W, 41, '#2b3340');
    for (let x = 0; x < W; x += 16) s.rect(x, 5, 1, 41, '#232a35');
    s.rect(0, 26, W, 1, '#232a35');
    for (let x = 3; x < W; x += 16) for (const y of [8, 23, 29, 43]) s.set(x, y, '#4a5566');
    for (let x = 0; x < W; x += 4) s.rect(x, 46, 2, 3, (x / 4) % 2 ? '#ffd34d' : '#1b2028'); // Warnstreifen
    s.rect(0, 49, W, 2, '#3a4452');
    s.rect(0, 51, W, 29, '#232a33');
    for (let y = 53; y < 80; y += 3) s.rect(0, y, W, 1, '#2b3440');
    for (let x = 1; x < W; x += 3) s.rect(x, 51, 1, 29, '#262e38');
    s.rect(cx - 38, 58, 76, 22, '#1d232b');
    // Fenster ins All mit der Erde
    const wx = cx - 32, wy = 11, ww = 64, wh = 28;
    s.part(() => {
      s.rect(wx - 2, wy - 2, ww + 4, wh + 4, '#4a5566');
      s.rect(wx, wy, ww, wh, '#05070f');
      for (let i = 0; i < 30; i++) s.set(wx + (i * 23) % ww, wy + (i * 11) % wh, '#ffffff');
      for (let y = wy; y < wy + wh; y++) {
        for (let x = wx; x < wx + ww; x++) {
          const d = Math.hypot(x - (cx + 16), y - (wy + wh + 8));
          if (d <= 22) s.set(x, y, d > 20 ? '#7fd3ff' : ((x * 3 + y * 5) % 7 < 2 ? '#3fa56f' : '#2f6fed'));
        }
      }
    });
    s.part(() => {
      s.rect(4, 8, 19, 9, '#1f6f8b');
      drawPixelText(s, 'GYM', 7, 10, '#7fe8ff');
    });
    // Sauerstoff-Flaschen an der Wand
    for (const ox of [cx + 44, cx + 50]) s.part(() => { s.rect(ox, 30, 4, 16, '#d9dde3'); s.rect(ox + 1, 28, 2, 2, '#9aa1ab'); s.rect(ox, 36, 4, 2, '#d83a3a'); });
  },
};

// Themen, deren Bild von der Tageszeit abhängt (wird dann bei Tag/Nacht-Wechsel neu gebaut)
const DAY_NIGHT_THEMES = ['beach'];

function buildGymBack(L, theme = 'classic', night = false) {
  const s = new PixelSprite(L.W, BG_H);
  (THEME_BACKS[theme] || THEME_BACKS.classic)(s, L, night);
  // Ziffernblatt der Wanduhr (Zeiger kommen in drawGymFrame dazu)
  const c = L.clock;
  s.part(() => {
    // Radien knapp unter ganzen Zahlen → runder Kreis ohne einzelne Pixel, die oben/unten/seitlich herausstehen
    s.disc(c.x, c.y, c.r - 0.4, '#9aa1ab');  // Metallrand
    s.disc(c.x, c.y, c.r - 1.4, '#eeeeee');  // Ziffernblatt
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) s.set(c.x + dx * (c.r - 2), c.y + dy * (c.r - 2), '#c3c8cf'); // 12 / 3 / 6 / 9
  });
  return spriteToCanvas(s);
}

// Das klassische Studio: Ziegelwand, Spiegel, Lampen
function backClassic(s, L) {
  const { W, cx } = L;
  s.rect(0, 0, W, 4, GYM.ceiling);
  s.rect(0, 4, W, 46, GYM.wall);
  for (const lx of L.lamps) {
    for (let j = 0; j < 14; j++) s.rect(lx + 4 - (4 + j / 2), 4 + j, 8 + j, 1, GYM.wallGlow); // Lichtkegel
  }
  for (let y = 9, row = 0; y < 48; y += 5, row++) {
    s.rect(0, y, W, 1, GYM.brick);
    for (let x = row % 2 ? 6 : 0; x < W; x += 12) s.rect(x, y - 4, 1, 4, GYM.brick);
  }
  s.rect(0, 48, W, 3, GYM.trim);
  s.rect(0, 51, W, 29, GYM.floor);
  for (const y of [56, 63, 72]) s.rect(0, y, W, 1, GYM.floorLine);
  s.rect(cx - 38, 58, 76, 22, GYM.mat);

  s.part(() => { for (const lx of L.lamps) s.rect(lx, 2, 8, 2, GYM.lamp); });
  s.part(() => {
    s.rect(cx - 32, 12, 64, 30, GYM.mirrorFrame);
    s.rect(cx - 30, 14, 60, 26, GYM.mirror);
    for (const x0 of [cx - 26, cx - 23, cx + 14, cx + 16]) s.line(x0, 39, x0 + 12, 14, GYM.mirrorShine);
  });
  s.part(() => {
    s.rect(4, 8, 19, 9, GYM.sign);
    drawPixelText(s, 'GYM', 7, 10, GYM.signText);
  });
  const px = W - 20;
  s.part(() => {
    s.rect(px, 9, 14, 17, GYM.poster);
    s.rect(px + 3, 15, 8, 1, GYM.posterInk);
    s.rect(px + 2, 13, 2, 5, '#c0392b');
    s.rect(px + 10, 13, 2, 5, '#c0392b');
    s.rect(px + 3, 20, 8, 1, GYM.posterInk);
    s.rect(px + 4, 22, 6, 1, GYM.posterInk);
  });
  // An die Wand gelehnte Hantelscheiben
  s.part(() => s.discShaded(cx - 35, 45, 4, '#7a2020', '#5a1717'));
  s.part(() => s.discShaded(cx - 31, 46, 3.5, '#20407a', '#17305a'));

  if (L.wide) {
    // Zweites Poster zwischen Schild und Spiegel
    const p2 = Math.round((22 + cx - 32) / 2) - 6;
    s.part(() => {
      s.rect(p2, 10, 12, 15, '#c0392b');
      s.rect(p2 + 2, 14, 8, 1, '#ffffff');
      s.rect(p2 + 2, 13, 1, 3, '#ffffff');
      s.rect(p2 + 9, 13, 1, 3, '#ffffff');
      s.rect(p2 + 2, 19, 8, 1, '#f5b7b1');
      s.rect(p2 + 3, 21, 6, 1, '#f5b7b1');
    });
  }
}

function drawTreadmill(s, ox) {
  s.part(() => {
    s.rect(ox + 2, 56, 22, 3, GYM.metal);   // Deck
    s.rect(ox + 3, 55, 20, 1, GYM.belt);    // Band
    s.rect(ox + 19, 42, 2, 14, GYM.metal);  // Stange
    s.rect(ox + 15, 40, 8, 3, GYM.metal);   // Konsole
    s.rect(ox + 10, 46, 10, 1, GYM.metal);  // Griff
    s.rect(ox + 3, 59, 2, 2, GYM.metalDark);
    s.rect(ox + 20, 59, 2, 2, GYM.metalDark);
  });
  s.set(ox + 17, 41, GYM.screen);
  s.set(ox + 18, 41, GYM.screen);
}

// Hantelbank mit Ablage und Langhantel (Seitenansicht)
function drawBenchStation(s, x) {
  s.part(() => {
    s.rect(x + 1, 44, 2, 17, GYM.metal);           // Ablage-Ständer
    s.rect(x + 3, 46, 2, 1, GYM.metal);
    s.rect(x + 3, 55, 15, 2, '#8a2b2b');           // Polster
    s.rect(x + 5, 57, 2, 4, GYM.metal);
    s.rect(x + 15, 57, 2, 4, GYM.metal);
  });
  s.part(() => { s.disc(x + 4, 45, 3.2, '#202329'); s.disc(x + 4, 45, 1, '#9aa1ab'); }); // Stange mit Scheibe
}

// Squat Rack von vorne mit eingehängter Langhantel
function drawSquatRack(s, x) {
  s.part(() => {
    s.rect(x + 2, 34, 2, 27, GYM.metal);
    s.rect(x + 14, 34, 2, 27, GYM.metal);
    s.rect(x + 2, 34, 14, 2, GYM.metal);
    s.rect(x + 1, 60, 17, 1, GYM.metal);
  });
  s.part(() => {
    s.rect(x - 1, 43, 20, 1, '#b4bcc7');                                   // Stange
    s.rect(x - 2, 39, 2, 9, '#2f6fed'); s.rect(x + 18, 39, 2, 9, '#2f6fed'); // Scheiben
  });
}

// Beinpresse (schräg, mit Scheibe auf dem Schlitten)
function drawLegPressMachine(s, x) {
  s.part(() => {
    s.rect(x, 59, 20, 2, GYM.metal);
    s.limb(x + 6, 59, x + 18, 41, 1, 1, GYM.metalDark);
    s.limb(x + 2, 58, x + 1, 49, 1.4, 1.4, '#8a2b2b'); // Rückenlehne
    s.rect(x + 2, 55, 6, 2, '#8a2b2b');               // Sitz
  });
  s.part(() => { s.disc(x + 15, 45, 3, '#d83a3a'); s.disc(x + 15, 45, 1, '#9aa1ab'); });
}

// Hantelregal mit bunten Kurzhanteln
function drawDumbbellRack(s, rx) {
  s.part(() => {
    s.rect(rx, 44, 2, 17, GYM.metal);
    s.rect(rx + 21, 44, 2, 17, GYM.metal);
    s.rect(rx, 50, 23, 1, GYM.metal);
    s.rect(rx, 57, 23, 1, GYM.metal);
  });
  const colors = ['#d83a3a', '#2f6fed', '#f1c40f', '#2ecc71'];
  for (const shelf of [50, 57]) {
    for (let i = 0; i < 4; i++) {
      const x = rx + 3 + i * 5, y = shelf - 1;
      s.part(() => {
        s.rect(x, y - 2, 1, 3, colors[i]);
        s.rect(x + 3, y - 2, 1, 3, colors[i]);
        s.rect(x + 1, y - 1, 2, 1, '#b4bcc7');
      });
    }
  }
}

// Boxsack an einem Gestell (hängt so tief, dass der Boxer daneben ihn mit den Handschuhen trifft)
function drawBoxingBag(s, x) {
  s.part(() => {
    s.rect(x + 3, 30, 2, 31, GYM.metal);
    s.rect(x + 3, 30, 9, 2, GYM.metal);
    s.rect(x, 60, 8, 2, GYM.metal);
  });
  s.line(x + 10, 32, x + 10, 39, GYM.metalDark);
  s.part(() => {
    s.rect(x + 7, 41, 7, 15, '#8a2b2b');
    s.rect(x + 8, 40, 5, 1, '#222222');
    s.rect(x + 7, 45, 7, 1, '#d9d2c0');
    s.rect(x + 7, 52, 7, 1, '#d9d2c0');
  });
}

// Shake-Theke mit Wasserspender und zwei Shakern
function drawShakeBar(s, x) {
  s.part(() => {
    s.rect(x, 52, 9, 9, '#8a5a2b');
    s.rect(x, 52, 9, 1, '#b07a3f');
  });
  s.part(() => { s.rect(x + 1, 47, 3, 5, '#4aa3df'); s.rect(x + 5, 48, 3, 4, '#e0603a'); });
  s.part(() => {
    s.rect(x + 10, 49, 6, 12, '#d9dde3');
    s.rect(x + 11, 42, 4, 7, '#4aa3df');
    s.rect(x + 10, 49, 6, 1, '#9aa1ab');
  });
  s.set(x + 12, 53, '#d83a3a');
}

// Ergometer (Fahrrad) von der Seite
function drawBike(s, x) {
  s.part(() => {
    s.disc(x + 9, 57, 3, GYM.metalDark);
    s.rect(x + 1, 59, 11, 2, GYM.metal);
    s.limb(x + 3, 59, x + 4, 50, 0.8, 0.8, GYM.metal);   // Sattelstütze
    s.rect(x + 2, 49, 5, 1, '#202329');                  // Sattel
    s.limb(x + 9, 57, x + 10, 47, 0.8, 0.8, GYM.metal);  // Lenker
    s.rect(x + 9, 46, 3, 1, '#202329');
  });
  s.set(x + 10, 49, GYM.screen);
}

// Ringlicht mit Handy auf einem Stativ – hier wird für Social Media gefilmt
function drawRingLight(s, x) {
  s.part(() => {
    s.rect(x + 4, 47, 1, 13, GYM.metalDark);
    s.limb(x + 4, 59, x + 1, 61, 0.6, 0.6, GYM.metalDark);
    s.limb(x + 4, 59, x + 8, 61, 0.6, 0.6, GYM.metalDark);
  });
  s.part(() => { s.disc(x + 4, 42, 4.5, '#fff6d8'); s.disc(x + 4, 42, 2.8, null); }, '#5a5a50');
  s.part(() => s.rect(x + 3, 41, 3, 4, '#202329'));
}

// Welches Gebäude welches Gerät mitbringt. side 'L': x = Abstand vom linken Rand,
// side 'R': x = Abstand vom rechten Rand bis zur linken Kante des Geräts. Von außen nach innen.
const EQUIPMENT = [
  { id: 'studio',     side: 'L', x: 0,  w: 24, draw: drawTreadmill },
  { id: 'trainer',    side: 'L', x: 26, w: 22, draw: drawBoxingBag },   // inkl. Platz für den Boxer
  { id: 'bench',      side: 'L', x: 50, w: 18, draw: drawBenchStation },
  { id: 'chain',      side: 'L', x: 70, w: 13, draw: drawBike },
  { id: 'influencer', side: 'L', x: 85, w: 10, draw: drawRingLight },
  { id: 'homegym',    side: 'R', x: 25, w: 23, draw: drawDumbbellRack },
  { id: 'shaker',     side: 'R', x: 43, w: 16, draw: drawShakeBar },
  { id: 'squat',      side: 'R', x: 64, w: 20, draw: drawSquatRack },
  { id: 'legstation', side: 'R', x: 86, w: 20, draw: drawLegPressMachine },
];

// Spätere Gebäude stehen als Ausstellungsstück (ihr Pixel-Sprite) auf einem Sockel an der Rückwand
const DECOR = ['lab', 'olympia', 'genlab', 'space', 'multiverse', 'timegym', 'godgym', 'blackhole',
  'bigbang', 'simulation', 'quantum', 'galaxy', 'dimension', 'infinity'];

// Gebäudearten, die man in dieser Runde besitzt (gesperrte Bein-Gebäude zählen nicht)
function ownedBuildingIds() {
  return BUILDINGS.filter(b => state.buildings[b.id] > 0 && !isLegLocked(b)).map(b => b.id);
}

const equipmentX = (e, L) => (e.side === 'L' ? e.x : L.W - e.x);
// Passt das Gerät neben den Athleten (Mitte bleibt frei)?
const fitsBeside = (L, x, w) => x >= 0 && x + w <= L.W && (x + w <= L.cx - 36 || x >= L.cx + 36);

function visibleEquipment(L, owned) {
  return EQUIPMENT.filter(e => owned.includes(e.id) && fitsBeside(L, equipmentX(e, L), e.w));
}

// Sockel-Plätze links und rechts an der Rückwand, abwechselnd von außen nach innen
function decorSlots(L) {
  const left = [], right = [];
  for (let x = 6; x + 14 <= L.cx - 42; x += 17) left.push(x);
  for (let x = L.W - 20; x >= L.cx + 42; x -= 17) right.push(x);
  const slots = [];
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    if (i < left.length) slots.push(left[i]);
    if (i < right.length) slots.push(right[i]);
  }
  return slots;
}

// Ausstellungsstücke: wenn nicht alle passen, die neuesten (die beeindruckendsten)
function buildGymDecor(L, owned) {
  const items = DECOR.filter(id => owned.includes(id));
  const slots = decorSlots(L);
  const shown = items.slice(Math.max(0, items.length - slots.length));
  const s = new PixelSprite(L.W, BG_H);
  shown.forEach((id, i) => s.part(() => { s.rect(slots[i], 47, 14, 4, '#5a606b'); s.rect(slots[i], 47, 14, 1, '#7a818c'); }));
  const c = spriteToCanvas(s);
  const ctx = c.getContext('2d');
  shown.forEach((id, i) => ctx.drawImage(buildingSprite(id, 0), slots[i], 29));
  // Hintere Reihe etwas abdunkeln, damit die Geräte vorne wichtiger wirken (nur dort, wo schon etwas ist)
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = 'rgba(12, 14, 20, 0.38)';
  ctx.fillRect(0, 0, L.W, BG_H);
  ctx.globalCompositeOperation = 'source-over';
  return c;
}

function drawKettlebell(s, x, y, r) {
  s.part(() => {
    s.disc(x, y, r, GYM.metalDark);
    s.rect(x - 2, y - r - 1.5, 5, 1, GYM.metalDark);
    s.set(x - 2, y - r - 0.5, GYM.metalDark);
    s.set(x + 2, y - r - 0.5, GYM.metalDark);
  });
}

// Vorne: ein paar Kettlebells und eine Flasche (immer) + die Geräte der gekauften Gebäude
function buildGymFront(L, owned = []) {
  const { cx } = L;
  const s = new PixelSprite(L.W, BG_H);
  for (const e of visibleEquipment(L, owned)) e.draw(s, equipmentX(e, L));
  drawKettlebell(s, cx - 33, 74, 2.5);
  drawKettlebell(s, cx + 34, 73, 3);
  s.part(() => {
    s.rect(cx + 28, 64, 3, 6, '#4aa3df');
    s.rect(cx + 28, 63, 3, 1, '#dddddd');
  });
  return spriteToCanvas(s);
}

// --- Kleine Leute ---------------------------------------------------------

function miniPerson(ctx, x, feetY, c, { step = 0, armL = 0, armR = 0, dumbbells = false, punch = false, gloves = null, cane = false } = {}) {
  const px = (dx, dy, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x + dx, feetY + dy, w, h); };
  px(-2, 0, 5, 1, 'rgba(0,0,0,0.35)'); // Schatten
  if (step % 2 === 0) { px(-2, -5, 1, 5, c.skin); px(2, -5, 1, 5, c.skin); }
  else { px(-1, -5, 1, 5, c.skin); px(1, -5, 1, 5, c.skin); }
  px(-2, -7, 5, 2, c.shorts);
  px(-2, -12, 5, 5, c.shirt);
  if (punch) {
    px(-6, -11, 3, 1, c.skin);                  // linker Arm gestreckt nach links
    if (gloves) px(-8, -12, 2, 2, gloves);
  } else {
    px(-3, -12 - armL, 1, 4, c.skin);
    if (gloves) px(-4, -10 - armL, 2, 2, gloves);
  }
  px(3, -12 - armR, 1, 4, c.skin);
  if (gloves) px(3, -12 - armR, 2, 2, gloves);
  if (dumbbells) {
    px(-4, -9 - armL, 3, 1, '#6b737e');
    px(2, -9 - armR, 3, 1, '#6b737e');
  }
  if (cane) {
    px(4, -7, 1, 7, '#6b4a2b');
    px(3, -8, 2, 1, '#6b4a2b');
  }
  px(-1, -15, 3, 3, c.skin);
  px(-1, -15, 3, 1, c.hair);
}

// Zeiger als saubere 1-Pixel-Linien (Bresenham) – vorher wurden halbe Schritte gerundet, das gab Klumpen.
// Stunden kurz, Minuten lang, die Sekunde ist nur ein roter Punkt, der am Rand entlangwandert.
function drawClockHands(ctx, c, t) {
  const line = (frac, len, color) => {
    const a = frac * Math.PI * 2;
    let x0 = c.x, y0 = c.y;
    const x1 = Math.round(c.x + Math.sin(a) * len), y1 = Math.round(c.y - Math.cos(a) * len);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    ctx.fillStyle = color;
    for (;;) {
      ctx.fillRect(x0, y0, 1, 1);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  };
  line((t.m + t.s / 60) / 60, c.r - 2, '#30353d');            // Minuten
  line(((t.h % 12) + t.m / 60) / 12, (c.r - 2) * 0.6, '#111111'); // Stunden
  const sa = t.s / 60 * Math.PI * 2;                           // Sekunden: Punkt am Rand
  ctx.fillStyle = '#d83a3a';
  ctx.fillRect(Math.round(c.x + Math.sin(sa) * (c.r - 2)), Math.round(c.y - Math.cos(sa) * (c.r - 2)), 1, 1);
}

// --- Animation ------------------------------------------------------------

let GYM_LAYERS = null;

function drawGymFrame(ctx, tick) {
  const time = gymTime();
  const night = time.h < 6 || time.h >= 22;
  const theme = state.theme;
  // Hintergrund-Thema gewechselt (oder bei Muscle Beach Tag ↔ Nacht) → hintere Ebene neu bauen
  const key = theme + (DAY_NIGHT_THEMES.includes(theme) && night ? '|night' : '');
  if (GYM_LAYERS.key !== key) {
    GYM_LAYERS.back = buildGymBack(GYM_LAYERS.L, theme, night);
    GYM_LAYERS.key = key;
  }
  // Neue Gebäudeart gekauft (oder neue Runde) → Geräte und Ausstellungsstücke neu bauen
  const owned = ownedBuildingIds();
  const ownedKey = owned.join(',');
  if (GYM_LAYERS.ownedKey !== ownedKey) {
    GYM_LAYERS.front = buildGymFront(GYM_LAYERS.L, owned);
    GYM_LAYERS.decor = buildGymDecor(GYM_LAYERS.L, owned);
    GYM_LAYERS.ownedKey = ownedKey;
  }
  const { L, back, front, decor } = GYM_LAYERS;
  const { W, cx } = L;
  const has = id => owned.includes(id);
  const shows = id => visibleEquipment(L, owned).some(e => e.id === id);
  // Wie voll ist es? Uhrzeit × Ausbau – ein kleines Gym ist auch um 18 Uhr eher ruhig
  const crowd = CROWD_BY_HOUR[time.h] * (0.3 + 0.7 * Math.min(1, owned.length / 10));
  const seniors = time.h >= SENIOR_HOURS[0] && time.h < SENIOR_HOURS[1];
  // Vormittags sind die meisten älter (jede dritte Person bleibt jung)
  let n = 0;
  const person = key => (seniors && n++ % 3 !== 2 ? asSenior(PEOPLE[key], n) : PEOPLE[key]);
  const isSenior = c => !!c.senior;

  ctx.clearRect(0, 0, W, BG_H);
  ctx.drawImage(back, 0, 0);
  drawClockHands(ctx, L.clock, time);
  ctx.drawImage(decor, 0, 0);

  // Raumstation: eine Hantel schwebt schwerelos durchs Bild
  if (theme === 'station') {
    const fx = cx - 54 + Math.round(Math.sin(tick / 9) * 4), fy = 24 + Math.round(Math.sin(tick / 6) * 2);
    ctx.fillStyle = '#b4bcc7'; ctx.fillRect(fx, fy + 1, 6, 1);
    ctx.fillStyle = '#202329'; ctx.fillRect(fx - 1, fy, 2, 3); ctx.fillRect(fx + 5, fy, 2, 3);
  }

  // Im klassischen Studio brennt nachts nur noch eine Lampe, tagsüber flackert ab und zu eine
  if (theme === 'classic') {
    ctx.fillStyle = GYM.lampOff;
    if (night) L.lamps.slice(1).forEach(x => ctx.fillRect(x, 2, 8, 2));
    else if ([0, 1, 3].includes(tick % 90)) ctx.fillRect(L.lamps[L.lamps.length - 1], 2, 8, 2);
  }

  // Leute laufen hinten an der Wand vorbei (hinter Laufband & Regal) – je nach Uhrzeit mehr oder weniger
  const path = W + 50;
  for (const w of WALKERS) {
    if (crowd < w.crowd) continue;
    const c = person(w.who);
    const old = isSenior(c);
    const t = Math.floor(tick * w.speed * (old ? 0.55 : 1)) + Math.floor(path * w.offset);
    const step = t >> 1;
    const x = w.dir > 0 ? (t % path) - 20 : W + 20 - (t % path);
    miniPerson(ctx, x, w.y, c, { step, armL: step % 2, armR: 1 - step % 2, cane: old });
  }

  ctx.drawImage(front, 0, 0);

  // Laufband (Fitnessstudio): Band läuft immer, Läufer nur wenn jemand da ist (Ältere gehen gemütlich)
  if (shows('studio')) {
    ctx.fillStyle = GYM.beltStripe;
    for (let k = 0; k < 5; k++) ctx.fillRect(3 + (((k * 4 - tick) % 20) + 20) % 20, 55, 2, 1);
    if (crowd >= 0.02) {
      const c = person('runner');
      const t = isSenior(c) ? tick >> 1 : tick;
      miniPerson(ctx, 11, 55 - (isSenior(c) ? 0 : t % 2), c, { step: t, armL: t % 2, armR: 1 - t % 2 });
    }
  }
  // Curls vor dem Hantelregal (Home Gym), Arme abwechselnd
  if (shows('homegym') && crowd >= 0.15) {
    const up = Math.floor(tick / 4) % 2;
    miniPerson(ctx, W - 14, 66, person('curler'), { armL: up ? 0 : 3, armR: up ? 3 : 0, dumbbells: true });
  }
  // Boxer am Boxsack (Personal Trainer)
  if (shows('trainer') && crowd >= 0.3) {
    miniPerson(ctx, 46, 60, PEOPLE.boxer, { punch: tick % 4 < 2, armR: 1, gloves: '#d83a3a', step: 0 });
  }
  // Auf dem Ergometer wird gestrampelt (Gym-Kette)
  if (shows('chain') && crowd >= 0.35) {
    const legs = Math.floor(tick / 2) % 2;
    miniPerson(ctx, 74, 54, person('runner2'), { step: legs, armL: 1, armR: 1 });
  }
  // Vor dem Ringlicht posiert jemand für die Kamera (Influencer)
  if (shows('influencer') && crowd >= 0.45) {
    const flex = Math.floor(tick / 6) % 2;
    miniPerson(ctx, 92, 62, person('swinger'), { armL: flex ? 3 : 1, armR: flex ? 3 : 1 });
  }

  // Hintergrund abdunkeln, damit der Athlet vorne heraussticht – nachts stärker
  ctx.fillStyle = night ? 'rgba(4, 6, 14, 0.48)' : 'rgba(8, 10, 14, 0.28)';
  ctx.fillRect(0, 0, W, BG_H);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = `rgba(0, 0, 0, ${0.3 - i * 0.07})`;
    ctx.fillRect(i, 0, 1, BG_H);
    ctx.fillRect(W - 1 - i, 0, 1, BG_H);
  }
}

function startGymBackground(canvas, stage) {
  const ctx = canvas.getContext('2d');
  const narrow = window.matchMedia('(max-width: 520px)');
  let tick = 0, last = 0;

  // Breite der Bühne in Pixel umrechnen und die Kulisse dafür neu bauen
  const layout = () => {
    const scale = narrow.matches ? 3 : 4;
    let W = Math.max(BG_MIN_W, Math.ceil(stage.clientWidth / scale));
    if (W % 2) W++; // gerade Breite → Athlet sitzt genau auf dem Pixelraster
    if (GYM_LAYERS && GYM_LAYERS.L.W === W && GYM_LAYERS.scale === scale) return;
    const L = gymLayout(W);
    GYM_LAYERS = { L, scale, key: null, back: null, ownedKey: null, front: null, decor: null }; // baut drawGymFrame passend zu Thema und Ausbau
    canvas.width = W;
    canvas.height = BG_H;
    canvas.style.width = W * scale + 'px';
    canvas.style.height = BG_H * scale + 'px';
    drawGymFrame(ctx, tick);
  };
  layout();
  if (window.ResizeObserver) new ResizeObserver(layout).observe(stage);
  else window.addEventListener('resize', layout);

  // Bei „weniger Animationen“ (Einstellung) nur noch ein Bild pro Sekunde – neue Geräte erscheinen trotzdem
  const loop = now => {
    if (now - last >= (Settings.reducedMotion ? 1000 : BG_FRAME_MS)) {
      last = now;
      tick++;
      drawGymFrame(ctx, tick);
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

// Nach dem Wechsel des Hintergrunds sofort neu zeichnen (auch ohne laufende Animation)
function refreshGymBackground() {
  if (!GYM_LAYERS) return;
  GYM_LAYERS.key = null;
  GYM_LAYERS.ownedKey = null;
  drawGymFrame(document.getElementById('gymBg').getContext('2d'), 0);
}
