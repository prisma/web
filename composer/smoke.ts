import assert from "node:assert/strict";
import { dev, type DevSession } from "@prisma/composer/control";
import config from "../prisma.config.ts";
import { setTimeout as delay } from "node:timers/promises";
import { existsSync, readFileSync, createReadStream } from "node:fs";
import { readdir, stat } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { staticManifestPath, type StaticAssets } from "./static-assets.ts";
import { POSTHOG_API_HOST } from "../packages/ui/src/lib/posthog-config.ts";
import { get as httpGet } from "node:http";
import { assertIndexable } from "./indexability.ts";

let session: DevSession | undefined;
let origin: string | undefined = process.argv[2];
if (!origin) {
  const gateway = new URL("../dist/composer/gateway/", import.meta.url);
  assert.equal(existsSync(new URL("routing.json", gateway)), false, "no precompiled routing plan");
  for (const name of ["site", "docs"])
    assert.equal(
      readFileSync(new URL(`sites/${name}/vercel.json`, gateway), "utf8"),
      readFileSync(new URL(`../apps/${name}/vercel.json`, import.meta.url), "utf8"),
      `${name}: gateway must ship original Vercel config`,
    );
  for (const name of ["site"])
    assert.equal(
      readFileSync(new URL(`sites/${name}/routes-manifest.json`, gateway), "utf8"),
      readFileSync(new URL(`../apps/${name}/.next/routes-manifest.json`, import.meta.url), "utf8"),
      `${name}: gateway must ship original Next manifest`,
    );
  const result = await dev({
    entry: "module.ts",
    config: { value: config.composer!, file: "prisma.config.ts" },
  });
  if (!result.ok) throw new Error(`${result.failure.code}: ${result.failure.message}`);
  session = result.value;
  origin = session.endpoints.find((endpoint) => endpoint.address === "gateway")?.url;
  assert.ok(origin, "Composer must report the gateway endpoint");
}

// Deployment can finish before Compute routes a newly promoted service.
// Initial landing-page probes also wait for transient 404s, for at most two
// minutes. Other requests retain strict 404 checks; application 500s still fail.
async function get(url: URL, init?: RequestInit, startup = false): Promise<Response> {
  const deadline = Date.now() + (startup ? 120_000 : 60_000);
  for (;;) {
    try {
      const response = await fetch(url, {
        ...init,
        signal: init?.signal ?? AbortSignal.timeout(10_000),
      });
      const pending = [502, 503].includes(response.status) || (startup && response.status === 404);
      if (!pending || Date.now() >= deadline) return response;
      await response.body?.cancel();
    } catch (error) {
      if (Date.now() >= deadline) throw error;
    }
    await delay(startup ? 1000 : 200);
  }
}

