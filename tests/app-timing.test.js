// The timing of the attacks: the start from the boss timer, and the syncs with the energy fungi
const { check } = require("./lib/check");
const { createGame, sleep, startFightTest, testApp } = require("./lib/browser");

const near = (value, wanted, margin) => Math.abs(value - wanted) <= margin;

async function testStart({ open, run, show, waitFor }) {
  const game = await createGame();

  game.say("Some player: hello");
  await open("index.html");
  await show(game.draw());
  await waitFor('incomingBox.innerText.includes("Awaiting")');

  // The image gives the place of the timer, the time comes from a clock that runs in game ticks of 0.6 s
  for (const age of [0, 20.3, 333.7]) {
    await run(`window.__start = Date.now() - ${age * 1000};
      bossTimerReader.read = () => {
        const time = Math.floor(Math.floor((Date.now() - __start) / 600) * 0.6 + 1e-6);
        return { minpart: Math.floor(time / 60), secpart: time % 60, time };
      }; 0`);
    await show(game.draw({ bossTimer: "late" }));
    await waitFor("!isPaused");

    // Changing the time by hand must not be undone
    const nudge = age == 20.3 ? 1 : 0;

    if (nudge) {
      await run("nudgeTimer(-1000)");
    }

    await sleep(4000);

    const error = await run("(startDate - __start) / 1000") + nudge;

    check(`opened after ${age} s: clock`, error > -0.05 && error < 0.9, error);
    check(`opened after ${age} s: ${age > 10 ? "asks" : "doesn't ask"} for a sync`, await run("joinedLate") == age > 10);

    if (age > 300) {
      // Just before 0 is right as well, the period is 161 s here
      const rotation = () => run("((Date.now() - startDate) / 1000 - attackOffset - recalOffset) % (147 + midOffset)");
      const atStart = value => near(value, 0, 0.3) || near(value, 161, 0.3);
      let position;

      await run("alt1onrightclick()");
      position = await rotation();
      check("first alt+1 may be any time away", atStart(position), position);

      await run("startDate -= 60000; alt1onrightclick()");
      position = await rotation();
      check("alt+1 far off is ignored", near(position, 60, 0.5), position);

      await run("startDate -= 106000; alt1onrightclick()");
      position = await rotation();
      check("alt+1 a few seconds late", atStart(position), position);

      await run("startDate -= 10500; __overlays.length = 0; 0");
      await sleep(5500);

      const warnings = await run('__overlays.filter(o => o[0] == "susAttack").map(o => o[1])');

      check("attack is shown on the game", warnings.includes("Red bomb in 1: Move") && warnings.includes("Red bomb: Move"), warnings);

      await run("__overlays.length = 0; startAttack()");
      check("and removed when the core opens", await run('__overlays.some(o => o[0] == "clear" && o[1] == "susAttack")'));
      await run("isAttackable = false");
    }

    await show(game.draw());
    await run("stopEncounter()");
    await sleep(900);
    await run("stopEncounter()");
  }
}

async function testMisreadTimes({ run }) {
  const [warnings, color] = await run(`{
    const now = Date.now;
    const updateAt = time => {
      Date.now = () => startDate + time * 1000;
      calculateTimeAndUpdateUI();
      Date.now = now;
    };

    __overlays.length = 0;
    startEncounter();
    updateAt(14.4);
    updateAt(15.004);

    const result = [__overlays.filter(o => o[0] == "susAttack").map(o => o[1]), incomingBox.style.color];

    stopEncounter();
    result
  }`);

  check("update just after the attack", warnings.join() == "Red bomb in 1: Move,Red bomb: Move", warnings);
  check("in the colour of the attack", color == "rgb(255, 107, 94)", color);

  const chat = await run(`{
    const read = chatReader.read;
    const say = (offset, text) => {
      const time = typeof offset == "string" ? offset : new Date(Date.now() + offset).toTimeString().slice(0, 8);

      chatReader.read = () => [{ text: "[" + time + "] " + text }];
      readChatbox();
      chatReader.read = read;
    };

    startEncounter();
    say(1800000, "Some player: hi");
    say("29:10:10", "Some player: hi");

    const result = [oldLineTime <= Date.now()];

    say(0, "Croesus is vulnerable. Attack its core!");
    result.push(isAttackable);
    say(-5000, "Croesus feeds again - stand ready");
    result.push(isAttackable);
    isAttackable = false;
    stopEncounter();
    result
  }`);

  check("message times: a misread one doesn't block, an old one is skipped", chat.every(Boolean), chat);

  const [afterOne, afterAll, late] = await run(`{
    startEncounter();

    const start = startDate;

    syncWithBossTimer({ time: 480 });

    const afterOne = startDate - start;

    syncWithBossTimer({ time: 0 });
    syncWithBossTimer(null);
    syncWithBossTimer({ time: 0 });

    const result = [afterOne, startDate - start, joinedLate];

    stopEncounter();
    result
  }`);

  check("boss timer: one misread time is ignored", afterOne == 0 && near(afterAll, 0, 50) && !late, [afterOne, afterAll, late]);
}

async function testEnergyFungi(browser) {
  const { run } = browser;
  const { begin, rotation, say } = await startFightTest(browser);
  const fungi = "Destroy the fungus at Croesus' base!", again = "That fungus at Croesus's base - destroy it, now!";
  let position;

  for (const [name, time] of [["5 s early", 139], ["6 s late", 150]]) {
    await begin(time);
    await say(fungi);
    position = await rotation();
    check(`energy fungi ${name}: the rotation follows`, near(position, 144, 1.1), position);
  }

  await run("startDate -= 11000; 0");
  position = await rotation();
  await say(again);
  check("the same fungi announced again", near(position, await rotation(), 0.3), position);

  await run("calculateMidOffset()");
  position = await rotation();
  check("sync by hand still works after it", near(position, 0, 0.3) || near(position, 161, 0.3), position);

  await run("startDate -= 149000; lastEnergyFungi -= 155000; 0");
  await say(fungi);
  position = await rotation();
  check("synced again in the next round", near(position, 144, 1.1), position);

  await begin(400);
  await run("joinedLate = true; 0");
  await say(fungi);
  position = await rotation();
  check("opened during the fight: no sync by hand needed", near(position, 144, 1.1) && !(await run("joinedLate")), position);

  await begin(5);
  await run("joinedLate = true; 0");
  await say(fungi);
  position = await rotation();
  await sleep(700);
  check("in the first seconds", near(position, 144, 1.8) && (await run("incomingBox.innerText")).includes("energy"), position);

  await begin(1);
  await say(fungi);
  await run("syncWithBossTimer({ time: 300 }); syncWithBossTimer({ time: 300 })");
  position = await rotation();
  check("clock corrected after the sync", near(position, 144, 1.8) && !(await run("joinedLate")) &&
    near(await run("(Date.now() - startDate) / 1000"), 300, 1.5), position);

  await begin(100);
  await run("oldLineTime = new Date(Date.now() - 60000); 0");
  await say(fungi, 8);
  position = await rotation();
  check("message read 8 s late", near(position, 152, 1.3), position);

  await begin(100);
  await run("startAttack()");
  await say(fungi);
  position = await rotation();
  check("the end of a core phase was missed", !(await run("isAttackable")) && near(position, 144, 1.1), position);

  await run("stopEncounter(); lastEnergyFungi = 0; 0");
  await say(fungi);
  check("ignored outside a fight", await run("recalOffset === 0 && lastEnergyFungi === 0"));
}

testApp({}, async browser => {
  await testStart(browser);
  await testMisreadTimes(browser);
  await testEnergyFungi(browser);
});
