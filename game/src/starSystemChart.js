import { createSeededRandom } from './seededRandom.js';

// A survey system: eight sites worth reaching. Seven are charted from the
// start; the eighth is an uncharted signal that only a chart fragment
// found at another site can resolve into a place you can fly to.
export const SITE_KINDS = {
  desert: { label: 'Desert World', discovery: 'Buried Ark', data: 140, effect: 'data' },
  crystal: { label: 'Crystal World', discovery: 'Singing Crystals', data: 120, effect: 'data' },
  lava: { label: 'Lava World', discovery: 'Storm Cellar Fuel Cache', data: 40, effect: 'fuel', fuel: 30 },
  ice: { label: 'Ice Moon', discovery: 'Ice Geysers', data: 100, effect: 'data' },
  ocean: { label: 'Ocean World', discovery: 'Living Reef', data: 160, effect: 'data' },
  giant: { label: 'Storm Giant', discovery: 'Ancient Ruins', data: 180, effect: 'storm' },
  rocky: { label: 'Rocky Moon', discovery: 'Chart Fragment', data: 60, effect: 'chart' },
  relic: { label: 'Relic World', discovery: 'The Listening Obelisk', data: 300, effect: 'data' },
};

export function createStarSystem(seed) {
  const random = createSeededRandom(seed);
  const defs = [
    { name: 'DUNESPAN', kind: 'desert', x: 760, y: 620, r: 62 },
    { name: 'PRISMERE', kind: 'crystal', x: 1560, y: 430, r: 54 },
    { name: 'EMBERIS', kind: 'lava', x: 2380, y: 760, r: 58 },
    { name: 'FROSTVEIL', kind: 'ice', x: 1150, y: 1420, r: 44 },
    { name: 'AZURE DEEP', kind: 'ocean', x: 2050, y: 1560, r: 70 },
    { name: 'VERDANTA', kind: 'giant', x: 3050, y: 1180, r: 96 },
    { name: 'GALEHOLD', kind: 'rocky', x: 3350, y: 430, r: 42 },
    { name: 'THESPERIA', kind: 'relic', x: 3650, y: 1980, r: 76, hidden: true },
  ];
  const sites = defs.map((d, i) => ({
    ...d,
    kindLabel: SITE_KINDS[d.kind].label,
    discovery: SITE_KINDS[d.kind].discovery,
    dataValue: SITE_KINDS[d.kind].data,
    effect: SITE_KINDS[d.kind].effect,
    fuelValue: SITE_KINDS[d.kind].fuel || 0,
    surveyed: false,
    revealed: !d.hidden,
    featureSeed: Math.floor(random() * 1e9) + i * 7919,
  }));
  return {
    width: 4200,
    height: 2500,
    star: { x: 420, y: 1250, r: 88, name: 'STARFALL PRIME' },
    starbase: { x: 620, y: 1080, r: 30, name: 'STARBASE ANCHOR' },
    stormBand: { x1: 2620, y1: 0, x2: 2980, y2: 2500 },
    sites,
  };
}

export function chartedSites(system) {
  return system.sites.filter((s) => s.revealed);
}

export function surveyedCount(system) {
  return system.sites.filter((s) => s.surveyed).length;
}

export function totalSites(system) {
  return system.sites.length;
}

export function nearestChartedSite(system, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const site of chartedSites(system)) {
    if (site.surveyed) continue;
    const d = Math.hypot(site.x - x, site.y - y);
    if (d < bestDist) { bestDist = d; best = site; }
  }
  return { site: best, distance: bestDist };
}
