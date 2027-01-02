//Enable "Add App" button for Alt1 Browser.
A1lib.identifyApp("appconfig.json");

let isPaused = true;
let isAttackable = false;
let chatEndDetected = false;
let recalButtonVisible = false;
let crystalMaskActive = false;
let startDate = Date.now();
let attackStartDate = Date.now();
let currentTooltip = "";
let lastUpcomingMessage = "";

// Used to start the clock at the time that the in-game bosstimer shows
let encounterStart = 0;
let bossTimerStart = null;
let bossTimerReadings = 0;
let joinedLate = false;
let keepMessageUntil = 0;
let isAttackIncoming = false;
let lastEnergyFungi = 0;
let energyFungiCount = 0;

let attackOffset = 0;
let recalOffset = 0;
let intervalCount = 0;
let attackEndCount = 0;
let loadingCount = 2;
let oldTimeLeft = 0;
let oldLineTime = new Date();

let tooltipSetting = 1;
let overlaySetting = 4;
let styleSetting = 0;
let countdownSoundSetting = 0;
let compactModeSetting = 1;
let extendedModeSetting = 1;
let crystalMaskSetting = 1;
let crystalMaskBorderSetting = 1;
let crystalMaskSoundSetting = 0;
let startOffset = 0;
let endCountRequired = 10;
let midOffset = 14;
let groupSetting = 0;
let startCornerSetting = 0;
let roleSetting = 0;

let debugMode = false;
let debugStart = false;

// Open index.html?test to try the app in a normal browser, without Alt1
const testMode = new URLSearchParams(window.location.search).has("test");

// Dictionary containing croesus' attacks, their timings and the counter move
let attacks = {
  15: ["Red bomb", "Move"],
  27: ["Fairy ring", "Move"],
  39: ["Slimes", "Evade"],
  51: ["Yellow bomb", "Move"],
  63: ["Stun", "Use anticipation"],
  72: ["Sticky fungi", "Click feet"],
  87: ["Green bomb", "Move"],
  99: ["Fairy ring", "Move"],
  111: ["Slimes", "Evade"],
  123: ["Blue bomb", "Move"],
  135: ["Stun", "Use anticipation"],
  144: ["Sticky + energy fungi", "Click feet, then mid"],
}

// Time of the energy fungi in the rotation above
const energyFungiTime = 144;

// Dictionary containing the statues and the resources they need
const statues = {
  Ophalmi: "calcified-timber",
  Sana: "spores-algae",
  Tagga: "timber-spores",
  Vendi: "algae-calcified"
}

// Dictionary containing the carcasses, their location and the statue they are next to
const carcasses = {
  dagannoth: ["north-west", "Vendi"],
  leviathan: ["north-east", "Ophalmi"],
  araxyte: ["south-west", "Sana"],
  mole: ["south-east", "Tagga"]
}

// Timers that hide the poison warning of a carcass after a while
let carcassTimers = {};

// Dictionary containing the colors of the attacks, used by countdown style 0
const attackColors = {
  "Red bomb": "#ff6b5e",
  "Fairy ring": "#d59bff",
  "Slimes": "#ffa23e",
  "Yellow bomb": "#ffd84a",
  "Stun": "#ff8fa8",
  "Sticky fungi": "#e2b27a",
  "Green bomb": "#7ee05e",
  "Blue bomb": "#63b8ff",
  "Sticky + energy fungi": "#5fe3c0"
}

// Dictionary containing the countdown message colors of the other styles, corresponding to time remaining in seconds
let countdownColors = {
  1: { 5: "white", 4: "white", 3: "white", 2: "yellow", 1: "orange", 0: "red" },
  2: { 5: "white", 4: "white", 3: "red", 2: "orange", 1: "yellow", 0: "limegreen" },
  3: { 5: "white", 4: "white", 3: "white", 2: "white", 1: "white", 0: "white" }
}

// Dictionary containing the alert sounds and their volume
let alertSounds = {
  1: ["./assets/shatter.mp3", 0.6],
  2: ["./assets/shatter2.mp3", 0.45],
  3: ["./assets/bell.mp3", 0.2],
  4: ["./assets/spell.mp3", 0.1],
  5: ["./assets/damage.mp3", 0.2],
  6: ["./assets/fireball.mp3", 0.2],
  7: ["./assets/alert.mp3", 0.2],
  69: ["./assets/warningend.mp3", 0.5]
}

// Dictionary containing border colors for settings
let borderColors = {
  1: ["green-border", "red-border"],
  2: ["blue-border", "red-border"],
  3: ["blue-border", "yellow-border"],
  4: ["blue-border", "white-border"],
  5: ["white-border", "red-border"]
}

// Dictionary containing the countdown sounds and their volume
let countdownSounds = {
  1: [["./assets/beep.mp3", 0.7], ["./assets/beeps.mp3", 0.7]],
  2: [["./assets/race1.mp3", 0.2], ["./assets/race2.mp3", 0.15]],
  3: [["./assets/softbeep.mp3", 0.7], ["./assets/softendbeep.mp3", 0.7]],
  4: [["./assets/xylo.mp3", 0.3], ["./assets/xyloend.mp3", 0.25]],
  69: [["./assets/warningend.mp3", 0.5], ["./assets/warningend.mp3", 0.5]]
}

let alertSound = new Audio("./assets/shatter.mp3");
var countdownSound = new Audio("./assets/softbeep.mp3");
var countdownFinishSound = new Audio("./assets/softendbeep.mp3");

