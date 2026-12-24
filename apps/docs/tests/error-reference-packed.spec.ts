import { type Page, expect, test } from "@playwright/test";

const PATH = "/docs/orm/reference/error-reference";
const CODE = "CONTRACT.IDENTIFIER_INVALID";

/** The article's HTML, without what React itself changes when it takes over a page. */
async function articleHtml(page: Page) {
  const html = await page.locator("article .prose").first().innerHTML();
  return html.replaceAll("<!-- -->", "").replace(/ tabindex="-?\d"/g, "");
}

// The article's prose is sent as HTML and as one compressed string that the
// browser rebuilds it from (src/lib/pack-article.ts). Both must be the same.
test("the error reference is complete without JavaScript and unchanged with it", async ({
  browser,
}) => {
  const withoutScripts = await browser.newContext({ javaScriptEnabled: false });
  const served = await withoutScripts.newPage();
  await served.goto(PATH);
  const html = await articleHtml(served);
  expect(html.length).toBeGreaterThan(500_000);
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
  // Compared as a boolean: a failure would otherwise print 900 KB of HTML.
  expect((await articleHtml(page)) === html).toBe(true);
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
