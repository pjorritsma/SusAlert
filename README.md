<div align="center">

<img src="docs/icon.png" alt="" width="112">

# SusAlert v2

**An [Alt1 Toolkit](https://runeapps.org/alt1) app that keeps track of the Croesus fight in RuneScape.**

It counts down to every attack, tells you what to do next, and shows the state of the statues, the carcasses and your Crystal Mask.

[**Install**](#install) · [**Before you start**](#before-you-start) · [**How to use it**](#how-to-use-it) · [**Settings**](#settings) · [**Problems?**](#something-not-working) · [**☕ Ko-fi**](https://ko-fi.com/pjotter)

<img src="docs/overview.png" alt="SusAlert during a fight: the countdown to the next attack, your next step and the state of the four statues" width="340">

</div>

> [!NOTE]
> Version 2 is new and still has to prove itself in real fights. Is something wrong? [Let us know](https://github.com/pjorritsma/SusAlert/issues).

## What it does

- ⏱️ **Counts down to every attack**, with the counter move, a sound and a warning on top of the game.
- 🔄 **Keeps itself in sync** with the boss timer and with what Gorvek says, also when you open it during a fight.
- 🧭 **Shows your next step** for a duo, a team of four or a mass.
- 🗿 **Follows the statues:** which have all their materials and which are restored.
- ☠️ **Warns you to poison** a carcass before its fungus returns, and when the rot energy of Croesus gets high.
- 🎭 **Watches your Crystal Mask** and alerts you when it is gone.

The app only looks at your screen and draws on top of it. It never clicks or types for you, and it doesn't send your screen or chat anywhere.

## Install

1. Install the [Alt1 Toolkit](https://runeapps.org/alt1).
2. Copy this link and paste it in the address bar of your browser:

   ```
   alt1://addapp/https://pjorritsma.github.io/SusAlert/appconfig.json
   ```

3. Allow the app to **view the screen**, **see the game state** and **show an overlay**.

**Link doesn't work?** Open `https://pjorritsma.github.io/SusAlert/` in the browser inside Alt1 and add the app from there.

> [!IMPORTANT]
> Close the original SusAlert first, or they will both draw on your screen.

**Updating:** close the app and open it again.

## Before you start

SusAlert can only read what is on your screen. Check these settings in the game once:

| In the game | Setting |
|---|---|
| Boss timer | **On** and not covered: Gameplay Settings > Interfaces > Information Windows > Boss kill timer |
| Chat | Visible, with **game messages on** |
| Timestamps in chat | **On** is recommended: Gameplay Settings > Chat & Social > Chat Customisation > Local timestamps in chat box |
| Interface scaling | **100%** |
| Display scaling of Windows | **100%**, or turned off for the game: see [Something not working?](#something-not-working) |
| Interface transparency | **0%** is recommended |

## How to use it

1. **Open SusAlert** and wait for "Ready!".
2. **Choose your group size** and start corner in the settings, if you want to see your next step.
3. **Start the fight.** The clock starts and stops by itself.
4. **Press alt + 1 when the mid energy fungi die**, or click the button in the app. The next attacks are then exactly on time.

Forgot step 4? Then the app estimates when the next rotation starts, and corrects itself when the next energy fungi appear.

### Your next step

Choose your group size and the app shows one step at a time. The steps follow the strategies on the [RuneScape Wiki](https://runescape.wiki/w/Croesus/Strategies).

| Group size | What you choose | When to pray |
|---|---|---|
| **Duo** | Start at Hunter or Mining | As soon as both statues are restored |
| **4 players** | Your start corner | After the 2nd energy fungi |
| **Mass (8+)** | Your start corner, and your role: gatherer, short runner, long runner or rotter | After the 1st energy fungi |

- The app goes to the next step when Gorvek says that something is done. Use `<` and `>` for steps he doesn't mention, like putting resources in the storage.
- You only get the poison warning for the carcass that you have to poison.
- Make the window a bit higher to fit the extra line.

### Statues and carcasses

Turn on the **Statue Indicator** to see all four corners:

| You see | Meaning |
|---|---|
| ✔ on the resources | The statue has all its materials |
| ✔ on the statue as well | The statue is restored |
| 🟢 `mole clear` | The carcass is free of fungus |
| 🔴 `poison mole!` | The fungus returns soon |
| 🟠 `check mole` | The warning was a while ago, check if someone poisoned it |

### Make it fit

Resize the window to make everything larger. **Compact Mode** leaves out the line with the next attack.

<div align="center">
<img src="docs/compact.png" alt="Compact mode with only the countdown and your next step" width="340">
</div>

## Settings

Click the cog in the top right corner. Hover over a setting for an explanation.

| Setting | What it does |
|---|---|
| **Selected Chatbox** | The chat window to read, if you have more than one |
| **Group Size** | Shows your next step |
| **Cursor Tooltip** | Shows the attack, the counter move or both at your cursor |
| **On-screen Warning** | What is shown on top of the game: attacks, Crystal Mask, both or everything |
| **Countdown Color** | Each attack its own colour, colours that change with the time left, or white |
| **Countdown Sound** | A sound for the last seconds of the countdown |
| **Compact Mode** | A smaller window |
| **Statue Indicator** | The statues and carcasses |
| **Crystal Mask Indicator** | The coloured border and the sound when it is gone |
| **Delay After Mid** | How long your team needs for the energy fungi, if you don't use alt + 1 |

<div align="center">
<img src="docs/settings.png" alt="The settings window" width="320">
</div>

## Something not working?

<details>
<summary><b>How do I get a new version?</b></summary>

The app looks for a new version when it starts and every hour. When there is one, an **Update** button appears at the top, outside a fight. Press it to load the new version. The information window shows which version you have.
</details>

<details>
<summary><b>Nothing is read, and everything in the game looks large</b></summary>

SusAlert only reads the game at its normal size. There are two things that can make it bigger or smaller:

- **The game:** set **Interface Scaling** to 100% in the graphics settings.
- **Windows:** the game follows the display scaling of Windows (Settings > System > Display > Scale). With 125% there, the game is 125% too, also when Interface Scaling says 100%. To turn that off for the game only:
  1. Close the game.
  2. Go to `C:\ProgramData\Jagex\launcher` (a hidden folder). With Steam it is the `launcher` folder of RuneScape.
  3. Right-click `rs2client.exe` and choose **Properties**.
  4. On the **Compatibility** tab click **Change high DPI settings**.
  5. Tick **Override high DPI scaling behavior**, choose **System** and click OK.
  6. Start the game again.

  Setting the scale of Windows to 100% works too. These steps come from [the maker of Alt1](https://runeapps.org/forums/viewtopic.php?id=1574).
</details>

<details>
<summary><b>It keeps "Looking for chatbox"</b></summary>

Make sure a chat window is open and nothing covers its input line. SusAlert starts when it has found the chat.
</details>

<details>
<summary><b>The fight doesn't start in the app</b></summary>

Turn on the boss timer in the game, set the interface scaling to 100% and make sure nothing covers the timer.
</details>

<details>
<summary><b>Nothing from the chat is picked up</b></summary>

- The app knows three chat font sizes. Try a smaller or larger chat font in the game settings.
- Check that the right chat window is selected in the settings.
- Turn on game messages in that chat window.
</details>

<details>
<summary><b>The attacks are too early or too late</b></summary>

Press alt + 1 when the mid energy fungi die. For small differences use the `-` and `+` buttons next to the clock.
</details>

<details>
<summary><b>"Joined mid-fight" stays on the screen</b></summary>

The app doesn't know the attacks yet. Press alt + 1 when the energy fungi die, or wait until the next ones appear.
</details>

<details>
<summary><b>The wrong step is shown</b></summary>

Use `<` and `>` to go to the right one. The steps don't influence anything else.
</details>

**Still stuck?** [Open an issue](https://github.com/pjorritsma/SusAlert/issues) and say what you expected and what happened. A screenshot of the whole game at its original size helps a lot. Issues are public, so close or cover private chat first.

**Questions or feedback?** Send me a DM on Discord: `.pjotter` (with the dot).

## What is new compared to the original

<details>
<summary>Show the changes in v2</summary>

- Reads the current chat font of the game in three sizes, and chat windows without the button bar
- Follows the chat window when you move or resize it
- Reads the time on the boss timer, so you can open the app during a fight
- Syncs with Gorvek's message about the energy fungi
- Shows your next step for a duo, 4 players or a mass
- Shows the state of the carcasses and warns about poison and rot energy
- Warnings on top of the game
- Finds the buff bar again after it was moved
- The app grows with its window
- Ends the fight sooner, also when you lose
</details>

## Development

The app is a static site without a build step. Start a local server in the project folder:

```
python -m http.server 8000
```

Then open `http://localhost:8000/index.html?test` in any browser, without Alt1 or RuneScape. Press `~` to start a fight, or paste a screenshot of the game to see what the app reads. [CLAUDE.md](CLAUDE.md) describes how the code is organised.

The tests need [Node.js](https://nodejs.org) 22 or later and Edge or Chrome:

```
cd tests
npm install
npm test
```

## Support

SusAlert is free. Do you like it and want to give something back? You can [buy me a coffee on Ko-fi](https://ko-fi.com/pjotter) ☕

## Credits

- Based on [SusAlert](https://github.com/Raphire/SusAlert) by [Raphire](https://github.com/Raphire)
- Chat detection by [ZeroGwafa](https://github.com/ZeroGwafa)
- Built with the [Alt1 Toolkit](https://github.com/skillbert/alt1) libraries by Skillbert
- Strategies from the [RuneScape Wiki](https://runescape.wiki/w/Croesus/Strategies)

Available under the [MIT License](LICENSE). This is a fan project and is not affiliated with Jagex.
