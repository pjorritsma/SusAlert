// An open app has to tell that there is a newer version, and get it with the Update button
const { check } = require("./lib/check");
const { source } = require("./lib/chat");
const { sleep, startFightTest, testApp } = require("./lib/browser");

testApp({}, async browser => {
  const { resize, run, waitFor } = browser;
  const { begin } = await startFightTest(browser);
  const isShown = () => run('!updateButton.classList.contains("d-none")');
  // The newest version is the one in scripts/version.js online
  const online = version => run(`window.__real = window.__real || fetch;
    window.fetch = (url, options) => /version\\.js/.test(url) ? Promise.resolve({ ok: true, text: async () => ${JSON.stringify(version)} }) : __real(url, options);
    checkVersion().then(() => { window.fetch = __real; })`);
  const file = version => `// Raise this\nwindow.appVersion = "${version}";\n`;

  const version = await run("appVersion");

  check("the app knows its version", /^\d+\.\d+\.\d+$/.test(version) && source("scripts/version.js").includes(`appVersion = "${version}"`), version);
  await sleep(500);
  check("no button when the version online is the same", !(await isShown()));

  for (const text of [file(version), file("0.9.9"), "", "not found", file("<b>9</b>")]) {
    await online(text);
    check(`no button for ${JSON.stringify(text.split("\n")[1] || text)}`, !(await isShown()));
  }

  check("which version is newer", (await run('[isNewer("2.10.0", "2.9.9"), isNewer("3.0.0", "2.9.9"), isNewer("2.9.9", "3.0.0"), isNewer("2.1.0", "2.1.0")].join()'))
    == "true,true,false,false");

  await online(file("99.0.0"));
  check("button for a newer version", await isShown() && await run("updateButton.title") == "Version 99.0.0 is out, click to get it",
    await run("updateButton.title"));

  // The smallest window, with everything in the header
  await resize(283, 149);
  await run('cMaskImage.classList.remove("d-none"); 0');
  check("the button fits in the smallest window", await run(`document.documentElement.scrollWidth <= innerWidth &&
    updateButton.getBoundingClientRect().right <= infoButton.getBoundingClientRect().left`));

  await begin(20);
  check("no button during a fight", !(await isShown()));
  await run("stopEncounter(); 0");
  check("button again after the fight", await isShown());

  // Without a connection the app keeps running, and it can be tried again
  await run('window.__isOld = true; window.fetch = async () => { throw new Error("offline"); }; updateButton.click(); 0');
  check("update without a connection: says so", await waitFor(`updateButton.title.startsWith("That didn't work") && !updateButton.disabled`, 3000),
    await run("updateButton.title"));
  check("update without a connection: the app is still there", await run("window.__isOld"));

  await run("window.fetch = __real; updateButton.click(); 0");
  check("update: the page is loaded again", await waitFor('!window.__isOld && document.readyState == "complete" && window.updateButton'));
  await sleep(500);
  check("update: no button after it", !(await isShown()));
});
