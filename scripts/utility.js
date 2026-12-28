// Shows a temporary rectangle around the selected chatbox
function showSelectedChat(chat) {
  try {
    alt1.overLayRect(
      A1lib.mixColor(255, 255, 255),
      chat.mainbox.rect.x,
      chat.mainbox.rect.y,
      chat.mainbox.rect.width,
      chat.mainbox.rect.height,
      2000,
      3
    );
  } catch { }
}

// Updates the text inside element
function message(str,elementId="incomingBox",color="white") {
  if (elid(elementId).innerHTML != str) {
    elid(elementId).innerHTML = str;
    elid(elementId).style.color = color;
  }
}

// Updates the text in the tooltip
function updateTooltip(str = "") {
  currentTooltip = str;

  // There is no tooltip outside Alt1
  if (!window.alt1) {
    return;
  }

  if (currentTooltip != "") {
    if (!alt1.setTooltip(" " + currentTooltip)) {
      console.log("Error: No tooltip permission");
    }
  }
  else {
    alt1.clearTooltip();
  }
}

// Shows a text on top of the game. A new text replaces the previous one of the same group
function showOverlay(group, str, color, time, line = 0) {
  const colors = {
    white: [255, 255, 255],
    yellow: [255, 255, 0],
    orange: [255, 165, 0],
    red: [255, 0, 0],
    limegreen: [50, 205, 50]
  };

  const [r, g, b] = colors[color] || colors.white;
  const x = window.alt1 ? Math.round(alt1.rsWidth / 2) : 0;
  const y = window.alt1 ? Math.round(alt1.rsHeight * 0.3) + line * 45 : 0;

  try {
    alt1.overLaySetGroup(group);

    // Freezing prevents flickering between clearing and drawing
    alt1.overLayFreezeGroup(group);
    alt1.overLayClearGroup(group);
    alt1.overLayTextEx(str, A1lib.mixColor(r, g, b), 28, x, y, time, "", true, true);
    alt1.overLayContinueGroup(group);
    alt1.overLaySetGroup("");
  } catch { }
}

// Removes the text of a group from the game
function clearOverlay(group) {
  try {
    alt1.overLayClearGroup(group);
  } catch { }
}

// Increases timer by time
function nudgeTimer(time) {
  startDate = new Date(startDate).getTime() + time;
  
  calculateTimeAndUpdateUI();
}

function getChatReader() {
  return chatReader;
}

function showUpcomingbox() {
  elid("upcomingBox").classList.remove("d-none");
  elid("upcomingBox").classList.add("d-block");
  elid("recalButton").classList.remove("compactMode");
}

function hideUpcomingbox() {
  elid("upcomingBox").classList.add("d-none");
  elid("upcomingBox").classList.remove("d-block");
  elid("recalButton").classList.add("compactMode");
}

function showStatueIndicator() {
  elid("statuesBox").classList.remove("d-none");
  elid("statuesBox").classList.add("d-block");

}

// Shows the state of a statue: complete, built or nothing
function setStatue(name, state = "") {
  $("#" + name + "Statue").attr("src", "assets/statues/" + name + " - " + statues[name] + (state ? " - " + state : "") + ".png");
}

function resetStatues() {
  for (const name in statues) {
    setStatue(name);
  }
}

// Shows the state of a carcass next to its statue: cleared, poison, check or nothing
function setCarcass(name, state = "") {
  const label = elid(carcasses[name][1] + "Carcass");
  const texts = { cleared: name + " clear", poison: "poison " + name + "!", check: "check " + name };

  clearTimeout(carcassTimers[name]);

  label.innerText = texts[state] || "";
  label.className = "carcass " + state;
}

function resetCarcasses() {
  for (const name in carcasses) {
    setCarcass(name);
  }
}

function hideStatueIndicator() {
  elid("statuesBox").classList.add("d-none");
  elid("statuesBox").classList.remove("d-block");
}

function compactStatueIndicator() {
  elid("hrStatueDivider").classList.add("compactMode");
  elid("vrStatueDivider").classList.add("compactMode");
  elid("VendiStatue").classList.add("compactMode");
  elid("OphalmiStatue").classList.add("compactMode");
  elid("SanaStatue").classList.add("compactMode");
  elid("TaggaStatue").classList.add("compactMode");
}

function uncompactStatueIndicator() {
  elid("hrStatueDivider").classList.remove("compactMode");
  elid("vrStatueDivider").classList.remove("compactMode");
  elid("VendiStatue").classList.remove("compactMode");
  elid("OphalmiStatue").classList.remove("compactMode");
  elid("SanaStatue").classList.remove("compactMode");
  elid("TaggaStatue").classList.remove("compactMode");
}

function hideCrystalMaskIndicator() {
  elid("body").classList.remove("green-border");
  elid("body").classList.remove("red-border");
  elid("body").classList.remove("blue-border");
  elid("body").classList.remove("yellow-border");
  elid("body").classList.remove("white-border");
  elid("cMaskImage").classList.add("d-none");
}
