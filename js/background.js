// Pixel-Gym im Hintergrund: statische Kulisse + kleine Endlos-Animationen
// (Leute laufen hinten vorbei, einer joggt am Laufband, einer macht Curls).
// 120×80 Pixel, gleicher Maßstab wie der Athlet (der steht in der Mitte bei x 20–100).

const BG_W = 120, BG_H = 80;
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

const PEOPLE = {
  walkerA: { skin: '#c99470', hair: '#2a1c12', shirt: '#4a6fa5', shorts: '#2b2f36' },
  walkerB: { skin: '#e0b08a', hair: '#d8b04a', shirt: '#a54a6f', shorts: '#3a3f49' },
  runner:  { skin: '#b07a52', hair: '#111111', shirt: '#3fa56f', shorts: '#2b2f36' },
  curler:  { skin: '#e8b88f', hair: '#6b3a1f', shirt: '#c9a227', shorts: '#30353d' },
};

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

// --- Statische Ebenen -----------------------------------------------------

// Hinten: Wand, Spiegel, Schild, Boden – die Leute laufen davor vorbei
function buildGymBack() {
  const s = new PixelSprite(BG_W, BG_H);
  s.rect(0, 0, BG_W, 4, GYM.ceiling);
  s.rect(0, 4, BG_W, 46, GYM.wall);
  for (const lx of [16, 60, 104]) {
    for (let j = 0; j < 14; j++) s.rect(lx + 4 - (4 + j / 2), 4 + j, 8 + j, 1, GYM.wallGlow); // Lichtkegel
  }
  for (let y = 9, row = 0; y < 48; y += 5, row++) {
    s.rect(0, y, BG_W, 1, GYM.brick);
    for (let x = row % 2 ? 6 : 0; x < BG_W; x += 12) s.rect(x, y - 4, 1, 4, GYM.brick);
  }
  s.rect(0, 48, BG_W, 3, GYM.trim);
  s.rect(0, 51, BG_W, 29, GYM.floor);
  for (const y of [56, 63, 72]) s.rect(0, y, BG_W, 1, GYM.floorLine);
  s.rect(22, 58, 76, 22, GYM.mat);

  s.part(() => { for (const lx of [16, 60, 104]) s.rect(lx, 2, 8, 2, GYM.lamp); });
  s.part(() => {
    s.rect(28, 12, 64, 30, GYM.mirrorFrame);
    s.rect(30, 14, 60, 26, GYM.mirror);
    for (const x0 of [34, 37, 74, 76]) s.line(x0, 39, x0 + 12, 14, GYM.mirrorShine);
  });
  s.part(() => {
    s.rect(4, 8, 19, 9, GYM.sign);
    drawPixelText(s, 'GYM', 7, 10, GYM.signText);
  });
  s.part(() => {
    s.rect(100, 9, 14, 17, GYM.poster);
    s.rect(103, 15, 8, 1, GYM.posterInk);
    s.rect(102, 13, 2, 5, '#c0392b');
    s.rect(110, 13, 2, 5, '#c0392b');
    s.rect(103, 20, 8, 1, GYM.posterInk);
    s.rect(104, 22, 6, 1, GYM.posterInk);
  });
  // An die Wand gelehnte Hantelscheiben
  s.part(() => s.discShaded(25, 45, 4, '#7a2020', '#5a1717'));
  s.part(() => s.discShaded(29, 46, 3.5, '#20407a', '#17305a'));
  return spriteToCanvas(s);
}

// Vorne: Laufband, Hantelregal, Kleinkram auf dem Boden
function buildGymFront() {
  const s = new PixelSprite(BG_W, BG_H);
  s.part(() => {
    s.rect(2, 56, 22, 3, GYM.metal);     // Deck
    s.rect(3, 55, 20, 1, GYM.belt);      // Band
    s.rect(19, 42, 2, 14, GYM.metal);    // Stange
    s.rect(15, 40, 8, 3, GYM.metal);     // Konsole
    s.rect(10, 46, 10, 1, GYM.metal);    // Griff
    s.rect(3, 59, 2, 2, GYM.metalDark);
    s.rect(20, 59, 2, 2, GYM.metalDark);
  });
  s.set(17, 41, GYM.screen);
  s.set(18, 41, GYM.screen);

  s.part(() => {
    s.rect(95, 44, 2, 17, GYM.metal);
    s.rect(116, 44, 2, 17, GYM.metal);
    s.rect(95, 50, 23, 1, GYM.metal);
    s.rect(95, 57, 23, 1, GYM.metal);
  });
  const colors = ['#d83a3a', '#2f6fed', '#f1c40f', '#2ecc71'];
  for (const shelf of [50, 57]) {
    for (let i = 0; i < 4; i++) {
      const x = 98 + i * 5, y = shelf - 1;
      s.part(() => {
        s.rect(x, y - 2, 1, 3, colors[i]);
        s.rect(x + 3, y - 2, 1, 3, colors[i]);
        s.rect(x + 1, y - 1, 2, 1, '#b4bcc7');
      });
    }
  }

  // Kettlebells & Wasserflasche
  s.part(() => {
    s.disc(27, 74, 2.5, GYM.metalDark);
    s.rect(25, 70, 5, 1, GYM.metalDark);
    s.set(25, 71, GYM.metalDark);
    s.set(29, 71, GYM.metalDark);
  });
  s.part(() => {
    s.disc(94, 73, 3, GYM.metalDark);
    s.rect(92, 68, 5, 1, GYM.metalDark);
    s.set(92, 69, GYM.metalDark);
    s.set(96, 69, GYM.metalDark);
  });
  s.part(() => {
    s.rect(88, 64, 3, 6, '#4aa3df');
    s.rect(88, 63, 3, 1, '#dddddd');
  });
  return spriteToCanvas(s);
}

