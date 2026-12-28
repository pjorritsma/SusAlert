// The corners of the arena in the order of a short run (anticlockwise), see carcasses for their location and statue
const corners = [
  { carcass: "dagannoth", resource: "spores" },
  { carcass: "araxyte", resource: "timber" },
  { carcass: "mole", resource: "calcified" },
  { carcass: "leviathan", resource: "algae" }
];

// The current plan: its steps and the carcasses this player has to poison
let plan = { steps: [], carcasses: [] };
let planStep = 0;

// Everything that happened in this fight and can complete a step
let planEvents = new Set();

// Creates the steps for a group size, based on https://runescape.wiki/w/Croesus/Strategies
// Each step is [text, event that completes it], steps without an event are completed with the > button
function createPlan(group, start, role) {
  const corner = function (offset) {
    const { carcass, resource } = corners[(start + offset) % 4];

    return { carcass, resource, place: carcasses[carcass][0], statue: carcasses[carcass][1] };
  };

  if (group == 2) {
    // A duo starts at hunter or mining, both players also do the next corner
    start = start - start % 2;

    const first = corner(0);
    const second = corner(1);
    const last = corner(3);

    return {
      steps: [
        ["Gather 15 " + first.resource + ", clear the " + first.carcass, "clear " + first.carcass],
        ["Run to the " + second.place + " statue, add " + first.resource],
        ["Gather 15 " + second.resource + " and 20 rot, clear the " + second.carcass, "clear " + second.carcass],
        ["Poison the " + second.carcass],
        ["Run to the " + first.place + ", poison the " + first.carcass],
        ["Run to the " + last.place + " statue, add " + second.resource, "full " + last.statue],
        ["Restore " + last.statue + "'s statue", "built " + last.statue],
        ["Pray together at " + last.statue + ", then attack the core"]
      ],
      carcasses: [first.carcass, second.carcass]
    };
  }

  if (group == 4) {
    const first = corner(0);
    const second = corner(2);
    const last = corner(3);

    return {
      steps: [
        ["Gather 16 " + first.resource + ", put them in the storage"],
        ["Gather 16 more, clear the " + first.carcass, "clear " + first.carcass],
        ["Run to the " + second.place + " statue, add " + first.resource, "full " + second.statue],
        ["Take " + second.resource + " from the storage there"],
        ["Run to the " + last.place + " statue, add " + second.resource, "full " + last.statue],
        ["Poison the " + last.carcass + ", restore " + last.statue + "'s statue", "built " + last.statue],
        ["Don't pray yet, wait for the 2nd energy fungi", "fungi 2"],
        ["Kill energy fungi, pray at " + last.statue + ", attack the core"]
      ],
      carcasses: [last.carcass]
    };
  }

  if (group == 8) {
    const first = corner(0);
    const steps = [];
    let last = first;

    // Short or long runner
    if (role == 1 || role == 2) {
      last = corner(role);

      steps.push(["Gather 16 " + first.resource + " and keep them"]);
      steps.push(["Run to the " + last.place + " statue, add " + first.resource, "full " + last.statue]);
    }
    else {
      steps.push(["Gather " + first.resource + " for the storage, clear the " + first.carcass, "clear " + first.carcass]);

      // Rotter
      if (role == 3) {
        steps.push(["Rot 10 " + first.resource + ", poison the " + first.carcass]);
      }
    }

    steps.push(["Restore " + last.statue + "'s statue once all 4 are full", "built " + last.statue]);
    steps.push(["Don't pray yet, wait for the energy fungi", "fungi 1"]);
    steps.push(["Kill energy fungi, pray at " + last.statue + ", attack the core"]);

    return { steps: steps, carcasses: [last.carcass] };
  }

  return { steps: [], carcasses: [] };
}

// Shows the current step, and hides the plan if there is none
function showPlan() {
  elid("planRow").classList.toggle("d-none", plan.steps.length == 0);

  if (plan.steps.length > 0) {
    elid("planBox").innerText = (planStep + 1) + "/" + plan.steps.length + " " + plan.steps[planStep][0];
  }
}

// Goes to another step
function setPlanStep(step) {
  planStep = Math.max(0, Math.min(plan.steps.length - 1, step));

  showPlan();
}

// Goes to the first step after this one that is not completed yet
function skipCompletedSteps(step) {
  while (step < plan.steps.length - 1 && planEvents.has(plan.steps[step][1])) {
    step = step + 1;
  }

  return step;
}

// Goes to the next step when something happened that completes a step
function handlePlanEvent(event) {
  if (isPaused || planEvents.has(event)) {
    return;
  }

  planEvents.add(event);

  let step = planStep;

  // The steps before this one are done as well. Not for the energy fungi, they also appear when a player is not ready yet
  if (!event.startsWith("fungi")) {
    step = Math.max(step, plan.steps.findIndex(([text, completedBy]) => completedBy == event));
  }

  step = skipCompletedSteps(step);

  if (step != planStep) {
    setPlanStep(step);

    if (overlaySetting == 4) {
      showOverlay("susPlan", plan.steps[planStep][0], "white", 4000, 4);
    }
  }
}

// Starts the plan from the first step, for a new fight or after another plan is selected
function resetPlan() {
  plan = createPlan(groupSetting, startCornerSetting, roleSetting);
  planEvents.clear();

  setPlanStep(0);
}

// The poison warning is only useful for the player that has to do it. Without a plan it's for everyone
function isOwnCarcass(name) {
  return plan.steps.length == 0 || plan.carcasses.includes(name);
}
