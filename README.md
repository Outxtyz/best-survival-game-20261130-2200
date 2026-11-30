# Emberfall — Survive the Ashen Wilds

[![make.fun](https://img.shields.io/badge/make.fun-best--survival--game-ff6b35)](https://make.fun/c/best-survival-game-20261130-2200)
[![license](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![node](https://img.shields.io/badge/node-%3E%3D22.18-brightgreen)](https://nodejs.org)

A complete, original survival game that plays offline in a desktop browser
from its own static files. No build step, no network requests, no libraries.

## The game

You are a wanderer with a lantern, dropped in the Ashen Wilds. Survive
five days until the rescue flare at the dawn of day six.

- **Gather** — chop trees for wood, crack rocks for stone, pick berries and
  mushrooms with your axe (Space or click).
- **Eat** — hunger drains all day; berries, cooked meals and roasted meat
  fill it back up (Q / E). Starve and your health follows.
- **Build** — campfires (1) hold the night back, spike traps (2) bleed
  wolves, walls (3) block them, torches (4) widen your light. Cook meals
  (5) and meat (6) at a campfire, brew bandages (7) from mushrooms.
- **Survive the night** — shadow wolves hunt your lantern after dusk, more
  of them every night. A lit campfire keeps them circling at the edge;
  your axe and your traps are the rest of the answer.
- **Day and night** — a 100-second day: light, dusk, then darkness with
  fireflies, stars, and glowing wolf eyes. Each dawn survived scores +100.

## How to play

Serve `game/` with any static server and open `game/index.html`, or run
`node main.ts` to hand the game in (see below).

- **WASD / arrows** — move
- **Space / click** — swing the axe (gather, fight)
- **1–7** — pick a recipe; click to place buildings
- **Q** eat berry · **E** eat meal · **R** use bandage
- **P** pause · **M** mute

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json` with the
vendored `vendor/makefun-game.ts` library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are real renders of the game's own code, staged with
`?shot=start|play|end&seed=1` (see `shots.json`).
