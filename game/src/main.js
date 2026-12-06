import { createSeededRandom } from './seededRandom.js';
import { createStarSystem, nearestChartedSite, surveyedCount, totalSites } from './starSystemChart.js';
import { createNebulaSky, drawNebulaSky } from './renderNebulaSky.js';
import { drawPlanetSurface, drawSystemStar, drawStarbase } from './renderPlanetSurfaces.js';
import { createSurveyShip, updateSurveyShipFlight, drawSurveyShip } from './surveyShipFlight.js';
import { drawRoutePreview } from './fuelRoutePlanner.js';
import { createScanState, updateScan, discoveryConsequence, drawScanPulse, drawDiscoveryBanner, SCAN_RANGE_PAD } from './scanForDiscoveries.js';
import { createDiscoveryLog, logDiscovery, drawDiscoveryLog, formatMissionClock } from './discoveryLog.js';
import { drawStarSystemChart } from './drawStarSystemChart.js';
import { drawFlightHud, drawSiteDataCard } from './hud.js';

// STARFALL SURVEY — chart a seeded star system, price every route in
// fuel, scan each site, and let the discoveries redraw the map.
const canvas = document.getElementById('surveyCanvas');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;
const SEED = 20261204;

const random = createSeededRandom(SEED * 31 + 7);
const sky = createNebulaSky(SEED);

export function createMission() {
  const system = createStarSystem(SEED);
  const ship = createSurveyShip(system.starbase.x + 130, system.starbase.y + 90);
  return {
    system, ship,
    log: createDiscoveryLog(),
    scan: createScanState(),
    clock: 0,
    state: 'title', // title | playing | chart | complete | adrift | lost
    chartOpen: false,
    allSurveyed: false,
    time: 0,
  };
}

let mission = createMission();

// asteroid belt: seeded rocks on a ring around the star, pure scenery
const asteroids = (() => {
  const r = createSeededRandom(SEED * 7 + 3);
  const rocks = [];
  for (let i = 0; i < 110; i++) {
    const a = r() * Math.PI * 2;
    const dist = 1750 + r() * 620;
    rocks.push({
      x: mission.system.star.x + Math.cos(a) * dist,
      y: mission.system.star.y + Math.sin(a) * dist * 0.82,
      r: 5 + r() * 15, seed: r() * 10, spin: (r() - 0.5) * 0.2,
    });
  }
  return rocks;
})();

// ---------- input: held flags for flight, latched presses for toggles ----------
// (A press is latched on keydown and consumed by the loop, so a tap
// shorter than one frame can never be dropped.)
const input = { left: false, right: false, up: false, down: false, scan: false };
const pressed = { start: false, chart: false, restart: false };
window.addEventListener('keydown', (e) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Tab', 'Space'].includes(e.code)) e.preventDefault();
  switch (e.code) {
    case 'ArrowLeft': case 'KeyA': input.left = true; break;
    case 'ArrowRight': case 'KeyD': input.right = true; break;
    case 'ArrowUp': case 'KeyW': input.up = true; break;
    case 'ArrowDown': case 'KeyS': input.down = true; break;
    case 'KeyE': input.scan = true; break;
    case 'Enter': pressed.start = true; break;
    case 'KeyC': case 'Tab': pressed.chart = true; break;
    case 'KeyR': pressed.restart = true; break;
  }
});
window.addEventListener('keyup', (e) => {
  switch (e.code) {
    case 'ArrowLeft': case 'KeyA': input.left = false; break;
    case 'ArrowRight': case 'KeyD': input.right = false; break;
    case 'ArrowUp': case 'KeyW': input.up = false; break;
    case 'ArrowDown': case 'KeyS': input.down = false; break;
    case 'KeyE': input.scan = false; break;
  }
});

// ---------- mission flow ----------
function applyDiscovery(site) {
  site.surveyed = true;
  logDiscovery(mission.log, mission.clock, site);
  if (site.effect === 'fuel') mission.ship.fuel = Math.min(100, mission.ship.fuel + site.fuelValue);
  let revealedName = null;
  if (site.effect === 'chart') {
    const hidden = mission.system.sites.find((s) => !s.revealed);
    if (hidden) { hidden.revealed = true; revealedName = hidden.name; }
  }
  mission.scan.banner = {
    discovery: site.discovery.toUpperCase(),
    consequence: discoveryConsequence(site, mission.system, revealedName),
  };
  mission.scan.bannerAge = 0;
  mission.allSurveyed = surveyedCount(mission.system) === totalSites(mission.system);
}

