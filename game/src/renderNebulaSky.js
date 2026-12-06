import { createSeededRandom } from './seededRandom.js';

// The sky is painted once into offscreen tiles: two nebula layers (far
// violet, near teal-and-ember) plus three star layers. In game they are
// drawn with different parallax factors, so the sky has depth when the
// camera moves, and the bright cloud cores stay out of the HUD corners.
const TILE = 920;

function paintNebulaTile(seed, palette, blobs, alpha) {
  const random = createSeededRandom(seed);
  const tile = document.createElement('canvas');
  tile.width = TILE; tile.height = TILE;
  const ctx = tile.getContext('2d');
  for (let i = 0; i < blobs; i++) {
    const x = random() * TILE, y = random() * TILE;
    const r = 90 + random() * 300;
    const color = palette[Math.floor(random() * palette.length)];
    // draw each blob wrapped on both axes so the tile repeats seamlessly
    for (const ox of [-TILE, 0, TILE]) {
      for (const oy of [-TILE, 0, TILE]) {
        const g = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        g.addColorStop(0, color.replace('A', String(alpha)));
        g.addColorStop(1, color.replace('A', '0'));
        ctx.fillStyle = g;
        ctx.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
      }
    }
  }
  return tile;
}

function paintStarTile(seed, count, maxR, bright) {
  const random = createSeededRandom(seed);
  const tile = document.createElement('canvas');
  tile.width = TILE; tile.height = TILE;
  const ctx = tile.getContext('2d');
  for (let i = 0; i < count; i++) {
    const x = random() * TILE, y = random() * TILE;
    const r = 0.5 + random() * maxR;
    const a = bright * (0.35 + random() * 0.65);
    ctx.fillStyle = `rgba(235,242,255,${a.toFixed(3)})`;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    if (r > 1.6) { // a few bright stars get a cross glint
      ctx.fillStyle = `rgba(200,225,255,${(a * 0.5).toFixed(3)})`;
      ctx.fillRect(x - r * 3, y - 0.5, r * 6, 1);
      ctx.fillRect(x - 0.5, y - r * 3, 1, r * 6);
    }
  }
  return tile;
}

export function createNebulaSky(seed) {
  return {
    farNebula: paintNebulaTile(seed, ['rgba(88,52,160,A)', 'rgba(46,32,120,A)', 'rgba(120,44,110,A)'], 26, 0.20),
    nearNebula: paintNebulaTile(seed + 7, ['rgba(20,110,130,A)', 'rgba(16,80,120,A)', 'rgba(150,70,30,A)', 'rgba(30,130,110,A)'], 20, 0.16),
    starsFar: paintStarTile(seed + 13, 210, 1.0, 0.55),
    starsMid: paintStarTile(seed + 29, 120, 1.5, 0.8),
    starsNear: paintStarTile(seed + 43, 46, 2.1, 1.0),
  };
}

function drawTiled(ctx, tile, camX, camY, factor, w, h) {
  const ox = -((camX * factor) % TILE);
  const oy = -((camY * factor) % TILE);
  for (let x = ox - TILE; x < w; x += TILE) {
    for (let y = oy - TILE; y < h; y += TILE) {
      ctx.drawImage(tile, x, y);
    }
  }
}

export function drawNebulaSky(ctx, sky, camX, camY, w, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#050914');
  g.addColorStop(0.55, '#04060f');
  g.addColorStop(1, '#070a18');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  drawTiled(ctx, sky.farNebula, camX, camY, 0.12, w, h);
  drawTiled(ctx, sky.starsFar, camX, camY, 0.2, w, h);
  drawTiled(ctx, sky.nearNebula, camX, camY, 0.3, w, h);
  drawTiled(ctx, sky.starsMid, camX, camY, 0.5, w, h);
  drawTiled(ctx, sky.starsNear, camX, camY, 0.75, w, h);
}