// Set Chat reader with all textcolors etc.
let chatReader = new GameChatReader({
  colors: [
    A1lib.mixColor(255, 255, 255), // Normal Text White
    A1lib.mixColor(130, 70, 184),  // Gorvek Purple
    A1lib.mixColor(159,255,159),   // Clan chat green
    A1lib.mixColor(255, 82, 86),   // PM Red
    A1lib.mixColor(255, 0, 0),     // Very Red Red
    A1lib.mixColor(0, 174, 0),     // Crystal Mask Green
    A1lib.mixColor(45, 184, 20),   // Completion Time Green
    A1lib.mixColor(67, 188, 188),  // Contribution Score Green
    A1lib.mixColor(102, 152, 255), // Notable Drops Blue
    A1lib.mixColor(235, 47, 47),   // Rot Mistake Red
    A1lib.mixColor(255, 255, 0),   // Blessing From The Gods Yellow
    A1lib.mixColor(0, 255, 255),   // Seren Spirit Cyan
    A1lib.mixColor(30, 255, 0),    // Catalyst Of Alteration Green
    A1lib.mixColor(127, 169, 255), // Public Chat Blue
    A1lib.mixColor(0, 255, 0),     // Artificer's Measure Green
    A1lib.mixColor(255, 112, 0),   // Luck Ring Orange
    A1lib.mixColor(163, 53, 238)   // Rare Drop Purple

  ],
  backwards: true,
});

let bossTimerReader = new Bosstimer.default();

let buffReader = new Buffs.default();
let nextBuffSearch = 0;

// Pixels of the Crystal Mask icon, used to recognise it in the buff bar
let crystalMaskImage = null;

const crystalMaskIcon = new Image;
crystalMaskIcon.onload = () => {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  ctx.drawImage(crystalMaskIcon, 0, 0);
  crystalMaskImage = ctx.getImageData(0, 0, 25, 25);
}
crystalMaskIcon.src = "./assets/crystalmask.png";

let buffReadInterval = null;

let bossTimer = setInterval(function () {
  calculateTimeAndUpdateUI();
}, 500);

// Chat finder & parser functions adapted from: https://github.com/ZeroGwafa/SerenTracker
let findChat = testMode ? null : setInterval(function () {
  if (chatReader.pos === null) {
    try {
      var dots = ".";
    
      for (var y = 0; y < loadingCount % 3; y++) {
        dots += ".";
      }
  
      loadingCount++;
  
      message("Looking for chatbox" + dots);
      
      chatReader.find();
    }
    catch (e) {
      // Keep trying after an error, the game may not be running yet
      if (!window.alt1) {
        message("Error: Alt1 is not found\nOpen app in Alt1");
        clearInterval(findChat);
      }
      else if (e.message == "capturehold failed") {
        message("Can't find RS client\nTrying again...");
      }
      else if (e.message.includes("No permission")) {
        message("Error: No permission\nInstall app first");
      }
      else {
        message("Unknown Error\nCheck console for info");
        console.log("Error: " + e.message);
      }
    }
  }
  else {
    console.log("Chatbox found!");

    message("Ready!\nAwaiting boss start...");
    
    clearInterval(findChat);

    if (localStorage.susChat && parseInt(localStorage.susChat) <= (chatReader.pos.boxes.length - 1)) {
      chatReader.pos.mainbox = chatReader.pos.boxes[parseInt(localStorage.susChat)];
    } 
    else {
      //If multiple boxes are found, this will select the first, which should be the top-most chat box on the screen.
      chatReader.pos.mainbox = chatReader.pos.boxes[0];
    }
    
    showSelectedChat(chatReader.pos);
    chatReader.prepare();

    // Start interval for crystal mask detection if enabled
    if (crystalMaskSetting != 0) {
      buffReadInterval = setInterval(function () {
        readBuffBar();
      }, 600);
    }

    // Start interval for reading chatbox/bosstimer
    setInterval(function () {
      intervalCount = intervalCount + 1;

      if (isPaused || intervalCount % 2) {
        readBossTimer();
      }
      else {
        readChatbox();
      }

      chatReader.checkPosition(isPaused);
    }, 300);
  }
}, 1000);

