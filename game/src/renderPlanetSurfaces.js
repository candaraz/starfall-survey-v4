import { createSeededRandom } from './seededRandom.js';

// Every planet is painted from its own feature seed: bands, craters,
// lava cracks, ocean swirls or crystal facets, lit from the direction of
// the system star, with an atmosphere rim on the lit side. Two planets of
// the same kind never share a face.
const KIND_PAINT = {
  desert: { base: ['#e8c98a', '#b98d4f', '#6e4f24'], accent: '#8a5f2c' },
  crystal: { base: ['#d9b8ff', '#9a6fe0', '#4b2a86'], accent: '#efe4ff' },
  lava: { base: ['#5a2015', '#33100a', '#170604'], accent: '#ff7a26' },
  ice: { base: ['#eaf7ff', '#a8d4f0', '#4d7ba6'], accent: '#ffffff' },
  ocean: { base: ['#7fd4f2', '#2f7fc4', '#123a6e'], accent: '#bff0d8' },
  giant: { base: ['#ffe3b0', '#e09a52', '#7a4416'], accent: '#fff3d6' },
  rocky: { base: ['#cfc4b4', '#8d8172', '#453c30'], accent: '#e8e0d0' },
  relic: { base: ['#a8e6d8', '#4fae9d', '#1d5a50'], accent: '#eafffa' },
};

function sphereGradient(ctx, x, y, r, lightAngle, colors) {
  const lx = x + Math.cos(lightAngle) * r * 0.55;
  const ly = y + Math.sin(lightAngle) * r * 0.55;
  const g = ctx.createRadialGradient(lx, ly, r * 0.1, x, y, r * 1.25);
  g.addColorStop(0, colors[0]);
  g.addColorStop(0.55, colors[1]);
  g.addColorStop(1, colors[2]);
  return g;
}

function clipSphere(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
}

