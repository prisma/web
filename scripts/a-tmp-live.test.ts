import test from "node:test";
const ua = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";
const get = async (p: string) => {
  const r = await fetch("https://www.prisma.io" + p + (p.includes("?") ? "&" : "?") + "cb=" + Date.now(), { headers: { "user-agent": ua }, redirect: "manual" });
  return { s: r.status, l: r.headers.get("location"), t: await r.text() };
};
test("live", async () => {
  for (const p of ["/docs/getting-started", "/docs/versioning-and-support", "/docs/prisma-orm/quickstart/mongodb", "/docs/prisma-postgres/quickstart/prisma-orm", "/docs/orm/release-status"]) {
    const r = await get(p);
    console.log("LIVE", p, r.s, "links to /docs/prisma-orm:", (r.t.match(/href="\/docs\/prisma-orm"/g) ?? []).length, "intro text:", r.t.includes("Introduction to Prisma ORM"), "release status link:", r.t.includes('href="/docs/orm/release-status"'));
  }
  const a = await get("/docs/accelerate");
  console.log("LIVE accelerate", a.s, "self links:", (a.t.match(/href="(https:\/\/www\.prisma\.io)?\/accelerate"/g) ?? []).length);
  const o = await get("/docs/prisma-orm");
  console.log("LIVE old address", o.s, o.l);
  const d = await get("/dataguide/managing-databases/how-to-spot-bottlenecks-in-performance");
  console.log("LIVE dataguide", d.s, "old links:", /built-in-(budgets|lints)/.test(d.t), "new link:", d.t.includes("how-middleware-works"));
  for (const e of ["typed-json", "zod-json", "indexeddb", "citext"]) console.log("LIVE ext", e, (await get("/extensions/" + e)).s);
  const sm = (await get("/sitemap-site.xml")).t;
  console.log("LIVE sitemap lists hidden:", /extensions\/(typed-json|zod-json|indexeddb|citext)</.test(sm), "lists extensions:", sm.includes("/extensions/"));
});
