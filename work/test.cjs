const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    const p = await b.newPage({ viewport: { width: 1400, height: 940 } });
    p.setDefaultTimeout(5000);
    p.on("pageerror", (e) => console.log(e.stack.slice(0, 550)));
    p.on("console", (m) => console.log(m.text().slice(0, 100)));
    await p.goto("http://localhost:3000/");
    await p.screenshot({ path: "work/home.png" });
    await p.click("#demo");
    await p.click("#train");
    console.log(await p.locator("body").innerText());
    await p.screenshot({ path: "work/demo.png" });
    await p.click("#reveal");
    console.log(await p.locator("#coach").innerText());
    await p.click("#next");
    await p.click("[data-sq=a1]");
    await p.click("[data-sq=h1]");
    await p.waitForSelector("#next");
    await p.click("#next");
    await p.click("#reveal");
    console.log(await p.locator("#coach").innerText());
  } finally {
    await b.close();
  }
})();
