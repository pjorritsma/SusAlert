// Finding the chat windows: several at the same time, without the button bar and with the older chat font
const { check } = require("./lib/check");
const { alt1File, oldChatImages } = require("./lib/download");
const { chatIncludes, decode, draw, findChat, fonts, game, GameChatReader, lastLines, ready, screen, texts, toImage } =
  require("./lib/chat");
const { drawWindow, gameWorld, loadWindowParts, looseBubble } = require("./lib/windows");

const vulnerable = "Croesus is vulnerable. Attack its core!";
const messages = ["Bob: hello all", vulnerable, "Ann: ready now"];

// The text of every window that is found
function readAll(reader) {
  return (reader.pos ? reader.pos.boxes : []).map(box => {
    reader.pos.mainbox = box;
    return texts(reader.read(game.screen, true)).join("|");
  });
}

const rects = reader => reader.pos && reader.pos.boxes.map(box => box.rect);

function testSeveralWindows() {
  const window = (text, width, count = 8) => draw(lastLines([text, text + " again"], count), { width, left: 10, top: 20 });
  const left = window("left window text", 420), right = window("right window text", 420), small = window("small window", 200, 4);
  const big = window("big window text", 420), tall = window("tall window text", 420, 14);

  for (const [name, images] of Object.entries({
    "same height": [[left, 0, 300], [right, 460, 300]],
    "left one lower": [[left, 0, 330], [right, 460, 300]],
    "left one taller": [[tall, 0, 222], [right, 460, 300]],
    "right one taller": [[left, 0, 300], [tall, 460, 222]],
    "small one on top": [[small, 0, 20], [big, 0, 300]],
    "big one on top": [[big, 0, 20], [small, 0, 340]]
  })) {
    game.screen = screen(1000, 620, images);

    const found = readAll(findChat());

    check("two windows, " + name, found.length == 2 && found.every(text => text.match(/window/g)?.length == 2), found);
  }
}

function testHiddenBar() {
  for (const [name, font] of Object.entries(fonts).filter(([name]) => name != "fromFile")) {
    for (const [look, options] of [["dark", {}], ["see-through", { noise: 30, background: [60, 55, 50] }]]) {
      const find = function (bar) {
        game.screen = gameWorld(900, 700, [[drawWindow(messages, { font, bar, ...options }), 100, 300]]);
        const reader = findChat();
        return { rects: JSON.stringify(rects(reader)), texts: readAll(reader) };
      };
      const visible = find(true), hidden = find(false);

      check(`hidden bar, ${name} ${look}: same area and text`, visible.rects == hidden.rects && visible.texts.length == 1 &&
        messages.every(text => chatIncludes(hidden.texts[0], text)), [visible.rects, hidden]);
    }
  }

  const first = (bar, options) => drawWindow(["first window text", "first window again"], { bar, ...options });
  const second = (bar, options) => drawWindow(["second window text", "second window again"], { bar, ...options });

  for (const [name, images] of Object.entries({
    "next to each other, both": [[first(false), 0, 300], [second(false), 450, 300]],
    "next to each other, left": [[first(false), 0, 300], [second(true), 450, 300]],
    "next to each other, right": [[first(true), 0, 300], [second(false), 450, 300]],
    "stacked, both": [[first(false), 0, 50], [second(false), 0, 350]],
    "stacked, lower": [[first(true), 0, 50], [second(false), 0, 350]],
    "stacked, upper": [[first(false), 0, 50], [second(true), 0, 350]],
    "stacked, small upper": [[first(false, { width: 200, count: 4 }), 0, 50], [second(true), 0, 350]],
    "different heights": [[first(false, { count: 14 }), 0, 222], [second(true), 450, 300]]
  })) {
    game.screen = gameWorld(950, 650, images);

    const found = readAll(findChat()).sort();

    check("hidden bar, " + name, found.join(" / ") ==
      "first window text|first window again / second window text|second window again", found);
  }

  game.screen = gameWorld(900, 700, [[drawWindow(messages, { bar: false }), -12, 250]]);

  const atEdge = readAll(findChat());

  check("hidden bar, against the edge of the screen", atEdge.length == 1 && chatIncludes(atEdge[0], vulnerable), atEdge);
}

function testBubbles() {
  for (const bar of [true, false]) {
    game.screen = gameWorld(900, 700,
      [[drawWindow(["Bob: quick message here", "Ann: something else to say"], { bar, quickchat: true }), 100, 300]]);

    const found = readAll(findChat());

    check(`quickchat bubble in a message, ${bar ? "with" : "without"} bar`,
      found.length == 1 && found[0].includes("something else"), found);
  }

  game.screen = gameWorld(900, 700);
  check("no chat", !findChat().pos);

  game.screen = gameWorld(900, 700, [[5, 5], [300, 59], [300, 60], [889, 689], [0, 400]].map(([x, y]) => [looseBubble(), x, y]));
  check("loose bubbles are no chat", !findChat().pos);
}

// These have to be read like the standard reader does
async function testOldFont() {
  let changed = 0;

  for (const file of oldChatImages) {
    const name = file.split("/").pop(), image = toImage(await decode(await alt1File(file)));
    const colors = () => new Chatbox.default().readargs.colors.slice();
    const standard = new Chatbox.default(), reader = new GameChatReader({ colors: colors() });
    const wanted = standard.find(image) ? texts(standard.read(image) || []) : null;
    const lines = reader.find(image) ? texts(reader.read(image)) : null;

    check("old font, same as the standard reader: " + name, JSON.stringify(lines) == JSON.stringify(wanted), lines && lines.length);

    // The game changes to the current font during the fight, with the chat at another place
    game.screen = image;

    const switched = new GameChatReader({ colors: colors() });

    if (changed == 2 || !switched.find() || !switched.pos) {
      continue;
    }

    const readStandard = switched.standard.read.bind(switched.standard);

    switched.standard.read = img => readStandard(img || game.screen);
    switched.read();

    if (!switched.pos.mainbox.isOldFont) {
      continue;
    }

    const chat = lastLines(["hello there everybody", "this is some normal text", "last line of the chat"], 12);
    const show = lines => game.screen = screen(image.width + 900, Math.max(image.height, 520),
      [[draw(lines, { width: 560 }), image.width + 20, 30]]);
    const news = [];

    changed++;
    show(chat);

    for (let i = 0; i < 25; i++) {
      switched.read();
    }

    show([...chat.slice(1), { text: vulnerable }]);

    for (let i = 0; i < 14; i++) {
      news.push(...texts(switched.read()));
    }

    check("old font changed to the current one: " + name, news.length == 1 && chatIncludes(news[0], vulnerable), news);
  }

  check("old font images used", changed == 2, changed);
}

(async () => {
  await ready();
  await loadWindowParts();

  testSeveralWindows();
  testHiddenBar();
  testBubbles();
  await testOldFont();
})();