function inStormBand(ship, system) {
  const t = ship.y / system.height;
  const cx = system.stormBand.x1 + (system.stormBand.x2 - system.stormBand.x1) * t;
  return Math.abs(ship.x - cx) < 180;
}

function stepMission(dt) {
  mission.clock += dt;
  const ship = mission.ship;
  updateSurveyShipFlight(ship, input, dt, random);
  ship.x = Math.max(20, Math.min(mission.system.width - 20, ship.x));
  ship.y = Math.max(20, Math.min(mission.system.height - 20, ship.y));
  if (inStormBand(ship, mission.system)) {
    ship.hull = Math.max(0, ship.hull - 6 * dt);
    if (ship.hull <= 0) { mission.state = 'lost'; return; }
  }
  const resolved = updateScan(mission.scan, mission.system, ship, input, dt);
  if (resolved) applyDiscovery(resolved);
  if (mission.allSurveyed) {
    const base = mission.system.starbase;
    if (Math.hypot(base.x - ship.x, base.y - ship.y) < base.r + 46) mission.state = 'complete';
  } else if (ship.fuel <= 0 && Math.hypot(ship.vx, ship.vy) < 4) {
    mission.state = 'adrift';
  }
}

// ---------- rendering ----------
function cameraFor(ship) {
  const camX = Math.max(0, Math.min(mission.system.width - W, ship.x - W / 2));
  const camY = Math.max(0, Math.min(mission.system.height - H, ship.y - H / 2));
  return { x: camX, y: camY };
}

function renderWorld(cam) {
  const toScreen = (x, y) => ({ x: x - cam.x, y: y - cam.y });
  drawNebulaSky(ctx, sky, cam.x, cam.y, W, H);
  const sys = mission.system;
  // storm band shimmer
  const t0 = sys.stormBand;
  ctx.save();
  ctx.fillStyle = 'rgba(255,90,70,0.05)';
  ctx.beginPath();
  const topCx = t0.x1 - cam.x, botCx = t0.x2 - cam.x;
  ctx.moveTo(topCx - 180, 0); ctx.lineTo(topCx + 180, 0);
  ctx.lineTo(botCx + 180, H); ctx.lineTo(botCx - 180, H);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  // star + starbase
  const starS = toScreen(sys.star.x, sys.star.y);
  if (starS.x > -400 && starS.x < W + 400 && starS.y > -400 && starS.y < H + 400) drawSystemStar(ctx, sys.star, starS.x, starS.y);
  const baseS = toScreen(sys.starbase.x, sys.starbase.y);
  drawStarbase(ctx, sys.starbase, baseS.x, baseS.y, mission.time);
  ctx.fillStyle = 'rgba(190,230,255,0.8)';
  ctx.font = '12px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('STARBASE ANCHOR', baseS.x, baseS.y + sys.starbase.r + 18);
  // asteroids
  ctx.fillStyle = '#8d8578';
  for (const rock of asteroids) {
    const s = toScreen(rock.x, rock.y);
    if (s.x < -30 || s.x > W + 30 || s.y < -30 || s.y > H + 30) continue;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(rock.seed + mission.time * rock.spin);
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const rr = rock.r * (0.7 + ((rock.seed * (i + 3)) % 1) * 0.5);
      const vx = Math.cos(a) * rr, vy = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(vx, vy); else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.fillStyle = '#7d7668';
    ctx.fill();
    ctx.strokeStyle = 'rgba(230,225,210,0.35)';
    ctx.stroke();
    ctx.restore();
  }
  // route preview to the targeted site
  const { site: target } = nearestChartedSite(sys, mission.ship.x, mission.ship.y);
  const arrived = target && Math.hypot(target.x - mission.ship.x, target.y - mission.ship.y) < target.r + SCAN_RANGE_PAD;
  if ((mission.state === 'playing' || mission.state === 'chart') && !arrived) {
    drawRoutePreview(ctx, mission.ship, target, (x, y) => toScreen(x, y));
  }
  // planets
  for (const site of sys.sites) {
    if (!site.revealed) continue;
    const s = toScreen(site.x, site.y);
    if (s.x < -site.r * 2 || s.x > W + site.r * 2 || s.y < -site.r * 2 || s.y > H + site.r * 2) continue;
    drawPlanetSurface(ctx, site, s.x, s.y, site.r, starS.x, starS.y);
    ctx.font = 'bold 14px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = site.surveyed ? 'rgba(170,200,240,0.75)' : '#eaf4ff';
    if (mission.scan.site !== site) { // the scan readout names the site itself
      ctx.fillText(site.surveyed ? `${site.name} ✓` : site.name, s.x, s.y - site.r - 12);
    }
    if (mission.scan.site === site) drawScanPulse(ctx, mission.scan, site, s.x, s.y, mission.time);
  }
  // ship
  const shipS = toScreen(mission.ship.x, mission.ship.y);
  drawSurveyShip(ctx, mission.ship, shipS.x, shipS.y);
  return target;
}

