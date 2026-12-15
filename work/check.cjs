const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } });
    p.setDefaultTimeout(12000);
    p.on("pageerror", (e) => console.log(e.message));
    p.on("response", (r) => console.log(r.status(), r.url().slice(0, 90)));
    await p.goto("http://localhost:3000");
    await p.screenshot({ path: "work/mobile.png" });
    async function load(u) {
      await p.fill("#username", u);
      await p.click("form button");
      await p.waitForSelector("dialog[open],#train,.board");
      console.log((await p.locator("body").innerText()).slice(-250));
    }
    await load("hikaru");
    await p.reload();
    const pgn =
      '[Event "Game"]\n[White "tester"]\n[Black "friend"]\n[SetUp "1"]\n[FEN "7k/5K2/8/8/8/8/8/R7 w - - 0 1"]\n\n1. Ra2 Kh7 *';
    await p.route("https://api.chess.com/**", (r) =>
      r.fulfill({
        json: r.request().url().endsWith("archives")
          ? { archives: ["2026/01", "2026/02"] }
          : {
              games: Array.from({ length: 16 }, (_, i) => ({
                pgn,
                end_time: i,
                rules: "chess",
              })),
            },
      }),
    );
    await load("tester");
    const assert = require("node:assert/strict");
    assert.equal(await p.locator(".case").count(), 1);
    assert.equal(await p.innerText("#train"), "Practice 1 new position");
    await p.click("#train");
    await p.waitForSelector(".board");
    for (const sq of ["a1", "a2"]) await p.click("[data-sq=" + sq + "]");
    await p.waitForSelector("#retry");
    console.log(await p.innerText("#coach"));
    await p.click("#retry");
    await p.click("#reveal");
    console.log(await p.innerText("#coach"));
    await p.click("#compare");
    await p.click("#later");
    await p.waitForSelector("#swap");
    await p.click("#swap");
    await p.click("#close");
    await p.getByText("Replay first move").click();
    await p.click("#forward");
    await p.getByText("Return to solution").click();
    await p.click("#home");
    await p.click("#import");
    await p.fill("#handle", "tester");
    await p.setInputFiles("#file", {
      name: "test.pgn",
      mimeType: "text/plain",
      buffer: Buffer.from(pgn),
    });
    await p.click("#load");
    await p.waitForSelector("#train");
    assert.equal(await p.innerText("#train"), "Replay 1 position");
    await p.click("#train");
    await p.waitForSelector(".board");
    console.log(await p.innerText(".panel"));
  } finally {
    await b.close();
  }
})();
