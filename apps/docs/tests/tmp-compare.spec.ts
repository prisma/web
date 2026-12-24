import { brotliCompressSync, constants, gzipSync } from "node:zlib";
import { test } from "@playwright/test";
const P = "/docs/orm/reference/error-reference";
test("tmp compare with production", async ({ browser, request }) => {
  const get = async (base: string) => {
    const r = await request.get(base + P, { headers: { "user-agent": "Mozilla/5.0 (Macintosh) Chrome/143", "accept-encoding": "identity" } });
    const b = await r.body();
    const br = (q: number) => brotliCompressSync(b, { params: { [constants.BROTLI_PARAM_QUALITY]: q } }).length;
    const s = b.toString();
    const flight = [...s.matchAll(/self\.__next_f\.push\((.*?)\)<\/script>/gs)].reduce((n, m) => n + m[0].length, 0);
    console.log(base, r.status(), "bytes", b.length, "flight", flight, "gz", gzipSync(b).length, "br4", br(4), "br5", br(5), "lastHeadingAt", b.lastIndexOf('<h3 id="'));
  };
  await get("http://localhost:3001");
  await get("https://www.prisma.io");
  const c = await browser.newContext({ javaScriptEnabled: false });
  const html: Record<string, { html: string; text: string }> = {};
  for (const base of ["http://localhost:3001", "https://www.prisma.io"]) {
    const page = await c.newPage();
    await page.goto(base + P, { waitUntil: "domcontentloaded" });
    const a = page.locator("article .prose").first();
    html[base] = { html: await a.innerHTML(), text: (await a.textContent()) ?? "" };
  }
  const [x, y] = Object.values(html);
  console.log("html equal", x.html === y.html, x.html.length, y.html.length, "text equal", x.text === y.text, x.text.length, y.text.length);
  if (x.html !== y.html) { let i = 0; while (x.html[i] === y.html[i]) i++; console.log("first diff", i, x.html.slice(i - 150, i + 200), "\n---\n", y.html.slice(i - 150, i + 200)); }
});
test("tmp hydration diff", async ({ browser }) => {
  const c1 = await browser.newContext({ javaScriptEnabled: false });
  const a = await c1.newPage(); await a.goto(P); const h1 = await a.locator("article .prose").first().innerHTML();
  const c2 = await browser.newContext(); const b = await c2.newPage();
  b.on("console", (m) => { if (m.type() === "error") console.log("console error:", m.text().slice(0, 300)); });
  b.on("pageerror", (e) => console.log("page error:", e.message.slice(0, 300)));
  const t = Date.now(); await b.goto(P); await b.waitForTimeout(4000);
  const h2 = await b.locator("article .prose").first().innerHTML();
  console.log("hydrated equal", h1 === h2, h1.length, h2.length, "ms", Date.now() - t);
  if (h1 !== h2) { let i = 0; while (h1[i] === h2[i]) i++; console.log("first diff", i, h1.slice(i - 150, i + 200), "\n---\n", h2.slice(i - 150, i + 200)); }
});
