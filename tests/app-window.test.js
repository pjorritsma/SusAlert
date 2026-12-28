// The size of the window, the settings, and the test mode without Alt1
const { check } = require("./lib/check");
const { source } = require("./lib/chat");
const { createGame, sleep, startFightTest, testApp } = require("./lib/browser");

const planHeight = 43;

async function testSizes(browser) {
  const { resize, run } = browser;
  const { begin, setGroup, setWindow } = await startFightTest(browser);

  for (const [name, compact, statues] of [["", false, false], ["_compact", true, false], ["_statues", false, true],
    ["_statues_compact", true, true]]) {
    const config = JSON.parse(source("appconfig" + name + ".json"));

    check(`appconfig${name}: opens without empty space`, config.defaultHeight == config.minHeight, [config.defaultHeight, config.minHeight]);

    for (const group of [0, 4]) {
      const height = config.minHeight + (group ? planHeight : 0);

      await resize(config.minWidth, height);
      await setWindow(compact, statues);
      await setGroup(group, 0);
      await begin(141);
      await run("calculateTimeAndUpdateUI(); setCarcass('mole', 'poison'); 0");

      const size = await run('[document.querySelector(".app").offsetHeight, +document.body.style.zoom || 1]');

      check(`appconfig${name}, ${group ? "with" : "without"} plan: fits exactly`, size[0] == height && size[1] == 1, [height, size]);
    }

    await resize(config.minWidth * 2, config.minHeight * 2 + 200);
    await run("scaleUI()");
    check(`appconfig${name}: grows with the window`, await run("document.body.style.zoom") > 1.5, await run("document.body.style.zoom"));
  }

  await resize(283, 412);
  await run("stopEncounter()");
}

async function testSettings({ changeSetting, errors, open, openSettings, resize, run, waitFor }) {
  const plan = () => run("planBox.innerText");
  const value = selector => run(`__settings.document.querySelector("${selector}").value`);
  const locked = () => run('["#startCornerSelect", "#roleSelect"].map(s => __settings.document.querySelector(s).disabled).join()');

  await run("localStorage.clear()");
  await open("index.html");
  await openSettings();

  check("no group: the rest is locked", await locked() == "true,true" && await value(".groupSelect") == "0");
  await changeSetting(".groupSelect", 4);
  check("4 players: start corner", await locked() == "false,true", await locked());
  check("  asks to resize the window", await waitFor('!resizeMessage.classList.contains("d-none")'));
  await run("resizeCloseButton.click()");
  check("  which can be closed", await run('resizeMessage.classList.contains("d-none")'));
  await changeSetting("#startCornerSelect", 3);
  check("  start at fishing", (await plan()).includes("Gather 16 algae"), await plan());
  await changeSetting(".groupSelect", 2);
  check("duo plays the previous corner", await value("#startCornerSelect") == "2" && (await plan()).includes("calcified"), await plan());
  await changeSetting(".groupSelect", 8);
  await changeSetting("#roleSelect", 1);
  check("mass: role, and the chosen corner is kept", await locked() == "false,false" && await value("#startCornerSelect") == "3" &&
    await plan() == "1/5 Gather 16 algae and keep them", await plan());

  const endTime = await run("endCountRequired");

  await changeSetting("#endDelayInput", 8);
  check("end check time", endTime == 10 && await run("endCountRequired") == 8, [endTime, await run("endCountRequired")]);

  // Every select has an option for the default value, and no default differs between the two scripts
  check("all settings show a value", await run('[...__settings.document.querySelectorAll("select:not(.chat)")].every(s => s.value)'));

  await run("__settings.close(); 0");
  await open("index.html");
  check("settings are saved", await plan() == "1/5 Gather 16 algae and keep them" && await run("endCountRequired") == 8, await plan());

  // Both pages open as a popup of this size. Settings needs the app that opened it, so its own errors don't count here
  for (const page of ["settings", "info"]) {
    const [, height, width] = source("index.html").match(new RegExp(page + '\\.html", "_blank", "height=(\\d+), width=(\\d+)'));
    const before = errors.length;

    await resize(+width, +height);
    await open(page + ".html");
    await sleep(500);
    errors.length = before;

    const size = await run('document.querySelector(".page").offsetHeight');

    check(`${page} fits in its window`, size > 100 && size <= height, [size, +height]);
  }
}

testApp({}, async browser => {
  await testSizes(browser);
  await testSettings(browser);
}).then(() => testApp({ withAlt1: false }, async ({ open, run, show, waitFor }) => {
  const game = await createGame();
  const text = () => run("incomingBox.innerText");

  await open("index.html");
  check("without Alt1", await waitFor('incomingBox.innerText.includes("Alt1 is not found")', 5000), await text());

  await open("index.html?test");
  await run("localStorage.susExtendedMode = 0; 0");
  await open("index.html?test");
  check("test mode", (await text()).includes("Test mode"), await text());

  game.say("Welcome to the fight.");
  game.say("Go - restore Sana", [130, 70, 184]);
  await show(game.draw({ bossTimer: "start" }), "__pasted");
  await run(`{
    const canvas = document.createElement("canvas");

    canvas.width = __pasted.width;
    canvas.height = __pasted.height;
    canvas.getContext("2d").putImageData(new ImageData(__pasted.data, __pasted.width, __pasted.height), 0, 0);
    A1lib.PasteInput.triggerPaste(new A1lib.ImgRefCtx(canvas));
  } 0`);
  check("pasted screenshot is read", await text() == "Bosstimer: 00:05\nChat messages: 2", await text());
  check("statue in the screenshot", await run('$("#SanaStatue").attr("src").includes("complete")'));

  await run("debugButton.click()");
  check("debug fight counts down", await waitFor('incomingBox.innerText.includes("Red bomb")', 16000), await text());
  await run("debugButton.click()");
  check("debug fight stops", await run("isPaused"));
}));
