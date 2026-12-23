import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const cwd = fileURLToPath(new URL("../", import.meta.url));
function config(composer: boolean) {
  return JSON.parse(
    execFileSync(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        `
    const result = {};
    for (const name of ['site', 'docs', 'blog', 'handbook', 'eclipse']) {
      const { default: exported } = await import('./apps/' + name + '/next.config.mjs');
      const config = typeof exported === 'function' ? await exported('phase-production-server') : exported;
      result[name] = { output: config.output, basePath: config.basePath, assetPrefix: config.assetPrefix, siteOrigin: config.env?.NEXT_PUBLIC_SITE_LINK_ORIGIN };
      result[name].imageCache = { handler: !!config.cacheHandler, custom: config.images?.customCacheHandler === true };
      result[name].routing = { redirects: await config.redirects?.() ?? [], rewrites: await config.rewrites?.() ?? [], headers: await config.headers?.() ?? [] };
      if (name === 'site') result.site.forwards = (await config.rewrites()).beforeFiles.filter(r => /^\\/(docs|blog)(?:[/:.-]|$)/.test(r.source)).length;
    }
    console.log(JSON.stringify(result));
  `,
      ],
      {
        cwd,
        env: {
          ...process.env,
          NODE_ENV: "production",
          COMPOSER_BUILD: composer ? "1" : "",
          NEXT_PUBLIC_SITE_LINK_ORIGIN: undefined,
          NEXT_DOCS_ORIGIN: "https://docs.example",
          NEXT_BLOG_ORIGIN: "https://blog.example",
        },
        encoding: "utf8",
      },
    )
      .trim()
      .split("\n")
      .at(-1)!,
  );
}

test("default production configs preserve Vercel output, paths, and zone rewrites", () => {
  const result = config(false);
  for (const name of ["site", "docs", "blog", "handbook"])
    assert.equal(result[name].output, undefined);
  assert.equal(result.eclipse.output, "export");
  assert.equal(result.eclipse.basePath, undefined);
  assert.equal(result.docs.basePath, "/docs");
  assert.equal(result.blog.basePath, "/blog");
  assert.equal(result.site.forwards, 9);
  assert.deepEqual(result.site.imageCache, { handler: false, custom: false });
  assert.deepEqual(result.docs.imageCache, { handler: false, custom: false });
  // The docs redirects also answer each page's `.md` copy (apps/docs/markdown-redirects.mjs).
  assert.ok(
    result.docs.routing.redirects.some((rule: { source: string }) =>
      rule.source.endsWith(":md(\\.md|)"),
    ),
  );
});

test("Composer builds isolate all five servers and leave cross-zone routing to the gateway", () => {
  const result = config(true);
  for (const name of ["site", "docs", "blog", "handbook", "eclipse"])
    assert.equal(result[name].output, "standalone");
  assert.equal(result.eclipse.basePath, "/eclipse");
  assert.equal(result.eclipse.assetPrefix, "/eclipse-static");
  assert.equal(result.site.forwards, 0);
  assert.deepEqual(result.site.imageCache, { handler: true, custom: true });
  assert.deepEqual(result.docs.imageCache, { handler: true, custom: true });
});

test("links to the site stay on the reader's address only behind the gateway", () => {
  assert.equal(config(true).blog.siteOrigin, "");
  assert.equal(config(false).blog.siteOrigin, undefined);
});

test("Composer preserves each app's declared redirects, headers, and non-zone rewrites", () => {
  const vercel = config(false);
  const composer = config(true);
  for (const name of ["site", "docs", "blog", "handbook", "eclipse"]) {
    const optIns = composer[name].routing.headers.flatMap((rule: { headers: { key: string }[] }) =>
      rule.headers.filter((header) => header.key === "X-Composer-Public-Document"),
    );
    assert.equal(optIns.length, name === "docs" ? 2 : name === "blog" ? 1 : 0, name);
    assert.deepEqual(composer[name].routing.redirects, vercel[name].routing.redirects, name);
    // The only Composer-specific app header opts public MDX documents into
    // the gateway's bounded CDN cache. All existing Vercel headers survive.
    for (const rule of composer[name].routing.headers)
      rule.headers = rule.headers.filter(
        (header: { key: string }) => header.key !== "X-Composer-Public-Document",
      );
    assert.deepEqual(composer[name].routing.headers, vercel[name].routing.headers, name);
    if (name !== "site") {
      assert.deepEqual(composer[name].routing.rewrites, vercel[name].routing.rewrites, name);
    }
  }
  const rewrites = vercel.site.routing.rewrites;
  rewrites.beforeFiles = rewrites.beforeFiles.filter(
    (rule: { source: string }) => !/^\/(docs|blog)(?:[/:.-]|$)/.test(rule.source),
  );
  assert.deepEqual(composer.site.routing.rewrites, rewrites);
});
