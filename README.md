# Emberhollow

[![Bounty](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Rank](https://make.fun/badge/best-survival-game-20261130-2200/vvtwentyfive/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Reward](https://make.fun/badge/best-survival-game-20261130-2200/vvtwentyfive/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

**Emberhollow** — gather by day, build before dusk, and stay by the fire after dark: a small original survival game where hunger never stops and neither do the things that come out at night.

## How to play

Open `game/index.html` in a desktop browser (or serve the folder with any static server). No network, no installs.

- **WASD / Arrow keys** — walk the vale
- **E or mouse click** — gather: chop trees for wood, mine rocks for stone, pick berry bushes, pull fiber tufts
- **F** — eat a berry (worth more when eaten beside a campfire — it cooks as you eat)
- **1** — build a campfire (3 wood + 2 stone); its light keeps night creatures at the rim
- **2** — build a log wall (2 wood + 1 fiber); walls block what firelight only slows
- **B** — weave a bandage (2 fiber); **H** — use a bandage to heal
- **Esc / P** — pause; **Space / click** — start and restart

Hunger drains all day and faster in the rain; an empty belly drains health, a full one slowly mends it. At night, quick Gloamlings and tall Hollow Stalkers hunt you — firelight and walls are how you answer them. Survive as many days as you can; the score is days survived, with gathered and built counts on the game-over screen.

## Layout

- `game/` — the playable static game (vanilla canvas 2D, ES modules, WebAudio sounds, no libraries)
- `game/src/` — one job per file: `config.js` (tuning), `world.js` (tiles, day/night clock, weather), `player.js` (health, hunger, movement), `gather.js` (gathering, pack, building), `threats.js` (night creatures), `hud.js` (bars, hotbar, clock), `render.js` (painting and screens), `audio.js` (generated sounds), `input.js`, `shots.js` (staged screenshot scenes), `main.js` (the loop)
- `screenshots/` — real renders of the game (day gathering, built camp, night threat, title)
- `main.ts` — copies `game/` and `screenshots/` to the output and writes `dossier.json`
- `vendor/makefun-game.ts` — the make.fun library, copied unchanged from the kit

Screenshots are staged deterministically: `game/index.html?shot=day|built|night|title&seed=1` renders a fixed scene and sets `window.__shotReady`.

## License

MIT — see `LICENSE`.
