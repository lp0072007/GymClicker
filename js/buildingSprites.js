// Pixel-Sprites für die Gebäude: Im Kauf-Button erscheint pro gekauftem Gebäude ein Sprite
// (wie die Omas bei Cookie Clicker). Jedes Sprite ist 14×18 Pixel.

const SPRITE_W = 14, SPRITE_H = 18;
const STRIP_H = 20;      // Höhe der Vitrine in Pixeln
const STRIP_SCALE = 3;   // Vergrößerung auf dem Bildschirm

const SHIRTS = ['#4a6fa5', '#a54a6f', '#3fa56f', '#c9a227', '#7a5cff', '#e0603a'];
const SKINS = ['#f2b98a', '#c99470', '#e8b88f', '#a8744c'];
const HAIRS = ['#3b2416', '#d8b04a', '#111111', '#8a3b1f'];

function drawMiniAthlete(s, v, shirt) {
  const skin = SKINS[v % SKINS.length];
  s.part(() => {
    s.rect(5, 14, 1, 3, skin); s.rect(8, 14, 1, 3, skin);            // Beine
    s.rect(4, 16, 2, 1, PAL.shoe); s.rect(8, 16, 2, 1, PAL.shoe);    // Schuhe
    s.rect(4, 12, 6, 2, PAL.shorts);                                  // Shorts
    s.rect(4, 7, 6, 5, shirt);                                        // Shirt
    s.rect(3, 7, 1, 5, skin); s.rect(10, 7, 1, 5, skin);              // Arme
    s.disc(7, 4, 2.5, skin);                                          // Kopf
    s.recolor(4, 1, 7, 2, HAIRS[v % HAIRS.length]);                   // Haare
  });
}

