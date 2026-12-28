// The chat window is moved, resized or covered during the fight, no message may be lost or repeated
const { check } = require("./lib/check");
const { alt1, draw, fonts, findChat, game, lastLines, ready, screen, startReader, texts, toImage } = require("./lib/chat");
const { drawWindow, gameWorld, loadWindowParts } = require("./lib/windows");

const vulnerable = "Croesus is vulnerable. Attack its core!";
const chat = ["Bob: hello all", "Ann: hi there", "Cat: ready now", "Dan: lets go"];

// Time only passes in the tests
const realNow = Date.now;
let passed = 0;

Date.now = () => realNow() + passed;

const show = (...images) => game.screen = screen(900, 700, images);
const window = (messages, count = 8, width = 420) => draw(lastLines(messages, count), { width, left: 10, top: 20 });

// Reads like the app does: every 600 ms, idle is before the fight
function tick(reader, count, idle = false) {
  const news = [];

  for (let i = 0; i < count; i++) {
    passed += 600;

    if (!idle) {
      news.push(...texts(reader.read()));
    }

    reader.checkPosition(idle);
  }

  return news;
}

const isMessage = news => news.length == 1 && news[0].includes("ulnerable");

function testMoved() {
  for (const [name, x, y] of [["18 px down", 0, 318], ["40 px up", 0, 260], ["to the right", 25, 300]]) {
    show([window(chat), 0, 300]);

    const reader = startReader();

    tick(reader, 3);
    show([window(chat), x, y]);

    const during = tick(reader, 25);

    show([window([...chat, vulnerable]), x, y]);

    const news = tick(reader, 3);

    // At the moment itself the last message may be repeated
    check("moved " + name, (!during.length || during.join() == "Dan: lets go") && isMessage(news), [during, news]);
  }

  show([window(chat), 0, 300]);

  let reader = startReader();

  tick(reader, 60);

  let searches = 0;
  const findAgain = reader.findAgain;

  reader.findAgain = function () {
    searches++;
    findAgain.call(this);
  };

  tick(reader, 60);
  tick(reader, 60, true);
  check("not searched again when nothing moved", searches == 0, searches);
}

function testResized() {
  const long = ["Bob: hello all", "Ann: hi there", "Cat: ready when you are", "Dan: lets start now", "Eve: going first",
    "Bob: nice one there", "Ann: thanks a lot", "Dan: well played team"];

  for (const timed of [true, false]) {
    const at = (messages, count, x, y) => [window(messages.map((text, i) => timed ? { text, time: "12:08:" + (10 + i) } : { text }), count), x, y];

    for (const [name, before, ...after] of [
      ["higher", at(long, 5, 0, 300), at([...long, vulnerable], 9, 0, 240)],
      ["stretched down", at(long, 5, 0, 300), at([...long, vulnerable], 9, 0, 300)],
      ["stretched down, message later", at(long, 5, 0, 300), at(long, 9, 0, 300), at([...long, vulnerable], 9, 0, 300)],
      ["smaller", at(long, 9, 0, 240), at([...long, vulnerable], 5, 0, 300)],
      ["moved far away", at(long, 8, 0, 300), at([...long, vulnerable], 8, 450, 20)]
    ]) {
      show(before);

      const reader = startReader(), news = [];

      tick(reader, 3);

      for (const position of after) {
        show(position);
        news.push(...tick(reader, 45));
      }

      // Older messages that become visible are skipped by the app because of their time
      const last = `[12:08:${10 + long.length}]`;
      const reported = news.filter(text => !timed || text >= last);

      check(`${timed ? "timed" : "untimed"}, ${name}`, isMessage(reported), reported);
    }
  }
}

function testHiddenBar() {
  const at = (messages, bar, x, y) => game.screen = gameWorld(900, 700, [[drawWindow(messages, { bar }), x, y]]);

  at(chat, true, 100, 300);

  const reader = startReader();

  at(chat, false, 100, 300);

  const news = tick(reader, 25);

  at([...chat, vulnerable], false, 100, 300);
  news.push(...tick(reader, 3));
  check("bar hidden during the fight", isMessage(news), news);

  at([...chat, vulnerable], false, 160, 240);

  const moved = tick(reader, 30);

  at([...chat, vulnerable, "Eve: nice"], false, 160, 240);
  moved.push(...tick(reader, 3));
  check("window without bar moved", moved.join() == "Eve: nice", moved);
}