// Reading and parsing info from the chatbox. With a screenshot all visible messages are handled, also old ones
function readChatbox(screenshot) 
{
  var lines = chatReader.read(screenshot, screenshot != null) || [];
  const numLines = lines.length;

  // Iterate through each chatline that was read
  for (let idx = 0; idx < numLines; idx++) {
    let lineTime = new Date();
    let lineTimeStr;

    if (debugMode) {
      console.log(lines[idx]);
    }

    try {
      // Get the (first) timestamp in the chatline if present
      lineTimeStr = lines[idx].text.match(/[0-9]{2}[:]{1}[0-9]{2}[:]{1}[0-9]{2}/g)[0];

      // Check whether a timestamp has been found in the chatline
      if (lineTimeStr != null) {
        let lineTimeSplit = lineTimeStr.split(':');

        // Check if chatline was from previous day & fix lineTime if true
        if (lineTimeSplit[0] == 23 && lineTime.getHours() == 00) {
          lineTime.setDate(lineTime.getDate() - 1);
        }

        // The chat has no milliseconds, so messages from the same second must get exactly the same time
        lineTime.setHours(lineTimeSplit[0], lineTimeSplit[1], lineTimeSplit[2], 0);

        // A time in the future was misread. Using it would block all messages until that time
        if (lineTime > Date.now() + 2000) {
          lineTime = new Date();
          lineTimeStr = null;
        }
      }
    }
    catch {
      if (debugMode) {
        console.log("Error: No timestring in chatline");
      }
    }

    // Check if timestamp is newer than previous read chatline, or if there's no timestamp at all (as timestamps are not enabled by default)
    if (screenshot || oldLineTime <= lineTime) {
      if (lineTimeStr != null) {
        oldLineTime = lineTime;
      }

      readFightStatus(lines[idx].text, lineTime);

      // Check for lines indicating the attack phase has started
      if (!isAttackable && (chatIncludes(lines[idx].text, "is vulnerable. Attack its core") || 
                            chatIncludes(lines[idx].text, "dark feast subsides. Strike now") || 
                            chatIncludes(lines[idx].text, "is the time. To the core") )) 
      {
        startAttack();
      }
      
      // Check for lines indicating the attack phase has ended
      else if (isAttackable && (chatIncludes(lines[idx].text, "feeds again - stand ready") || 
                                chatIncludes(lines[idx].text, "out - it is awakening") ||
                                chatIncludes(lines[idx].text, "is going to wake any moment") )) 
      {
        endAttack();
      }

      // Check for lines indicating the bossfight has ended
      else if (!isPaused && (chatIncludes(lines[idx].text, "Croesus sleeps...and we enjoy a brief respite") ||
                                chatIncludes(lines[idx].text, "We wouldn't have managed that without") || 
                                chatIncludes(lines[idx].text, "The Cathedral is safe...for now") || 
                                chatIncludes(lines[idx].text, "You have done it. Enjoy this victory while it lasts, World Guardian") ||
                                chatIncludes(lines[idx].text, "Croesus is too strong. Retreat") ||
                                chatIncludes(lines[idx].text, "Get out - get out now") ||
                                chatIncludes(lines[idx].text, "It's over. Run, if you value your life") )) 
      {
        chatEndDetected = true;

        if (debugMode) {
          console.log("Encounter end detected via chatline.");
        }
      }

      else {
        readStatueStatus(lines[idx].text);
      }
    }
    else if (debugMode) {
      console.log("Error: Old message!");
    }
  }

  return numLines;
}

// Handles chatlines about the statues
function readStatueStatus(text) {
  const heroes = {
    Ophalmi: "indomitable fisher",
    Sana: "prodigious woodcrafter",
    Tagga: "flint-hearted miner",
    Vendi: "dauntless hunter"
  };

  for (const name in statues) {
    // Statue is built/restored
    if ((chatIncludes(text, name) && (chatIncludes(text, "will answer our call") || chatIncludes(text, "The statue is restored - awaken"))) ||
        (chatIncludes(text, "Awaken the") && chatIncludes(text, heroes[name])))
    {
      setStatue(name, "built");
      handlePlanEvent("built " + name);
    }
    // Statue has all materials
    else if (chatIncludes(text, name) &&
              (chatIncludes(text, "Go - restore") || chatIncludes(text, "statue can be restored") || chatIncludes(text, "Now - rekindle")))
    {
      setStatue(name, "complete");
      handlePlanEvent("full " + name);
    }
  }
}

// Handles chatlines about the energy fungi, the carcasses and the rot energy of Croesus
function readFightStatus(text, lineTime) {
  if (chatIncludes(text, "fungus at Croesus' base")) {
    // The chat is read a bit later than the message was sent, or a lot later if the chat was covered
    syncWithEnergyFungi(Math.min(Date.now(), lineTime.getTime() + 1000));
  }
  else if (chatIncludes(text, "Croesus is almost at full strength")) {
    showWarning("susRot", "Rot energy is at 90%", "red", 3);
  }
  else if (chatIncludes(text, "Croesus's strength grows") || chatIncludes(text, "At this rate, we will fail")) {
    showWarning("susRot", "Rot energy is at 75%", "orange", 3);
  }

  for (const name in carcasses) {
    // Another name is only a few letters different in a long phrase
    if (!chatIncludes(text, name, 0)) {
      continue;
    }

    if (chatIncludes(text, "the " + name + " rests - for a time") ||
        chatIncludes(text, "cleared the " + name + " of fungus") ||
        chatIncludes(text, "the " + name + " is free of fungus"))
    {
      setCarcass(name, "cleared");
      handlePlanEvent("clear " + name);
    }
    else if (chatIncludes(text, "the " + name + "'s rest will soon end") ||
              chatIncludes(text, "fungus will soon return to the " + name))
    {
      setCarcass(name, "poison");

      if (isOwnCarcass(name)) {
        showWarning("susCarcass", "Poison the " + name + "!", "orange", 2, carcasses[name][0]);
      }

      // It's not known if someone did, so ask to check it after a while
      carcassTimers[name] = setTimeout(function () {
        setCarcass(name, "check");
      }, 30000);
    }
  }
}

// Shows a warning for a few seconds, in the app only if it doesn't hide something more important
function showWarning(group, str, color, line, location = "") {
  if (!isPaused && !isAttackable && !isAttackIncoming && !recalButtonVisible) {
    keepMessageUntil = Date.now() + 5000;
    message(str + (location ? "\n(" + location + ")" : ""), "incomingBox", color);
  }

  if (overlaySetting == 4) {
    showOverlay(group, str + (location ? " (" + location + ")" : ""), color, 5000, line);
  }
}