const BUILDING_SPRITES = {
  partner(s, v) {
    drawMiniAthlete(s, v, SHIRTS[v % SHIRTS.length]);
  },
  shaker(s, v) {
    const cup = ['#4aa3df', '#e0603a', '#3fa56f', '#7a5cff'][v % 4];
    s.part(() => {
      s.rect(4, 5, 6, 11, cup);
      s.rect(5, 6, 1, 8, '#ffffff55');
      s.rect(4, 10, 6, 2, '#ffffffaa');
      s.rect(4, 3, 6, 2, '#222222');
      s.rect(6, 1, 2, 2, '#222222');
    });
  },
  bench(s) {
    s.part(() => {
      s.rect(2, 3, 1, 8, PAL.frame); s.rect(11, 3, 1, 8, PAL.frame);
      s.rect(2, 12, 1, 5, PAL.frame); s.rect(11, 12, 1, 5, PAL.frame);
      s.rect(1, 10, 12, 2, PAL.pad);
    });
    s.part(() => {
      s.rect(0, 4, 14, 1, PAL.steel);
      s.rect(0, 2, 2, 5, PAL.plate); s.rect(12, 2, 2, 5, PAL.plate);
    });
  },
  squat(s) {
    s.part(() => {
      s.rect(2, 1, 1, 16, PAL.frame); s.rect(11, 1, 1, 16, PAL.frame);
      s.rect(2, 1, 10, 1, PAL.frame); s.rect(1, 16, 12, 1, PAL.frame);
    });
    s.part(() => {
      s.rect(0, 6, 14, 1, PAL.steel);
      s.rect(0, 4, 2, 5, '#2f6fed'); s.rect(12, 4, 2, 5, '#2f6fed');
    });
  },
  trainer(s, v) {
    drawMiniAthlete(s, v, '#222222');
    s.part(() => {
      s.rect(4, 1, 6, 2, '#d83a3a'); s.rect(9, 2, 2, 1, '#d83a3a');   // Kappe
    });
    s.part(() => {
      s.rect(10, 8, 3, 4, '#c8a165'); s.rect(11, 9, 1, 2, '#ffffff'); // Klemmbrett
    });
    s.set(7, 8, '#f1c40f'); // Pfeife
  },
  homegym(s) {
    s.part(() => {
      for (let j = 0; j < 6; j++) s.rect(7 - j, 2 + j, 2 + 2 * j, 1, '#b5452f');
      s.rect(2, 8, 10, 8, '#d9c8a5');
      s.rect(6, 11, 2, 5, '#6b4a2b');
      s.rect(3, 10, 2, 2, '#9fd3f5'); s.rect(9, 10, 2, 2, '#9fd3f5');
    });
  },
  lab(s, v) {
    const liquid = ['#b44fd8', '#4cd18a', '#f1c40f', '#e0603a'][v % 4];
    s.part(() => {
      s.rect(6, 2, 2, 5, '#cfe8f0');
      s.rect(5, 2, 4, 1, '#cfe8f0');
      s.disc(7, 12, 4.5, '#cfe8f0');
      s.recolor(0, 11, 14, 7, liquid);
    });
    s.set(6, 13, '#ffffffaa'); s.set(8, 12, '#ffffffaa'); s.set(7, 9, '#ffffffaa');
  },
  legstation(s) {
    s.part(() => s.limb(2, 16, 12, 4, 0.8, 0.8, PAL.frame));
    s.part(() => { s.rect(1, 12, 5, 2, PAL.pad); s.rect(1, 8, 2, 4, PAL.pad); });
    s.part(() => s.discShaded(10, 7, 2.6, PAL.plate, PAL.plateShade));
    s.part(() => s.limb(7, 3, 12, 9, 0.6, 0.6, PAL.steel));
  },
  studio(s) {
    s.part(() => {
      s.rect(1, 4, 12, 13, '#5a6578');
      for (const x of [3, 9]) for (const y of [7, 10]) s.rect(x, y, 2, 2, '#ffe08a');
      s.rect(6, 13, 2, 4, '#30353d');
    });
    s.part(() => s.rect(3, 1, 8, 3, '#ff7a1a'));
  },
  influencer(s, v) {
    const screen = ['#7a5cff', '#e0603a', '#2f6fed', '#3fa56f'][v % 4];
    s.part(() => {
      s.rect(3, 1, 8, 16, '#222222');
      s.rect(4, 3, 6, 11, screen);
      s.set(7, 15, '#555555');
    });
    // Herz
    s.rect(5, 6, 2, 1, '#ff4d6d'); s.rect(8, 6, 2, 1, '#ff4d6d');
    s.rect(5, 7, 5, 1, '#ff4d6d'); s.rect(6, 8, 3, 1, '#ff4d6d'); s.set(7, 9, '#ff4d6d');
  },
  chain(s) {
    s.part(() => {
      s.disc(7, 8, 5.5, '#2f6fed');
      s.recolor(3, 5, 4, 3, '#3fa56f');
      s.recolor(8, 9, 4, 3, '#3fa56f');
    });
    s.part(() => { s.rect(6, 14, 2, 2, PAL.frame); s.rect(4, 16, 6, 1, PAL.frame); });
  },
  olympia(s) {
    s.part(() => {
      s.rect(1, 9, 12, 7, '#9aa1ab');
      s.rect(2, 8, 10, 1, '#9aa1ab');
      s.rect(3, 10, 8, 3, '#3fa56f');
    });
    s.part(() => { s.rect(2, 3, 1, 5, PAL.frame); s.rect(11, 3, 1, 5, PAL.frame); });
    s.rect(3, 3, 2, 2, '#d83a3a'); s.rect(12, 3, 2, 2, '#2f6fed');
  },
  genlab(s) {
    s.part(() => {
      for (let y = 1; y <= 16; y++) {
        const dx = Math.round(3 * Math.sin(y * 0.6));
        if (y % 2 === 0) s.rect(Math.min(7 - dx, 7 + dx), y, Math.abs(2 * dx) + 1, 1, '#9aa1ab');
        s.set(7 + dx, y, '#4aa3df');
        s.set(7 - dx, y, '#ff4d6d');
      }
    });
  },
  space(s) {
    s.part(() => {
      s.rect(6, 1, 2, 1, '#d83a3a');
      s.rect(5, 2, 4, 1, '#d83a3a');
      s.rect(5, 3, 4, 10, '#e6e6e6');
      s.disc(7, 6, 1.2, '#4aa3df');
      s.rect(3, 10, 2, 3, '#d83a3a'); s.rect(9, 10, 2, 3, '#d83a3a');
    });
    s.rect(6, 13, 2, 2, '#ff7a1a'); s.rect(6, 15, 2, 1, '#f1c40f');
  },
  multiverse(s) {
    s.part(() => {
      s.disc(7, 9, 6, '#5b2a86');
      s.disc(7, 9, 4.5, '#8a3fd1');
      s.disc(7, 9, 3, '#c77dff');
      s.disc(7, 9, 1.5, '#ffffff');
    });
  },
  timegym(s) { // Sanduhr
    s.part(() => {
      s.rect(2, 1, 10, 2, '#8a5a2b');
      s.rect(2, 15, 10, 2, '#8a5a2b');
      for (let j = 0; j < 6; j++) {
        s.rect(3 + j, 3 + j, 8 - 2 * j, 1, '#cfe8f0');
        s.rect(3 + j, 14 - j, 8 - 2 * j, 1, '#cfe8f0');
      }
      s.recolor(0, 11, 14, 4, '#ffd34d');
      s.recolor(0, 3, 14, 2, '#ffd34d');
    });
    s.set(7, 9, '#ffd34d'); s.set(7, 10, '#ffd34d');
  },
  godgym(s) { // Wolke mit Blitz
    s.part(() => {
      s.disc(4, 6, 3, '#e6e6e6');
      s.disc(8, 5, 4, '#e6e6e6');
      s.disc(11, 7, 3, '#e6e6e6');
    });
    s.part(() => {
      s.limb(8, 9, 5, 13, 1, 1, '#ffd34d');
      s.limb(5, 13, 9, 13, 1, 1, '#ffd34d');
      s.limb(9, 13, 6, 17, 1, 0.6, '#ffd34d');
    });
  },
  blackhole(s) { // Schwarzes Loch mit leuchtendem Ring
    s.part(() => {
      s.disc(7, 9, 6.5, '#ff7a1a');
      s.disc(7, 9, 5, '#5b2a86');
      s.disc(7, 9, 3.5, '#000000');
    });
  },
  bigbang(s) { // Explosion
    s.part(() => {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        s.limb(7, 9, 7 + Math.cos(a) * 6.5, 9 + Math.sin(a) * 7.5, 1.6, 0.5, i % 2 ? '#ff7a1a' : '#ffd34d');
      }
      s.disc(7, 9, 2.6, '#ffffff');
    });
  },
  simulation(s, v) { // Monitor mit grünem Code
    s.part(() => {
      s.rect(1, 3, 12, 10, '#30353d');
      s.rect(2, 4, 10, 8, '#0b130d');
      s.rect(6, 13, 2, 2, '#30353d');
      s.rect(4, 15, 6, 2, '#30353d');
    });
    for (let x = 0; x < 5; x++) {
      for (let y = 0; y < 4; y++) {
        if ((x * 3 + y * 5 + v) % 4 !== 0) s.set(3 + x * 2, 5 + y * 2, y % 2 ? '#3fe07a' : '#1f9e4f');
      }
    }
  },
  quantum(s) { // Atom: Kern und drei Bahnen
    s.part(() => {
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * Math.PI * 2;
        for (const rot of [0, Math.PI / 3, -Math.PI / 3]) {
          const ex = Math.cos(a) * 6.2, ey = Math.sin(a) * 2.4;
          s.set(Math.round(7 + ex * Math.cos(rot) - ey * Math.sin(rot)), Math.round(9 + ex * Math.sin(rot) + ey * Math.cos(rot)), '#7fd3ff');
        }
      }
      s.disc(7, 9, 1.8, '#ff4d6d');
    });
    s.set(13, 9, '#ffffff'); s.set(4, 4, '#ffffff'); s.set(4, 14, '#ffffff');
  },
  galaxy(s) { // Spiralgalaxie
    s.part(() => {
      s.disc(7, 9, 6.5, '#2a1a4a');
      for (let i = 0; i < 40; i++) {
        const r = i * 0.16, a = i * 0.32;
        s.set(Math.round(7 + Math.cos(a) * r), Math.round(9 + Math.sin(a) * r), '#c77dff');
        s.set(Math.round(7 - Math.cos(a) * r), Math.round(9 - Math.sin(a) * r), '#7fe8ff');
      }
      s.disc(7, 9, 1.5, '#fff3c4');
    });
  },
  dimension(s) { // Portal: leuchtender Ring
    s.part(() => {
      for (let y = 1; y <= 17; y++) {
        const half = Math.round(5.5 * Math.sqrt(Math.max(0, 1 - ((y - 9) / 8.4) ** 2)));
        s.rect(7 - half, y, half * 2, 1, '#2bd9a6');
        const inner = Math.max(0, half - 2);
        if (inner > 0 && y > 2 && y < 16) s.rect(7 - inner, y, inner * 2, 1, '#0c3b4a');
      }
    });
    s.rect(6, 7, 2, 4, '#7fffe0');
  },
  infinity(s) { // Unendlich-Zeichen
    s.part(() => {
      for (let i = 0; i < 120; i++) {
        const a = (i / 120) * Math.PI * 2;
        const d = 1 + Math.sin(a) ** 2;
        const x = 7 + 6.2 * Math.cos(a) / d, y = 9 + 6.2 * Math.sin(a) * Math.cos(a) / d;
        s.disc(x, y, 1, '#ffd34d');
      }
    });
  },
};

