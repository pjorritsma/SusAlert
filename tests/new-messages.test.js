// Every message is reported exactly once, also when the chat is scrolled or repeats itself
const { check } = require("./lib/check");
const { chatIncludes, draw, fonts, game, lastLines, ready, startReader, texts } = require("./lib/chat");

const vulnerable = "Croesus is vulnerable. Attack its core!", feeds = "Croesus feeds again - stand ready.";
const words = ("alpha bravo charlie delta echo foxtrot golf hotel india juliet kilo lima mike november oscar papa quebec romeo sierra " +
  "tango uniform victor whiskey xray").split(" ");
const messages = words.map(word => `Player: the ${word} message is here`);

messages[14] = messages[16] = vulnerable;
messages[15] = messages[17] = feeds;

// The number of a message, the repeated ones are 14 and 15
function numberOf(text) {
  const number = words.findIndex(word => text.includes(`the ${word} `));

  return number >= 0 ? number : text.includes("vulnerable") ? 14 : 15;
}

function testScrolling(timed, fontName) {
  // The window with this message at the bottom
  const view = (end, count = 8) => draw(lastLines(messages.slice(Math.max(0, end - count), end)
    .map((text, i) => ({ text, time: timed ? "12:00:" + (10 + Math.max(0, end - count) + i) : undefined })), count),
    { font: fonts[fontName], width: 560 });

  const run = function (first, ...next) {
    game.screen = view(...first);

    const reader = startReader();

    return JSON.stringify(next.map(position => {
      game.screen = view(...position);
      reader.findAgain();

      return texts(reader.read()).map(numberOf);
    }));
  };

  for (const [name, views, expected] of [
    ["scrolled up and back", [[10], [10], [7], [7], [10], [11]], "[[],[],[],[],[10]]"],
    ["new messages while scrolled up", [[10], [8], [12]], "[[],[10,11]]"],
    ["window larger, then a new message", [[10], [10, 12], [11, 12]], "[[],[10]]"],
    ["window larger with new messages", [[10], [12, 12]], "[[10,11]]"],
    ["window smaller with a new message", [[10, 12], [11, 8], [12, 8]], "[[10],[11]]"],
    ["core lines repeat", [[14], [15], [16], [17], [18], [19]], "[[14],[15],[14],[15],[18]]"]
  ]) {
    const result = run(...views);

    check(`${timed ? "timed" : "untimed"}, ${fontName}: ${name}`, result == expected, result);
  }
}

function testWrappedLines(timed) {
  const lines = [["12:00:01", "one line from before"], ["12:00:02", "another old message"], ["12:00:05", "third message here"],
    ["12:00:09", "Croesus is vulnerable."], [null, "Attack its core!"], ["12:00:20", "Croesus feeds again - stand ready"],
    ["12:00:21", "Go - restore Sana"]].map(([time, text]) => ({ text, time: timed ? time : null }));

  game.screen = draw(lastLines(lines.slice(0, 3), 5));

  const reader = startReader();
  const news = [3, 5, 5, 6, 7, 7].map(count => {
    game.screen = draw(lastLines(lines.slice(0, count), 5));
    return texts(reader.read());
  });

  check(`${timed ? "timed" : "untimed"}: nothing is repeated`, !news[0].length && !news[2].length && !news[5].length &&
    news[3].length == 1 && news[4].length == 1, news);

  if (timed) {
    check("a wrapped line is joined", news[1].length == 1 && chatIncludes(news[1][0], vulnerable), news[1]);
  }
}

function testRepeatedLines() {
  const mining = "You mine some calcified fungus.";

  for (const [name, next, count] of [
    ["one new", [...Array(11).fill(mining), vulnerable], 1],
    ["two new", [...Array(10).fill(mining), vulnerable, "Some player: go"], 2],
    ["nothing new", Array(12).fill(mining), 0]
  ]) {
    game.screen = draw(lastLines(Array(12).fill(mining), 12));

    const reader = startReader();

    game.screen = draw(lastLines(next, 12));

    const news = texts(reader.read());

    check("the same message many times: " + name,
      news.length == count && (!count || news.some(text => chatIncludes(text, vulnerable))) && !reader.read().length, news);
  }

  game.screen = draw(lastLines(["a first message", "something else here", "third one", "number four is this", "and a fifth", "six"], 12));

  const reader = startReader();

  reader.pos.mainbox.window.previous[8] = "completely misread xx";
  check("one misread line is not a new message", !reader.read().length);
}

(async () => {
  await ready();

  for (const timed of [false, true]) {
    testScrolling(timed, "small");
    testScrolling(timed, "middle");
    testWrappedLines(timed);
  }

  testRepeatedLines();
})();
