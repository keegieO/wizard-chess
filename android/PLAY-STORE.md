# Putting Wizard chess on Google Play

The app holds the whole game, so it works without a connection. Only live games with a friend go online.

## Before you start

- A Google Play developer account: https://play.google.com/console/signup ($25 once, 18 or older, and Google checks your ID).
- An Android phone you can borrow for a minute. New personal accounts have to prove they can use one, through the Play Console app.
- 12 people with Android phones. New personal accounts have to run a closed test with at least 12 testers signed up for 14 days in a row before the game can go public.
- A web address for the privacy policy. Once the game is on Vercel it's `https://YOUR-SITE.vercel.app/privacy.html`.

## Upload it

1. In Play Console choose **Create app**. Name: Wizard chess. Type: Game. Free.
2. Go to **Test and release > Testing > Closed testing**, make a release, and accept Play App Signing.
3. Upload `wizard-chess.aab`.
4. Fill in the store page and the forms with the answers below.
5. Add your testers' Gmail addresses and send them the opt-in link. They have to open it and install from Play.
6. After 14 days, press **Apply for production** and answer the questions about your test.

The app's ID is `com.austxn.wizardchess`. It can't be changed after the first upload. To use a different one, change `applicationId` in `android/app/build.gradle` first.

## Store page

**Short description**

> Chess where every piece is a wizard. Cast spells, win cups, play a friend live.

**Full description**

> Every piece on this board is a wizard. When you take one, they burn to embers, turn to ice, become a toad or burst into birds.
>
> Make your own wizard. Pick a house, a wand and what you're good at, then duel. Before each move you can cast a spell: freeze a rival, swap two pieces, or talk a pawn into changing sides. Spells aimed at your rival roll a 20-sided die.
>
> In the castle:
> - Eight story games, each against a different wizard who teaches you their spell
> - Four winter cups to win
> - The Long Night: eight cells, each with its own small army
> - 29 checkmate puzzles
> - 20 spells, with new boards and rooms to unlock
> - Five levels of computer opponent
> - Live games with a friend. No account needed, just send a code.
>
> Prefer the real thing? Classic chess is here too, with no spells and no dice.
>
> No ads. Nothing to buy. Works offline.

Pictures: `icon-512.png`, `feature-1024x500.png` and the five screenshots.

## The forms

| Form | Answer |
| --- | --- |
| Ads | No ads |
| App access | Everything is available without special access |
| Content rating | Category: Game. Mild fantasy violence: yes. No blood, gambling, drugs, sex or swearing. Players can play online with someone they invite, but there's no chat; the wizard's name a player types is shown to the friend. |
| Target age | 13 and up. Picking younger ages adds Google's rules for children's apps. |
| Data safety | Nothing is collected for the developer: no accounts, ads or analytics. In a live game the wizard's name, a random ID and the moves are sent to the friend, encrypted on the way, through EMQX and HiveMQ, who hold them for up to three days. Read Google's definitions of "collected" and "shared" and answer from that. |
| Privacy policy | Your `privacy.html` address |
| News, health, finance, government | No |

## Updates

Every push to `main` builds a new app with a higher version number. The files show up on the repo's **Releases** page after a couple of minutes. GitHub then opens the app on a virtual Android phone and plays a move. If that check shows a red cross, look at why before you upload. The virtual phone also hangs now and then, and running it again usually clears it.

To have those builds signed and ready to upload, add your key once: repo **Settings > Secrets and variables > Actions > New repository secret**. Name it `ANDROID_KEY` and paste in everything from `ANDROID_KEY.txt`. Without it, the file is called `wizard-chess-unsigned.aab` and Google Play won't take it.

Never put the key file or `ANDROID_KEY.txt` in this repo. It's public. If you lose the key, you can ask for a new upload key in Play Console.

## Invite links in the app

Put your web address in `android/gradle.properties` as `siteUrl=https://YOUR-SITE.vercel.app/` and invites from the app will include a link. Until then they use the five-letter code.
