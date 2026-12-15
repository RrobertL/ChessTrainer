const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(6000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const click = (s) => page.click("#" + s);
    await page.goto("http://localhost:3000");
    await click("demo");
    await page.waitForSelector("#train");
    console.log(await page.innerText("main"));
    await page.screenshot({ path: "work/dna.png" });
    await click("train");
    await click("reveal");
    await click("compare");
    await click("later");
    assert.equal(await page.locator(".twins .square").count(), 128);
    await page.screenshot({ path: "work/compare.png" });
    await click("close");
    await click("mutate");
    await page.waitForFunction(
      () =>
        !document.querySelector("#mutate") ||
        !document.querySelector("#next").disabled,
    );
    console.log(await page.innerText(".panel"), errors);
    assert.match(await page.innerText(".panel"), /Position mutation/);
    await click("reveal");
    console.log(await page.innerText("#coach"));
    await click("compare");
    await page.setViewportSize({ width: 375, height: 812 });
    assert(
      await page
        .locator("dialog")
        .evaluate((d) => d.scrollWidth <= d.clientWidth),
    );
    await click("close");
    await click("report");
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
