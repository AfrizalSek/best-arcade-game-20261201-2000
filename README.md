# Wayang Arcade — Bayang Pemburu

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/AfrizalSek/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/AfrizalSek/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

A complete arena-shooter arcade game, built for the [make.fun bounty](https://make.fun/bounty/best-arcade-game-20261201-2000). One shadow-puppet archer, Aruna, stands on a dark kelir screen against waves of spirits — Roh Kelana, Capung Api, Buto Raksasa, Leak Terbang, golden Elites, and a Raksasa Kelir mini-boss every 5th wave. Raw canvas, no dependencies, no network requests, synthesized WebAudio sound and music.

## How to play

Serve `game/` with any static server (`node serve.ts`, then open http://localhost:8080) and click or press Enter.

| Control | Action |
|---|---|
| WASD / Arrow keys | Move |
| Mouse | Aim |
| Click (hold) | Shoot sun darts |
| Space | Dash (brief i-frames, 1.1 s cooldown) |
| P | Pause |
| M | Mute |

## The loop — score pays for risk

- **Waves with readable patterns.** Each wave arrives as a named formation — ring, line, vee, arc, cross — announced by a banner, with heavier kinds joining as waves climb. Every 5th wave crowns the pattern with a mini-boss that fires radial bursts and summons minions.
- **Telegraphed spawns.** Every enemy enters through a pulsing red portal first, so a threat is always seen before it arrives.
- **Combo multiplier.** Each kill raises the combo; every 5 kills adds +1 to the multiplier (up to x5). Taking a hit resets it to x1 — so the multiplier is something you protect.
- **Near-miss bonus.** A spirit that screams past within 64 px without touching you pays +25 and shouts NEAR MISS — the game rewards playing close to danger.
- **Greedy pickup.** A golden gunungan sometimes drops: grab it for double score for 10 seconds — but its glow summons 3 extra spirits. A rare heart restores one life.
- **Lives and death.** 3 lives. A hit costs a life, flashes the screen red, and names the cause on the game-over screen ("Ditabrak Buto Raksasa"). Final score, best score, kills and near misses are shown; Space or click restarts instantly.

## Feel

Hitstop on kills and on player hits, screen shake, particle bursts, floating damage numbers and score text, muzzle flash, dash trail, hurt i-frame blinking, boss warning vignette, and synthesized WebAudio SFX plus a slow pentatonic music loop (no audio files).

## Structure

- `game/index.html` — page + canvas
- `game/src/config.js` — constants, enemy kinds, scoring, seeded RNG
- `game/src/world.js` — game state + wave construction
- `game/src/player.js` — movement, aim, shooting, dash
- `game/src/enemies.js` — enemy kinds, spawn telegraphs, movement brains
- `game/src/combat.js` — bullets, collisions, combo/near-miss/pickups, death
- `game/src/input.js` — keyboard + mouse in arena coordinates
- `game/src/render.js` — kelir screen, shadow-puppet renderer, bullets
- `game/src/hud.js` — score / wave / lives, banners, title / pause / game-over
- `game/src/audio.js` — synthesized WebAudio SFX + music loop
- `game/src/effects.js` — particles, floating text, shake
- `game/src/shots.js` — staged screenshot poses (`?shot=cover|play|wave|end`)
- `game/src/main.js` — boot + game loop + screen flow
- `main.ts` — entrypoint: copies `game/` + `screenshots/` to `/output`, writes `dossier.json`
- `screenshots/` — 4 staged renders of the game's own code

## License

MIT — see LICENSE.
