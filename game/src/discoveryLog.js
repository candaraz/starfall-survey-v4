// The survey log is the mission's memory: every discovery, stamped with
// the mission clock, with the value it banked. It is drawn on the flight
// screen and in full on the end screen.
export function createDiscoveryLog() {
  return { entries: [], totalData: 0 };
}

export function formatMissionClock(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `T+${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function logDiscovery(log, clockSeconds, site) {
  const entry = {
    stamp: formatMissionClock(clockSeconds),
    site: site.name,
    discovery: site.discovery,
    data: site.dataValue,
  };
  log.entries.push(entry);
  log.totalData += site.dataValue;
  return entry;
}

export function drawDiscoveryLog(ctx, log, x, y, w, maxRows) {
  const rows = log.entries.slice(-maxRows);
  ctx.save();
  ctx.fillStyle = 'rgba(5,10,20,0.78)';
  const h = 34 + Math.max(1, rows.length) * 21 + 8;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(126,180,255,0.4)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  ctx.font = 'bold 14px ui-monospace, Menlo, monospace';
  ctx.fillStyle = '#a8c8ff';
  ctx.textAlign = 'left';
  ctx.fillText('SURVEY LOG', x + 12, y + 22);
  ctx.font = '13.5px ui-monospace, Menlo, monospace';
  if (!rows.length) {
    ctx.fillStyle = 'rgba(200,215,240,0.55)';
    ctx.fillText('No discoveries yet — fly to a site, hold E to scan.', x + 12, y + 46);
  }
  rows.forEach((e, i) => {
    const ry = y + 46 + i * 21;
    ctx.fillStyle = '#ffd94d';
    ctx.fillText(e.stamp, x + 12, ry);
    ctx.fillStyle = '#e8f2ff';
    ctx.fillText(`${e.site} — ${e.discovery}`, x + 76, ry);
    ctx.fillStyle = '#8effc4';
    ctx.textAlign = 'right';
    ctx.fillText(`+${e.data}`, x + w - 10, ry);
    ctx.textAlign = 'left';
  });
  ctx.restore();
  return h;
}
