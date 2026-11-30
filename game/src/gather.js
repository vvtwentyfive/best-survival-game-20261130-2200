// Gathering, the pack, and building: chop, mine, pick, then spend what you
// carried on fire, walls, and bandages. Every build trades one resource
// against a danger, which is the choice at the heart of the game.
import {
  TILE, REACH, NODE_HITS, NODE_YIELD, BUSH_REGROW_SECONDS, TILE_TREE,
  TILE_ROCK, TILE_BUSH, TILE_TUFT, TILE_GRASS, COST_CAMPFIRE, COST_WALL,
  COST_BANDAGE, EAT_RAW, EAT_COOKED, BANDAGE_HEAL, FIRE_LIGHT_RADIUS,
  HEALTH_MAX,
} from './config.js';
import { tileCenter } from './world.js';
import { feedPlayer } from './player.js';

const KIND_NAME = { [TILE_TREE]: 'tree', [TILE_ROCK]: 'rock', [TILE_BUSH]: 'bush', [TILE_TUFT]: 'tuft' };
const ITEM_LABEL = { wood: 'Wood', stone: 'Stone', berry: 'Berry', fiber: 'Fiber' };

export function createBag() {
  return {
    wood: 0,
    stone: 0,
    berry: 0,
    fiber: 0,
    bandage: 0,
    gathered: 0,
    built: 0,
    reset() {
      this.wood = 0;
      this.stone = 0;
      this.berry = 0;
      this.fiber = 0;
      this.bandage = 0;
      this.gathered = 0;
      this.built = 0;
    },
  };
}

export function canAfford(bag, cost) {
  return Object.entries(cost).every(([item, need]) => bag[item] >= need);
}

export function payCost(bag, cost) {
  for (const [item, need] of Object.entries(cost)) bag[item] -= need;
}

/** The nearest thing worth swinging at, or null when the vale is bare nearby. */
export function nearestGatherable(world, player) {
  const ptx = Math.floor(player.x / TILE);
  const pty = Math.floor(player.y / TILE);
  let best = null;
  let bestDist = REACH;
  for (let ty = pty - 2; ty <= pty + 2; ty += 1) {
    for (let tx = ptx - 2; tx <= ptx + 2; tx += 1) {
      const kind = world.tileAt(tx, ty);
      const name = KIND_NAME[kind];
      if (!name) continue;
      const centre = tileCenter(tx, ty);
      const dist = Math.hypot(centre.x - player.x, centre.y - player.y);
      if (dist < bestDist) {
        bestDist = dist;
        best = { tx, ty, kind, name, x: centre.x, y: centre.y };
      }
    }
  }
  return best;
}

/**
 * One swing at a node. Returns a small event the caller turns into sound and
 * floating text: a chip, a pickup, or nothing when there is nothing to hit.
 */
export function gatherHit(world, bag, target) {
  if (!target) return null;
  const key = world.key(target.tx, target.ty);
  const hitsLeft = (world.nodeHealth.get(key) ?? NODE_HITS[target.name]) - 1;
  if (hitsLeft > 0) {
    world.nodeHealth.set(key, hitsLeft);
    return { type: 'chip', x: target.x, y: target.y, name: target.name };
  }
  world.nodeHealth.delete(key);
  const item = NODE_YIELD[target.name];
  const amount = target.name === 'bush' ? 2 : 1;
  bag[item] += amount;
  bag.gathered += amount;
  if (target.name === 'bush') {
    world.setTile(target.tx, target.ty, TILE_GRASS);
    world.regrow.set(key, BUSH_REGROW_SECONDS);
  } else {
    world.setTile(target.tx, target.ty, TILE_GRASS);
  }
  return { type: 'pickup', x: target.x, y: target.y, item, amount, label: `+${amount} ${ITEM_LABEL[item]}` };
}

/** Place a campfire on the tile the forager faces; firelight is safety. */
export function buildCampfire(world, bag, player) {
  if (!canAfford(bag, COST_CAMPFIRE)) return { ok: false, reason: 'Needs 3 Wood + 2 Stone' };
  const tx = Math.floor(player.x / TILE) + player.facing;
  const ty = Math.floor(player.y / TILE);
  if (world.tileAt(tx, ty) !== TILE_GRASS || world.walls.has(world.key(tx, ty))) {
    return { ok: false, reason: 'No clear ground there' };
  }
  payCost(bag, COST_CAMPFIRE);
  bag.built += 1;
  const centre = tileCenter(tx, ty);
  world.campfires.push({ x: centre.x, y: centre.y, tx, ty, flicker: 0 });
  return { ok: true, x: centre.x, y: centre.y, label: 'Campfire lit' };
}

/** Place a log wall on the faced tile; walls stop things that fire only slows. */
export function buildWall(world, bag, player) {
  if (!canAfford(bag, COST_WALL)) return { ok: false, reason: 'Needs 2 Wood + 1 Fiber' };
  const tx = Math.floor(player.x / TILE) + player.facing;
  const ty = Math.floor(player.y / TILE);
  if (world.tileAt(tx, ty) !== TILE_GRASS || world.walls.has(world.key(tx, ty))) {
    return { ok: false, reason: 'No clear ground there' };
  }
  payCost(bag, COST_WALL);
  bag.built += 1;
  world.walls.add(world.key(tx, ty));
  const centre = tileCenter(tx, ty);
  return { ok: true, x: centre.x, y: centre.y, label: 'Wall raised' };
}

export function craftBandage(bag) {
  if (!canAfford(bag, COST_BANDAGE)) return { ok: false, reason: 'Needs 2 Fiber' };
  payCost(bag, COST_BANDAGE);
  bag.bandage += 1;
  bag.built += 1;
  return { ok: true, label: 'Bandage woven' };
}

export function useBandage(bag, player) {
  if (bag.bandage <= 0) return { ok: false, reason: 'No bandage in pack' };
  if (player.health >= HEALTH_MAX) return { ok: false, reason: 'Already whole' };
  bag.bandage -= 1;
  player.health = Math.min(HEALTH_MAX, player.health + BANDAGE_HEAL);
  return { ok: true, label: `+${BANDAGE_HEAL} Health` };
}

/** Berries by the fire cook as you eat: the same berry, worth more near flame. */
export function eatBerry(world, bag, player) {
  if (bag.berry <= 0) return { ok: false, reason: 'No berries in pack' };
  bag.berry -= 1;
  const near = world.nearestCampfire(player.x, player.y);
  const cooked = near.fire !== null && near.distance <= FIRE_LIGHT_RADIUS;
  feedPlayer(player, cooked ? EAT_COOKED : EAT_RAW);
  return { ok: true, cooked, label: cooked ? 'Warm berries, cooked by the fire' : 'Raw berries' };
}
