import { type Browser, test } from "@playwright/test";
const P = "/docs/orm/reference/error-reference";
const W = "https://www.prisma.io";
async function loads(browser: Browser, url: string) {
  let mismatches = 0;
  const ready: number[] = [];
  for (let n = 0; n < 6; n++) {
    const c = await browser.newContext({ permissions: ["clipboard-write"] });
    const page = await c.newPage();
    page.on("pageerror", (e) => { if (/#4\d\d/.test(e.message)) mismatches++; });
    const t = Date.now();
    await page.goto(url, { waitUntil: "commit" });
    await page.waitForFunction(() => {
      const b = document.querySelector('h3[id="CONTRACT.IDENTIFIER_INVALID"] .heading-copy-link');
      return b && Object.keys(b).some((k) => k.startsWith("__reactProps"));
    });
    ready.push(Date.now() - t);
    await page.waitForTimeout(1500);
    await c.close();
  }
  console.log("LOADS", url, "react errors", mismatches, "of 6, ms until interactive", ready.join(" "));
}
for (const url of [P, W + P]) test(`tmp loads ${url}`, async ({ browser }) => { test.setTimeout(120000); await loads(browser, url); });
test("tmp live", async ({ request }) => {
  test.setTimeout(120000);
  const ua = { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/143 Safari/537.36" };
  for (const p of ["/docs/orm/extensions/paradedb", "/extensions/paradedb", "/docs/postgres/integrations/northflank", "/docs/accelerate/troubleshooting", "/docs/docs/postgres/database/connecting-to-your-database", "/orm/reference/migration-api", "/orm/prisma-schema/data-model/models", "/orm/reference/prisma-cli-reference", "/orm/overview/databases/sql-server", "/docs/v7/getting-started/prisma-orm/quickstart/postgresql", "/docs/v7/getting-started/prisma-orm/quickstart/mysql", "/blog/prisma-next-evolution", "/orm/more/upgrades/from-v1"]) {
    let url = W + p, hops = 0, first = 0, r;
    for (;;) { r = await request.get(url, { maxRedirects: 0, headers: ua }); if (r.status() < 300 || r.status() > 399) break; first ||= r.status(); hops++; url = new URL(r.headers().location, url).href; }
    console.log("LIVE", p, first, "hops", hops, r.status(), url);
  }
  const heroku = await (await request.get(W + "/docs/orm/v7/prisma-client/deployment/traditional/deploy-to-heroku.md", { headers: ua })).text();
  console.log("LIVE heroku retired plan:", /hobby-dev/.test(heroku), "essential:", /essential-0/.test(heroku), "create-db:", /create-db/.test(heroku), heroku.length);
  const dg = await (await request.get(W + "/dataguide/postgresql/5-ways-to-host-postgresql", { headers: ua })).text();
  console.log("LIVE dataguide header links:", JSON.stringify(dg.match(/href="\/dataguide\/?"/g)));
  const pg = await (await request.get(W + "/postgres", { headers: ua })).text();
  console.log("LIVE menu links:", JSON.stringify(pg.match(/<a [^>]*href="[^"]*\/dataguide"/g)));
  for (const u of ["Mozilla/5.0 (compatible; OAI-SearchBot/1.0)", "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)", "Mozilla/5.0 (compatible; GPTBot/1.2)"])
    for (const p of ["orm/v7/reference/prisma-client-reference", "orm/v7/reference/prisma-schema-reference", "orm/reference/error-reference", "orm/reference/orm-client", "orm/v6/reference/prisma-client-reference", "orm/v6/reference/prisma-schema-reference"])
      console.log("LIVE size", u.match(/\w+bot|SearchBot/i)?.[0], p, (await (await request.get(`${W}/docs/${p}`, { headers: { "user-agent": u } })).body()).length);
});
