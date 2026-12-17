import { expect, test } from "@playwright/test";

// Every docs page has a Markdown copy at `<url>.md`. A redirected URL's `.md`
// copy follows the same redirect to the destination's `.md` copy
// (markdown-redirects.mjs). `next start` applies the next.config.mjs table
// only; scripts/markdown-redirects.test.ts covers vercel.json too.
const redirects: Array<[from: string, status: number, to: string]> = [
  [
    "/docs/reference/tools-and-interfaces/prisma-client/constructor.md",
    308,
    "/docs/orm/v7/reference/prisma-client-reference.md",
  ],
  ["/docs/cli/generate.md", 308, "/docs/cli/v7/generate.md"],
  [
    "/docs/orm/prisma-client/deployment/traditional.md",
    308,
    "/docs/orm/v6/prisma-client/deployment/traditional.md",
  ],
  [
    "/docs/concepts/more/comparisons/prisma-and-drizzle.md",
    308,
    "/docs/orm/v7/more/comparisons/prisma-and-drizzle.md",
  ],
  ["/docs/orm/latest.md", 308, "/docs/orm.md"],
  ["/docs/cli/generate.md?x=1", 308, "/docs/cli/v7/generate.md?x=1"],
  ["/docs/cli/dev/start.md", 308, "/docs/cli/v7/dev/start.md"],
];

for (const [from, status, to] of redirects) {
  test(`${from} redirects to ${to}`, async ({ request }) => {
    const response = await request.get(from, { maxRedirects: 0 });
    expect(response.status()).toBe(status);
    expect(response.headers()["location"]).toMatch(new RegExp(`${escapeRegExp(to)}$`));
  });
}

test("the redirect lands on the page's Markdown copy", async ({ request }) => {
  const response = await request.get(
    "/docs/reference/tools-and-interfaces/prisma-client/constructor.md",
  );
  expect(response.status()).toBe(200);
  expect(response.url()).toMatch(/\/docs\/orm\/v7\/reference\/prisma-client-reference\.md$/);
  expect(response.headers()["content-type"]).toMatch(/^text\/plain/);
});

test("a current page's Markdown copy is not redirected", async ({ request }) => {
  const response = await request.get("/docs/orm/v7/reference/prisma-client-reference.md", {
    maxRedirects: 0,
  });
  expect(response.status()).toBe(200);
  expect(response.headers()["location"]).toBeUndefined();
});

test("the current dev page's Markdown copy is not redirected to the Prisma 7 command", async ({
  request,
}) => {
  const response = await request.get("/docs/cli/dev.md", { maxRedirects: 0 });
  expect(response.status()).toBe(200);
  expect(response.headers()["location"]).toBeUndefined();
});

test("a URL that was never a page still returns the Markdown 404", async ({ request }) => {
  const response = await request.get("/docs/about/prisma-docs/whats-new-in-prisma-docs.md", {
    maxRedirects: 0,
  });
  expect(response.status()).toBe(404);
  expect(await response.text()).toMatch(/^# Not found/);
});

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
