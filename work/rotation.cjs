const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    const p = await browser.newPage();
    p.setDefaultTimeout(7000);
    const click = (id) => p.click("#" + id);
    const category = (name) =>
      p.locator(".metric").filter({ hasText: name }).click();
    const title = () => p.innerText(".panel h2");
    await p.goto("http://localhost:3000");
    await click("demo");
    await category("Rook endings");
    await click("train");
    assert.equal(await title(), "Finish in one");
    await click("reveal");
    assert.equal(await p.innerText("#next"), "Finish session");
    await click("next");
    await click("stats");
    await category("Pawn endings");
    await click("train");
    const first = await title();
    await click("report");
    await click("train");
    const second = await title();
    assert.deepEqual(
      new Set([first, second]),
      new Set(["Opposition", "Catch the passer"]),
    );
    await p.reload();
    await click("demo");
    await category("Pawn endings");
    await click("train");
    assert.equal(await title(), first);
    await click("report");
    await p.locator(".case").filter({ hasText: second }).click();
    assert.equal(await title(), second);
    await click("reveal");
    assert.equal(await p.innerText("#next"), "Finish session");
    console.log("Category, optional review, return visits and reload passed");
  } finally {
    await browser.close();
  }
})();
