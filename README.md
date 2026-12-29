# SHRED

Health Department: food, lifting and recovery tracker. Plain HTML, CSS and JavaScript, no build step and no server.

## Put it on an iPhone

1. Host this folder on any HTTPS site (GitHub Pages works).
2. Open the address in Safari, tap Share, then Add to Home Screen.
3. Open it from the Home Screen before logging anything. That copy keeps its own data.

## What uses AI

Only Scan label and Eating out. Barcodes, search, repeats, lifts, sleep and calories burned never do.
The installed app needs a Claude API key, typed in Settings. It stays on the phone and is left out of backups.

## Changing it

- Workout split and food list: `js/data.js`
- Starter meals, store and restaurant logos, photo credits: `js/kitchen.js`
- Cookbook recipes, restaurant orders, premade shopping lists: `js/pantry.js` (screens in `js/lists.js` and `js/meals.js`)
- Chipotle, Safeway, Sprouts, Panera, Wingstop, Publix and Albertsons icons: Arcticons by Donnnno, lines thickened, CC BY-SA 4.0
- Exercise movements and cues: `js/rig.js`
- The spinning dumbbell, bowl and moon: `js/orb.js`, with the bowl model in `vendor/bowl.js`
- Goal planner and the weekly calorie target (from weight, goal weight and goal date): `js/goals.js`. Water, creatine and streaks: `js/daily.js`. Workout animals and colors: `js/zoo.js`, and the moving photos on the Lift page: `js/beast.js`
- Hours slept, calories burned, the day's deficit and the 90 day averages: `js/ring.js`
- Automatic Apple Health and Oura sync (Claude version only, through a Google Calendar the iPhone writes to): `js/sync.js`
- Paste box (top of the Food page): `js/paste.js`. Reads plain text with calories in it, no AI. Claude's own format, one line per food: `MEAL 2026-12-28 Dinner | Name | Brand | 900 cal 36p 95c 41f`. Date, meal and brand are optional.
- Your own photos: `js/photo.js`. They are saved with your log and included in backups.
- After any change run `node build-sw.mjs`, so phones pick up the new version
- Tests: `sh tests/run.sh`

## Third party

- Open Food Facts data (ODbL), zxing-wasm (MIT), Anthropic TypeScript SDK (MIT)
- Mona Sans (SIL Open Font License 1.1, `fonts/LICENSE`) and Newsreader (SIL Open Font License 1.1, `fonts/LICENSE-newsreader`)
- Statue sculpted from MakeHuman base assets (CC0 1.0)
- Animal and scenery photos: Flickr photographers, Creative Commons Attribution 2.0, listed in `js/zoo.js`. Cut out, recolored, and bent in the browser to move.
- Food photos: Flickr photographers, Creative Commons Attribution 2.0, cut out from their backgrounds. Every author and link is in `js/kitchen.js` and under Settings, Credits.
- Logos are trademarks of their owners, used only to label a person's own lists. File sources: thesvg (MIT) and simple-icons (CC0).
