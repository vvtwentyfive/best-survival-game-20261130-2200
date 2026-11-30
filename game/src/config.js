// Emberhollow tuning: every number the game balances on lives here, so the
// other modules read like rules instead of arithmetic. Distances are pixels,
// times are seconds, the day clock is a fraction of a full day (0 = midnight).

export const TILE = 32;
export const WORLD_W = 56;
export const WORLD_H = 36;
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const STEP = 1 / 60;

export const DAY_SECONDS = 160;
export const DAY_START = 0.3;
export const DAWN = 0.25;
export const DUSK = 0.75;
export const NIGHT_START = 0.8;
export const NIGHT_END = 0.2;

export const PLAYER_SPEED = 158;
export const PLAYER_RADIUS = 11;
export const REACH = 50;

export const HEALTH_MAX = 100;
export const HUNGER_MAX = 100;
export const HUNGER_DRAIN = 0.5;
export const HUNGER_RAIN_MULT = 1.35;
export const STARVE_DRAIN = 2.2;
export const REGEN_RATE = 0.9;
export const REGEN_HUNGER_MIN = 55;

export const EAT_RAW = 22;
export const EAT_COOKED = 38;
export const BANDAGE_HEAL = 26;

export const COST_CAMPFIRE = { wood: 3, stone: 2 };
export const COST_WALL = { wood: 2, fiber: 1 };
export const COST_BANDAGE = { fiber: 2 };

export const FIRE_LIGHT_RADIUS = 168;
export const LANTERN_RADIUS = 92;

export const NODE_HITS = { tree: 3, rock: 3, bush: 1, tuft: 1 };
export const NODE_YIELD = { tree: 'wood', rock: 'stone', bush: 'berry', tuft: 'fiber' };
export const BUSH_REGROW_SECONDS = 45;

export const GLOAMLING = { speed: 82, damage: 8, radius: 13, health: 3 };
export const STALKER = { speed: 54, damage: 16, radius: 17, health: 6 };
export const THREAT_SPAWN_SECONDS = 7;
export const THREAT_HIT_COOLDOWN = 0.85;
export const THREAT_BASE_CAP = 3;

export const WEATHER_SECONDS = 42;
export const BEST_KEY = 'emberhollow-best-days';

export const TILE_GRASS = 0;
export const TILE_TREE = 1;
export const TILE_ROCK = 2;
export const TILE_BUSH = 3;
export const TILE_TUFT = 4;
export const TILE_WATER = 5;

export const WEATHER_CLEAR = 'clear';
export const WEATHER_RAIN = 'rain';
export const WEATHER_FOG = 'fog';
export const WEATHER_WIND = 'wind';
