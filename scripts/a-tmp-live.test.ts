import test from "node:test";
import { brotliCompressSync } from "node:zlib";
test("live", async () => {
  for (const u of ["Mozilla/5.0 (compatible; OAI-SearchBot/1.0)", "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)", "Mozilla/5.0 (compatible; GPTBot/1.2)"])
    for (const p of ["orm/v7/reference/prisma-client-reference", "orm/v7/reference/prisma-schema-reference", "orm/reference/error-reference", "orm/reference/orm-client", "orm/v6/reference/prisma-client-reference", "orm/v6/reference/prisma-schema-reference"]) {
      const r = await fetch(`https://www.prisma.io/docs/${p}`, { headers: { "user-agent": u } });
      const b = Buffer.from(await r.arrayBuffer());
      const s = b.toString();
      console.log("LIVE", u.match(/SearchBot|Googlebot|GPTBot/)?.[0], p, r.status, b.length, "h3", s.split("<h3 id=").length - 1);
    }
  const ua = { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/143 Safari/537.36" };
  const text = async (p: string) => (await (await fetch(`https://www.prisma.io/docs/${p}`, { headers: ua })).text()).replaceAll("<!-- -->", "");
  const e = await text("orm/reference/error-reference");
  console.log("LIVE M:N", e.includes("an M:N target"), "copies of a sentence", e.split("fails escaping-safety checks while rendering").length - 1, "last code", e.includes('id="TESTKIT.'));
  for (const g of ["express", "hono", "nestjs", "elysia"]) console.log("LIVE", g, /\/users\/:id/.test(await text(`guides/frameworks/${g}`)));
  console.log("LIVE md", (await text("guides/frameworks/express.md")).match(/.{20}users\/.{6}/g)?.slice(0, 2));
});