// Shows what the app can read in a pasted game screenshot (test mode only)
function readScreenshot(screenshot) {
  const bossTimerFound = bossTimerReader.find(screenshot) != null;
  const bossTime = bossTimerFound ? bossTimerReader.read(screenshot) : null;
  const chatFound = chatReader.find(screenshot) != null;

  let bossTimerText = "not found";

  if (bossTime != null) {
    bossTimerText = String(bossTime.minpart).padStart(2, "0") + ":" + String(bossTime.secpart).padStart(2, "0");
  }
  else if (bossTimerFound) {
    bossTimerText = "can't read";
  }

  console.log("Bosstimer: " + bossTimerText + ", chatboxes found: " + (chatFound ? chatReader.pos.boxes.length : 0));

  let numLines = 0;

  if (chatFound) {
    // Read every chatbox, the last one read stays selected
    chatReader.pos.boxes.forEach(function (box) {
      chatReader.pos.mainbox = box;
      numLines += readChatbox(screenshot);
    });
  }

  message("Bosstimer: " + bossTimerText + "\nChat messages: " + (chatFound ? numLines : "no chat"));
}

// Checks for boss timer on-screen and starts/stops the timer accordingly
function readBossTimer() {
  const screen = A1lib.captureHoldFullRs();

  if (bossTimerReader.find(screen) != null) {
    attackEndCount = 0;

    if (isPaused) {
      startEncounter(startOffset);
    }

    if (!debugStart && bossTimerReadings < 5) {
      syncWithBossTimer(bossTimerReader.read(screen));
    }
  }
  else if (!isPaused && debugStart == false) {
    // End encounter if an end of fight chatline has been detected & bosstimer has not been detected for at least 2 ticks
    if (chatEndDetected && attackEndCount >= 3) {
      stopEncounter();
    }
    // In case a chatline was missed end encounter after a set amount of time (10 ticks by default)
    else if (attackEndCount >= endCountRequired) {
      stopEncounter();
    }

    attackEndCount = attackEndCount + 1;
  }
}

// Moves the start of the encounter to match the time on the in-game bosstimer
function syncWithBossTimer(bossTime) {
  if (bossTime == null) {
    return;
  }

  const start = Date.now() - bossTime.time * 1000;

  // Two readings must agree before they are used, in case the time was misread
  if (bossTimerStart === null || Math.abs(start - bossTimerStart) > 2000) {
    bossTimerStart = start;
    bossTimerReadings = 0;
    return;
  }

  // The bosstimer only shows whole seconds, the earliest start is from the reading closest to the moment it changed
  bossTimerStart = Math.min(bossTimerStart, start);
  bossTimerReadings = bossTimerReadings + 1;

  const difference = bossTimerStart - encounterStart;

  // Move instead of overwrite the start, to keep the start delay and any changes made with the +/- buttons
  encounterStart = bossTimerStart;
  startDate = startDate + difference;

  // The rotation is already known, only the clock has to change
  if (lastEnergyFungi != 0) {
    recalOffset = recalOffset - difference / 1000;
    return;
  }

  // The time spent on earlier core attacks is unknown when the app was opened mid-fight, so a manual sync may be needed
  if (difference < -10000) {
    joinedLate = true;

    message("", "upcomingBox");
  }
}

// Reading & parsing info from the buff bar
function readBuffBar() {
  // Only check if crystalmask detection is enabled
  if (crystalMaskSetting == 0 || crystalMaskImage === null) {
    return;
  }

  // First check if a buff bar has already been found, if not look for one now
  if (buffReader.pos === null) {
    buffReader.find();
    return;
  }

  let buffReadout = buffReader.read();
  let maskFound = hasCrystalMask(buffReadout);

  // The buff bar may have been moved, so search for it again before the buff is considered gone
  if (!maskFound && (crystalMaskActive || Date.now() >= nextBuffSearch)) {
    const oldPos = buffReader.pos;

    nextBuffSearch = Date.now() + 5000;

    if (buffReader.find()) {
      maskFound = hasCrystalMask(buffReader.read());

      // Something else can look like a buff bar, so only leave a working position if the buff is on the new one
      if (!maskFound && buffReadout.length > 0) {
        buffReader.pos = oldPos;
      }
    }
  }

  // Add border if buff is found
  if (maskFound && !crystalMaskActive) {
    crystalMaskActive = true;

    if (crystalMaskBorderSetting != 0) {
      elid("body").classList.add(borderColors[crystalMaskBorderSetting][0]);
      elid("body").classList.remove(borderColors[crystalMaskBorderSetting][1]);
    }

    elid("cMaskImage").classList.remove("d-none");
    clearOverlay("susMask");
  }
  else if (crystalMaskActive && !maskFound) {
    crystalMaskActive = false;

    if (crystalMaskBorderSetting != 0) {
      elid("body").classList.remove(borderColors[crystalMaskBorderSetting][0]);
      elid("body").classList.add(borderColors[crystalMaskBorderSetting][1]);
    }

    elid("cMaskImage").classList.add("d-none");

    // Play sound if enabled in settings
    if (crystalMaskSoundSetting != 0) {
      alertSound.play();
    }

    if (overlaySetting >= 2) {
      showOverlay("susMask", "Crystal Mask ran out!", "yellow", 3000, 1);
    }
  }
}

// Checks if one of the buffs matches the Crystal Mask icon
function hasCrystalMask(buffs) {
  return buffs.some(function (buff) {
    return buff.countMatch(crystalMaskImage, false).passed >= 70;
  });
}

