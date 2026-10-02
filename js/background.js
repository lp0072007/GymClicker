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

const PEOPLE = {
  walkerA: { skin: '#c99470', hair: '#2a1c12', shirt: '#4a6fa5', shorts: '#2b2f36' },
  walkerB: { skin: '#e0b08a', hair: '#d8b04a', shirt: '#a54a6f', shorts: '#3a3f49' },
  walkerC: { skin: '#a8744c', hair: '#111111', shirt: '#e0603a', shorts: '#2b2f36' },
  runner:  { skin: '#b07a52', hair: '#111111', shirt: '#3fa56f', shorts: '#2b2f36' },
  runner2: { skin: '#f2b98a', hair: '#8a3b1f', shirt: '#7a5cff', shorts: '#30353d' },
  curler:  { skin: '#e8b88f', hair: '#6b3a1f', shirt: '#c9a227', shorts: '#30353d' },
  boxer:   { skin: '#c99470', hair: '#111111', shirt: '#30353d', shorts: '#d83a3a' },
  swinger: { skin: '#e0b08a', hair: '#3b2416', shirt: '#4aa3df', shorts: '#2b2f36' },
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

// Wo was steht – abhängig von der Breite
function gymLayout(W) {
  const cx = W / 2;
  const zone = cx - 40; // freier Platz links bzw. rechts neben dem Athleten
  const lampCount = Math.max(3, Math.round(W / 44));
  return {
    W, cx, zone,
    lamps: Array.from({ length: lampCount }, (_, i) => Math.round((i + 0.5) * W / lampCount) - 4),
    wide: zone >= 48,   // Boxsack, Wasserspender, Uhr, zweites Poster
    xwide: zone >= 85,  // zweites Laufband, Kettlebell-Swinger
  };
}

// --- Statische Ebenen -----------------------------------------------------

// Hinten: Wand, Spiegel, Schilder, Boden – die Leute laufen davor vorbei
function buildGymBack(L) {
  const { W, cx } = L;
  const s = new PixelSprite(W, BG_H);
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
    // Wanduhr zwischen Spiegel und Poster
    const ux = Math.round((cx + 32 + W - 20) / 2);
    s.part(() => {
      s.disc(ux, 20, 5, '#e6e6e6');
      s.line(ux, 20, ux, 16, '#222222');
      s.line(ux, 20, ux + 3, 20, '#222222');
    });
  }
  return spriteToCanvas(s);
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
    // Boxsack an der Decke
    s.line(36, 4, 36, 21, GYM.metalDark);
    s.part(() => {
      s.rect(33, 22, 7, 15, '#8a2b2b');
      s.rect(34, 21, 5, 1, '#222222');
      s.rect(33, 26, 7, 1, '#d9d2c0');
      s.rect(33, 33, 7, 1, '#d9d2c0');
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

function miniPerson(ctx, x, feetY, c, { step = 0, armL = 0, armR = 0, dumbbells = false, punch = false, gloves = null } = {}) {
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
  px(-1, -15, 3, 3, c.skin);
  px(-1, -15, 3, 1, c.hair);
}

// --- Animation ------------------------------------------------------------

let GYM_LAYERS = null;

function drawGymFrame(ctx, tick) {
  const { L, back, front } = GYM_LAYERS;
  const { W } = L;
  ctx.clearRect(0, 0, W, BG_H);
  ctx.drawImage(back, 0, 0);

  // Eine Lampe flackert ab und zu
  if ([0, 1, 3].includes(tick % 90)) {
    ctx.fillStyle = GYM.lampOff;
    ctx.fillRect(L.lamps[L.lamps.length - 1], 2, 8, 2);
  }

  // Leute laufen hinten an der Wand vorbei (hinter Laufband & Regal)
  const path = W + 50;
  const stepA = tick >> 1;
  miniPerson(ctx, (tick % path) - 20, 54, PEOPLE.walkerA, { step: stepA, armL: stepA % 2, armR: 1 - stepA % 2 });
  const tB = Math.floor(tick * 0.75);
  const stepB = tB >> 1;
  miniPerson(ctx, W + 20 - ((tB + Math.floor(path / 2)) % path), 52, PEOPLE.walkerB, { step: stepB, armL: 1 - stepB % 2, armR: stepB % 2 });
  if (W >= 200) {
    const tC = Math.floor(tick * 0.6);
    const stepC = tC >> 1;
    miniPerson(ctx, ((tC + Math.floor(path / 3)) % path) - 20, 53, PEOPLE.walkerC, { step: stepC, armL: stepC % 2, armR: 1 - stepC % 2 });
  }

  ctx.drawImage(front, 0, 0);

  // Laufbänder: Streifen bewegen sich, Läufer joggen
  const treadmills = L.xwide ? [[0, PEOPLE.runner], [50, PEOPLE.runner2]] : [[0, PEOPLE.runner]];
  treadmills.forEach(([ox, who], n) => {
    ctx.fillStyle = GYM.beltStripe;
    for (let i = 0; i < 5; i++) ctx.fillRect(ox + 3 + (((i * 4 - tick) % 20) + 20) % 20, 55, 2, 1);
    const t = tick + n;
    miniPerson(ctx, ox + 11, 55 - (t % 2), who, { step: t, armL: t % 2, armR: 1 - t % 2 });
  });

  // Curls vor dem Hantelregal, Arme abwechselnd
  const up = Math.floor(tick / 4) % 2;
  miniPerson(ctx, W - 14, 66, PEOPLE.curler, { armL: up ? 0 : 3, armR: up ? 3 : 0, dumbbells: true });

  if (L.wide) {
    // Boxer schlägt auf den Sack
    miniPerson(ctx, 46, 60, PEOPLE.boxer, { punch: tick % 4 < 2, armR: 1, gloves: '#d83a3a', step: 0 });
  }
  if (L.xwide) {
    // Kettlebell-Swings
    const x = W - 58, high = Math.floor(tick / 3) % 2;
    miniPerson(ctx, x, 64, PEOPLE.swinger, { armL: high ? 2 : 0, armR: high ? 2 : 0 });
    ctx.fillStyle = GYM.metalDark;
    ctx.fillRect(x - 1, high ? 64 - 13 : 64 - 6, 3, 3);
  }

  // Hintergrund etwas abdunkeln, damit der Athlet vorne heraussticht
  ctx.fillStyle = 'rgba(8, 10, 14, 0.28)';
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
    GYM_LAYERS = { L, scale, back: buildGymBack(L), front: buildGymFront(L) };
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
