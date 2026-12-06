import { routeFuelCost } from './fuelRoutePlanner.js';

// The star chart is where the route decision is made: every charted site
// with its kind, its surveyed state, and the fuel price of flying there
// from where the ship is now — against the fuel actually in the tank.
export function drawStarSystemChart(ctx, system, ship, log, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(3,6,14,0.94)';
  ctx.fillRect(0, 0, w, h);
  const pad = 54;
  const scale = Math.min((w - pad * 2) / system.width, (h - pad * 2 - 60) / system.height);
  const ox = pad + (w - pad * 2 - system.width * scale) / 2;
  const oy = pad + 30;
  const px = (x) => ox + x * scale;
  const py = (y) => oy + y * scale;

  ctx.font = 'bold 26px ui-monospace, Menlo, monospace';
  ctx.fillStyle = '#eaf4ff';
  ctx.textAlign = 'center';
  ctx.fillText('STAR CHART — SURVEY OF THE STARFALL SYSTEM', w / 2, 44);
  ctx.font = '15px ui-monospace, Menlo, monospace';
  ctx.fillStyle = '#a8c8ff';
  ctx.fillText(`FUEL IN TANK ${Math.round(ship.fuel)} · DATA BANKED ${log.totalData} · prices are fuel from your ship, now`, w / 2, 68);

  // the ion storm band: a priced hazard, drawn where it lies
  ctx.fillStyle = 'rgba(255,90,70,0.13)';
  ctx.beginPath();
  ctx.moveTo(px(system.stormBand.x1), py(0));
  ctx.lineTo(px(system.stormBand.x2), py(0));
  ctx.lineTo(px(system.stormBand.x2), py(system.height));
  ctx.lineTo(px(system.stormBand.x1), py(system.height));
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,140,120,0.85)';
  ctx.font = 'bold 13px ui-monospace, Menlo, monospace';
  ctx.fillText('ION STORM BAND — HULL DRAIN', px((system.stormBand.x1 + system.stormBand.x2) / 2), py(120));

  // star and starbase
  ctx.fillStyle = '#ffd98c';
  ctx.beginPath(); ctx.arc(px(system.star.x), py(system.star.y), 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffeeb0';
  ctx.font = '12px ui-monospace, Menlo, monospace';
  ctx.fillText(system.star.name, px(system.star.x), py(system.star.y) + 30);
  ctx.strokeStyle = '#8edcff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(px(system.starbase.x), py(system.starbase.y), 8, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#bfe6ff';
  ctx.fillText('STARBASE — DOCK TO FINISH', px(system.starbase.x), py(system.starbase.y) + 26);

  // priced routes from the ship to every unsurveyed site
  for (const site of system.sites) {
    if (!site.revealed || site.surveyed) continue;
    const cost = routeFuelCost(ship, site);
    ctx.strokeStyle = cost.reachable ? 'rgba(126,255,190,0.30)' : 'rgba(255,110,90,0.4)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(px(ship.x), py(ship.y)); ctx.lineTo(px(site.x), py(site.y)); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = cost.reachable ? '#8effc4' : '#ff9a8a';
    ctx.font = 'bold 13.5px ui-monospace, Menlo, monospace';
    ctx.fillText(`${cost.fuel} FUEL`, (px(ship.x) + px(site.x)) / 2, (py(ship.y) + py(site.y)) / 2 - 5);
  }

  // sites
  for (const site of system.sites) {
    const x = px(site.x), y = py(site.y);
    const r = Math.max(9, site.r * scale);
    if (!site.revealed) {
      ctx.strokeStyle = 'rgba(255,217,77,0.8)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.arc(x, y, r + 6, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ffd94d';
      ctx.font = 'bold 15px ui-monospace, Menlo, monospace';
      ctx.fillText('? UNCHARTED SIGNAL', x, y + 4);
      ctx.font = '12px ui-monospace, Menlo, monospace';
      ctx.fillText('a chart fragment can resolve it', x, y + 22);
      continue;
    }
    ctx.fillStyle = site.surveyed ? 'rgba(140,160,190,0.55)' : siteColor(site.kind);
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = site.surveyed ? 'rgba(160,190,230,0.6)' : 'rgba(240,248,255,0.85)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#eaf4ff';
    ctx.font = 'bold 13.5px ui-monospace, Menlo, monospace';
    ctx.fillText(site.surveyed ? `${site.name} ✓ SURVEYED` : site.name, x, y - r - 14);
    ctx.font = '12px ui-monospace, Menlo, monospace';
    ctx.fillStyle = 'rgba(200,220,250,0.85)';
    ctx.fillText(site.surveyed ? site.discovery : `${site.kindLabel} · unsurveyed`, x, y + r + 16);
  }

  // the ship, where it is now
  ctx.save();
  ctx.translate(px(ship.x), py(ship.y));
  ctx.rotate(ship.angle);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(11, 0); ctx.lineTo(-8, -6); ctx.lineTo(-8, 6);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px ui-monospace, Menlo, monospace';
  ctx.fillText('YOU', px(ship.x), py(ship.y) - 14);

  ctx.font = '14px ui-monospace, Menlo, monospace';
  ctx.fillStyle = 'rgba(200,220,250,0.75)';
  ctx.fillText('C / TAB closes the chart · discoveries change this map: fuel caches, storm warnings, new sites', w / 2, h - 18);
  ctx.restore();
}

function siteColor(kind) {
  return {
    desert: '#e0aa58', crystal: '#b48ef0', lava: '#e05828', ice: '#a8d4f0',
    ocean: '#3f9fd8', giant: '#f0b45c', rocky: '#b0a48e', relic: '#5fd8c0',
  }[kind] || '#cccccc';
}