// Calculates an offset to recalibrate the timer after mid
function calculateMidOffset() {
  // There is nothing to sync outside of an encounter
  if (isPaused) {
    return;
  }

  let totalTime = 147 + midOffset;
  let time = Math.max(0, Date.now() - startDate) / 1000;
  let adjTime = (time - attackOffset - recalOffset) % totalTime;

  if (adjTime < 0) {
    adjTime = adjTime + totalTime;
  }

  // Ignore a sync that is far off, unless the app was opened mid-fight and the rotation is not known yet
  if (adjTime >= 148 || (joinedLate && adjTime > totalTime / 2)) {
    recalOffset = recalOffset + adjTime - totalTime;
    joinedLate = false;
  }
  else if (adjTime <= 25 || joinedLate) {
    recalOffset = recalOffset + adjTime;
    joinedLate = false;
  }

  console.log("Mid down, calculated offset: " + recalOffset);

  recalButtonVisible = false;
  elid("recalButton").classList.add("d-none");
}

// Corrects the rotation when the energy fungi appear, time is the moment that this happened
function syncWithEnergyFungi(time) {
  // Only the first message is sent at the moment that they appear
  if (isPaused || time - lastEnergyFungi < 60000) {
    return;
  }

  lastEnergyFungi = time;

  // Croesus doesn't attack while the core is open, so the message about that was missed
  if (isAttackable) {
    endAttack();
  }

  const totalTime = 147 + midOffset;
  const clock = (time - startDate) / 1000;

  // Difference with the rotation, at most half a rotation in both directions
  let difference = (clock - attackOffset - recalOffset - energyFungiTime) % totalTime;

  if (difference > totalTime / 2) {
    difference = difference - totalTime;
  }
  else if (difference < -totalTime / 2) {
    difference = difference + totalTime;
  }

  recalOffset = recalOffset + difference;
  joinedLate = false;

  // Also count the ones that were missed, for example before the app was opened
  const count = Math.max(energyFungiCount + 1, Math.round((clock - attackOffset - energyFungiTime) / totalTime) + 1);

  while (energyFungiCount < count) {
    energyFungiCount = energyFungiCount + 1;
    handlePlanEvent("fungi " + energyFungiCount);
  }

  console.log("Energy fungi appeared at " + clock.toFixed(1) + "s, rotation corrected by " + difference.toFixed(1) + "s");

  // Show it now if the countdown was not at this attack yet
  if (Math.abs(difference) > 4 && Date.now() - time < 5000) {
    updateAttacksUI(energyFungiTime, 0, 0);
  }
}

// Calculate & adjust internal time and update the UI
function calculateTimeAndUpdateUI() {
  if (!isPaused) {
    let upcomingAttack = 0;
    let incomingAttack = 0;
    let attackTime = 0;
    let count = 0;
    let time = Date.now() - startDate;
    let adjTime = new Date(time < 0 ? 0 : time).getTime();
    
    // Update clock
    let timeString = new Date(adjTime).toISOString().substr(14, 5);
    message(timeString, "timerBox");

    // Apply all offsets for attack calculations etc.
    adjTime = (adjTime / 1000) - attackOffset - recalOffset;
    
    // Check if fight is at least at or past first mid
    if (adjTime >= 143 + midOffset) {
      adjTime = adjTime % (147 + midOffset);
    }
    // A sync can move the start of the rotation to a later time than now
    else if (adjTime < 0) {
      adjTime = adjTime + 147 + midOffset;
    }
    
    if (!isAttackable) {
      for (var key in attacks) {
        // Check if this is an incoming attack
        if ((parseInt(key) - 4) < adjTime && adjTime < (parseInt(key) + 9)) {
          // Check if this is the last attack (Mid energy fungi)
          if (count == (Object.keys(attacks).length - 1)) {
            if (adjTime < (parseInt(key) + 7)) {
              incomingAttack = key;
              upcomingAttack = 0;
              attackTime = parseInt(key);
            } 
            else if (!recalButtonVisible && ((parseInt(key) + 7) <= adjTime && adjTime < (parseInt(key) + 9))) {
              recalButtonVisible = true;
              elid("recalButton").classList.remove("d-none");
              message("");
            }
          }
          // This is different attack
          else if (adjTime < (parseInt(key) + 3)) {
            incomingAttack = key;
            upcomingAttack = parseInt(count) + 1;
            attackTime = parseInt(key);
            
            if (recalButtonVisible) {
              recalButtonVisible = false;
              elid("recalButton").classList.add("d-none");
            }

            break;
          }
        }

        count = count + 1;
      }

      isAttackIncoming = incomingAttack != 0;

      // Rounding can give -0, which is not the same as 0 when used as text
      let timeLeft = Math.round(attackTime - adjTime) || 0;

      // Only update UI if the timeleft is >= 0 and timeLeft has changed
      if (timeLeft != oldTimeLeft && timeLeft >= 0) {
        oldTimeLeft = Math.abs(timeLeft);

        updateAttacksUI(incomingAttack, upcomingAttack, timeLeft);
      }
      else if (incomingAttack == 0) {
        if (currentTooltip != "") {
          updateTooltip();
        }

        // Makes sure the "Encounter Started" message and warnings are not removed for a few seconds
        if (Date.now() > keepMessageUntil || recalButtonVisible) {
          // Ask for a manual sync until it's done, the sync button covers this text when it's visible
          message(joinedLate && !recalButtonVisible ? "Joined mid-fight. Press\nalt+1 when fungus dies" : "");
        }
      }
    }
  }
}

