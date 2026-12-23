# Wizard chess

Chess in the browser where every piece is a wizard, and captured ones burn, freeze, turn into toads or burst into birds. Play the computer at five levels, a friend on the same device, or a friend anywhere with an invite link.

Three ways to play:

- **Story**: eight games that tell the story of Tollmere Castle.
- **House duel**: chess with a wizard for each side. Pick a house, a wand (wood and core), a best subject and your strengths. Once a turn you can cast a card before you move; spells aimed at your rival roll a d20. Wins earn XP and levels.
- **Classic chess**: just chess.

## Put it on Vercel

1. Go to https://vercel.com/new and import this repo.
2. Leave every setting as it is (Framework Preset: Other, no build command) and press Deploy.

Every push to `main` updates the site.

## Run it on your computer

    npx serve -l 3000

Then open http://localhost:3000. Opening `index.html` by double-clicking won't work, because browsers block game files loaded that way.

## Playing a friend

Menu > Friend online > Invite a friend, then send the link. No accounts. Moves travel through two free public MQTT relays (EMQX and HiveMQ), so only the moves, a random ID and your wizard's name and stats go through them. To use your own relay, change `RELAYS` in `net.js`.

If a game won't connect, the browser console shows relay errors.

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page, menus and styles |
| `game.js` | Turns, menus, typed moves, invites, clocks, saving |
| `engine.js`, `worker.js` | Chess rules and the computer player |
| `duel.js` | Houses, subjects, cards and the duel rules |
| `lore.js` | The story, the lore book and what each piece is |
| `art.js` | Crests, card pictures and the castle map |
| `scene.js` | The 3D hall, wizards, spells and camera |
| `sound.js`, `sfx/` | Music and sound effects |
| `net.js` | Live play |
| `assets/` | Wizards, hall, textures |
| `fonts/` | Page fonts |
| `vendor/` | three.js and MQTT.js |

Credits are in `CREDITS.txt`.
