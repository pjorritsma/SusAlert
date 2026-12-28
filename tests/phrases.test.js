// Every phrase that the app looks for is recognised, in all fonts, colours and backgrounds
const { check } = require("./lib/check");
const { chatIncludes, draw, findChat, fonts, game, lastLines, ready, source, texts } = require("./lib/chat");

const phrases = [...source("scripts/script.js").matchAll(/(?:text\.includes\(|chatIncludes\([^"]*)"([^"]+)"\)/g)]
  .map(match => match[1]).filter(phrase => phrase.length > 8);

const colors = { white: [255, 255, 255], purple: [130, 70, 184], green: [45, 184, 20] };
const looks = { normal: {}, tight: { tight: 4 }, "see-through": { noise: 40, background: [60, 55, 50], tight: 5 } };

(async () => {
  await ready();
  check("phrases found in script.js", phrases.length > 20, phrases.length);

  for (const [fontName, font] of Object.entries(fonts).filter(([name]) => name != "fromFile")) {
    for (const [look, options] of Object.entries(looks)) {
      const wrong = [];
      let reader = null;

      for (const color of Object.values(colors)) {
        for (let start = 0; start < phrases.length; start += 6) {
          const part = phrases.slice(start, start + 6);

          game.screen = draw(lastLines([
            { time: "12:00:01", text: "Some player: hello there", color: [127, 169, 255] },
            ...part.map((text, i) => ({ time: "12:00:1" + i, text, color })),
            { time: "12:00:20", text: "Welcome to the fight." }
          ], 8), { font, width: 620, ...options });

          // Finding the lines is slow, and they are at the same place in every window
          reader = reader || findChat();

          const lines = texts(reader.read(game.screen, true));

          part.forEach((phrase, i) => {
            const line = lines.find(text => text.startsWith(`[12:00:1${i}]`)) || "";
            const others = phrases.filter(other => !phrase.includes(other) && chatIncludes(line, other));

            if (!chatIncludes(line, phrase) || others.length || lines.length != part.length + 2) {
              wrong.push([phrase, line, others]);
            }
          });
        }
      }

      check(`${fontName} font, ${look}`, !wrong.length, wrong.slice(0, 3));
    }
  }

  check("a few misread letters are allowed",
    chatIncludes("[12:00:03] Croesus is vuInerabie. Attock its core", "is vulnerable. Attack its core"));
  check("short phrases have to be exact",
    !chatIncludes("You need more materials to restore Vendi's statue", "Go - restore") &&
    chatIncludes("[12:00:03] Go - restore Vendi", "Go - restore"));

  const chatter = ["I am going to attack the core", "statue", "is it time to go to the core", "awake at the bank", "go to the store"];
  const falseHits = chatter.filter(text => phrases.some(phrase => chatIncludes(text, phrase)));

  check("messages of players are not mistaken for the boss", !falseHits.length, falseHits);
})();
