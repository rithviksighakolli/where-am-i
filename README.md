# Where Am I

**Play it: https://rithviksighakolli.github.io/where-am-i/**

Two mystery places a day: one in India, one anywhere in the world. Six guesses each. Every wrong guess tells you how far away you are and which way to go, and unlocks an easier clue.

- **India:** guess the city, from a list of 163
- **World:** guess the country (195) or the famous landmark (132); the question says which
- **The same puzzle for everyone,** changing at midnight in India
- **Six clues,** hardest first, including an outline of most cities and countries
- **Other names work too,** such as Bangalore, Turkey or Ayers Rock
- **Past puzzles, unlimited practice,** and challenge links for a friend
- **Friends' leaderboard:** join from an invite link, no sign-up
- **Light and dark mode,** following your device until you choose
- **Works on any phone or computer:** installable, and playable offline

## Run it

Needs Node 22 or newer.

```sh
npm install
npm run dev     # http://localhost:5173
npm test        # game rules, puzzle data and the database script
npm run build   # production build in dist/
```

## How it fits together

Static files do everything except the leaderboard. Each browser works out today's puzzles from the date, checks guesses and saves progress itself.

```
src/
  app/         page shell, routes, India/World and light/dark switches, practice
  domain/      game rules as plain functions, with no React or browser storage;
               modes.ts holds everything that differs between India and World
  data/        places, puzzles, outlines and map, in india/ and world/
  features/    one folder per feature: game, map, results, stats, past, challenge,
               leaderboard, install, help
  services/    browser storage and leaderboard connection
  components/  shared UI
supabase/      database script for the leaderboard
scripts/       rebuild the data files from their open sources
tests/
```

## Add a puzzle

Append an entry to the end of `src/data/india/puzzles.json` or `src/data/world/puzzles.json`: five clues, hardest first, and a fact. The order of each file is its schedule. Then get its outline:

- **Indian city:** `python3 scripts/india-outlines.py`
- **Country:** `python3 scripts/world-countries.py <map file>`; the script says where to download the map
- **Landmark, or no suitable outline:** write a sixth clue instead

`npm test` checks that every puzzle is complete and that no clue gives away the name.

## Turn on the online leaderboard

Without this, the Friends screen runs as a preview on one device.

1. Create a free project at [supabase.com](https://supabase.com).
2. Run `supabase/migrations/0001_leaderboard.sql` in its SQL editor.
3. Copy `.env.example` to `.env.local` and fill in the project URL and publishable key.

The key is visible in the browser by design. The tables are closed to it, and all access goes through four checked database functions. Scores are reported by each player's browser, so a determined friend could still cheat.

## Publish it

`.github/workflows/deploy.yml` tests, builds and publishes to GitHub Pages on every push to `main`.

1. In the repository settings, set Pages to deploy from GitHub Actions.
2. For the leaderboard, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_KEY` as Actions variables.

Free Supabase projects pause after a week without use, so `keep-leaderboard-awake.yml` calls the database twice a week. GitHub switches off scheduled jobs after 60 days without a commit; it emails you, and one click turns them back on.

## Data credits

- City outlines © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL
- City coordinates from [GeoNames](https://www.geonames.org), CC BY 4.0
- Landmark locations from [Wikidata](https://www.wikidata.org), CC0
- World map from [Natural Earth](https://www.naturalearthdata.com), public domain, in its edition that draws borders as India does
- Map of India from [DataMeet](https://github.com/datameet/maps/tree/master/Country), public domain, following the Survey of India boundary

Countries are the 193 UN members and the two observer states. Two puzzles, Leh and Morocco, have an extra written clue instead of an outline because their boundaries are disputed.
