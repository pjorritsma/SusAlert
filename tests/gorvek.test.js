// Everything Gorvek can say according to the wiki, against what the app does with it
const { check } = require("./lib/check");
const { chatIncludes, source } = require("./lib/chat");
const { transcript } = require("./lib/download");

const script = source("scripts/script.js");
const between = (start, end) => script.slice(script.indexOf(start), script.indexOf(end));

const actions = [];
const add = action => actions.push(action);

// The two functions that handle these lines, everything they call only adds to the actions
const { readFightStatus, readStatueStatus } = new Function(
  "chatIncludes", "syncWithEnergyFungi", "showWarning", "setCarcass", "setTimeout", "handlePlanEvent", "isOwnCarcass", "setStatue",
  between("const statues = {", "// Timers that hide") + "let carcassTimers = {};" +
  between("function readStatueStatus", "// Handles chatlines about the energy") +
  between("function readFightStatus", "// Shows a warning for a few seconds") +
  "\nreturn { readFightStatus, readStatueStatus };"
)(chatIncludes, () => add("sync"), (group, text) => add("warn " + text), (name, state) => add(name + " " + state), () => 0,
  event => add(event), () => true, (name, state) => add(name + " " + state));

const carcasses = ["araxyte", "dagannoth", "leviathan", "mole"];
const titles = { fisher: "Ophalmi", woodcrafter: "Sana", miner: "Tagga", hunter: "Vendi" };

function expected(section, line) {
  const carcass = carcasses.find(name => line.includes(name));
  const statue = Object.values(titles).find(name => line.includes(name)) || titles[Object.keys(titles).find(t => line.includes(t))];

  switch (section) {
    case "Carcass depleted": return `${carcass} cleared,clear ${carcass}`;
    case "Carcass about to regrow fungus": return `${carcass} poison,warn Poison the ${carcass}!`;
    case "Statue has all materials": return `${statue} complete,full ${statue}`;
    case "Statue is restored": return `${statue} built,built ${statue}`;
    case "Croesus deploys energy fungi": return "sync";
    case "Rot bar milestones": return /^warn Rot energy is at \d+%$/;
    default: return "";
  }
}

(async () => {
  const text = await transcript();
  const counts = {};
  const wrong = [];
  let section = "";

  for (const line of text.slice(text.indexOf("==Battle status==")).split("\n")) {
    const heading = line.match(/^=== ?([^=]+?) ?===$/);
    const words = line.match(/Gorvek\}\}\s*(.*?)\}\}/);

    if (heading) {
      section = heading[1];
    }
    else if (words && !section.startsWith("Uncategorised")) {
      actions.length = 0;
      readFightStatus(words[1], new Date());
      readStatueStatus(words[1]);
      counts[section] = (counts[section] || 0) + 1;

      const want = expected(section, words[1]);

      if (want instanceof RegExp ? !want.test(actions.join()) : actions.join() != want) {
        wrong.push([section, words[1], actions.join(), String(want)]);
      }
    }
  }

  check("lines found on the wiki", Object.keys(counts).length > 10, counts);
  check("every line does what it should do", !wrong.length, wrong);
})();