// Updates the incoming & upcoming attacks on the interface
function updateAttacksUI(incomingAttack, upcomingAttack, timeLeft) {
  // Check whether there is an incoming attack, and update UI & tooltip accordingly
  if (incomingAttack != 0) {
    const name = attacks[incomingAttack][0];
    const color = styleSetting == 0 ? attackColors[name] : countdownColors[styleSetting][timeLeft];

    showAttack(name, color, timeLeft);

    if (timeLeft > 0) {
      if (countdownSoundSetting != 0 && timeLeft < 4 && countdownSoundSetting != 69) {
        countdownSound.play();
      }
    }
    else if (countdownSoundSetting != 0) {
      countdownFinishSound.play();
    }

    if (overlaySetting != 0 && overlaySetting != 2) {
      showOverlay("susAttack", attacks[incomingAttack][0] + (timeLeft > 0 ? " in " + timeLeft + ": " : ": ") + attacks[incomingAttack][1], color, timeLeft > 0 ? 1500 : 2000);
    }

    // Update tooltip & upcoming attack UI if no tooltip is currently displayed
    if (currentTooltip == "") {
      switch(tooltipSetting) {
        case 1:
          updateTooltip(attacks[incomingAttack][0]);
          break;
        case 2:
          updateTooltip(attacks[incomingAttack][1]);
          break;
        case 3:
          updateTooltip(attacks[incomingAttack][0] + ", " + attacks[incomingAttack][1]);
          break;
        case 0:
          break;
        default:
          console.log("Error: Invalid tooltip setting!");
          break;
      }

      let keys = Object.keys(attacks);
      message("Next attack: " + attacks[keys[upcomingAttack]][0], "upcomingBox");
    }
  }
}

// Alt1 can keep an old copy of the app for a long time, and players leave it open for days.
// So the app looks at the start and every hour whether scripts/version.js online has a newer version
let newVersion = "";

function isNewer(version, than) {
  const numbers = version.split(".").map(Number), old = than.split(".").map(Number);
  const i = numbers.findIndex((number, i) => number != old[i]);

  return i >= 0 && numbers[i] > old[i];
}

async function checkVersion() {
  try {
    const text = await (await fetch("scripts/version.js", { cache: "reload" })).text();
    const [, version] = text.match(/appVersion = "(\d+\.\d+\.\d+)"/) || [];

    if (version && isNewer(version, window.appVersion)) {
      newVersion = version;
      showNewVersion();
    }
  }
  catch (e) {
    console.log("Error: Can't check for a new version, " + e.message);
  }
}

// The Update button is not there during a fight: the page loads again, so the countdown would be gone
function showNewVersion() {
  const button = elid("updateButton");

  button.title = "Version " + newVersion + " is out, click to get it";
  button.classList.toggle("d-none", !newVersion || !isPaused);
}

// Gets every file again before the page reloads, else the browser can still use the old ones
async function getNewVersion() {
  const button = elid("updateButton");
  const files = [location.href, "info.html", "settings.html", "scripts/settings.js",
    ...Array.from(document.querySelectorAll("script[src], link[href]"), tag => tag.src || tag.href),
    ...performance.getEntriesByType("resource").map(entry => entry.name)]
    .map(file => new URL(file, location.href)).filter(url => url.origin == location.origin).map(url => url.href);

  button.disabled = true;

  try {
    const answers = await Promise.all([...new Set(files)].map(file => fetch(file, { cache: "reload" })));

    if (answers.some(answer => !answer.ok)) {
      throw new Error("a file is missing");
    }

    location.reload();
  }
  catch (e) {
    console.log("Error: Can't get the new version, " + e.message);
    button.textContent = "Retry";
    button.title = "That didn't work, try again later";
    button.disabled = false;
  }
}

// Start of boss encounter
function startEncounter(offset = 0) {
  isPaused = false;
  showNewVersion();
  encounterStart = Date.now();
  startDate = encounterStart + offset;
  bossTimerStart = null;
  bossTimerReadings = 0;
  joinedLate = false;
  isAttackIncoming = false;
  lastEnergyFungi = 0;
  energyFungiCount = 0;
  recalOffset = 0;
  resetCarcasses();
  resetPlan();
  keepMessageUntil = startDate + 3000;
  oldLineTime = new Date();
  oldLineTime.setMilliseconds(0);
  
  message("Encounter started");
  message("Next attack: Red bomb","upcomingBox");
}

// End of boss encounter
function stopEncounter() {
  isPaused = true;
  showNewVersion();
  isAttackable = false;
  chatEndDetected = false;
  recalButtonVisible = false;
  currentTooltip = "";
  lastUpcomingMessage = "";
  attackEndCount = 0;
  attackOffset = 0;
  recalOffset = 0;
  intervalCount = 0;

  updateTooltip();
  clearOverlay("susAttack");
  clearOverlay("susCarcass");
  clearOverlay("susRot");
  clearOverlay("susPlan");
  resetCarcasses();
  resetStatues();
  resetPlan();

  elid("recalButton").classList.add("d-none");
  message("Encounter ended\nAwaiting boss start...");
  message("","upcomingBox");
}

// Start of core (mid) attack
function startAttack() {
  isAttackable = true;
  lastUpcomingMessage = document.getElementById('upcomingBox').textContent;

  // Make sure to make mid down button invisible
  elid("recalButton").classList.add("d-none");
  
  // Change messages in incoming/upcoming attacks boxes
  message("","upcomingBox");
  message("Croesus is vulnerable,\nattack the core!");
  clearOverlay("susAttack");
  
  attackStartDate = Date.now();
}

// End of core (mid) attack
function endAttack() {
  isAttackable = false;

  updateTooltip();
  
  message(lastUpcomingMessage,"upcomingBox");
  message("");
  
  attackOffset = attackOffset + (Date.now() - attackStartDate) / 1000;
  console.log("Attack ended, time offset: " + attackOffset);
}

// Gets called when user presses the alt + 1 keybind.
function alt1onrightclick(obj) {
  calculateMidOffset();
}

