# STARFALL SURVEY

[![Competition](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/candaraz/starfall-survey-v4/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/candaraz/starfall-survey-v4/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)

An original space exploration game for the desktop browser, played with keyboard, built from static files with no network request.

**The loop.** You fly a survey ship with real drift physics through a seeded star system of eight sites. Every route is priced in fuel before you burn — open the star chart (C) to see each unsurveyed site's fuel price from where you are now, against the fuel in your tank. Hold E inside a site's ring to scan it; the scan resolves into a named discovery that changes the next move: a fuel cache refills the tank, a storm warning charts the hull-draining ion band, and a chart fragment resolves an uncharted signal into a site no map knew. Survey all eight and dock at Starbase Anchor to bank the survey.

**Controls.** A/D or arrows rotate · W thrust · S brake · E scan · C/TAB star chart · R restart.

**Run it.** `node serve.ts` then open http://localhost:8080 — or serve `game/` with any static file server.

**Hand-in.** `main.ts` copies `game/` and `screenshots/` to the output directory and writes the dossier with `vendor/makefun-game.ts`.

MIT licensed.