// Hintergrundfarbe der Vitrine pro Gebäude
const STRIP_BG = {
  partner: '#1f2633', shaker: '#22302f', bench: '#2a2224', squat: '#1f2a33', trainer: '#262626',
  homegym: '#26301f', lab: '#2a2033', legstation: '#2a2a1f', studio: '#1f2433', influencer: '#2d1f33',
  chain: '#1f2d33', olympia: '#1f3324', genlab: '#1f3330', space: '#141a2e', multiverse: '#1e1430',
  timegym: '#2a2414', godgym: '#262a3a', blackhole: '#0d0a14', bigbang: '#2a1414',
  simulation: '#0f1a12', quantum: '#141f2e', galaxy: '#120c22', dimension: '#0c1f22', infinity: '#221d0c',
};

const SPRITE_CACHE = {};

function buildingSprite(id, variant) {
  const key = `${id}|${variant}`;
  if (!SPRITE_CACHE[key]) {
    const s = new PixelSprite(SPRITE_W, SPRITE_H);
    BUILDING_SPRITES[id](s, variant);
    SPRITE_CACHE[key] = spriteToCanvas(s);
  }
  return SPRITE_CACHE[key];
}

// Zeichnet die Vitrine eines Gebäudes mit so vielen Sprites, wie man besitzt (soweit Platz ist)
function drawBuildingStrip(canvas, b, owned, width, locked) {
  canvas.width = width;
  canvas.height = STRIP_H;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = STRIP_BG[b.id] || '#1f232b';
  ctx.fillRect(0, 0, width, STRIP_H);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.fillRect(0, STRIP_H - 4, width, 4);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.fillRect(0, STRIP_H - 5, width, 1);

  const spacing = 10;
  const capacity = Math.max(1, Math.floor((width - SPRITE_W) / spacing) + 1);
  const shown = Math.min(owned, capacity);
  for (let i = 0; i < shown; i++) {
    const jitter = (i * 7) % 3; // leicht versetzt, damit es lebendiger wirkt
    ctx.drawImage(buildingSprite(b.id, i % 6), i * spacing, 2 - jitter);
  }
  if (locked) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(0, 0, width, STRIP_H);
  }
}
