# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

SusAlert v2 is an [Alt1 Toolkit](https://runeapps.org/alt1) app for the Croesus boss fight in RuneScape. It reads the game screen (boss timer, chatbox, buff bar) and shows attack countdowns, statue status and Crystal Mask status.

It is based on [SusAlert by Raphire](https://github.com/Raphire/SusAlert) (git remote `upstream`), but is developed separately. The icon is drawn in `docs/icon.svg`, `docs/icon.png` and `assets/icon.png` are rendered from it.

## Running

There is no build step or linter, and only the tests use a package manager. It is plain HTML/JS/CSS using global scripts, hosted on GitHub Pages at `https://pjorritsma.github.io/SusAlert/`.

- To run it, serve the repo root over HTTP (`python -m http.server 8000`) and open `index.html` in the Alt1 browser. In a normal browser the page stops at "Alt1 is not found".
- `index.html?test` works in a normal browser without Alt1. The `~` button starts and stops an encounter to check the countdown. Paste a game screenshot (Ctrl+V) to check the screen readers: it shows the time on the boss timer and how many chat messages were read, logs the text to the console and updates the statue indicators if those are enabled.
- `node --check scripts/script.js`: syntax check.
- Set `localStorage.susDebug` to any non-empty value to show the debug (`~`) button and enable verbose chat logging. This also works inside Alt1.
- The Alt1 libraries (`A1lib`, `Chatbox`, `OCR`, `Buffs`, `Bosstimer`) and `runeappslib.js` (which provides `elid`) load from CDNs. The Alt1 libraries are pinned to one version in `index.html`, `runeappslib.js` can't be pinned.

## Tests

```
cd tests
npm install
npm test
```

They need Node 22 or later and Edge or Chrome (`BROWSER_PATH` for another place), and take about a minute. A failed check is printed as `FAIL`, the checks after it still run. `node <file>` runs one file and shows every check.

- `lib/chat.js` draws chat windows with the letters of the app and gives them to `chatreader.js`, without a browser. `notosans.json` has letters drawn from the font file, so the reader is not only tested with its own shapes.
- `lib/browser.js` opens the real app with a fake `window.alt1` that shows a screen made by the test.
- Images of the Alt1 repository and the lines of Gorvek on the wiki are downloaded to `tests/downloads` at the first run. They are made by others, don't commit them.
- `app-*.test.js` run in the browser, the others in Node. `gorvek.test.js` cuts two functions out of `script.js` by the text around them, so it has to change with those comments.

The tests only use drawn screens. They can't show whether the reader still works after a game update, that needs a real screenshot.

Pushing to `main` is live for all users, so run the tests before it.

`scripts/version.js` has the version, shown in the information window. Raise it with every change of the app that goes online. Every open app looks at this file at the start and each hour (`checkVersion` in `script.js`), so keep the line in this form. With a newer version the Update button appears in the header, but not during a fight, because the countdown is not saved. `getNewVersion` gets the page and its files again without the cache and reloads. Apps from before 2.1.0 don't have this check.

## Architecture

`index.html` loads `version.js`, `utility.js` (DOM and overlay helpers), `chatreader.js` (chat reading), `plan.js` (steps per group size), then `script.js` (all state and logic). They share one global scope: `utility.js` uses variables declared in `script.js`, such as `chatReader`, `startDate` and `currentTooltip`.

### Detection loops (`script.js`)

- `findChat` (1s) runs until a chatbox is found, also after errors such as the game not running yet, then starts the other readers. Nothing is detected before that.
- The main reader (300ms) only reads the boss timer while idle. During a fight it alternates between boss timer and chatbox, so each is read every 600ms, one game tick. `endCountRequired` is counted in those ticks.
- `readBuffBar` (600ms) matches buffs against `assets/crystalmask.png`. When the mask isn't found the bar is searched again, because it may have been moved.
- `calculateTimeAndUpdateUI` (500ms) turns elapsed time into countdowns.

The boss timer appearing starts the encounter, and `syncWithBossTimer` moves `startDate` to match the first few times read from it. It ends when the timer has been missing for a few ticks after an end-of-fight chat line, or for `endCountRequired` ticks if that line was missed. The delay is deliberate: ending on a briefly obstructed timer used to reset the app mid-kill.

Core phases, and the end of the fight are detected in `readChatbox`, statue updates in `readStatueStatus`, energy fungi, carcasses and rot energy in `readFightStatus`, by looking for phrases of in-game dialogue with `chatIncludes`, which allows a few misread letters in phrases of 15 letters or more, shorter ones must be exact. Lines with a timestamp older than the last one processed are skipped, and a timestamp in the future is ignored as misread.

### Chat reading (`chatreader.js`)

The game draws the chat in Noto Sans, which the standard Alt1 chat reader can't read. `GameChatReader` has the same `pos` / `find` / `read` interface as that reader and handles both:

- `ChatWindow` reads the current font at 11px, 12.5px and 15px. `readText` compares the brightness of the pixels with letter shapes and finds the best split of a line into letters. Text colour doesn't matter, but text darker than the values in `textBrightness` is not recognised. To support another chat font size, add its letter shapes to `fonts`.
- `findTextAreas` finds a chat window by its minimize button and the speech bubble on the input line. The bar with that button can be hidden, then `findBorders` follows the gold lines of the window from the bubble.
- The standard reader is the fallback for the older chat font. It only reads the colours in the list passed to `GameChatReader` in `script.js`.

`read` returns only new messages, with wrapped lines joined when the chat has timestamps. Finding the font and line position takes half a second or more, so `prepare` does it before the fight and `read` spends at most `maxSearchTime` on it, continuing at the next read. After 10 unreadable reads the chat windows are searched again, in case the chat was moved. `checkPosition` does the same every 10 seconds if the window was moved only a little and part of it is still readable. If the selected one is missing it keeps waiting for it instead of using another. The reader is adapted from [Fish-Flingers-Fixed](https://github.com/pjorritsma/Fish-Flingers-Fixed), so a fix for a game update there probably applies here too.

### Attack timing

`attacks` maps seconds into the rotation to `[attack name, counter move]`. The rotation loops with period `147 + midOffset`, and the last entry (144, mid energy fungi) is special-cased as the variable-length phase. If you change the timings, also check the hardcoded 143/147/148 values in `calculateTimeAndUpdateUI` and `calculateMidOffset`.

Rotation time is the time since `startDate`, minus two corrections:

- `attackOffset`: total time spent in core-attack phases, when the rotation is paused.
- `recalOffset`: manual sync of up to about 25 seconds, set by the recalibrate button or alt+1. Alt1 calls the global `alt1onrightclick` for that keybind, so keep the name.

When the app is opened mid-fight, the time of earlier core attacks is missing from `attackOffset`. `joinedLate` then asks for a manual sync and allows it to be of any size.

`syncWithEnergyFungi` also changes `recalOffset`: Gorvek's message when the energy fungi appear sets the rotation to `energyFungiTime`. This removes the drift once per rotation. The manual sync is still useful, because the next rotation starts when the fungi die. Every line Gorvek can say is listed on [the wiki](https://runescape.wiki/w/Transcript:Croesus_Front).

### Plan per group size (`plan.js`)

`createPlan` returns the steps for the selected group size, start corner and role, following the strategies on [the wiki](https://runescape.wiki/w/Croesus/Strategies). `corners` is in the order of a short run (anticlockwise), so `corner(1)` is a short run and `corner(2)` a long run away.

A step can have an event that completes it: `clear <carcass>`, `full <statue>`, `built <statue>` or `fungi <count>`. `handlePlanEvent` is called for these from the chat functions, and also completes all steps before it, except for the energy fungi because those appear regardless of what the player did. Other steps need the `>` button, as the chat doesn't show them.

With a plan the poison warning is only shown for the player's own carcasses, and `scaleUI` adds the height of the plan row to its base height.

### Settings

`settings.html` opens as a popup. `settings.js` writes each value to a `sus*` key in `localStorage`, then calls the matching `update*` function through `window.opener`. Those functions must therefore stay global in `script.js`. `chatReader` is declared with `let` and is not on `window`, hence the `getChatReader()` accessor.

Adding a setting means changing all of these:

1. The control in `settings.html`.
2. A default, a change handler and load-on-open code in `settings.js`.
3. A default, an `update*` function and load-on-ready code in `script.js`.

Defaults are duplicated between the two scripts, keep them equal.

`susCompactMode` and `susExtendedMode` (the statue indicator) are inverted: `0` means enabled and `1` means disabled. Other toggles use `0` for disabled.

Existing users have saved values, so the ready handler in `script.js` migrates legacy keys and values. Do the same when changing what a stored value means.

### Look

`css/style.css` styles all three pages, the colours are variables at the top. The heights in it add up to the minimum window sizes in the app configs for each combination of compact mode, statue indicator and plan row, `app-window.test.js` checks all of them. Attacks are shown with `showAttack`, in the colours of `attackColors` in `script.js`, all other text in that box with `message`. Avoid recent CSS, as the browser in Alt1 can be older. The images in `docs/` are screenshots of the pages.

### App configs

There are four `appconfig*.json` files, one per combination of compact mode and statue indicator, differing only in window dimensions. `updateUISize` selects one via `A1lib.identifyApp`. `scaleUI` zooms the page to fit larger windows, its base sizes must equal the default and minimum sizes in these files. Apply any other metadata change to all four.
