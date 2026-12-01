# Emberwood — Survive the Night

A top-down survival game built for the make.fun bounty
[best-survival-game-20261130-2200](https://make.fun/bounty/best-survival-game-20261130-2200).

You are a forager in the pine woods. Gather wood and stone by day, pick
emberberries, build torches — and when night falls, keep to the firelight,
because the wolves hunt in the dark. Survive three nights to win.

## How to play

Open `game/index.html` in a desktop browser (or `node serve.ts` and visit
http://localhost:8080). Click to begin.

- **WASD / arrows** — move
- **Mouse click** — swing the axe (chop pines, mine boulders, fight wolves)
- **E** — gather emberberries from a bush
- **F** — eat a berry (restores hunger and a little health)
- **B** — build a torch (3 wood + 2 stone); its light keeps wolves away

Standing near the campfire slowly heals you while you are fed. Hunger drains
over time; at zero hunger you starve. Each day lasts 150 seconds.

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` into `$MAKEFUN_OUTPUT_DIR` and writes `dossier.json` with the
vendored make.fun library in `vendor/makefun-game.ts`. Screenshots are real
renders of the game's own code, staged by `game/src/shots.js`
(`?shot=start|day|night|build&seed=7`).