// Update the selected chatbox with new value from localstorage
function updateChatSetting() { 
  // Without a chatbox there is nothing to update yet, the setting is used once it's found
  if (chatReader.pos && localStorage.susChat && parseInt(localStorage.susChat) < chatReader.pos.boxes.length) {
    chatReader.pos.mainbox = chatReader.pos.boxes[localStorage.susChat];

    showSelectedChat(chatReader.pos);

    if (isPaused) {
      chatReader.prepare();
    }

    console.log("Selected chatbox changed to: " + localStorage.susChat);
  } 
}

// Update the tooltip setting with new value from localstorage
function updateTooltipSetting() {
  if (localStorage.susTT) {
    tooltipSetting = parseInt(localStorage.susTT);

    updateTooltip();

    console.log("Tooltip setting changed to: " + tooltipSetting);
  }
}

// Update the on-screen warning setting with new value from localstorage
function updateOverlaySetting() {
  if (localStorage.susOverlay) {
    overlaySetting = parseInt(localStorage.susOverlay);

    clearOverlay("susAttack");
    clearOverlay("susMask");
    clearOverlay("susCarcass");
    clearOverlay("susRot");
    clearOverlay("susPlan");

    console.log("On-screen warning setting changed to: " + overlaySetting);
  }
}

// Update the style setting with new value from localstorage
function updateStyleSetting() {
  if (localStorage.susStyle) {
    styleSetting = parseInt(localStorage.susStyle);

    console.log("Style setting changed to: " + styleSetting);
  }
}

// Update the countdown sound setting with new value from localstorage
function updateCountdownSoundSetting(playSound=false) {
  if (localStorage.susCountdownSound) {
    countdownSoundSetting = parseInt(localStorage.susCountdownSound);

    if (countdownSoundSetting != 0) {
      countdownSound = new Audio(countdownSounds[countdownSoundSetting][0][0]);
      countdownSound.volume = countdownSounds[countdownSoundSetting][0][1];
      countdownFinishSound = new Audio(countdownSounds[countdownSoundSetting][1][0]);
      countdownFinishSound.volume = countdownSounds[countdownSoundSetting][1][1];
    }

    if (playSound) {
      if (countdownSoundSetting != 0) {
        countdownFinishSound.play();
      }

      console.log("Countdown sound setting changed to: " + countdownSoundSetting);
    }
  }
}

// Update the UI mode settings with new value(s) from localstorage, and update UI
function updateUISize(showModal=false) {
  if (localStorage.susCompactMode) {
    compactModeSetting = parseInt(localStorage.susCompactMode);
  }

  if (localStorage.susExtendedMode) {
    extendedModeSetting = parseInt(localStorage.susExtendedMode);
  }

  const isCompact = compactModeSetting === 0, hasStatues = extendedModeSetting === 0;

  updateLayout(isCompact, hasStatues);

  A1lib.identifyApp("appconfig" + (hasStatues ? "_statues" : "") + (isCompact ? "_compact" : "") + ".json");

  scaleUI();

  if (showModal) {
    elid("resizeMessage").classList.remove("d-none");

    console.log("UI mode settings changed to: " + compactModeSetting + " (compact mode), and " + extendedModeSetting + " (statue indicator)");
  }
}

// Scales the UI with the window. The sizes are equal to the default sizes in the appconfig files, plus the height of the plan
function scaleUI() {
  const width = 283;
  const planHeight = groupSetting == 0 ? 0 : 43;
  const height = planHeight + (extendedModeSetting === 0 ? (compactModeSetting === 0 ? 310 : 369) : (compactModeSetting === 0 ? 110 : 149));
  const scale = Math.max(1, Math.min(3, window.innerWidth / width, window.innerHeight / height));

  document.body.style.zoom = scale;
}

// Update the crystal mask setting with new value from localstorage
function updateCrystalMaskSetting() {
  if (localStorage.susCMask) {
    crystalMaskSetting = parseInt(localStorage.susCMask);

    if (crystalMaskSetting == 0) {
      clearInterval(buffReadInterval);
      hideCrystalMaskIndicator();
      buffReadInterval = null;
      crystalMaskActive = false;
    }
    else if (buffReadInterval === null) {
      buffReadInterval = setInterval(function () {
        readBuffBar();
      }, 600);
    }

    console.log("Crystal Mask setting changed to: " + crystalMaskSetting);
  }
}

// Update the crystal mask border setting with new value from localstorage
function updateCrystalMaskBorder() {
  if (localStorage.susCMaskBorder) {
    crystalMaskBorderSetting = parseInt(localStorage.susCMaskBorder);
    
    hideCrystalMaskIndicator();

    if (crystalMaskActive) {
      crystalMaskActive = false;
    }
    
    console.log("Crystal Mask border setting changed to: " + crystalMaskBorderSetting);
  }
}

// Update the crystal mask sound setting with new value from localstorage
function updateAlertSound(playSound=false) {
  if (localStorage.susCMaskSound) {
    crystalMaskSoundSetting = parseInt(localStorage.susCMaskSound);

    if (crystalMaskSoundSetting != 0) {
      alertSound = new Audio(alertSounds[crystalMaskSoundSetting][0]);
      alertSound.volume = alertSounds[crystalMaskSoundSetting][1];  
    }

    if (playSound) {
      if (crystalMaskSoundSetting != 0) {
        alertSound.play();
      }

      console.log("Crystal Mask sound setting changed to: " + crystalMaskSoundSetting);
    }
  }
}

