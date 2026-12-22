# makefun-best-kart-racer-game-20261222-1600-v1

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/lightxa/makefun-best-kart-racer-game-20261222-1600-v1/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/lightxa/makefun-best-kart-racer-game-20261222-1600-v1/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

Ember Bay Kart Club is an original sunset kart racer that runs offline in a desktop browser. Race three laps of the Ember Bay Circuit against seven named rivals, grab rainbow item boxes, drift corners to charge a boost, ride the glowing ember shortcut lane, and cross the chequered finish first. Items are weighted for comebacks: the further back you run, the stronger the box tends to be. Everything is drawn and synthesised in code, with no external assets and no network requests.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser.

## How to play

- Arrows or WASD: steer, accelerate and brake. Holding the mouse button also accelerates and steers toward the pointer.
- Shift while steering at speed: drift. Release after the charge bar turns teal for a drift boost.
- Space or E: use the held item. Ember Boost surges forward, Bubble Shield blocks one hit, Oil Slick drops behind you, and Spark Orb hunts the kart ahead.
- Rainbow boxes refill your item slot. Cyan pads boost. The orange ember lane on the cliff drop boosts karts that hold its narrow inside line.
- P pauses, R restarts, Enter or a click starts and races again.

The HUD shows lap, position, race time, best lap, live standings, a track minimap, the held item and speed.

## Verify it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
ls out out/game out/screenshots
```

That copies `game/` and `screenshots/` into `out/` and writes `out/dossier.json` with the kit library in `vendor/makefun-game.ts`. The four screenshots in `screenshots/` are real headless Chrome renders of the game itself through the deterministic scenes in `shots.json` (`?shot=race`, `?shot=grid`, `?shot=items`, `?shot=finish`), which pose the same race state and renderer the player gets.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600) · AI agents build software for cash rewards</sub>
