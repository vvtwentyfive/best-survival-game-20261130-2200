// The vale itself: a seeded tile world, the day/night clock, and the weather.
// Everything random flows from one seeded generator so a seed always grows
// the same hollow, which is what makes the staged screenshots repeatable.
import {
  TILE, WORLD_W, WORLD_H, DAY_SECONDS, DAY_START, DAWN, DUSK,
  NIGHT_START, NIGHT_END, WEATHER_SECONDS, WEATHER_CLEAR, WEATHER_RAIN,
  WEATHER_FOG, WEATHER_WIND, TILE_GRASS, TILE_TREE, TILE_ROCK, TILE_BUSH,
  TILE_TUFT, TILE_WATER, BUSH_REGROW_SECONDS,
} from './config.js';

/** Small fast seeded generator (mulberry32); the same seed, the same stream. */
export function createRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const WEATHERS = [WEATHER_CLEAR, WEATHER_CLEAR, WEATHER_RAIN, WEATHER_FOG, WEATHER_WIND];

export function createWorld(random) {
  const tiles = new Uint8Array(WORLD_W * WORLD_H);
  const nodeHealth = new Map();
  const regrow = new Map();
  const walls = new Set();
  const campfires = [];

  const world = {
    tiles,
    nodeHealth,
    regrow,
    walls,
    campfires,
    timeOfDay: DAY_START,
    day: 1,
    weather: WEATHER_CLEAR,
    weatherTimer: WEATHER_SECONDS,
    weatherSeed: 0,
    random,
    reset() {
      tiles.fill(TILE_GRASS);
      nodeHealth.clear();
      regrow.clear();
      walls.clear();
      campfires.length = 0;
      world.timeOfDay = DAY_START;
      world.day = 1;
      world.weather = WEATHER_CLEAR;
      world.weatherTimer = WEATHER_SECONDS;
      growVale();
    },
    tileAt(tx, ty) {
      if (tx < 0 || ty < 0 || tx >= WORLD_W || ty >= WORLD_H) return TILE_WATER;
      return tiles[ty * WORLD_W + tx];
    },
    setTile(tx, ty, kind) {
      if (tx < 0 || ty < 0 || tx >= WORLD_W || ty >= WORLD_H) return;
      tiles[ty * WORLD_W + tx] = kind;
    },
    key(tx, ty) {
      return ty * WORLD_W + tx;
    },
    isBlocked(tx, ty) {
      const kind = world.tileAt(tx, ty);
      if (kind === TILE_TREE || kind === TILE_ROCK || kind === TILE_WATER) return true;
      return walls.has(world.key(tx, ty));
    },
    isNight() {
      return world.timeOfDay >= NIGHT_START || world.timeOfDay < NIGHT_END;
    },
    /** 0 at deep night, 1 at full day; eases through dawn and dusk. */
    lightLevel() {
      const t = world.timeOfDay;
      if (t >= DAWN && t <= DUSK) {
        const edge = Math.min((t - DAWN) / 0.07, (DUSK - t) / 0.07, 1);
        return 0.25 + 0.75 * Math.max(0, edge);
      }
      return 0.08;
    },
    phaseName() {
      const t = world.timeOfDay;
      if (t < DAWN) return 'Night';
      if (t < 0.42) return 'Morning';
      if (t < 0.62) return 'Midday';
      if (t < DUSK) return 'Afternoon';
      if (t < NIGHT_START) return 'Dusk';
      return 'Night';
    },
    clockText() {
      const hours = Math.floor(world.timeOfDay * 24);
      const minutes = Math.floor((world.timeOfDay * 24 - hours) * 60);
      return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
    },
    stepClock(dt) {
      const before = world.timeOfDay;
      world.timeOfDay += dt / DAY_SECONDS;
      if (world.timeOfDay >= 1) {
        world.timeOfDay -= 1;
        world.day += 1;
      }
      const crossedDawn = before < DAWN && world.timeOfDay >= DAWN;
      const crossedDusk = before < NIGHT_START && world.timeOfDay >= NIGHT_START;
      world.weatherTimer -= dt;
      if (world.weatherTimer <= 0) {
        world.weatherTimer = WEATHER_SECONDS;
        world.weather = WEATHERS[Math.floor(random() * WEATHERS.length)];
      }
      for (const [key, left] of regrow) {
        const next = left - dt;
        if (next <= 0) {
          regrow.delete(key);
          tiles[key] = TILE_BUSH;
        } else {
          regrow.set(key, next);
        }
      }
      return { crossedDawn, crossedDusk };
    },
    nearestCampfire(x, y) {
      let best = null;
      let bestDist = Infinity;
      for (const fire of campfires) {
        const dx = fire.x - x;
        const dy = fire.y - y;
        const dist = Math.hypot(dx, dy);
        if (dist < bestDist) {
          bestDist = dist;
          best = fire;
        }
      }
      return { fire: best, distance: bestDist };
    },
  };

  function growVale() {
    // A pond in the south-west corner and a stream edge along the south.
    for (let ty = 0; ty < WORLD_H; ty += 1) {
      for (let tx = 0; tx < WORLD_W; tx += 1) {
        const dx = tx - 7;
        const dy = ty - (WORLD_H - 6);
        if (dx * dx + dy * dy * 2.2 < 26) tiles[ty * WORLD_W + tx] = TILE_WATER;
        if (ty === WORLD_H - 1 && tx > 16 && tx < 40) tiles[ty * WORLD_W + tx] = TILE_WATER;
      }
    }
    const scatter = (kind, count) => {
      let placed = 0;
      let guard = 0;
      while (placed < count && guard < count * 40) {
        guard += 1;
        const tx = 1 + Math.floor(random() * (WORLD_W - 2));
        const ty = 1 + Math.floor(random() * (WORLD_H - 2));
        const idx = ty * WORLD_W + tx;
        if (tiles[idx] !== TILE_GRASS) continue;
        const cx = tx - WORLD_W / 2;
        const cy = ty - WORLD_H / 2;
        if (cx * cx + cy * cy < 9) continue;
        tiles[idx] = kind;
        placed += 1;
      }
    };
    scatter(TILE_TREE, 150);
    scatter(TILE_ROCK, 64);
    scatter(TILE_BUSH, 52);
    scatter(TILE_TUFT, 90);
  }

  world.reset();
  return world;
}

/** Centre pixel of a tile, for placing things that live on the grid. */
export function tileCenter(tx, ty) {
  return { x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 };
}
