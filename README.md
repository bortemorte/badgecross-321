# BadgeCross 321

**English** · [Türkçe](./README.tr.md)

> A browser-based football knowledge & connection game built on the **3-2-1** concept.

BadgeCross 321 challenges players to link two clubs through the footballers who have worn both shirts. Pick a difficulty, get a pair of crests, and name the players who connect them.

![status](https://img.shields.io/badge/status-beta-yellow) ![license](https://img.shields.io/badge/license-MIT-blue)

## Features

- **105 clubs** across Europe, Brazil, Argentina, MLS, Russia and Saudi Arabia, with **12,700+ players** and **4,300+ connected club pairs** (31,000+ shared-player entries).
- **Multiplayer (party) mode** - 2-8 players on one screen. A big 3-2-1 countdown reveals two clubs, the guess timer runs, then the round-result pop-up lists *every* shared player (with years) and you tick who got it right (several players can score on the same round). First to the target score wins; ties trigger sudden-death rounds.
- **Solo mode** - type shared players against the clock (or without a limit). Names are matched with accent-insensitive fuzzy matching (Levenshtein, >= 75 % similarity; unique surnames work too), with a live "found / total" counter.
- **Difficulty pools** - Easy (Top-5 league elite), Medium (top-10 leagues + Easy), Hard (world pool).
- **Era filter** - all history, or modern era only (players active at one of the two clubs in 1990 or later).
- **Rule B ("extra hard")** - random pairs even if they share no player; if none exist, nobody can score that round.
- Responsive night-stadium UI (glassmorphism, neon accents, Framer Motion), optional sound effects, confetti podium.

## Screenshots

| | |
| --- | --- |
| ![Lobby (dark)](docs/screenshots/lobby-dark.png) | ![Lobby (light)](docs/screenshots/lobby-light.png) |
| ![Game screen](docs/screenshots/game.png) | ![Round result](docs/screenshots/round-result.png) |

---

## Tech stack

| Layer        | Tooling                                  |
| ------------ | ---------------------------------------- |
| Build / dev  | Vite                                     |
| UI           | React + TypeScript                       |
| Styling      | Tailwind CSS (v4, via `@tailwindcss/vite`) |
| Animation    | Framer Motion                            |
| Icons        | Lucide React                             |
| Data pipeline| Python 3.10+ (standard library only)     |

## Getting started

```bash
npm install
npm run dev        # start the dev server
npm run build      # type-check + production build
```

The shared-player data (~4 MB) is served from `public/data/connections.json` and fetched once at startup, so the JS bundle stays small (~430 kB).

## Project structure

```
badgecross-321/
├── index.html
├── src/
│   ├── main.tsx / App.tsx      # app entry + lobby/game/winner routing
│   ├── components/             # Lobby, Game (party), SoloGame, Winner, TeamLogo, ui
│   ├── game/                   # engine (pair queue, winner rule), fuzzy matching, sound
│   ├── index.css               # Tailwind + theme tokens
│   ├── types/game.ts           # Team, SharedPlayer, ConnectionMap types
│   └── data/
│       ├── index.ts            # loadConnections(), pairKey(), getSharedPlayers(a, b, era)
│       └── teams.json          # GENERATED - do not edit by hand
├── public/data/
│   └── connections.json        # GENERATED - lazy-loaded at runtime
└── scripts/
    ├── build_database.py       # classification, Wikidata fetch, merge + matching pipeline
    └── data/
        ├── seed_teams.json     # clubs (source of truth)
        ├── seed_players.json   # hand-curated careers (win on conflict)
        └── wikidata_players.json  # GENERATED cache from Wikidata (npm run data:fetch)
```

## Data model

**`teams.json`**

| Field        | Type                              | Notes                                    |
| ------------ | --------------------------------- | ---------------------------------------- |
| `id`         | `string`                          | snake_case, e.g. `real_madrid`           |
| `name`       | `string`                          | Display name                             |
| `shortName`  | `string`                          | 2–3 letter code                          |
| `league`     | `string`                          |                                          |
| `country`    | `string`                          |                                          |
| `tier`       | `"easy" \| "medium" \| "hard"`    | Assigned by the pipeline                 |
| `starRating` | `number`                          | 0.5 – 5, half-star steps                 |
| `logoUrl`    | `string`                          | External Wikimedia URL only              |

In `seed_teams.json` a club may also set `tierOverride` (`"medium"` / `"hard"`) to override the country-based tier.

**`connections.json`** (`public/data/`) — keyed by the two team ids joined in alphabetical order (`arsenal_chelsea`):

```json
{
  "arsenal_chelsea": [
    { "playerName": "Ashley Cole", "team1Years": "1999–2006", "team2Years": "2006–2014" }
  ]
}
```

`team1Years` always belongs to the alphabetically first id. Because ids contain underscores, **always build keys with `pairKey(a, b)` — never split a key on `_`.**

### Difficulty tiers

| Tier     | Rule                                                                                       |
| -------- | ------------------------------------------------------------------------------------------ |
| `easy`   | Top 5 leagues (ENG, ESP, GER, ITA, FRA) **and** star rating ≥ 4.5                          |
| `medium` | Any other club from the UEFA country-coefficient Top 10 leagues                             |
| `hard`   | All other European leagues + Brazil, Argentina, MLS, Russian Premier League, Saudi Pro League |

Game modes use cumulative pools: *easy* ⊂ *medium* ⊂ *hard*.

## Data pipeline

Connections are **derived, never hand-written**. Each player is listed once with their clubs; the pipeline inverts careers into club pairs, so every pair stays consistent.

```bash
npm run data:fetch     # download careers from Wikidata for clubs not yet in the cache (--refetch-all for everything)
npm run data:build     # merge curated seed + Wikidata cache, write teams.json + connections.json
npm run data:logos     # also resolve missing crest URLs via the Wikipedia API
python scripts/build_database.py --check   # validate only
python scripts/build_database.py --source seed   # build from the curated seed only
```

To add a club, append it to `scripts/data/seed_teams.json` (id, names, league, country, `wikiTitle`), then run `npm run data:logos`, `npm run data:fetch` and `npm run data:build`. To fix or add a player, edit `scripts/data/seed_players.json` (curated entries win over Wikidata) and rebuild. The pipeline validates ids, year formats and logo hosts, and fails the build if a crest image file is found in the repo or a banned trademark term appears in the data.

> Careers come from a small hand-curated seed plus public **Wikidata** (CC0) data, fetched in small parallel SPARQL batches. Wikidata is community-edited: some spells are missing, undated spells are skipped, and errors are possible - especially for lesser-known clubs and recent transfers.

## Asset & trademark policy

- No club crest image files are stored in this repository. Crests are referenced by external, public Wikimedia URLs only (`.gitignore` blocks `*.png` / `*.svg`).
- The project does not use, and is not affiliated with, any video-game franchise or governing-body brand.
- Player names and career data are factual information.

## License

Copyright (c) 2026 Demir Cem Metin (bortemorte). Source code is released under the [MIT License](./LICENSE). The license covers this project's code only — not third-party names, crests or marks referenced by it.

---

## Credits & takedown

- Player and career data: [Wikidata](https://www.wikidata.org) (CC0), plus a small hand-curated seed.
- Club crests are hotlinked from Wikimedia and belong to their respective rights holders. The 1. FC Köln crest is sourced from Wikimedia Commons and licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/); attribution goes to its author as named on the file's Wikimedia Commons page.
- Rights holders who want a crest or other content removed: please open an issue at <https://github.com/bortemorte/badgecross-321/issues>. Crests can be switched off per club (`HIDDEN_LOGO_TEAMS`) or globally (`SHOW_LOGOS`) in `src/config.ts`.

---

**Disclaimer:** BadgeCross 321 is an independent, non-commercial fan project created for entertainment and educational purposes. All club names, logos, and player statistics belong to their respective owners and are referenced via public external links.