// ---------- screens ----------
function drawTitle() {
  const cam = { x: 3050 - W / 2, y: 1180 - H / 2 };
  renderWorld(cam);
  ctx.fillStyle = 'rgba(3,5,12,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#eaf4ff';
  ctx.font = 'bold 54px ui-monospace, Menlo, monospace';
  ctx.fillText('STARFALL SURVEY', W / 2, H / 2 - 70);
  ctx.font = '19px ui-monospace, Menlo, monospace';
  ctx.fillStyle = '#a8c8ff';
  ctx.fillText('Chart a seeded star system. Price every route in fuel. Scan all eight sites.', W / 2, H / 2 - 28);
  ctx.fillText('Discoveries redraw the map: fuel caches, storm warnings, sites no chart knew.', W / 2, H / 2 + 2);
  ctx.font = '17px ui-monospace, Menlo, monospace';
  ctx.fillStyle = '#7fa8d8';
  ctx.fillText('A/D rotate · W thrust · S brake · E scan · C star chart · R restart', W / 2, H / 2 + 44);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 19px ui-monospace, Menlo, monospace';
  ctx.fillText('Press ENTER to launch', W / 2, H / 2 + 86);
}

function drawEnd() {
  const cam = cameraFor(mission.ship);
  renderWorld(cam);
  ctx.fillStyle = 'rgba(3,5,12,0.62)';
  ctx.fillRect(0, 0, W, H);
  const titles = {
    complete: ['SURVEY COMPLETE', '#8effc4', 'The chart is banked at Starbase Anchor. Every site has a name and a find.'],
    adrift: ['ADRIFT — OUT OF FUEL', '#ff9a8a', 'The tank is dry and the drift has stopped. The unsurveyed sites keep their secrets.'],
    lost: ['HULL LOST IN THE STORM BAND', '#ff9a8a', 'The ion band took the ship. The chart warned you where it lay.'],
  };
  const [title, color, sub] = titles[mission.state];
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.font = 'bold 44px ui-monospace, Menlo, monospace';
  ctx.fillText(title, W / 2, 150);
  ctx.font = '17px ui-monospace, Menlo, monospace';
  ctx.fillStyle = '#cfe2ff';
  ctx.fillText(sub, W / 2, 184);
  ctx.font = 'bold 19px ui-monospace, Menlo, monospace';
  ctx.fillStyle = '#eaf4ff';
  ctx.fillText(`FINAL DATA ${mission.log.totalData} · SURVEYED ${surveyedCount(mission.system)}/${totalSites(mission.system)} · FUEL LEFT ${Math.round(mission.ship.fuel)} · CLOCK ${formatMissionClock(mission.clock)}`, W / 2, 226);
  ctx.font = 'bold 15px ui-monospace, Menlo, monospace';
  ctx.fillStyle = '#ffd94d';
  ctx.fillText('SURVEY LOG', W / 2, 268);
  ctx.font = '15px ui-monospace, Menlo, monospace';
  mission.log.entries.forEach((e, i) => {
    const y = 296 + i * 24;
    ctx.fillStyle = '#ffd94d';
    ctx.fillText(e.stamp, W / 2 - 250, y);
    ctx.fillStyle = '#eaf4ff';
    ctx.textAlign = 'left';
    ctx.fillText(`${e.site} — ${e.discovery}`, W / 2 - 170, y);
    ctx.fillStyle = '#8effc4';
    ctx.fillText(`+${e.data} DATA`, W / 2 + 190, y);
    ctx.textAlign = 'center';
  });
  ctx.fillStyle = '#7fa8d8';
  ctx.font = '16px ui-monospace, Menlo, monospace';
  ctx.fillText('Press R to fly again', W / 2, H - 42);
}

