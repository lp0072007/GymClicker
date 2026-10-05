// Pixel-Gym im Hintergrund: statische Kulisse + kleine Endlos-Animationen
// (Leute laufen hinten vorbei, einer joggt am Laufband, einer macht Curls …).
// 80 Pixel hoch, die Breite passt sich der Bühne an. Der Athlet (80×80) steht immer in der Mitte;
// je breiter die Bühne, desto mehr Geräte und Leute kommen links und rechts dazu.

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
    clock: wide ? { x: Math.round((cx + 32 + W - 20) / 2), y: 20, r: 5 } : { x: 13, y: 29, r: 4.5 },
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
    s.disc(c.x, c.y, c.r, '#e6e6e6');
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) s.set(c.x + dx * (c.r - 1), c.y + dy * (c.r - 1), '#9aa1ab');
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

function drawKettlebell(s, x, y, r) {
  s.part(() => {
    s.disc(x, y, r, GYM.metalDark);
    s.rect(x - 2, y - r - 1.5, 5, 1, GYM.metalDark);
    s.set(x - 2, y - r - 0.5, GYM.metalDark);
    s.set(x + 2, y - r - 0.5, GYM.metalDark);
  });
}

// Vorne: Laufband, Hantelregal, Kleinkram auf dem Boden
function buildGymFront(L) {
  const { W, cx } = L;
  const s = new PixelSprite(W, BG_H);
  drawTreadmill(s, 0);

  const rx = W - 25;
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

  drawKettlebell(s, cx - 33, 74, 2.5);
  drawKettlebell(s, cx + 34, 73, 3);
  s.part(() => {
    s.rect(cx + 28, 64, 3, 6, '#4aa3df');
    s.rect(cx + 28, 63, 3, 1, '#dddddd');
  });

  if (L.wide) {
    // Boxsack an einem Gestell (passt so in jeden Hintergrund, auch an den Strand)
    // (hängt so tief, dass der Boxer daneben ihn mit den Handschuhen trifft)
    s.part(() => {
      s.rect(29, 30, 2, 31, GYM.metal);
      s.rect(29, 30, 9, 2, GYM.metal);
      s.rect(26, 60, 8, 2, GYM.metal);
    });
    s.line(36, 32, 36, 39, GYM.metalDark);
    s.part(() => {
      s.rect(33, 41, 7, 15, '#8a2b2b');
      s.rect(34, 40, 5, 1, '#222222');
      s.rect(33, 45, 7, 1, '#d9d2c0');
      s.rect(33, 52, 7, 1, '#d9d2c0');
    });
    // Wasserspender
    s.part(() => {
      s.rect(W - 41, 49, 7, 11, '#d9dde3');
      s.rect(W - 40, 42, 5, 7, '#4aa3df');
      s.rect(W - 41, 49, 7, 1, '#9aa1ab');
    });
    s.set(W - 38, 53, '#d83a3a');
  }
  if (L.xwide) drawTreadmill(s, 50);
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

function drawClockHands(ctx, c, t) {
  const hand = (frac, len, color) => {
    const a = frac * Math.PI * 2;
    ctx.fillStyle = color;
    for (let i = 0; i <= len; i += 0.5) {
      ctx.fillRect(Math.round(c.x + Math.sin(a) * i), Math.round(c.y - Math.cos(a) * i), 1, 1);
    }
  };
  hand(((t.h % 12) + t.m / 60) / 12, c.r - 2.6, '#222222'); // Stunden
  hand((t.m + t.s / 60) / 60, c.r - 1.3, '#222222');         // Minuten
  hand(t.s / 60, c.r - 1.3, '#d83a3a');                      // Sekunden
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
  const { L, back, front } = GYM_LAYERS;
  const { W } = L;
  const crowd = CROWD_BY_HOUR[time.h];
  const seniors = time.h >= SENIOR_HOURS[0] && time.h < SENIOR_HOURS[1];
  // Vormittags sind die meisten älter (jede dritte Person bleibt jung)
  let n = 0;
  const person = key => (seniors && n++ % 3 !== 2 ? asSenior(PEOPLE[key], n) : PEOPLE[key]);
  const isSenior = c => !!c.senior;

  ctx.clearRect(0, 0, W, BG_H);
  ctx.drawImage(back, 0, 0);
  drawClockHands(ctx, L.clock, time);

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

  // Laufbänder: Band läuft immer, Läufer nur wenn jemand da ist (Ältere gehen gemütlich)
  const treadmills = [[0, 'runner', 0.02]];
  if (L.xwide) treadmills.push([50, 'runner2', 0.45]);
  treadmills.forEach(([ox, key, need], i) => {
    ctx.fillStyle = GYM.beltStripe;
    for (let k = 0; k < 5; k++) ctx.fillRect(ox + 3 + (((k * 4 - tick) % 20) + 20) % 20, 55, 2, 1);
    if (crowd < need) return;
    const c = person(key);
    const t = isSenior(c) ? tick >> 1 : tick + i;
    miniPerson(ctx, ox + 11, 55 - (isSenior(c) ? 0 : t % 2), c, { step: t, armL: t % 2, armR: 1 - t % 2 });
  });

  // Curls vor dem Hantelregal, Arme abwechselnd
  if (crowd >= 0.25) {
    const up = Math.floor(tick / 4) % 2;
    miniPerson(ctx, W - 14, 66, person('curler'), { armL: up ? 0 : 3, armR: up ? 3 : 0, dumbbells: true });
  }
  // Boxer schlägt auf den Sack
  if (L.wide && crowd >= 0.5) {
    miniPerson(ctx, 46, 60, PEOPLE.boxer, { punch: tick % 4 < 2, armR: 1, gloves: '#d83a3a', step: 0 });
  }
  // Kettlebell-Swings
  if (L.xwide && crowd >= 0.7) {
    const x = W - 58, high = Math.floor(tick / 3) % 2;
    miniPerson(ctx, x, 64, PEOPLE.swinger, { armL: high ? 2 : 0, armR: high ? 2 : 0 });
    ctx.fillStyle = GYM.metalDark;
    ctx.fillRect(x - 1, high ? 64 - 13 : 64 - 6, 3, 3);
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
    GYM_LAYERS = { L, scale, key: null, back: null, front: buildGymFront(L) }; // back baut drawGymFrame passend zum Thema
    canvas.width = W;
    canvas.height = BG_H;
    canvas.style.width = W * scale + 'px';
    canvas.style.height = BG_H * scale + 'px';
    drawGymFrame(ctx, tick);
  };
  layout();
  if (window.ResizeObserver) new ResizeObserver(layout).observe(stage);
  else window.addEventListener('resize', layout);

  // Wer im System "weniger Bewegung" eingestellt hat, bekommt ein Standbild
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const loop = now => {
    if (now - last >= BG_FRAME_MS) {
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
  drawGymFrame(document.getElementById('gymBg').getContext('2d'), 0);
}