try {
  const expectedRelease =
    process.env.WEB_EXPECTED_RELEASE ?? process.env.GITHUB_SHA ?? (session ? "local" : undefined);
  let retained: StaticAssets | undefined;
  for (let attempt = 0; attempt < 120; attempt++) {
    const response = await get(new URL(staticManifestPath, origin), undefined, true);
    assert.equal(response.status, 200, "gateway: public static retention manifest");
    const candidate = (await response.json()) as StaticAssets;
    if (
      candidate.version === 1 &&
      candidate.release &&
      (!expectedRelease || candidate.release === expectedRelease)
    ) {
      retained = candidate;
      break;
    }
    await delay(1000);
  }
  assert.ok(retained, "gateway: expected deployed release must become active");
  assert.ok([300, 86_400].includes(retained.blogStaleSeconds));
  let documentVary: string | null = null;
  for (const path of ["/", "/docs/composer", "/blog", "/handbook", "/eclipse"]) {
    const response: Response = await get(
      new URL(path, origin),
      { headers: { accept: "text/html" } },
      true,
    );
    assert.equal(response.status, 200, `${path}: expected a working page`);
    for (const name of [
      "x-composer-public-document",
      "x-nextjs-cache",
      "x-nextjs-prerender",
      "x-nextjs-stale-time",
      "x-powered-by",
    ])
      assert.equal(response.headers.has(name), false, `${path}: leaked ${name}`);
    assert.equal(
      new URL(response.url).origin,
      new URL(origin).origin,
      `${path}: escaped the local stack`,
    );
    const html = await response.text();
    if (process.env.WEB_REQUIRE_INDEXABLE === "1") assertIndexable(response.headers, html, path);
    if (path === "/docs/composer") {
      documentVary = response.headers.get("vary");
    }
    if (path === "/blog") {
      const media = [
        ...new Set(
          [...html.matchAll(/<img\b[^>]*\bsrc="([^"]*\?[^"]*__asset=[a-f0-9]{64}[^"]*)"/g)].map(
            (match) => match[1].replaceAll("&amp;", "&"),
          ),
        ),
      ];
      assert.ok(media.length > 0, "blog: missing content-versioned images");
      for (const src of media.slice(0, 2)) {
        const url = new URL(src, origin);
        const image = await get(url, { headers: { "accept-encoding": "identity" } });
        assert.equal(image.status, 200);
        assert.match(image.headers.get("cache-control") ?? "", /max-age=31536000, immutable/);
        assert.match(image.headers.get("cdn-cache-control") ?? "", /max-age=31536000, immutable/);
        assert.equal(
          createHash("sha256")
            .update(Buffer.from(await image.arrayBuffer()))
            .digest("hex"),
          url.searchParams.get("__asset"),
        );
        url.searchParams.set("__asset", "previous-release");
        const old = await get(url, { redirect: "manual" });
        assert.equal(old.status, 307);
        assert.equal(old.headers.get("cache-control"), "no-store");
        assert.equal(old.headers.get("location"), src);
      }
      console.log(
        "PASS blog: immutable content versions, exact media bytes and uncached old-version redirects",
      );
    }
    if (path === "/" || path === "/docs/composer") {
      assert.ok(html.includes("brand-grain"), `${path}: missing brand grain`);
      const urls: Set<string> = new Set<string>(
        [...html.matchAll(/(?:src|srcset)="([^" ]*texture\.[^" ]+)"/gi)].map(
          (match): string => new URL(match[1].replaceAll("&amp;", "&"), origin).href,
        ),
      );
      for (const format of ["avif", "jpg"]) {
        const src: string | undefined = [...urls].find((value) =>
          new URL(value, origin).pathname.endsWith(`.${format}`),
        );
        assert.ok(src, `${path}: missing baked ${format} grain`);
        const image = await get(new URL(src, origin));
        assert.equal(image.status, 200, `Missing baked asset: ${src}`);
        assert.equal(
          image.headers.get("content-type"),
          format === "avif" ? "image/avif" : "image/jpeg",
        );
        assert.match(image.headers.get("cache-control") ?? "", /immutable/);
        assert.ok(
          (await image.arrayBuffer()).byteLength < (format === "avif" ? 60_000 : 150_000),
          `${path}: grain budget exceeded`,
        );
      }
      console.log(`PASS ${path}: immutable baked grain, AVIF and JPEG fallback`);
    }
    if (path === "/docs/composer" || path === "/blog") {
      // Next can emit resource hints as HTTP Link headers rather than tags.
      const hints: string[] = [
        ...[...html.matchAll(/<link\b[^>]+>/g)]
          .map((match) => match[0])
          .filter((tag) => tag.includes('rel="preload"') && tag.includes('as="font"'))
          .map((tag) => tag.match(/href="([^"]+)"/)![1]),
        ...[...(response.headers.get("link") ?? "").matchAll(/<([^>]+)>([^,]*)/g)]
          .filter((entry) => /rel="?preload"?/.test(entry[2]) && /as="?font"?/.test(entry[2]))
          .map((entry) => entry[1]),
      ];
      const cssUrls = new Set<string>();
      for (const match of html.matchAll(/<link[^>]*href="([^"]+\.css(?:\?[^"]*)?)"[^>]*>/g)) {
        const css = await get(new URL(match[1].replaceAll("&amp;", "&"), origin));
        const text = await css.text();
        for (const asset of text.matchAll(/url\(["']?([^\s)"']+\.woff2)["']?\)/g))
          cssUrls.add(new URL(asset[1], css.url).href);
      }
      for (const name of path === "/blog"
        ? ["SoraVF_latin"]
        : ["InterVariable-latin.", "MonaSansMonoVF"]) {
        const fontPath: string | undefined = hints.find((url) => url.includes(name));
        assert.ok(fontPath, `${path}: missing critical font hint: ${name}`);
        const fontUrl = new URL(fontPath, origin);
        const font = await get(fontUrl);
        assert.equal(font.status, 200);
        assert.ok((await font.arrayBuffer()).byteLength < 180_000);
        assert.ok(cssUrls.has(fontUrl.href), `${path}: preload/CSS URL mismatch: ${fontUrl.href}`);
      }
      console.log(`PASS ${path}: matching critical font preloads and subset budget`);
    }
    assert.match(html, /<html/);
    if (["/", "/blog", "/docs/composer"].includes(path)) {
      assert.equal(response.headers.get("x-composer-release"), retained.release);
      assert.equal(
        response.headers.get("cdn-cache-control"),
        `public, max-age=60, stale-while-revalidate=${path === "/blog" ? retained.blogStaleSeconds : 300}`,
        path,
      );
      assert.equal(response.headers.get("cache-control"), "public, max-age=0", path);
    }
    if (["/", "/docs/composer", "/blog"].includes(path)) {
      assert.ok(response.headers.get("content-security-policy"), `${path}: missing CSP`);
      assert.equal(response.headers.get("x-content-type-options"), "nosniff", path);
    }
    const asset = html.match(/(?:src|href)="([^"]*\/_next\/static\/[^"]+)"/);
    assert.ok(asset, `${path}: expected a Next.js asset`);
    const assetResponse: Response = await get(new URL(asset[1].replaceAll("&amp;", "&"), origin));
    assert.equal(assetResponse.status, 200, `${path}: static asset failed`);
    assert.ok((await assetResponse.arrayBuffer()).byteLength > 0);
    console.log(`PASS ${path} + static asset`);
  }
  const markdown = await get(new URL("/docs/composer.md", origin));
  assert.equal(markdown.status, 200);
  assert.match(markdown.headers.get("content-type") ?? "", /text\//);
  console.log("PASS docs Markdown");
  // Compute's application directory is read-only: optimized images must use
  // the bounded memory handler, and a CDN must honor their Accept variants.
  const optimizedImage = new URL("/_next/image?url=%2Fbrand%2Ftexture.jpg&w=640&q=75", origin);
  const docsImage = new URL(
    "/docs/_next/image?url=%2Fdocs%2Fimg%2Fbrand%2Ftexture.jpg&w=640&q=75",
    origin,
  );
  for (const image of [optimizedImage, docsImage])
    for (const format of ["webp", "jpeg"]) {
      let previous: string | undefined;
      for (let attempt = 0; attempt < 3; attempt++) {
        const response = await get(image, { headers: { accept: `image/${format}` } });
        assert.equal(response.status, 200);
        assert.equal(response.headers.get("content-type"), `image/${format}`);
        const digest = createHash("sha256")
          .update(Buffer.from(await response.arrayBuffer()))
          .digest("hex");
        if (previous) assert.equal(digest, previous, "image bytes changed between cache reads");
        previous = digest;
        assert.equal(
          response.headers.has("x-nextjs-cache"),
          false,
          "image responses must not expose Next cache markers",
        );
        assert.match(response.headers.get("vary") ?? "", /accept/i);
        assert.match(response.headers.get("cache-control") ?? "", /public/i);
      }
    }
  console.log(
    "PASS optimized images: stable bytes, public cache policy and separate WebP/JPEG variants",
  );
  // Exercise original public files served by Next, including the largest file.
  // Select representatives from the checkout, without a runtime media catalog.
  const publicDir = fileURLToPath(new URL("../apps/blog/public/", import.meta.url));
  const files = await Promise.all(
    (await readdir(publicDir, { recursive: true, withFileTypes: true }))
      .filter((entry) => entry.isFile())
      .map(async (entry) => {
        const source = path.join(entry.parentPath, entry.name);
        return { source, path: path.relative(publicDir, source), bytes: (await stat(source)).size };
      }),
  );
  files.sort((a, b) => a.bytes - b.bytes || a.path.localeCompare(b.path));
  const media = new Set(
    [".svg", ".png", ".jpg", ".gif", ".webp", ".mp4"]
      .map((ext) => files.find((file) => file.bytes > 32 && path.extname(file.path) === ext))
      .filter((file) => file !== undefined),
  );
  assert.ok(files.length > 0, "expected original public blog files");
  media.add(files.at(-1)!);
  for (const file of media) {
    const url = new URL(
      `/blog/${file.path.split(path.sep).map(encodeURIComponent).join("/")}`,
      origin,
    );
    const headers = { "accept-encoding": "identity" };
    // Full public files can take longer than a page from a distant client.
    const response = await get(url, { headers, signal: AbortSignal.timeout(120_000) });
    assert.equal(response.status, 200, file.path);
    assert.equal(
      response.headers.get("content-length"),
      String(file.bytes),
      `${file.path}: streamed GET length`,
    );
    assert.match(
      response.headers.get("cdn-cache-control") ?? "",
      /^public, max-age=60, stale-while-revalidate=300(?:, no-transform)?$/,
      file.path,
    );
    const bytes = Buffer.from(await response.arrayBuffer());
    const hash = createHash("sha256");
    for await (const chunk of createReadStream(file.source)) hash.update(chunk);
    assert.equal(createHash("sha256").update(bytes).digest("hex"), hash.digest("hex"), file.path);
    assert.equal(response.headers.get("x-content-type-options"), "nosniff", file.path);
    assert.ok(response.headers.get("content-security-policy"), file.path);
    const partial = await get(url, { headers: { ...headers, range: "bytes=0-15" } });
    assert.equal(partial.status, 206, file.path);
    assert.deepEqual(Buffer.from(await partial.arrayBuffer()), bytes.subarray(0, 16), file.path);
    const head = await get(url, { method: "HEAD", headers });
    assert.equal(head.status, 200, file.path);
    assert.equal(head.headers.get("content-length"), String(file.bytes), file.path);
    const cached = await get(url, {
      // Node fetch otherwise adds a forced-reload no-cache header when an ETag
      // is supplied; Next correctly returns 200 for that request instead of 304.
      cache: "no-cache",
      headers: { ...headers, "if-none-match": response.headers.get("etag")! },
    });
    assert.equal(cached.status, 304, file.path);
    console.log(`PASS ${file.path} original media, headers, ranges, HEAD and cache validation`);
  }
  for (const [source, destination] of [
    ["/accelerate", "/docs/accelerate"],
    ["/docs/showcase", "/customers"],
    ["/docs/about/prisma", "/company"],
    ["/docs//showcase", "/docs/showcase"],
  ]) {
    const legacy = await get(new URL(`${source}?ref=a&ref=b&value=a%2Fb`, origin), {
      redirect: "manual",
    });
    assert.equal(legacy.status, 308, source);
    const location = new URL(legacy.headers.get("location")!, origin);
    assert.equal(location.pathname, destination, source);
    assert.equal(location.origin, new URL(origin).origin, source);
    assert.deepEqual(location.searchParams.getAll("ref"), ["a", "b"], source);
    assert.equal(location.searchParams.get("value"), "a/b", source);
  }
  console.log("PASS Vercel redirects, repeated query values, and URL normalization");

  if (session) {
    // Exercise real host-dependent Next redirects locally. Cloud ingress must
    // separately accept each registered hostname; spoofing Host cannot test it.
    // Bypass the emulator's own routing proxy, which rewrites Host itself.
    const state = JSON.parse(
      readFileSync(
        path.join(process.env.PRISMA_COMPOSER_EMULATORS_DIR!, "compute/instances.json"),
        "utf8",
      ),
    ) as {
      instances: Record<string, { labels: Record<string, string>; port: number; status: string }>;
    };
    const gateway = Object.values(state.instances).find(
      (instance) =>
        instance.status === "running" &&
        instance.labels["composer.directory"] === process.cwd() &&
        instance.labels["composer.app"] === "web" &&
        instance.labels["composer.address"] === "gateway",
    );
    assert.ok(gateway);
    for (const [host, path, status, destination] of [
      ["prisma.io", "/pricing", 308, "https://www.prisma.io/pricing"],
      ["docs.prisma.io", "/", 308, "https://www.prisma.io/docs"],
      ["blog.prisma.io", "/", 307, "https://www.prisma.io/blog"],
    ] as const) {
      const response = await new Promise<{ status: number; location?: string }>(
        (resolve, reject) => {
          const request = httpGet(
            `http://127.0.0.1:${gateway.port}${path}?ref=cutover`,
            { headers: { host } },
            (response) => {
              response.resume();
              resolve({ status: response.statusCode!, location: response.headers.location });
            },
          );
          request.once("error", reject);
          request.setTimeout(10_000, () =>
            request.destroy(new Error("Host redirect probe timed out")),
          );
        },
      );
      assert.equal(response.status, status, host);
      assert.equal(response.location, `${destination}?ref=cutover`, host);
    }
    console.log(
      "PASS canonical-host redirect rules (binding/TLS still require final-host verification)",
    );
  }

  const retired = [
    "/blog/performance-engineering-aeduv0rei0jk",
    "/blog/prisma-studio-3rtf78dg99fe",
    "/blog/prisma-the-complete-orm-inw24qjeawmb",
    "/docs/postgres/iac/alchemy",
    "/docs/prisma-orm",
  ];
  const locations = new Set<string>();
  for (const path of ["/blog/sitemap.xml", "/docs/sitemap.xml"]) {
    const response = await get(new URL(path, origin));
    assert.equal(response.status, 200, path);
    for (const match of (await response.text()).matchAll(/<loc>([^<]+)<\/loc>/g))
      locations.add(new URL(match[1]).pathname);
  }
  for (const path of retired)
    assert.equal(locations.has(path), false, `${path}: redirect stub in sitemap`);
  for (const path of [
    "/docs/cli/v7/dev",
    "/docs/compute/alchemy",
    "/docs/orm/v7/reference/prisma-cli-reference",
    "/docs/guides/integrations/vercel-deployment",
    "/docs/prisma-postgres/quickstart/prisma-orm",
    "/docs/orm/v6/overview/introduction/why-prisma",
    "/docs/studio/getting-started",
    "/blog",
  ])
    assert.ok(locations.has(path), `${path}: canonical destination missing from sitemap`);
  console.log("PASS audited sitemap redirects removed and canonical destinations retained");
  // Older permanent redirects answered these current pages ahead of them.
  for (const path of ["/docs/cli/dev", "/docs/orm/reference", "/docs/guides/deployment/vercel"]) {
    assert.ok(locations.has(path), `${path}: current page missing from sitemap`);
    for (const url of [path, `${path}.md`]) {
      const response = await get(new URL(url, origin), { redirect: "manual" });
      assert.equal(response.status, 200, `${url}: must serve the current page, not redirect`);
      await response.body?.cancel();
    }
  }
  console.log(
    "PASS current /docs/cli/dev, /docs/orm/reference and /docs/guides/deployment/vercel pages listed and not redirected",
  );

  for (const [path, status] of [
    ["/blog/fullstack-remix-prisma-mongodb-1-7d0bftxbmb6r", 200],
    ["/blog/fullstack-remix-prisma-mongodb-1-7D0BfTXBmB6r", 308],
  ] as const) {
    const response = await get(new URL(path, origin), { redirect: "manual" });
    assert.equal(response.status, status, `${path}: case-sensitive redirect parity`);
    await response.body?.cancel();
  }
  for (const path of [
    "/sitemap.xml",
    "/docs/sitemap.xml",
    "/llms.txt",
    "/docs/llms.txt",
    "/blog/llms.txt",
  ]) {
    const response = await get(new URL(path, origin));
    assert.equal(response.status, 200, path);
    assert.match(
      response.headers.get("cdn-cache-control") ?? "",
      /^public, max-age=60, stale-while-revalidate=300$/,
      path,
    );
    assert.equal(response.headers.get("cache-control"), "public, max-age=0", path);
    await response.body?.cancel();
  }
  for (const path of [
    "/docs-static/_next/static/cutover-not-found.js",
    "/blog/_next/static/cutover-not-found.js",
  ]) {
    const response = await get(new URL(path, origin));
    assert.equal(response.status, 404, path);
    assert.ok((await response.arrayBuffer()).byteLength < 1000, path);
  }
  const staticEntry = Object.entries(retained.assets).find(
    ([, file]) => file.current && file.brotliBytes !== undefined,
  );
  assert.ok(staticEntry, "gateway must ship precompressed static text");
  const impossible = await get(new URL(staticEntry[0], origin), {
    headers: { range: "bytes=999999999999-" },
  });
  assert.equal(impossible.status, 416);
  assert.equal(impossible.headers.get("content-range"), `bytes */${staticEntry[1].bytes}`);
  await impossible.body?.cancel();
  console.log(
    "PASS case-sensitive redirects, bounded document TTLs, range rejection and small static misses",
  );

  if (
    process.env.WEB_REQUIRE_INTEGRATIONS === "1" ||
    process.env.COMPOSER_INTEGRATIONS?.split(",").some((name) => name.trim() === "mixedbread")
  ) {
    for (const path of ["/api/search", "/docs/api/search", "/blog/api/search"]) {
      const response = await get(new URL(`${path}?query=Prisma`, origin));
      assert.equal(response.status, 200, `${path}: search must be configured and reachable`);
      const results = await response.json();
      assert.ok(Array.isArray(results) && results.length > 0, `${path}: expected search results`);
    }
    console.log("PASS site/docs/blog search integrations");
  }
  if (process.env.NEXT_PUBLIC_POSTHOG_KEY) {
    // Fetch configuration only; do not capture synthetic analytics events.
    const response = await fetch(`${POSTHOG_API_HOST}/flags/?v=2`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        token: process.env.NEXT_PUBLIC_POSTHOG_KEY,
        distinct_id: "web-deployment-config-check",
      }),
      signal: AbortSignal.timeout(15_000),
    });
    assert.equal(response.status, 200, "PostHog public configuration endpoint");
    assert.equal(typeof (await response.json()), "object");
    console.log("PASS pinned PostHog configuration endpoint (no captured event)");
  } else if (process.env.WEB_REQUIRE_INTEGRATIONS === "1") {
    assert.fail("Production analytics key missing from smoke environment");
  }

  const siteRedirect = await get(new URL("/docs/1.0/example?ref=a&ref=b", origin), {
    redirect: "manual",
  });
  assert.equal(siteRedirect.status, 308);
  const siteLocation = new URL(siteRedirect.headers.get("location")!, origin);
  assert.equal(siteLocation.origin, "https://v1.prisma.io");
  assert.equal(siteLocation.pathname, "/docs/1.0/example");
  assert.deepEqual(siteLocation.searchParams.getAll("ref"), ["a", "b"]);
  console.log("PASS site Next redirect before docs dispatch");

  const blogRedirect = await get(new URL("/blog?tag=orm&page=2&ref=a&ref=b", origin), {
    redirect: "manual",
  });
  assert.equal(blogRedirect.status, 308);
  const blogLocation = new URL(blogRedirect.headers.get("location")!, origin);
  assert.equal(blogLocation.pathname, "/blog/tag/orm/page/2");
  assert.deepEqual(blogLocation.searchParams.getAll("ref"), ["a", "b"]);
  console.log("PASS blog query-conditional Next redirect");

  for (const pathname of ["/orm", "/docs/composer", "/blog/prisma-orm-8-nestjs"]) {
    const response = await get(new URL(pathname, origin), { headers: { accept: "text/markdown" } });
    assert.equal(response.status, 200, pathname);
    assert.match(response.headers.get("content-type") ?? "", /text\/(markdown|plain)/, pathname);
    assert.ok((await response.text()).length > 0, pathname);
    if (pathname === "/docs/composer") assert.equal(response.headers.get("vary"), documentVary);
  }
  console.log("PASS site/docs/blog Markdown negotiation through Next middleware");
  const navigation = await get(new URL("/docs/composer", origin), {
    headers: { rsc: "1", accept: "text/x-component" },
    redirect: "manual",
  });
  assert.ok(documentVary, "docs HTML must declare negotiation inputs");
  assert.equal(navigation.headers.get("vary"), documentVary);
  assert.equal(navigation.headers.get("cdn-cache-control"), "no-store");
  await navigation.arrayBuffer();
  console.log("PASS one Vary schema for HTML, Markdown and uncached navigation");

  // Include content from different docs trees, rather than only a landing page.
  for (const pathname of [
    "/blog/prisma-orm-8-nestjs",
    "/docs/composer/getting-started",
    "/docs/composer/porting-an-app",
    "/docs/orm/v7/reference/prisma-schema-reference",
    "/docs/orm/v6/reference/prisma-client-reference",
  ]) {
    const response = await get(new URL(pathname, origin), { headers: { accept: "text/html" } });
    assert.equal(response.status, 200, pathname);
    assert.equal(
      new URL(response.url).origin,
      new URL(origin).origin,
      `${pathname}: escaped the local stack`,
    );
    assert.match(await response.text(), /<html/);
    assert.equal(
      response.headers.get("cdn-cache-control"),
      `public, max-age=60, stale-while-revalidate=${pathname.startsWith("/blog/") ? retained.blogStaleSeconds : 300}`,
      pathname,
    );
  }
  console.log("PASS blog and current/legacy docs articles");

  if (session && (process.platform === "linux" || process.platform === "darwin")) {
    // The pinned SDK's isolated emulator records child PIDs here. These are the Bun
    // website processes, not the larger developer-side build/assembly process.
    const state: {
      instances: Record<string, { labels: Record<string, string>; pid: number; status: string }>;
    } = JSON.parse(
      readFileSync(
        path.join(process.env.PRISMA_COMPOSER_EMULATORS_DIR!, "compute/instances.json"),
        "utf8",
      ),
    );
    const services = Object.values(state.instances).filter(
      (service) =>
        service.status === "running" &&
        service.labels["composer.app"] === "web" &&
        service.labels["composer.directory"] === process.cwd(),
    );
    assert.equal(services.length, 6, "expected all six local service processes");
    for (const service of services) {
      const name = service.labels["composer.address"];
      const rss =
        Number(
          execFileSync("ps", ["-o", "rss=", "-p", String(service.pid)], {
            encoding: "utf8",
          }).trim(),
        ) * 1024;
      console.log(`${name}: ${(rss / 1_000_000).toFixed(1)} MB RSS after smoke requests`);
      assert.ok(rss > 0 && rss < 900_000_000, `${name} exceeds the 900 MB runtime memory budget`);
    }
  }
} finally {
  await session?.stop();
}