function render() {
  if (mission.state === 'title') { drawTitle(); return; }
  if (mission.state === 'complete' || mission.state === 'adrift' || mission.state === 'lost') { drawEnd(); return; }
  if (mission.chartOpen) {
    drawStarSystemChart(ctx, mission.system, mission.ship, mission.log, W, H);
    return;
  }
  const cam = cameraFor(mission.ship);
  const target = renderWorld(cam);
  const near = (() => {
    const s = mission.scan.site;
    if (s) return s;
    let best = null, bd = Infinity;
    for (const site of mission.system.sites) {
      if (!site.revealed) continue;
      const d = Math.hypot(site.x - mission.ship.x, site.y - mission.ship.y);
      if (d < bd) { bd = d; best = site; }
    }
    return best;
  })();
  drawFlightHud(ctx, mission, target, W);
  drawDiscoveryLog(ctx, mission.log, W - 356, 76, 342, 6);
  drawSiteDataCard(ctx, near, mission.ship, H);
  drawDiscoveryBanner(ctx, mission.scan, W);
  ctx.fillStyle = 'rgba(200,220,250,0.55)';
  ctx.font = '13px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('A/D rotate · W thrust · S brake · E scan (in ring) · C chart', W / 2, H - 12);
}

// ---------- loop ----------
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  mission.time += dt;
  if (mission.state === 'title' && pressed.start) mission.state = 'playing';
  if ((mission.state === 'complete' || mission.state === 'adrift' || mission.state === 'lost') && pressed.restart) {
    mission = createMission();
    mission.state = 'playing';
  }
  if (mission.state === 'playing' && pressed.chart) mission.chartOpen = !mission.chartOpen;
  pressed.start = pressed.chart = pressed.restart = false;
  if (mission.state === 'playing' && !mission.chartOpen) stepMission(dt);
  render();
  requestAnimationFrame(loop);
}

// ---------- screenshot scenes (deterministic states of the real game) ----------
function stageSurveyed(name, stamp) {
  const site = mission.system.sites.find((s) => s.name === name);
  site.surveyed = true;
  mission.log.entries.push({ stamp, site: site.name, discovery: site.discovery, data: site.dataValue });
  mission.log.totalData += site.dataValue;
  return site;
}

function stageShip(x, y, angle, fuel) {
  mission.ship.x = x; mission.ship.y = y;
  mission.ship.angle = angle;
  mission.ship.vx = 0; mission.ship.vy = 0;
  mission.ship.fuel = fuel;
}

function setupShotScenes() {
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  if (!shot) return false;
  mission.state = 'playing';
  if (shot === 'cover') {
    stageSurveyed('FROSTVEIL', 'T+01:15');
    stageSurveyed('AZURE DEEP', 'T+03:40');
    stageSurveyed('DUNESPAN', 'T+05:05');
    stageShip(2620, 1330, -0.42, 64);
    mission.clock = 372;
    mission.ship.thrusting = true;
    for (let i = 0; i < 26; i++) { // a lived-in exhaust trail
      mission.ship.particles.push({
        x: 2620 - Math.cos(-0.42) * (26 + i * 9), y: 1330 - Math.sin(-0.42) * (26 + i * 9),
        vx: 0, vy: 0, life: 1, age: i / 26 * 0.9,
      });
    }
  } else if (shot === 'scan') {
    stageSurveyed('FROSTVEIL', 'T+01:15');
    const p = mission.system.sites.find((s) => s.name === 'PRISMERE');
    stageShip(p.x + 118, p.y + 46, 2.6, 82);
    mission.clock = 204;
    mission.scan.active = true;
    mission.scan.site = p;
    mission.scan.progress = 0.68;
  } else if (shot === 'chart') {
    stageSurveyed('DUNESPAN', 'T+01:02');
    stageSurveyed('PRISMERE', 'T+02:48');
    stageSurveyed('FROSTVEIL', 'T+04:10');
    stageSurveyed('GALEHOLD', 'T+05:40');
    const hidden = mission.system.sites.find((s) => !s.revealed);
    if (hidden) hidden.revealed = true;
    stageShip(2100, 1200, -0.9, 47);
    mission.clock = 356;
    mission.chartOpen = true;
  } else if (shot === 'discovery') {
    stageSurveyed('FROSTVEIL', 'T+02:05');
    const g = stageSurveyed('GALEHOLD', 'T+05:40');
    const hidden = mission.system.sites.find((s) => !s.revealed);
    if (hidden) hidden.revealed = true;
    stageShip(g.x - 128, g.y + 74, 0.5, 71);
    mission.clock = 342;
    mission.scan.banner = {
      discovery: g.discovery.toUpperCase(),
      consequence: discoveryConsequence(g, mission.system, 'THESPERIA'),
    };
    mission.scan.bannerAge = 0.6;
  }
  let frames = 0;
  (function markReady() {
    render();
    if (++frames >= 3) { window.__shotReady = true; return; }
    requestAnimationFrame(markReady);
  })();
  return true;
}

if (!setupShotScenes()) requestAnimationFrame(loop);
