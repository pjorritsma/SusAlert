// Chat windows with the gold borders of the game, needed to find a window whose button bar is hidden
const { alt1, decode, draw, fonts, lastLines, paste, source, toImage } = require("./chat");

let bubble;

async function loadWindowParts() {
  bubble = await decode(Buffer.from(source("scripts/chatreader.js").match(/\["bubble", "([^"]+)"\]/)[1], "base64"));
}

// bar: with the bar that has the minimize button, quickchat: with a speech bubble inside a message
function drawWindow(messages, { bar = true, width = 420, count = 8, font = fonts.small, quickchat = false, ...options } = {}) {
  const left = 10, top = 30;
  const image = draw(lastLines(messages, count), { font, width, left, top, ...options }).toData();
  const bubbleY = top + 51 + font.lineHeight * count, borderLeft = left - 2, borderRight = left + width + 16;

  const setPixel = (x, y, color) => image.data.set(color, (y * image.width + x) * 4);

  if (!bar) {
    // The game world is visible there
    for (let y = 0; y < top + 17; y++) {
      for (let x = 0; x < image.width; x++) {
        setPixel(x, y, [60 + (x * 7 + y * 3) % 50, 70, 40]);
      }
    }
  }

  for (const y of [top + 18, bubbleY - 8]) {
    for (let x = borderLeft; x <= borderRight; x++) {
      setPixel(x, y - 1, [25, 20, 10]);
      setPixel(x, y, [120, 95, 50]);
      setPixel(x, y + 1, [110, 88, 45]);
      setPixel(x, y + 2, [25, 20, 10]);
    }
  }

  for (let y = top + 17; y < bubbleY + 14; y++) {
    setPixel(borderLeft - 1, y, [120, 95, 50]);
    setPixel(borderRight + 1, y, [120, 95, 50]);
  }

  if (quickchat) {
    paste(image, bubble, left + 150, top + 40);
  }

  const cropped = new alt1.ImageData(borderRight + 2, bubbleY + 16);

  for (let y = 0; y < cropped.height; y++) {
    cropped.data.set(image.data.subarray(y * image.width * 4, (y * image.width + cropped.width) * 4), y * cropped.width * 4);
  }

  return toImage(cropped);
}

// The game world, with windows on it. Each is [image, x, y]
function gameWorld(width, height, images = []) {
  const data = new alt1.ImageData(width, height);

  for (let i = 0; i < data.data.length; i++) {
    data.data[i] = i % 4 == 3 ? 255 : 40 + i * 13 % 31;
  }

  images.forEach(([image, x, y]) => paste(data, image.toData(), x, y));

  return toImage(data);
}

const looseBubble = () => toImage(bubble);

module.exports = { drawWindow, gameWorld, loadWindowParts, looseBubble };
