import { type Page, expect, test } from "@playwright/test";

const PATH = "/docs/orm/reference/error-reference";
const CODE = "CONTRACT.IDENTIFIER_INVALID";

/** The article's text, and how many headings, links and code elements it has. */
const contentOf = (page: Page) =>
  page
    .locator("article .prose")
    .first()
    .evaluate((article) => ({
      text: article.textContent,
      counts: ["h2", "h3", "p", "li", "a", "code", "table"].map(
        (tag) => article.querySelectorAll(tag).length,
      ),
    }));

// The article's prose is sent as HTML and as one compressed string that the
// browser rebuilds it from (src/lib/pack-article.ts). Both must be the same.
test("the error reference is complete without JavaScript and unchanged with it", async ({
  browser,
}) => {
  const withoutScripts = await browser.newContext({ javaScriptEnabled: false });
  const served = await withoutScripts.newPage();
  await served.goto(PATH);
  const content = await contentOf(served);
  expect(content.text.length).toBeGreaterThan(400_000);
  await withoutScripts.close();

  const context = await browser.newContext({ permissions: ["clipboard-write"] });
  const page = await context.newPage();
  await page.goto(PATH);
  // A heading's copy button works only once React has taken over the article.
  const button = page.locator(`h3[id="${CODE}"] .heading-copy-link`);
  await expect(async () => {
    await button.dispatchEvent("click");
    await expect(button).toHaveAttribute("data-checked", "true", { timeout: 500 });
  }).toPass();
  await expect(button).not.toHaveAttribute("data-checked", "true");
  const { text, counts } = await contentOf(page);
  expect(counts).toEqual(content.counts);
  // Compared as a boolean: a failure would otherwise print 650 KB of text.
  expect(text === content.text).toBe(true);
  await context.close();
});

// The page grows with every Prisma ORM release, so this checks that the prose is
// sent once rather than holding the page to a size.
test("the error reference sends its prose once", async ({ page, request }) => {
  await page.goto(PATH);
  const sentence = await page
    .locator(`h3[id="${CODE}"] + p`)
    .evaluate((entry) => entry.textContent.match(/[\w ,-]{40,}/)?.[0]);
  expect(sentence).toBeTruthy();
  const response = await (await request.get(PATH)).text();
  expect(response.split(sentence!)).toHaveLength(2);
});

test("the error reference opens from a link inside the docs", async ({ page }) => {
  await page.goto("/docs/orm/reference/orm-client");
  await page.evaluate(() => Object.assign(window, { sameDocument: true }));
  await page.locator(`article a[href*="${PATH}"]`).first().click();
  await expect(page.locator(`h3[id="${CODE}"]`)).toHaveText(CODE);
  expect(await page.evaluate(() => "sameDocument" in window)).toBe(true);
});

// `:id` is remark-directive syntax; see src/lib/remark-literal-colons.ts.
test("a colon followed by a word stays on the page", async ({ page }) => {
  await page.goto("/docs/guides/frameworks/express");
  await expect(page.locator("article").getByText("add GET /api/users/:id that")).toBeVisible();
});