// --- Kleine Leute ---------------------------------------------------------

function miniPerson(ctx, x, feetY, c, { step = 0, armL = 0, armR = 0, dumbbells = false } = {}) {
  const px = (dx, dy, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x + dx, feetY + dy, w, h); };
  px(-2, 0, 5, 1, 'rgba(0,0,0,0.35)'); // Schatten
  if (step % 2 === 0) { px(-2, -5, 1, 5, c.skin); px(2, -5, 1, 5, c.skin); }
  else { px(-1, -5, 1, 5, c.skin); px(1, -5, 1, 5, c.skin); }
  px(-2, -7, 5, 2, c.shorts);
  px(-2, -12, 5, 5, c.shirt);
  px(-3, -12 - armL, 1, 4, c.skin);
  px(3, -12 - armR, 1, 4, c.skin);
  if (dumbbells) {
    px(-4, -9 - armL, 3, 1, '#6b737e');
    px(2, -9 - armR, 3, 1, '#6b737e');
  }
  px(-1, -15, 3, 3, c.skin);
  px(-1, -15, 3, 1, c.hair);
}

// --- Animation ------------------------------------------------------------

let GYM_LAYERS = null;

function drawGymFrame(ctx, tick) {
  ctx.clearRect(0, 0, BG_W, BG_H);
  ctx.drawImage(GYM_LAYERS.back, 0, 0);

  // Eine Lampe flackert ab und zu
  if ([0, 1, 3].includes(tick % 90)) {
    ctx.fillStyle = GYM.lampOff;
    ctx.fillRect(104, 2, 8, 2);
  }

  // Leute laufen hinten an der Wand vorbei (hinter Laufband & Regal)
  const stepA = tick >> 1;
  miniPerson(ctx, (tick % 170) - 20, 54, PEOPLE.walkerA, { step: stepA, armL: stepA % 2, armR: 1 - stepA % 2 });
  const tB = Math.floor(tick * 0.75);
  const stepB = tB >> 1;
  miniPerson(ctx, 140 - ((tB + 85) % 170), 52, PEOPLE.walkerB, { step: stepB, armL: 1 - stepB % 2, armR: stepB % 2 });

  ctx.drawImage(GYM_LAYERS.front, 0, 0);

  // Laufband: Streifen bewegen sich, Läufer joggt
  ctx.fillStyle = GYM.beltStripe;
  for (let i = 0; i < 5; i++) ctx.fillRect(3 + (((i * 4 - tick) % 20) + 20) % 20, 55, 2, 1);
  miniPerson(ctx, 11, 55 - (tick % 2), PEOPLE.runner, { step: tick, armL: tick % 2, armR: 1 - tick % 2 });

  // Curls vor dem Hantelregal, Arme abwechselnd
  const up = Math.floor(tick / 4) % 2;
  miniPerson(ctx, 106, 66, PEOPLE.curler, { armL: up ? 0 : 3, armR: up ? 3 : 0, dumbbells: true });

  // Hintergrund etwas abdunkeln, damit der Athlet vorne heraussticht
  ctx.fillStyle = 'rgba(8, 10, 14, 0.28)';
  ctx.fillRect(0, 0, BG_W, BG_H);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = `rgba(0, 0, 0, ${0.3 - i * 0.07})`;
    ctx.fillRect(i, 0, 1, BG_H);
    ctx.fillRect(BG_W - 1 - i, 0, 1, BG_H);
  }
}

function startGymBackground(canvas) {
  GYM_LAYERS = { back: buildGymBack(), front: buildGymFront() };
  const ctx = canvas.getContext('2d');
  let tick = 0, last = 0;
  drawGymFrame(ctx, tick);

  // Wer im System "weniger Bewegung" eingestellt hat, bekommt ein Standbild
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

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
