# makefun-best-roguelike-deckbuilder-game-20261212

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/alprasta/makefun-best-roguelike-deckbuilder-game-20261212/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/alprasta/makefun-best-roguelike-deckbuilder-game-20261212/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Vesperine — the night train deck.** A complete roguelike deckbuilder
for the desktop browser. You are the stoker of a train that only stops
for the dead: fifteen cars of branching route stand between you and
Conductor Vesper in the last car. Every car is a room on the map —
fights, elites, a buffet-car shop, sleeper-car rests, flooded events,
a locked luggage rack — and every route ends at the boss.

Combat is the genre's honest core, dealt face-up: a deck you build card
by card, a hand of five, an energy counter, draw and discard piles,
Block, Strength, Weak, Vulnerable and burning Cinders — and every enemy
shows its intent before you commit, so losing is always your own fault.
Win a car and choose one of three cards (or skip); elites and treasure
pay out relics that bend the rules; potions ride in your coat pockets;
rest to heal or upgrade a card by lamplight; spend gold in the shop to
buy cards, a relic, a potion, or have a card struck from your deck.
Twenty-eight original cards, ten relics, ten kinds of passenger, four
events, and a boss who punches tickets. Click a card, then its target;
keys 1–9 play cards, E ends the turn, D opens the deck. Sound is fully
synthesised with WebAudio — card swishes, boiler hiss, a distant
whistle — with no audio files and no network requests. Runs are seeded:
the same seed deals the same night.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Hand the entry in (copies `game/` and `screenshots/` to the output
directory and writes `dossier.json` with the vendored make.fun library):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How it is built

Plain static files, no build step, no dependencies, no network:
`game/index.html` loads ES modules split by job — `data.js` (cards,
enemies, relics, potions, events), `random.js` (seeded RNG), `engine.js`
(the map of cars, combat with intents, rewards, shop, rest, events and
the boss), `render.js` (the night train, its passengers, the cards and
the route map, all drawn in code), `main.js` (canvas loop, mouse and
keyboard), `audio.js` (synthesised sound) and `shots.js` (screenshot
staging that drives a real run to each frame). Screenshots in
`screenshots/` are real renders of this code in Chromium at 1280×720.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
