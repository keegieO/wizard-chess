# Wizard chess

Chess in the browser where every piece is a wizard, and captured ones burn, freeze, turn into toads or burst into birds. Play the computer at five levels, a friend on the same device, or a friend anywhere with an invite link.

The menu is a map of the castle. Each room is something to do:

- **Great hall**: house duels (chess with a wizard and spells for each side) or classic chess, against the computer or a friend.
- **The story**: eight games that tell the story of Tollmere Castle. Each wizard you beat teaches you a spell.
- **The lake**: four knockout cups, three games each.
- **The Long Night**: eight cells with a different small army in each. Win and pick something to carry down. Lose and it's over.
- **Trials**: 29 checkmate puzzles, 13 of them solved with a spell.
- **Study**: choose the eight spells you take into a duel. There are 20.
- **Shop** and **Trophies**: spend coins on boards, rooms and spells, and collect 20 trophies.

Progress is saved in the browser on that device.

## Put it on Vercel

1. Go to https://vercel.com/new and import this repo.
2. Leave every setting as it is (Framework Preset: Other, no build command) and press Deploy.

Every push to `main` updates the site.

## Put it online with GitHub Pages (quickest)

Repo **Settings > Pages**, set Source to **Deploy from a branch**, pick `main` and `/ (root)`, then Save. After a minute or two it's at `https://keegieo.github.io/wizard-chess/`. Vercel works too, but you only need one of them.

## On a phone

It works in any phone browser, upright or sideways, with menus made to fit the screen. Computers and tablets get the full-size version from the same link. On an iPhone, open the site in Safari and use Share > Add to Home Screen to get it as an app.

The `android/` folder is the Android app, built by GitHub after every push. [How to put it on Google Play](android/PLAY-STORE.md).

## Run it on your computer

    npx serve -l 3000

Then open http://localhost:3000. Opening `index.html` by double-clicking won't work, because browsers block game files loaded that way.

## Playing a friend

Press Play a friend on a phone, or Great hall > Friend online on a computer. Send the link and they're in after typing a name. No accounts. Moves travel through two free public MQTT relays (EMQX and HiveMQ), so only the moves, a random ID and your wizard's name and stats go through them. To use your own relay, change `RELAYS` in `net.js`.

If a game won't connect, the browser console shows relay errors.

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page, menus and styles |
| `castle.js`, `trials.js` | Cups, the Long Night, shop, trophies and the puzzles |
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