// Update the start delay with new value from localstorage
function updateStartOffset() {
  if (localStorage.susStartDelay) {
    startOffset = parseInt(localStorage.susStartDelay);

    console.log("Start delay changed to: " + startOffset);
  }
}

// Update the start delay with new value from localstorage
function updateEndCountRequired() {
  if (localStorage.susEndCount) {
    endCountRequired = parseInt(localStorage.susEndCount);

    console.log("End count changed to: " + endCountRequired);
  }
}

// Update the mid delay with new value from localstorage
function updateMidOffset() {
  if (localStorage.susMidDelay) {
    midOffset = parseInt(localStorage.susMidDelay);

    console.log("Mid delay changed to: " + midOffset);
  }
}

// Update the group size, start corner and role with new values from localstorage, and restart the plan
function updateGroupSetting(showModal=false) {
  const oldGroup = groupSetting;

  groupSetting = parseInt(localStorage.susGroup) || 0;
  startCornerSetting = parseInt(localStorage.susStartCorner) || 0;
  roleSetting = parseInt(localStorage.susRole) || 0;

  // The wiki advises a duo to keep gathering until less than 50% of the energy fungi is left
  attacks[energyFungiTime][1] = groupSetting == 2 ? "Click feet, mid below 50%" : "Click feet, then mid";

  resetPlan();
  scaleUI();

  // The plan needs a larger window
  if (showModal && (oldGroup == 0) != (groupSetting == 0)) {
    elid("resizeMessage").classList.remove("d-none");
  }

  console.log("Group settings changed to: " + groupSetting + " (size), " + startCornerSetting + " (start corner), and " + roleSetting + " (role)");
}

$('document').ready(function() {
  $("#debugButton").click(function () {
    if (debugStart == false) {
      debugStart = true;
      startEncounter();
    }
    else {
      debugStart = false;
      stopEncounter();
    }
  });

  $("#updateButton").click(getNewVersion);
  checkVersion();
  setInterval(checkVersion, 60 * 60 * 1000);

  $("#resizeCloseButton").click(function () {
    elid("resizeMessage").classList.add("d-none");
  });

  $("#recalButton").click(function () {
    calculateMidOffset();
  });

  $("#plusButton").click(function () {
    nudgeTimer(-1000);
  });

  $("#minusButton").click(function () {
    nudgeTimer(1000);
  });

  $("#planPreviousButton").click(function () {
    setPlanStep(planStep - 1);
  });

  $("#planNextButton").click(function () {
    setPlanStep(skipCompletedSteps(planStep + 1));
  });

  // Check for saved start delay & set it
  if (localStorage.susStartDelay) {
    startOffset = parseInt(localStorage.susStartDelay);
  }

  // Check for saved end count & set it
  if (localStorage.susEndCount) {
    endCountRequired = parseInt(localStorage.susEndCount);

    // Check if set value isn't below 6 (for legacy users)
    if (endCountRequired < 6) {
      endCountRequired = 6;
      localStorage.setItem("susEndCount", 6);
    }
  }
  
  // Check for saved delay & set it
  if (localStorage.susMidDelay) {
    midOffset = parseInt(localStorage.susMidDelay);
  }
    
  // Check for saved tooltipSetting & set it
  if (localStorage.susTT) {
    tooltipSetting = parseInt(localStorage.susTT);
  }

  // Check for saved overlaySetting & set it
  if (localStorage.susOverlay) {
    overlaySetting = parseInt(localStorage.susOverlay);
  }

  // Check for saved styleSetting & set it
  if (localStorage.susStyle) {
    styleSetting = parseInt(localStorage.susStyle);
  }

  // Check for saved countdownSoundSetting & update
  if (localStorage.susCountdownSound) {
    updateCountdownSoundSetting();
  }

  // Check for saved styleSetting & call UI update
  if (localStorage.susCompactMode || localStorage.susExtendedMode) {
    updateUISize();
  }

  // Check for saved group size & update
  if (localStorage.susGroup) {
    updateGroupSetting();
  }

  scaleUI();
  window.addEventListener("resize", scaleUI);

  // Check for legacy tooltip setting, set it with new setting & remove legacy
  if (localStorage.susTooltip) {
    let legacyTtSetting = JSON.parse(localStorage.susTooltip);

    if (!legacyTtSetting) {
      tooltipSetting = 0;
      localStorage.setItem("susTT", tooltipSetting);
    }

    localStorage.removeItem("susTooltip");
  }

  // Check for saved crystalmask detection & set it
  if (localStorage.susCMask) {
    crystalMaskSetting = parseInt(localStorage.susCMask);

    // Check for legacy cmask setting, set it with new setting
    if (crystalMaskSetting == 2) {
      crystalMaskSetting = 1;
      crystalMaskSoundSetting = 1;

      localStorage.setItem("susCMask", 1);
      localStorage.setItem("susCMaskSound", 1);
    }
  }

  // Check for saved crystalmask border setting & update
  if (localStorage.susCMaskBorder) {
    crystalMaskBorderSetting = parseInt(localStorage.susCMaskBorder);
  }

  // Check for saved crystalmask sound setting & update
  if (localStorage.susCMaskSound) {
    updateAlertSound();
  }

  // Show debug button if susDebug flag exists in localstorage
  if (localStorage.susDebug || testMode) {
    elid("debugButton").classList.remove("d-none");
    debugMode = true;
  }

  if (testMode) {
    message("Test mode: press ~\nor paste screenshot");

    A1lib.PasteInput.listen(readScreenshot, function (text) {
      message("Can't read image\nCheck console for info");
      console.log("Error: " + text);
    });
  }
});