function testSelectedWindow() {
  const upper = window(["upper chat text", "more upper text"]), lower = messages => window(["lower chat text", ...messages]);

  const start = function () {
    show([upper, 0, 0], [lower([]), 0, 300]);

    const reader = findChat();

    reader.pos.mainbox = reader.pos.boxes[1];
    reader.prepare();

    return reader;
  };

  let reader = start();
  const y = reader.pos.mainbox.rect.y;

  reader.read();
  show([upper, 0, 0]);

  let news = tick(reader, 60);

  check("closed: the other window is not used instead", !news.length && reader.pos.mainbox.rect.y == y, news);

  show([upper, 0, 0], [lower([vulnerable]), 0, 300]);
  news = tick(reader, 12);
  check("opened again", isMessage(news), news);

  show([upper, 0, 0], [lower([vulnerable]), 60, 350]);
  tick(reader, 25);
  check("moved: still the selected one", reader.pos.mainbox.rect.y == y + 50 && reader.pos.boxes.length == 2, reader.pos.mainbox.rect);

  reader = start();
  show([upper, 0, 0], [lower([]), 420, 380]);
  tick(reader, 30, true);
  show([upper, 0, 0], [lower([vulnerable]), 420, 380]);
  tick(reader, 1);
  show([upper, 0, 0], [lower([vulnerable, "Bob: nice"]), 420, 380]);
  news = tick(reader, 2);
  check("moved before the fight: read right away", news.join() == "Bob: nice", news);

  const place = JSON.stringify(reader.pos.mainbox.rect);

  show([upper, 0, 0]);
  tick(reader, 40, true);
  tick(reader, 40);
  check("closed for a while: the place is kept", JSON.stringify(reader.pos.mainbox.rect) == place);
}

function testUnreadable() {
  const before = lastLines(chat, 14), after = [...before.slice(1), { text: vulnerable }];

  game.screen = draw(before, { width: 560 });

  let reader = startReader();
  const noise = new alt1.ImageData(game.screen.width, game.screen.height);
  const times = [];
  let seed = 7;

  for (let i = 0; i < noise.data.length; i++) {
    seed = seed * 16807 % 2147483647;
    noise.data[i] = i % 4 == 3 ? 255 : seed % 256;
  }

  game.screen = toImage(noise);

  for (let i = 0; i < 9; i++) {
    const start = performance.now();
    reader.read();
    times.push(Math.round(performance.now() - start));
  }

  // The limit is far above the normal 60 ms, other tests run at the same time
  check("covered: reading doesn't take long, ms", Math.max(...times.slice(2)) < 400, times);

  game.screen = draw(after, { width: 560 });
  check("covered: read at once when it's back", isMessage(texts(reader.read())));

  game.screen = draw(lastLines(chat, 10), { width: 560, font: fonts.big });

  let reads = 0;
  const isFound = () => !reader.unreadable && !reader.pos.mainbox.window.isLost &&
    reader.pos.mainbox.window.position.font.lineHeight == fonts.big.lineHeight;

  do {
    reader.read();
  } while (!isFound() && ++reads < 60);

  check("another font size at the same place", reads < 20, reads);

  game.screen = screen(900, 500, [[draw(before, { width: 560 }), 0, 0]]);
  reader = startReader();
  game.broken = true;

  for (let i = 0; i < 4; i++) {
    reader.read();
  }

  game.broken = false;
  game.screen = screen(900, 560, [[draw(after, { width: 560 }), 90, 70]]);

  const news = [];

  for (let i = 0; i < 9; i++) {
    news.push(...texts(reader.read()));
  }

  check("capture failed, found again at another place", isMessage(news), news);
}

(async () => {
  await ready();
  await loadWindowParts();

  testMoved();
  testResized();
  testHiddenBar();
  testSelectedWindow();
  testUnreadable();
})();
