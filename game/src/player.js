// The forager: position, health, hunger, and walking into things.
// Hunger is the clock that never stops; starving is what turns it lethal.
import {
  TILE, WORLD_W, WORLD_H, PLAYER_SPEED, PLAYER_RADIUS, HEALTH_MAX,
  HUNGER_MAX, HUNGER_DRAIN, HUNGER_RAIN_MULT, STARVE_DRAIN, REGEN_RATE,
  REGEN_HUNGER_MIN, WEATHER_RAIN,
} from './config.js';

export function createPlayer() {
  const player = {
    x: (WORLD_W / 2) * TILE,
    y: (WORLD_H / 2) * TILE,
    vx: 0,
    vy: 0,
    facing: 1,
    health: HEALTH_MAX,
    hunger: 82,
    walkCycle: 0,
    swingTimer: 0,
    hurtTimer: 0,
    dead: false,
    reset() {
      player.x = (WORLD_W / 2) * TILE;
      player.y = (WORLD_H / 2) * TILE;
      player.vx = 0;
      player.vy = 0;
      player.facing = 1;
      player.health = HEALTH_MAX;
      player.hunger = 82;
      player.walkCycle = 0;
      player.swingTimer = 0;
      player.hurtTimer = 0;
      player.dead = false;
    },
  };
  return player;
}

function collides(world, x, y) {
  const r = PLAYER_RADIUS;
  const corners = [
    [x - r, y - r], [x + r, y - r], [x - r, y + r], [x + r, y + r],
  ];
  for (const [cx, cy] of corners) {
    if (world.isBlocked(Math.floor(cx / TILE), Math.floor(cy / TILE))) return true;
  }
  return false;
}

/** Move along one axis at a time so the forager slides along trees and walls. */
export function movePlayer(player, world, moveX, moveY, dt) {
  const length = Math.hypot(moveX, moveY);
  if (length > 0) {
    const nx = (moveX / length) * PLAYER_SPEED * dt;
    const ny = (moveY / length) * PLAYER_SPEED * dt;
    if (!collides(world, player.x + nx, player.y)) player.x += nx;
    if (!collides(world, player.x, player.y + ny)) player.y += ny;
    if (moveX !== 0) player.facing = moveX > 0 ? 1 : -1;
    player.walkCycle += dt * 9;
    player.vx = nx / Math.max(dt, 0.0001);
    player.vy = ny / Math.max(dt, 0.0001);
  } else {
    player.vx = 0;
    player.vy = 0;
  }
  player.x = Math.max(PLAYER_RADIUS, Math.min(WORLD_W * TILE - PLAYER_RADIUS, player.x));
  player.y = Math.max(PLAYER_RADIUS, Math.min(WORLD_H * TILE - PLAYER_RADIUS, player.y));
}

/** One step of the body: hunger falls, an empty belly bites, a full one mends. */
export function stepBody(player, world, dt) {
  const drain = HUNGER_DRAIN * (world.weather === WEATHER_RAIN ? HUNGER_RAIN_MULT : 1);
  player.hunger = Math.max(0, player.hunger - drain * dt);
  if (player.hunger <= 0) {
    player.health = Math.max(0, player.health - STARVE_DRAIN * dt);
  } else if (player.hunger >= REGEN_HUNGER_MIN && player.health > 0) {
    player.health = Math.min(HEALTH_MAX, player.health + REGEN_RATE * dt);
  }
  player.swingTimer = Math.max(0, player.swingTimer - dt);
  player.hurtTimer = Math.max(0, player.hurtTimer - dt);
  if (player.health <= 0) player.dead = true;
}

export function hurtPlayer(player, amount, fromX, fromY) {
  if (player.dead) return;
  player.health = Math.max(0, player.health - amount);
  player.hurtTimer = 0.35;
  const dx = player.x - fromX;
  const dy = player.y - fromY;
  const dist = Math.max(1, Math.hypot(dx, dy));
  player.x += (dx / dist) * 10;
  player.y += (dy / dist) * 10;
  if (player.health <= 0) player.dead = true;
}

export function feedPlayer(player, amount) {
  player.hunger = Math.min(HUNGER_MAX, player.hunger + amount);
}
