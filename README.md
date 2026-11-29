# best-two-player-fighting-game-20261129-1200

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/tatsuyakenta77-arch/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/tatsuyakenta77-arch/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

**Ember Clash — Forge of Two Flames.** An original two-player fighting game: Bram the Ember Smith (war-hammer, slow and heavy) versus Vexa the Gale Duelist (twin daggers, quick and relentless) in the Old Forge. Best-of-three rounds, 60-second timer, health bars, super meter with a special move, block, dash, jump and crouch. Hits land with hitstop, sparks, screen shake and floating damage numbers; a round ends in a K.O. and the match in a champion. Play alone against the machine or share one keyboard with a friend.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network requests: every file the game loads is under `game/`. `main.ts` hands the entry in (it copies `game/` and `screenshots/` to `/output` and writes `dossier.json`).

## Controls

- **P1:** A/D move · W jump · S crouch · hold away to block · F jab · G kick · H heavy · J special
- **P2:** Arrows move · hold away to block · `,` jab · `.` kick · `/` heavy · `'` special
- **1** VS CPU · **2** local 2-player · **Enter** fight · **R** rematch · **M** mute · **Esc** title

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
