// The staged scenes behind ?shot=day|built|night|title. Each one arranges the
// real world, pack, and clock into a fixed moment, so the same seed always
// photographs the same frame: gathering by day, a built camp, and the night
// the fire has to hold back.
import { TILE, WORLD_W, WORLD_H, TILE_TREE, TILE_GRASS, FIRE_LIGHT_RADIUS, WEATHER_CLEAR } from './config.js';
import { tileCenter } from './world.js';
import { KIND_GLOAMLING, KIND_STALKER } from './threats.js';
import { SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function findTile(world, wanted, fromTx, fromTy, maxRadius = 14) {
  for (let r = 0; r <= maxRadius; r += 1) {
    for (let ty = fromTy - r; ty <= fromTy + r; ty += 1) {
      for (let tx = fromTx - r; tx <= fromTx + r; tx += 1) {
        if (world.tileAt(tx, ty) === wanted) return { tx, ty };
      }
    }
  }
  return { tx: fromTx, ty: fromTy };
}

function clearPatch(world, cx, cy) {
  for (let ty = cy - 1; ty <= cy + 1; ty += 1) {
    for (let tx = cx - 2; tx <= cx + 2; tx += 1) {
      world.setTile(tx, ty, TILE_GRASS);
    }
  }
}

function baseState(state) {
  state.world.reset();
  state.player.reset();
  state.bag.reset();
  state.threats.reset();
  state.popups.length = 0;
  state.message = { text: '', timer: 0 };
  state.target = null;
  state.time = 12.5;
  state.world.weather = WEATHER_CLEAR;
  state.world.weatherTimer = 999;
}

function stageDay(state) {
  baseState(state);
  const { world, player, bag } = state;
  world.timeOfDay = 0.38;
  world.day = 1;
  const tree = findTile(world, TILE_TREE, Math.floor(WORLD_W / 2), Math.floor(WORLD_H / 2));
  const centre = tileCenter(tree.tx, tree.ty);
  player.x = centre.x - TILE;
  player.y = centre.y + 6;
  player.facing = 1;
  player.swingTimer = 0.16;
  player.health = 92;
  player.hunger = 74;
  bag.wood = 4;
  bag.stone = 2;
  bag.berry = 3;
  bag.fiber = 2;
  bag.gathered = 11;
  state.target = { tx: tree.tx, ty: tree.ty };
  state.popups.push({ x: centre.x, y: centre.y - 18, text: '+1 Wood', life: 0.85 });
  state.message = { text: 'Chop trees, mine stone, pick berries — then build before dark', timer: 99 };
  return { screen: SCREEN_PLAY, best: 0 };
}

function stageBuilt(state) {
  baseState(state);
  const { world, player, bag } = state;
  world.timeOfDay = 0.6;
  world.day = 1;
  const cx = Math.floor(WORLD_W / 2);
  const cy = Math.floor(WORLD_H / 2);
  clearPatch(world, cx, cy);
  const fireCentre = tileCenter(cx, cy);
  world.campfires.push({ x: fireCentre.x, y: fireCentre.y, tx: cx, ty: cy, flicker: 0 });
  world.walls.add(world.key(cx - 2, cy - 1));
  world.walls.add(world.key(cx - 1, cy - 1));
  world.walls.add(world.key(cx, cy - 1));
  world.walls.add(world.key(cx + 2, cy));
  player.x = fireCentre.x + TILE;
  player.y = fireCentre.y + 10;
  player.facing = -1;
  player.health = 88;
  player.hunger = 66;
  bag.wood = 1;
  bag.stone = 0;
  bag.berry = 2;
  bag.fiber = 1;
  bag.bandage = 1;
  bag.gathered = 14;
  bag.built = 5;
  state.message = { text: 'Campfire lit and walls raised — ready for the night', timer: 99 };
  return { screen: SCREEN_PLAY, best: 0 };
}

function stageNight(state) {
  baseState(state);
  const { world, player, bag, threats } = state;
  world.timeOfDay = 0.02;
  world.day = 2;
  const cx = Math.floor(WORLD_W / 2);
  const cy = Math.floor(WORLD_H / 2);
  clearPatch(world, cx, cy);
  const fireCentre = tileCenter(cx, cy);
  world.campfires.push({ x: fireCentre.x, y: fireCentre.y, tx: cx, ty: cy, flicker: 0 });
  world.walls.add(world.key(cx - 2, cy - 1));
  world.walls.add(world.key(cx - 1, cy - 1));
  world.walls.add(world.key(cx, cy - 1));
  player.x = fireCentre.x + TILE * 1.4;
  player.y = fireCentre.y + 12;
  player.facing = 1;
  player.health = 76;
  player.hunger = 48;
  bag.wood = 2;
  bag.stone = 1;
  bag.berry = 1;
  bag.fiber = 0;
  bag.bandage = 1;
  bag.gathered = 19;
  bag.built = 6;
  const edge = FIRE_LIGHT_RADIUS + 34;
  threats.list.push(
    { kind: KIND_GLOAMLING, x: fireCentre.x + edge, y: fireCentre.y - 30, vx: 0, vy: 0, radius: 13, speed: 82, damage: 8, health: 3, hitCooldown: 0, wobble: 1.2, fade: 1 },
    { kind: KIND_GLOAMLING, x: fireCentre.x + edge - 44, y: fireCentre.y + 66, vx: 0, vy: 0, radius: 13, speed: 82, damage: 8, health: 3, hitCooldown: 0, wobble: 3.4, fade: 1 },
    { kind: KIND_STALKER, x: fireCentre.x - edge + 10, y: fireCentre.y - 52, vx: 0, vy: 0, radius: 17, speed: 54, damage: 16, health: 6, hitCooldown: 0, wobble: 0.6, fade: 1 },
  );
  state.message = { text: 'Night 2 — the fire holds them at its edge', timer: 99 };
  return { screen: SCREEN_PLAY, best: 0 };
}

function stageTitle(state) {
  baseState(state);
  state.world.timeOfDay = 0.36;
  state.world.day = 1;
  state.player.health = 100;
  state.player.hunger = 82;
  return { screen: SCREEN_TITLE, best: 3 };
}

/** Set `state` to the named scene and return the screen to draw over it. */
export function stageShot(name, state) {
  if (name === 'built') return stageBuilt(state);
  if (name === 'night') return stageNight(state);
  if (name === 'title') return stageTitle(state);
  return stageDay(state);
}
