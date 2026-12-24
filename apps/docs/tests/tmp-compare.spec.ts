import { spawn } from "node:child_process";
import { test } from "@playwright/test";
const P = "/docs/orm/reference/error-reference";
test("tmp first diff", async ({ browser }) => {
  const norm = (h: string) => h.replaceAll("<!-- -->", "").replace(/ tabindex="-?\d"/g, "");
  const a = await (await browser.newContext({ javaScriptEnabled: false })).newPage();
  await a.goto(P);
  const h1 = norm(await a.locator("article .prose").first().innerHTML());
  const b = await (await browser.newContext({ permissions: ["clipboard-write"] })).newPage();
  await b.goto(P);
  await b.waitForTimeout(4000);
  const button = b.locator('h3[id="CONTRACT.IDENTIFIER_INVALID"] .heading-copy-link');
  for (const step of ["before click", "after click"]) {
    const h2 = norm(await b.locator("article .prose").first().innerHTML());
    let i = 0;
    while (i < h1.length && h1[i] === h2[i]) i++;
    console.log("NORM", step, h1 === h2, h1.length, h2.length, i, JSON.stringify(h1.slice(Math.max(0, i - 200), i + 200)), "\nNORM", JSON.stringify(h2.slice(Math.max(0, i - 200), i + 200)));
    await button.dispatchEvent("click");
    await b.waitForTimeout(2500);
  }
});
test("tmp dev hydration", async ({ browser }) => {
  test.setTimeout(400000);
  const dev = spawn("pnpm", ["exec", "next", "dev", "--port", "3055"], { env: { ...process.env, NODE_ENV: "development", CI: "" }, detached: true });
  dev.stderr.on("data", (d) => console.log("DEVERR", String(d).slice(0, 300)));
  await new Promise((r) => setTimeout(r, 15000));
  const page = await (await browser.newContext()).newPage();
  page.on("console", (m) => { if (/hydrat|match|nest|descendant/i.test(m.text())) console.log("DEVMSG", m.text().slice(0, 6000)); });
  page.on("pageerror", (e) => console.log("DEVPAGEERROR", e.message.slice(0, 6000)));
  await page.goto("http://localhost:3055" + P, { timeout: 300000 });
  await page.waitForTimeout(20000);
  process.kill(-dev.pid!);
});
