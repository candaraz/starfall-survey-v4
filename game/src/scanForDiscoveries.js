// Scanning is the moment a place becomes a discovery: hold E inside a
// site's ring and the pulse resolves, over about two seconds, into a
// named find with a value and a consequence for the next move.
export const SCAN_RANGE_PAD = 90;
export const SCAN_SECONDS = 2.1;

export function createScanState() {
  return { active: false, site: null, progress: 0, banner: null, bannerAge: 0 };
}

export function siteInScanRange(system, ship) {
  for (const site of system.sites) {
    if (!site.revealed || site.surveyed) continue;
    if (Math.hypot(site.x - ship.x, site.y - ship.y) < site.r + SCAN_RANGE_PAD) return site;
  }
  return null;
}

export function updateScan(scan, system, ship, input, dt) {
  if (scan.banner) {
    scan.bannerAge += dt;
    if (scan.bannerAge > 4.2) scan.banner = null;
  }
  const site = siteInScanRange(system, ship);
  if (!input.scan || !site) {
    scan.active = false;
    scan.progress = 0;
    scan.site = null;
    return null;
  }
  if (scan.site !== site) { scan.site = site; scan.progress = 0; }
  scan.active = true;
  scan.progress += dt / SCAN_SECONDS;
  if (scan.progress < 1) return null;
  // resolved: hand the discovery to the caller, who applies its effect
  scan.active = false;
  scan.progress = 0;
  scan.site = null;
  return site;
}

export function discoveryConsequence(site, system, revealedSiteName) {
  switch (site.effect) {
    case 'fuel': return `+${site.fuelValue} FUEL recovered for the tank`;
    case 'chart':
      return revealedSiteName ? `New site charted: ${revealedSiteName} — the map just grew` : 'The chart is complete';
    case 'storm': return 'Storm warning logged: the ion band beyond is charted on your map';
    default: return `+${site.dataValue} DATA banked in the survey log`;
  }
}

export function drawScanPulse(ctx, scan, site, sx, sy, time) {
  if (!scan.active || !site) return;
  const maxR = site.r + SCAN_RANGE_PAD;
  for (let i = 0; i < 3; i++) {
    const phase = (time * 0.7 + i / 3) % 1;
    ctx.strokeStyle = `rgba(126,227,255,${(0.75 * (1 - phase)).toFixed(3)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(sx, sy, 20 + phase * (maxR - 20), 0, Math.PI * 2); ctx.stroke();
  }
  // progress arc hugging the planet
  ctx.strokeStyle = 'rgba(30,50,80,0.9)';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(sx, sy, site.r + 14, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#7ee3ff';
  ctx.beginPath(); ctx.arc(sx, sy, site.r + 14, -Math.PI / 2, -Math.PI / 2 + scan.progress * Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#dff4ff';
  ctx.font = 'bold 17px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`SCANNING ${site.name} — ${Math.floor(scan.progress * 100)}%`, sx, sy - site.r - 30);
}

export function drawDiscoveryBanner(ctx, scan, w) {
  if (!scan.banner) return;
  const b = scan.banner;
  const fade = scan.bannerAge > 3.4 ? Math.max(0, 1 - (scan.bannerAge - 3.4) / 0.8) : 1;
  ctx.save();
  ctx.globalAlpha = fade;
  const title = `DISCOVERED: ${b.discovery}`;
  const sub = b.consequence;
  ctx.font = 'bold 24px ui-monospace, Menlo, monospace';
  const tw = Math.max(ctx.measureText(title).width, ctx.measureText(sub).width) + 56;
  const x = (w - tw) / 2, y = 108;
  ctx.fillStyle = 'rgba(24,20,4,0.92)';
  ctx.fillRect(x, y, tw, 74);
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, tw, 74);
  ctx.fillStyle = '#ffd94d';
  ctx.textAlign = 'center';
  ctx.fillText(title, w / 2, y + 33);
  ctx.font = '16px ui-monospace, Menlo, monospace';
  ctx.fillStyle = '#ffeeb0';
  ctx.fillText(sub, w / 2, y + 60);
  ctx.restore();
}
