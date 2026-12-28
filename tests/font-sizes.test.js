// The three font sizes: telling them apart, changing the size during a fight and the time it takes to find the lines
const { check } = require("./lib/check");
const { chatIncludes, draw, fonts, game, lastLines, ready, startReader, texts } = require("./lib/chat");

const purple = [130, 70, 184];
const messages = [
  "Some player: hello there everybody, ready?",
  "Croesus is vulnerable. Attack its core!",
  "Croesus weakens, and the leviathan rests - for a time.",
  "Quickly - remove the fungus at Croesus' base!",
  "The mole's rest will soon end - be ready.",
  "Awaken the flint-hearted miner!",
  "Now - rekindle Ophalmi's spirit.",
  "Croesus feeds again - stand ready."
];

(async () => {
  await ready();

  for (const [name, font] of Object.entries(fonts)) {
    for (const [look, options] of [["normal", {}], ["see-through", { noise: 40, background: [60, 55, 50], tight: name == "fromFile" ? 0 : 5 }]]) {
      game.screen = draw(messages.map((text, i) => ({ time: "12:00:1" + i, text, color: i ? purple : undefined })),
        { font, width: 640, ...options });

      const reader = startReader();
      const lines = texts(reader.read(game.screen, true));

      check(`${name}, ${look}`, reader.pos.mainbox.window.position.font.lineHeight == font.lineHeight && lines.length == 8 &&
        messages.every((text, i) => chatIncludes(lines[i], text) && lines[i].startsWith(`[12:00:1${i}]`)), lines);
    }
  }

  // The same height of the window, or resized as well
  const { small, middle, big } = fonts;

  for (const [name, from, to, linesFrom, linesTo] of [
    ["small to middle", small, middle, 16, 13], ["middle to small", middle, small, 13, 16], ["big to middle", big, middle, 16, 17],
    ["middle to big", middle, big, 17, 16], ["small to big", small, big, 17, 13], ["big to small", big, small, 13, 17],
    ["small to middle, resized", small, middle, 8, 8], ["small to big, resized", small, big, 8, 8]
  ]) {
    const first = messages.slice(0, 3);

    game.screen = draw(lastLines(first.map(text => ({ text, time: "12:00:10" })), linesFrom), { font: from, width: 640 });

    const reader = startReader();
    let reads = 0, found = false;

    game.screen = draw(lastLines([...first, "Go - restore Sana's statue!"].map((text, i) => ({ text, time: "12:00:2" + i })), linesTo),
      { font: to, width: 640 });

    while (!found && ++reads <= 40) {
      found = reader.read().some(line => chatIncludes(line.text, "Go - restore"));

      // The position is checked at every 10th read here, and a moved window has to be seen twice
      reader.nextCheck = reads % 10 ? Infinity : 0;
      reader.checkPosition();

      if (reader.movedTo) {
        reader.nextCheck = 0;
        reader.checkPosition();
      }
    }

    check("changed during the fight: " + name, found, reads);
  }

  // Finding the lines again when only one position is tried per read, like on a slow computer
  const now = Date.now;

  for (const [name, font] of Object.entries({ small, middle, big })) {
    game.screen = draw(messages.slice(0, 4).map(text => ({ text })), { font, width: 640 });

    const reader = startReader();
    const window = reader.pos.mainbox.window;
    const good = window.position.offset;
    let worst = 0;

    for (let offset = 0; offset < font.lineHeight; offset++) {
      if (offset == good) {
        continue;
      }

      Object.assign(window, { position: { font: window.position.font, offset }, isLost: false, searched: 0, candidates: [] });

      let reads = 0, time = now();

      Date.now = () => time += 50;

      do {
        reader.read();
      } while (window.position.offset != good && ++reads < 80);

      Date.now = now;
      worst = Math.max(worst, reads);
    }

    check(`slow computer, ${name}: most reads to find the lines`, worst <= 25, worst);
  }
})();
