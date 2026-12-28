// A whole fight, read from the game screen: from waiting for the boss until the end
const { check } = require("./lib/check");
const { createGame, sleep, testApp } = require("./lib/browser");

const purple = [130, 70, 184];

testApp({}, async ({ open, run, show, waitFor }) => {
  const game = await createGame();
  const text = () => run("incomingBox.innerText");
  const statue = () => run('$("#SanaStatue").attr("src")');
  const update = () => show(game.draw({ bossTimer: "start" }));

  await open("index.html");
  await run("localStorage.susExtendedMode = 0; localStorage.susCompactMode = 1; 0");
  await open("index.html");

  // The end of the previous fight is still in the chat
  game.say("You have done it. Enjoy this victory while it lasts, World Guardian");
  game.say("Some player: gl all");
  await show(game.draw());
  check("waits for the boss", await waitFor('incomingBox.innerText.includes("Awaiting boss start")'), await text());
  await sleep(1500);
  check("no fight without the boss timer", await run("isPaused"));

  await update();
  check("fight starts", await waitFor("!isPaused"));
  check("old messages are ignored", !(await run("chatEndDetected")));
  check("next attack", await waitFor('upcomingBox.innerText == "Next attack: Red bomb"'), await run("upcomingBox.innerText"));

  game.say("Croesus is vulnerable. Attack its core!", purple);
  await update();
  check("core opens", await waitFor("isAttackable") && (await text()).includes("attack the core"), await text());
  await sleep(3000);
  game.say("Croesus feeds again - stand ready", purple);
  await update();
  check("core closes", await waitFor("!isAttackable"));

  const offset = await run("attackOffset");

  check("the attacks were paused for that time", offset > 2.5 && offset < 6, offset);

  game.say("Go - restore Sana");
  await update();
  check("statue has all materials", await waitFor('$("#SanaStatue").attr("src").includes("complete")'), await statue());
  game.say("The statue is restored - awaken Sana!");
  await update();
  check("statue is restored", await waitFor('$("#SanaStatue").attr("src").includes("built")'), await statue());

  game.say("Croesus is vulnerable. Attack its core!", purple);
  await update();
  await waitFor("isAttackable");
  game.say("The Cathedral is safe...for now");
  await update();
  check("end of the fight in the chat", await waitFor("chatEndDetected"));
  check("still running while the timer is visible", !(await run("isPaused")));

  const start = Date.now();

  await show(game.draw());
  check("fight ends", await waitFor("isPaused") && (await text()).includes("Encounter ended"), await text());
  check("  within a few seconds", Date.now() - start < 5000, Date.now() - start);
  check("statues are reset", !(await statue()).includes("built"), await statue());
});
