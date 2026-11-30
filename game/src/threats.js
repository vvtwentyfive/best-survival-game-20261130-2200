// What comes out after dark. Gloamlings are quick and small; Hollow Stalkers
// are tall, slow, and hit like falling timber. Both hate firelight and will
// circle at its edge rather than step inside, which is why the fire matters.
import {
  TILE, WORLD_W, WORLD_H, GLOAMLING, STALKER, THREAT_SPAWN_SECONDS,
  THREAT_HIT_COOLDOWN, THREAT_BASE_CAP, FIRE_LIGHT_RADIUS, WEATHER_FOG,
} from './config.js';
import { hurtPlayer } from './player.js';

export const KIND_GLOAMLING = 'gloamling';
export const KIND_STALKER = 'stalker';

export function createThreats() {
  return { list: [], spawnTimer: 2, reset() { this.list.length = 0; this.spawnTimer = 2; } };
}

function spawnOne(world, player, random) {
  const side = Math.floor(random() * 4);
  const margin = TILE * 2;
  let x = player.x;
  let y = player.y;
  if (side === 0) { x = player.x + (random() - 0.5) * 700; y = Math.max(margin, player.y - 430); }
  if (side === 1) { x = player.x + (random() - 0.5) * 700; y = Math.min(WORLD_H * TILE - margin, player.y + 430); }
  if (side === 2) { x = Math.max(margin, player.x - 620); y = player.y + (random() - 0.5) * 500; }
  if (side === 3) { x = Math.min(WORLD_W * TILE - margin, player.x + 620); y = player.y + (random() - 0.5) * 500; }
  const stalker = random() < 0.3;
  const spec = stalker ? STALKER : GLOAMLING;
  return {
    kind: stalker ? KIND_STALKER : KIND_GLOAMLING,
    x, y, vx: 0, vy: 0,
    radius: spec.radius,
    speed: spec.speed,
    damage: spec.damage,
    health: spec.health,
    hitCooldown: 0,
    wobble: random() * Math.PI * 2,
    fade: 1,
  };
}

function blockedAt(world, x, y) {
  return world.isBlocked(Math.floor(x / TILE), Math.floor(y / TILE));
}

/**
 * Advance every night creature. Returns true when one lands a hit, so the
 * caller can play the sound and flash the screen exactly once per bite.
 */
export function stepThreats(threats, world, player, dt, random) {
  let landedHit = false;
  const night = world.isNight();
  if (night && !player.dead) {
    threats.spawnTimer -= dt;
    const cap = THREAT_BASE_CAP + Math.min(4, world.day - 1);
    if (threats.spawnTimer <= 0 && threats.list.length < cap) {
      threats.list.push(spawnOne(world, player, random));
      threats.spawnTimer = THREAT_SPAWN_SECONDS;
    }
  }
  const fogBoost = world.weather === WEATHER_FOG ? 1.12 : 1;
  for (let i = threats.list.length - 1; i >= 0; i -= 1) {
    const foe = threats.list[i];
    foe.wobble += dt * 5;
    foe.hitCooldown = Math.max(0, foe.hitCooldown - dt);
    if (!night) {
      foe.fade -= dt * 1.4;
      if (foe.fade <= 0) threats.list.splice(i, 1);
      continue;
    }
    const dx = player.x - foe.x;
    const dy = player.y - foe.y;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const near = world.nearestCampfire(foe.x, foe.y);
    const inFirelight = near.fire !== null && near.distance < FIRE_LIGHT_RADIUS + 14;
    let mx = (dx / dist) * foe.speed * fogBoost;
    let my = (dy / dist) * foe.speed * fogBoost;
    if (inFirelight) {
      // Circle the light instead of entering it: tangent drift at the rim.
      const fx = foe.x - near.fire.x;
      const fy = foe.y - near.fire.y;
      const fd = Math.max(1, Math.hypot(fx, fy));
      mx = (fx / fd) * foe.speed * 0.5 + (-fy / fd) * foe.speed * 0.55;
      my = (fy / fd) * foe.speed * 0.5 + (fx / fd) * foe.speed * 0.55;
    }
    const nextX = foe.x + mx * dt;
    const nextY = foe.y + my * dt;
    if (!blockedAt(world, nextX, foe.y)) foe.x = nextX;
    if (!blockedAt(world, foe.x, nextY)) foe.y = nextY;
    foe.vx = mx;
    foe.vy = my;
    if (dist < foe.radius + 12 && foe.hitCooldown <= 0 && !player.dead) {
      hurtPlayer(player, foe.damage, foe.x, foe.y);
      foe.hitCooldown = THREAT_HIT_COOLDOWN;
      landedHit = true;
    }
  }
  return landedHit;
}
