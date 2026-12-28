// The steps for each group size: what they say, and which messages complete them
const { check } = require("./lib/check");
const { startFightTest, testApp } = require("./lib/browser");

const fungi = "Destroy the fungus at Croesus' base!";
const rests = carcass => `Croesus weakens, and the ${carcass} rests - for a time.`;
const wakes = carcass => `The ${carcass}'s rest will soon end - be ready.`;

async function testAllPlans({ run }) {
  const plans = await run(`{
    const plans = [];

    planRow.classList.remove("d-none");

    for (const group of [2, 4, 8]) {
      for (const start of [0, 1, 2, 3]) {
        for (const role of group == 8 ? [0, 1, 2, 3] : [0]) {
          const { steps, carcasses } = createPlan(group, start, role);

          plans.push({ group, start, carcasses, steps: steps.map(([text]) => {
            planBox.innerText = "8/8 " + text;
            return { text, height: planBox.scrollHeight };
          }) });
        }
      }
    }

    planRow.classList.add("d-none");
    plans
  }`);

  const needs = { "north-west": ["algae", "calcified"], "north-east": ["calcified", "timber"], "south-west": ["spores", "algae"],
    "south-east": ["timber", "spores"] };
  const added = {}, wrong = [], long = [];

  for (const { group, start, steps } of plans) {
    for (const { text, height } of steps) {
      const [, place, resource] = text.match(/Run to the (\S+) statue, add (\w+)/) || [];

      if (height > 32) {
        long.push(text);
      }

      if (place && !needs[place].includes(resource)) {
        wrong.push([group, start, text]);
      }

      // A duo that starts at the next corner gets the same plan
      if (place && (group == 4 || group == 2 && start % 2 == 0)) {
        (added[group + " " + place] ??= new Set()).add(resource);
      }
    }
  }

  const isFull = key => added[key]?.size == 2;

  check("every combination has a plan", plans.length == 24, plans.length);
  check("all texts fit", !long.length, long);
  check("resources go to a statue that needs them", !wrong.length, wrong);
  check("4 players fill all statues", Object.keys(needs).every(place => isFull("4 " + place)));
  check("a duo fills two statues", isFull("2 south-west") && isFull("2 north-east") && !added["2 north-west"]);

  for (const group of [2, 4]) {
    const poisoned = plans.filter(plan => plan.group == group && (group == 4 || plan.start % 2 == 0)).flatMap(plan => plan.carcasses);

    check(`group of ${group}: every carcass has one player`, poisoned.sort().join() == "araxyte,dagannoth,leviathan,mole", poisoned);
  }
}

testApp({}, async browser => {
  const { run } = browser;
  const { begin, plan, say, setGroup } = await startFightTest(browser);
  const next = () => run("planNextButton.click()");
  const isVisible = () => run('getComputedStyle(planRow).display != "none"');

  async function checkPlan(name, expected) {
    const text = await plan();
    check(name, text.startsWith(expected), text);
  }

  check("no plan by default", !(await isVisible()));
  await testAllPlans(browser);

  // 4 players, starting at hunter
  await setGroup(4, 0);
  check("visible after choosing a group", await isVisible());
  await checkPlan("first step", "1/8 Gather 16 spores, put them in the storage");

  await begin(10);
  await next();
  await say(rests("mole"));
  await checkPlan("someone else's carcass is cleared", "2/8");
  await say(rests("dagannoth"));
  await checkPlan("own carcass is cleared", "3/8 Run to the south-east statue, add spores");

  await begin(140);
  await next();
  await say(fungi);
  await checkPlan("first energy fungi", "2/8");
  await say("Tagga's statue can be restored.");
  await checkPlan("statue is full", "4/8 Take calcified");
  await say("Ophalmi's statue is not yet restored - keep going!");
  await checkPlan("statue is not yet restored", "4/8");

  await run("__overlays.length = 0; 0");
  await say("Go - restore Ophalmi's statue!");
  await checkPlan("skips a step that was not clicked", "6/8 Poison the leviathan, restore Ophalmi's statue");
  check("step is shown on the game", await run('__overlays.some(o => o[0] == "susPlan" && o[1].startsWith("Poison the leviathan"))'));

  await run("__overlays.length = 0; keepMessageUntil = 0; 0");
  await say(wakes("mole"));
  check("no warning for someone else's carcass, only its label", !(await run('__overlays.some(o => o[0] == "susCarcass")')) &&
    await run("TaggaCarcass.innerText") == "poison mole!");
  await say(wakes("leviathan"));
  check("warning for the own carcass", await run('__overlays.some(o => o[0] == "susCarcass" && o[1].includes("leviathan"))'));

  await say("Awaken the indomitable fisher!");
  await checkPlan("waits for the second energy fungi", "7/8 Don't pray yet, wait for the 2nd energy fungi");
  await run("startDate -= 161000; lastEnergyFungi -= 161000; 0");
  await say(fungi);
  await checkPlan("prays after it", "8/8 Kill energy fungi, pray at Ophalmi");
  await next();
  await checkPlan("nothing after the last step", "8/8");
  await run("planPreviousButton.click()");
  await checkPlan("back", "7/8");

  await begin(300);
  await say(fungi);

  for (let i = 0; i < 5; i++) {
    await next();
  }

  await say("Now - Ophalmi will answer our call.");
  await checkPlan("statue is restored after the second fungi", "8/8");
  await begin(144 + 161);
  await say(fungi);
  await checkPlan("the second fungi don't skip unfinished steps", "1/8");
  await run("stopEncounter()");
  await checkPlan("starts over after the fight", "1/8");
  await say(rests("dagannoth"));
  await checkPlan("nothing changes outside a fight", "1/8");

  // Duo
  await setGroup(2, 3);
  await checkPlan("duo from fishing plays mining", "1/8 Gather 15 calcified, clear the mole");
  check("duo has another hint for the energy fungi", (await run("attacks[144][1]")).includes("50%"));
  await begin(20);
  await say(rests("mole"));
  await next();
  await say(rests("leviathan"));
  await next();
  await next();
  await say(["Now - rekindle Sana's spirit.", "Now - Sana will answer our call."]);
  await checkPlan("duo prays without waiting", "8/8 Pray together at Sana, then attack the core");

  // Mass
  await setGroup(8, 2, 3);
  await begin(20);
  await say(rests("mole"));
  await checkPlan("rotter in a mass", "2/5 Rot 10 calcified, poison the mole");
  await next();
  await say("The statue is restored - awaken Tagga!");
  await checkPlan("mass waits for the first fungi", "4/5 Don't pray yet, wait for the energy fungi");
  await run("startDate -= 125000; 0");
  await say(fungi);
  await checkPlan("mass prays after it", "5/5");

  // Turned off
  await run("stopEncounter()");
  await setGroup(0, 0);
  await begin(20);
  await run("__overlays.length = 0; 0");
  await say(wakes("mole"));
  check("no group: hidden, with all warnings", !(await isVisible()) && await run('__overlays.some(o => o[0] == "susCarcass")') &&
    await run("attacks[144][1]") == "Click feet, then mid");
});
