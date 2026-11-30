// Boot and the one loop: fixed 1/60 steps, four screens (title, play,
// paused, game over), and the survival rules wired together — walk, gather,
// build, eat, and last until dawn.
//
// ?seed=N fixes the vale. ?shot=day|built|night|title (with &seed=N) stages
// that scene instead of running the loop and sets window.__shotReady.
import { STEP, BEST_KEY, TILE_TREE, TILE_ROCK } from './config.js';
import { createRandom, createWorld } from './world.js';
import { createPlayer, movePlayer, stepBody } from './player.js';
import {
  createBag, nearestGatherable, gatherHit, buildCampfire, buildWall,
  craftBandage, useBandage, eatBerry,
} from './gather.js';
import { createThreats, stepThreats } from './threats.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import {
  playChop, playMine, playPickup, playEat, playBuild, playHurt, playDenied,
  playNightSting, playDawnChime, playGameOver, playClick,
} from './audio.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const world = createWorld(random);
const player = createPlayer();
const bag = createBag();
const threats = createThreats();
const renderer = createRenderer(canvas);

const state = {
  world,
  player,
  bag,
  threats,
  popups: [],
  message: { text: '', timer: 0 },
  target: null,
  time: 0,
};

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off; the best then lasts this visit only.
  }
}

function say(text, seconds = 3.2) {
  state.message = { text, timer: seconds };
}

function addPopup(x, y, text) {
  state.popups.push({ x, y, text, life: 1 });
}

function runShot(name) {
  const scene = stageShot(name, state);
  let painted = 0;
  function paint() {
    renderer.draw(state, scene.screen, scene.best, true);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    player.reset();
    bag.reset();
    threats.reset();
    state.popups.length = 0;
    state.time = 0;
    accumulator = 0;
    screen = SCREEN_PLAY;
    say('Day 1 — gather wood and stone, light a fire before dark');
    announce('Playing. Day 1. Gather, build, survive the night.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.day > best) {
      best = world.day;
      saveBest(best);
    }
    playGameOver();
    announce(`Game over. Survived ${world.day} days. Best ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      playClick();
      startGame();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function tryGather() {
    const target = nearestGatherable(world, player);
    state.target = target;
    player.swingTimer = 0.28;
    const event = gatherHit(world, bag, target);
    if (!event) {
      say('Nothing to gather here — stand by a tree, rock, bush, or tuft');
      return;
    }
    if (event.type === 'chip') {
      if (target.kind === TILE_TREE) playChop();
      else if (target.kind === TILE_ROCK) playMine();
      else playPickup();
    } else {
      playPickup();
      addPopup(event.x, event.y - 16, event.label);
    }
  }

  function reportBuild(result, okSound) {
    if (result.ok) {
      okSound();
      say(result.label);
      if (result.x !== undefined) addPopup(result.x, result.y - 16, result.label);
    } else {
      playDenied();
      say(result.reason);
    }
  }

  function step() {
    state.time += STEP;
    if (screen === SCREEN_TITLE) {
      world.stepClock(STEP);
      return;
    }
    const move = input.moveVector();
    movePlayer(player, world, move.x, move.y, STEP);
    stepBody(player, world, STEP);
    const clock = world.stepClock(STEP);
    if (clock.crossedDusk) {
      playNightSting();
      say('Night falls — get to the firelight', 4);
      announce('Night has fallen.');
    }
    if (clock.crossedDawn) {
      playDawnChime();
      say(`Dawn of Day ${world.day} — you made it through`, 4);
      announce(`Dawn. Day ${world.day}.`);
    }
    state.target = nearestGatherable(world, player);
    if (input.wasPressed('e') || input.takeClick()) tryGather();
    if (input.wasPressed('f')) reportBuild(eatBerry(world, bag, player), playEat);
    if (input.wasPressed('1')) reportBuild(buildCampfire(world, bag, player), playBuild);
    if (input.wasPressed('2')) reportBuild(buildWall(world, bag, player), playBuild);
    if (input.wasPressed('b')) reportBuild(craftBandage(bag), playBuild);
    if (input.wasPressed('h')) reportBuild(useBandage(bag, player), playEat);
    if (stepThreats(threats, world, player, STEP, random)) {
      playHurt();
      announce(`Bitten. Health ${Math.ceil(player.health)}.`);
    }
    for (let i = state.popups.length - 1; i >= 0; i -= 1) {
      state.popups[i].life -= STEP * 0.9;
      if (state.popups[i].life <= 0) state.popups.splice(i, 1);
    }
    if (state.message.timer > 0) {
      state.message.timer -= STEP;
      if (state.message.timer <= 0) state.message.text = '';
    }
    if (player.dead) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    input.endFrame();
    renderer.draw(state, screen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Emberhollow. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
