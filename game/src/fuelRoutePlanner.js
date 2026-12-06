import { chartedSites } from './starSystemChart.js';

// A route is a decision because fuel is finite: the planner prices every
// charted site from where the ship is now, in the same fuel units the
// tank burns, and draws the priced route to the targeted site.
export const FUEL_PER_PIXEL = 0.011;

export function routeFuelCost(ship, site) {
  const distance = Math.hypot(site.x - ship.x, site.y - ship.y);
  return {
    distance: Math.round(distance),
    fuel: Math.max(1, Math.round(distance * FUEL_PER_PIXEL)),
    reachable: distance * FUEL_PER_PIXEL <= ship.fuel,
  };
}

export function priceAllRoutes(system, ship) {
  return chartedSites(system)
    .filter((s) => !s.surveyed)
    .map((site) => ({ site, ...routeFuelCost(ship, site) }))
    .sort((a, b) => a.distance - b.distance);
}

export function drawRoutePreview(ctx, ship, target, toScreen) {
  if (!target) return;
  const a = toScreen(ship.x, ship.y);
  const b = toScreen(target.x, target.y);
  const cost = routeFuelCost(ship, target);
  ctx.save();
  ctx.strokeStyle = cost.reachable ? 'rgba(126,255,190,0.75)' : 'rgba(255,110,90,0.85)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  ctx.setLineDash([]);
  // cost tag at the midpoint — the price of the decision, on the map
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  const label = `ROUTE ${cost.fuel} FUEL · ${cost.distance} km`;
  ctx.font = 'bold 15px ui-monospace, Menlo, monospace';
  const w = ctx.measureText(label).width + 18;
  ctx.fillStyle = 'rgba(5,10,20,0.82)';
  ctx.fillRect(mx - w / 2, my - 15, w, 26);
  ctx.strokeStyle = cost.reachable ? 'rgba(126,255,190,0.6)' : 'rgba(255,110,90,0.7)';
  ctx.lineWidth = 1;
  ctx.strokeRect(mx - w / 2, my - 15, w, 26);
  ctx.fillStyle = cost.reachable ? '#8effc4' : '#ff9a8a';
  ctx.textAlign = 'center';
  ctx.fillText(label, mx, my + 3);
  ctx.restore();
}
