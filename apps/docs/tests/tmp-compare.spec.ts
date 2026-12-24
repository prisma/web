import { type Browser, test } from "@playwright/test";
const P = "/docs/orm/reference/error-reference";
async function look(browser: Browser, url: string) {
  const c1 = await browser.newContext({ javaScriptEnabled: false });
  const a = await c1.newPage();
  await a.goto(url, { waitUntil: "domcontentloaded" });
  const h1 = await a.locator("article .prose").first().innerHTML();
  const c2 = await browser.newContext();
  const b = await c2.newPage();
  b.on("pageerror", (e) => console.log(url, "PAGE ERROR", e.message.slice(0, 160)));
  await b.goto(url, { waitUntil: "domcontentloaded" });
  await b.waitForTimeout(5000);
  const h2 = await b.locator("article .prose").first().innerHTML();
  console.log(url, "EQUAL", h1 === h2, h1.length, h2.length, "separators", h1.split("<!-- -->").length, h2.split("<!-- -->").length);
  if (h1 !== h2) {
    let i = 0;
    while (h1[i] === h2[i]) i++;
    console.log("DIFF", i, JSON.stringify(h1.slice(Math.max(0, i - 150), i + 250)), "\nDIFF", JSON.stringify(h2.slice(Math.max(0, i - 150), i + 250)));
  }
}
for (const url of [P, "/docs/orm/reference/orm-client", "/docs/postgres", "https://www.prisma.io" + P, "https://www.prisma.io/docs/orm/reference/orm-client"]) {
  test(`tmp ${url}`, ({ browser }) => look(browser, url));
}