function paintFeatures(ctx, site, x, y, r) {
  const random = createSeededRandom(site.featureSeed);
  const paint = KIND_PAINT[site.kind];
  ctx.save();
  clipSphere(ctx, x, y, r);
  if (site.kind === 'giant' || site.kind === 'desert') {
    // horizontal weather bands with a seeded wobble
    const bands = site.kind === 'giant' ? 9 : 6;
    for (let i = 0; i < bands; i++) {
      const by = y - r + (2 * r * i) / bands;
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.10)' : 'rgba(60,30,5,0.13)';
      ctx.beginPath();
      ctx.moveTo(x - r, by);
      for (let px = -r; px <= r; px += r / 6) {
        ctx.lineTo(x + px, by + Math.sin(px / r * 3 + site.featureSeed % 7) * r * 0.03);
      }
      ctx.lineTo(x + r, by + (2 * r) / bands);
      ctx.lineTo(x - r, by + (2 * r) / bands);
      ctx.fill();
    }
    if (site.kind === 'giant') { // the great storm eye
      const ex = x + r * 0.3, ey = y + r * 0.25;
      ctx.fillStyle = 'rgba(255,120,60,0.5)';
      ctx.beginPath(); ctx.ellipse(ex, ey, r * 0.22, r * 0.13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,220,180,0.55)'; ctx.lineWidth = r * 0.03;
      ctx.beginPath(); ctx.ellipse(ex, ey, r * 0.3, r * 0.18, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
  if (site.kind === 'ice' || site.kind === 'rocky' || site.kind === 'desert') {
    for (let i = 0; i < 14; i++) { // craters: lit rim, shadowed bowl
      const cx = x + (random() * 2 - 1) * r * 0.78;
      const cy = y + (random() * 2 - 1) * r * 0.78;
      const cr = r * (0.05 + random() * 0.11);
      ctx.fillStyle = 'rgba(20,24,40,0.28)';
      ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = Math.max(1, cr * 0.16);
      ctx.beginPath(); ctx.arc(cx, cy, cr, Math.PI * 1.05, Math.PI * 1.75); ctx.stroke();
    }
  }
  if (site.kind === 'lava') {
    ctx.strokeStyle = paint.accent;
    ctx.shadowColor = paint.accent; ctx.shadowBlur = r * 0.16;
    for (let i = 0; i < 9; i++) { // glowing cracks
      let cx = x + (random() * 2 - 1) * r * 0.8;
      let cy = y + (random() * 2 - 1) * r * 0.8;
      ctx.lineWidth = 1 + random() * r * 0.035;
      ctx.beginPath(); ctx.moveTo(cx, cy);
      for (let s = 0; s < 4; s++) { cx += (random() * 2 - 1) * r * 0.3; cy += (random() * 2 - 1) * r * 0.3; ctx.lineTo(cx, cy); }
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
  }
  if (site.kind === 'ocean') {
    ctx.strokeStyle = 'rgba(230,255,250,0.4)';
    for (let i = 0; i < 7; i++) { // cloud swirls
      const cx = x + (random() * 2 - 1) * r * 0.7;
      const cy = y + (random() * 2 - 1) * r * 0.7;
      ctx.lineWidth = r * (0.03 + random() * 0.04);
      ctx.beginPath();
      ctx.arc(cx, cy, r * (0.12 + random() * 0.2), random() * 3, random() * 3 + 2.4);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(140,230,170,0.35)'; // a green continent edge
    ctx.beginPath(); ctx.ellipse(x - r * 0.35, y + r * 0.2, r * 0.34, r * 0.2, 0.6, 0, Math.PI * 2); ctx.fill();
  }
  if (site.kind === 'crystal') {
    for (let i = 0; i < 12; i++) { // facets
      const cx = x + (random() * 2 - 1) * r * 0.75;
      const cy = y + (random() * 2 - 1) * r * 0.75;
      const s = r * (0.1 + random() * 0.16);
      ctx.fillStyle = `rgba(255,255,255,${0.05 + random() * 0.13})`;
      ctx.beginPath();
      ctx.moveTo(cx, cy - s); ctx.lineTo(cx + s, cy + s * 0.6); ctx.lineTo(cx - s * 0.7, cy + s * 0.4);
      ctx.closePath(); ctx.fill();
    }
  }
  if (site.kind === 'relic') {
    ctx.strokeStyle = 'rgba(234,255,250,0.5)'; ctx.lineWidth = r * 0.035;
    for (let i = 0; i < 5; i++) { // carved latitude rings of the old world
      const ly = y - r * 0.6 + i * r * 0.3;
      ctx.beginPath();
      ctx.ellipse(x, ly, r * Math.sqrt(Math.max(0.05, 1 - Math.pow((ly - y) / r, 2))), r * 0.07, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawPlanetSurface(ctx, site, x, y, r, starX, starY) {
  const paint = KIND_PAINT[site.kind];
  const lightAngle = Math.atan2(starY - y, starX - x);
  // rings first (behind the sphere) for the giant and the relic world
  if (site.kind === 'giant' || site.kind === 'relic') {
    ctx.save();
    ctx.strokeStyle = site.kind === 'giant' ? 'rgba(255,220,170,0.5)' : 'rgba(190,255,240,0.45)';
    ctx.lineWidth = r * 0.1;
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.45, r * 0.36, -0.32, Math.PI * 0.95, Math.PI * 1.95); ctx.stroke();
    ctx.restore();
  }
  // atmosphere glow
  const glow = ctx.createRadialGradient(x, y, r * 0.9, x, y, r * 1.3);
  glow.addColorStop(0, 'rgba(140,190,255,0.16)');
  glow.addColorStop(1, 'rgba(140,190,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, r * 1.3, 0, Math.PI * 2); ctx.fill();
  // sphere
  ctx.fillStyle = sphereGradient(ctx, x, y, r, lightAngle, paint.base);
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  paintFeatures(ctx, site, x, y, r);
  // night-side shading so the sphere reads round in one frame
  const shade = ctx.createRadialGradient(
    x - Math.cos(lightAngle) * r * 0.4, y - Math.sin(lightAngle) * r * 0.4, r * 0.4,
    x, y, r * 1.45);
  shade.addColorStop(0, 'rgba(2,4,12,0)');
  shade.addColorStop(1, 'rgba(2,4,12,0.55)');
  ctx.save();
  clipSphere(ctx, x, y, r);
  ctx.fillStyle = shade;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
  // front half of the rings
  if (site.kind === 'giant' || site.kind === 'relic') {
    ctx.strokeStyle = site.kind === 'giant' ? 'rgba(255,220,170,0.65)' : 'rgba(190,255,240,0.6)';
    ctx.lineWidth = r * 0.1;
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.45, r * 0.36, -0.32, Math.PI * -0.05, Math.PI * 0.95); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(200,225,255,0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
}

export function drawSystemStar(ctx, star, x, y) {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, star.r * 4.2);
  glow.addColorStop(0, 'rgba(255,214,140,0.5)');
  glow.addColorStop(0.35, 'rgba(255,160,70,0.18)');
  glow.addColorStop(1, 'rgba(255,140,60,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, star.r * 4.2, 0, Math.PI * 2); ctx.fill();
  const body = ctx.createRadialGradient(x - star.r * 0.2, y - star.r * 0.2, star.r * 0.1, x, y, star.r);
  body.addColorStop(0, '#fff6da');
  body.addColorStop(0.6, '#ffd98c');
  body.addColorStop(1, '#f59b3c');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(x, y, star.r, 0, Math.PI * 2); ctx.fill();
}

export function drawStarbase(ctx, base, x, y, time) {
  ctx.save();
  ctx.translate(x, y);
  const pulse = 0.75 + Math.sin(time * 2.4) * 0.25;
  ctx.strokeStyle = 'rgba(140,220,255,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, base.r, 0, Math.PI * 2); ctx.stroke();
  ctx.rotate(time * 0.15);
  ctx.fillStyle = '#bfe6ff';
  for (let i = 0; i < 3; i++) {
    ctx.rotate((Math.PI * 2) / 3);
    ctx.fillRect(base.r * 0.7, -3, base.r * 0.55, 6);
  }
  ctx.rotate(-time * 0.15);
  ctx.fillStyle = '#eaf7ff';
  ctx.beginPath(); ctx.arc(0, 0, base.r * 0.34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = `rgba(120,255,190,${pulse.toFixed(3)})`;
  ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
