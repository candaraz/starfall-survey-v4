// The survey ship: Newtonian flight. Thrust accelerates along the nose,
// nothing damps the velocity, so a burn you make now is a drift you must
// cancel later — and every burn is paid for in fuel.
export function createSurveyShip(x, y) {
  return {
    x, y, vx: 0, vy: 0, angle: -Math.PI / 2,
    fuel: 100, hull: 100, thrusting: false, particles: [],
  };
}

const THRUST = 340;         // px/s^2
const TURN = 3.4;           // rad/s
const FUEL_PER_SECOND = 4.2; // a full burn tank lasts ~24 s of thrust

export function updateSurveyShipFlight(ship, input, dt, random) {
  if (input.left) ship.angle -= TURN * dt;
  if (input.right) ship.angle += TURN * dt;
  ship.thrusting = false;
  if (input.up && ship.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * THRUST * dt;
    ship.vy += Math.sin(ship.angle) * THRUST * dt;
    ship.fuel = Math.max(0, ship.fuel - FUEL_PER_SECOND * dt);
    ship.thrusting = true;
    // exhaust particles trail behind the nozzle
    for (let i = 0; i < 3; i++) {
      ship.particles.push({
        x: ship.x - Math.cos(ship.angle) * 20,
        y: ship.y - Math.sin(ship.angle) * 20,
        vx: -Math.cos(ship.angle) * (120 + random() * 90) + (random() - 0.5) * 30,
        vy: -Math.sin(ship.angle) * (120 + random() * 90) + (random() - 0.5) * 30,
        life: 0.55, age: 0,
      });
    }
  }
  if (input.down) { // retro brake: cheap in fuel, slow to kill drift
    ship.vx -= ship.vx * Math.min(1, 1.6 * dt);
    ship.vy -= ship.vy * Math.min(1, 1.6 * dt);
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  for (const p of ship.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  ship.particles = ship.particles.filter((p) => p.age < p.life);
  return ship;
}

export function drawSurveyShip(ctx, ship, sx, sy) {
  // exhaust first, under the hull
  for (const p of ship.particles) {
    const t = 1 - p.age / p.life;
    ctx.fillStyle = `rgba(255,${140 + Math.floor(80 * t)},60,${(0.55 * t).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(p.x - ship.x + sx, p.y - ship.y + sy, 2.5 + 3.5 * (1 - t), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle);
  if (ship.thrusting) { // engine flame, flickering
    const flick = 14 + Math.random() * 9;
    const flame = ctx.createLinearGradient(-16, 0, -16 - flick, 0);
    flame.addColorStop(0, 'rgba(255,240,200,0.95)');
    flame.addColorStop(0.4, 'rgba(255,160,60,0.8)');
    flame.addColorStop(1, 'rgba(255,80,30,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-15, -5); ctx.lineTo(-16 - flick, 0); ctx.lineTo(-15, 5);
    ctx.closePath(); ctx.fill();
  }
  // hull: a silhouette you can name — long nose, swept wings, tail fins
  const hull = ctx.createLinearGradient(0, -10, 0, 10);
  hull.addColorStop(0, '#f2f7ff');
  hull.addColorStop(0.5, '#b9c9de');
  hull.addColorStop(1, '#5f748f');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(24, 0);            // nose
  ctx.lineTo(4, -6);
  ctx.lineTo(-8, -17);          // left wing
  ctx.lineTo(-12, -6);
  ctx.lineTo(-16, -9);          // left tail fin
  ctx.lineTo(-15, 0);
  ctx.lineTo(-16, 9);
  ctx.lineTo(-12, 6);
  ctx.lineTo(-8, 17);           // right wing
  ctx.lineTo(4, 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(16,28,48,0.85)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#7fe3ff';    // cockpit glow
  ctx.beginPath(); ctx.arc(10, 0, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff9a3c';    // wing-tip beacons
  ctx.beginPath(); ctx.arc(-8, -16, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-8, 16, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
