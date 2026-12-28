// Warnings about carcasses, rot energy and the Crystal Mask, and starting without the game
const { check } = require("./lib/check");
const { createGame, sleep, startFightTest, testApp } = require("./lib/browser");

async function testStartWithoutGame({ changeSetting, open, openSettings, run, show, waitFor }) {
  const game = await createGame();

  game.say("Some player: hello");
  await open("index.html");
  await run("window.__noGame = true; 0");
  check("keeps trying without the game", await waitFor('incomingBox.innerText.includes("Trying again")'),
    await run("incomingBox.innerText"));

  await openSettings();
  check("settings open before there is a chat", await run(`__settings.document.querySelector("#endDelayInput").value == "10" &&
    __settings.document.querySelectorAll(".chat option").length == 1 &&
    __settings.document.querySelector(".overlaySelect").value == "4"`));
  await run("updateChatSetting()");

  await show(game.draw());
  await run("window.__noGame = false; 0");
  check("continues when the game appears", await waitFor('incomingBox.innerText.includes("Awaiting")'));
  check("list of chats is filled later", await waitFor('__settings.document.querySelectorAll(".chat option").length == 2'));

  await changeSetting(".overlaySelect", 2);
  check("setting is used at once", await run("overlaySetting") == 2);
  await run("__settings.close(); alt1onrightclick()");
  check("alt+1 outside a fight does nothing", await run("recalOffset") === 0);

  await run("recalOffset = 20; 0");
  await show(game.draw({ bossTimer: "late" }));
  await waitFor("!isPaused && joinedLate");

  const time = await run("(Date.now() - startDate) / 1000");

  check("time is read from the boss timer", time > 185.5 && time < 191 && await run("recalOffset") === 0, time);
}

async function testCrystalMask({ open, run, show, waitFor }) {
  const game = await createGame();
  const buffs = (x, y, mask) => game.draw({ buffs: [0, 1, 2].map(i => ({ x: x + i * 30, y, isMask: i == mask })) });
  const warnings = () => run('__overlays.filter(o => o[0] != "clear").map(o => o[0])');

  game.say("Some player: hello");
  await run("localStorage.clear()");
  await open("index.html");
  await show(buffs(100, 10, 1));
  check("mask is seen", await waitFor("crystalMaskActive"));

  await run("__overlays.length = 0; 0");
  await show(buffs(311, 33, 1));
  await sleep(2000);
  check("buff bar moved: no warning", await run("crystalMaskActive") && !(await warnings()).length, await warnings());

  await show(buffs(311, 33, -1));
  check("mask is gone: warning", await waitFor("!crystalMaskActive") && (await warnings()).join() == "susMask", await warnings());

  await show(buffs(40, 17, 0));
  check("new mask at another place", await waitFor("crystalMaskActive"));

  await run("overlaySetting = 1; __overlays.length = 0; 0");
  await show(buffs(40, 17, -1));
  check("no warning when that is turned off", await waitFor("!crystalMaskActive") && !(await warnings()).length, await warnings());
}

async function testFightWarnings(browser) {
  const { run, waitFor } = browser;
  const { begin, say, setWindow } = await startFightTest(browser);
  const labels = () => run('["Vendi", "Ophalmi", "Sana", "Tagga"].map(name => elid(name + "Carcass").innerText).join()');

  await run("overlaySetting = 4; 0");
  await setWindow(false, true);

  await begin(5);
  await say("Get out - get out now!");
  check("losing ends the fight", await run("chatEndDetected"));

  await run("startEncounter(); chatEndDetected = false; 0");
  await say(["Croesus is going to wake any moment.", "The Cathedral is safe...for now."]);
  check("winning right after a core message", await run("chatEndDetected"));

  await begin(5);
  await sleep(3300);
  await run("keepMessageUntil = 0; __overlays.length = 0; 0");
  await say(["Croesus weakens, and the araxyte rests - for a time.", "The mole's rest will soon end - be ready."]);
  check("state of the carcasses", await labels() == ",,araxyte clear,poison mole!", await labels());
  check("poison warning in the app", await waitFor('incomingBox.innerText.startsWith("Poison the mole!")', 3000));
  check("poison warning on the game",
    await run('__overlays.some(o => o[0] == "susCarcass" && o[1] == "Poison the mole! (south-east)")'));

  await run("keepMessageUntil = 0; startDate = Date.now() - 141000; 0");
  await waitFor('incomingBox.innerText.includes("energy fungi")', 3000);
  await say("Croesus is almost at full strength!");
  await sleep(100);
  check("rot warning is only on the game during an attack", (await run("incomingBox.innerText")).includes("energy fungi") &&
    await run('__overlays.some(o => o[1] == "Rot energy is at 90%")'), await run("incomingBox.innerText"));

  await run("overlaySetting = 3; __overlays.length = 0; 0");
  await say("Croesus's strength grows");
  check("no fight warnings when they are turned off",
    await run('!__overlays.some(o => o[0] != "clear" && o[0] != "susAttack")'));

  await run("stopEncounter()");
  check("reset after the fight", await labels() == ",,,", await labels());
}

testApp({}, async browser => {
  await testStartWithoutGame(browser);
  await testCrystalMask(browser);
  await testFightWarnings(browser);
});
