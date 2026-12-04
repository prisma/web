/**
 * Makes every docs redirect answer the page's Markdown copy too: `<old>.md`
 * redirects to `<new>.md` with the same status, query handling and host
 * behaviour as `<old>` to `<new>`.
 *
 * Why the redirect rule itself has to match `.md`: redirects run before every
 * rewrite, including the `/:path*.md` -> `/llms.mdx/:path*` rewrite in
 * next.config.mjs, and never see a rewritten path. A `has`/`missing` condition
 * cannot test "this path is a redirect source" either. So without this, a
 * redirect source such as `/old` does not match `/old.md`, which falls through
 * to the Markdown route and returns 404. One `.md` rule per redirect is not an
 * option: Vercel caps a deployment at 2,048 routes and the docs project is
 * close to it. Instead each rule's source gets the capture `:md(\.md|)`, which
 * matches "" or ".md", and its destination gets `:md` before any `?` or `#`.
 * One rule still makes one route.
 *
 * Next.js (16.3) rejects two adjacent destination parameters (`:db:md`,
 * `:path*:md`: "Must have text between two parameters"). So a `/:path*` tail
 * carried into the destination becomes `:path(/.*|\.md|)`, which carries the
 * `.md` inside the one parameter, a carried tail with its own pattern is
 * widened to accept `.md`, and a destination that ends in another parameter
 * gets a separate `:md(\.md)` rule placed before its HTML rule. The docs root
 * gets one too: its Markdown copy is /docs/index.md, not /docs.md. So does a
 * tail carried to another host or a non-docs path, so `.md` is not carried there.
 *
 * Used by apps/docs/next.config.mjs (at config time),
 * apps/docs/scripts/sync-markdown-redirects.mjs (which writes vercel.json),
 * apps/docs/scripts/generate-docs.ts, the redirect readers
 * (apps/docs/scripts/audit-redirects.mjs, scripts/redirect-tables.ts and
 * scripts/fix-internal-links.ts) and the tests.
 */

/** Matches "" or ".md"; the group always takes part, so `:md` is always set. */
export const MARKDOWN_SUFFIX = ":md(\\.md|)";
/** A separate rule, for the shapes `:md` cannot express. */
export const MARKDOWN_ONLY_SUFFIX = ":md(\\.md)";
const WIDENED_TAIL = "(?:\\.md)?)";
const DOCS = "/docs";
/** `.txt`, `.json`, `.md`, `www.google.com`; not `prisma-7.0.0` or `prisma-7.4`. */
const FILE_EXTENSION = /\.[A-Za-z][A-Za-z0-9]*$/;

/** The last parameter of a path-to-regexp source, with a balanced custom pattern. */
function tailParam(source) {
  let end = source.length;
  let modifier = "";
  if (/[*+?]$/.test(source) && !source.endsWith("\\?")) {
    modifier = source[end - 1];
    end -= 1;
  }
  let pattern = null;
  let open = end;
  if (source[end - 1] === ")") {
    let depth = 0;
    for (open = end - 1; open >= 0; open--) {
      if (source[open - 1] === "\\") continue;
      if (source[open] === ")") depth++;
      else if (source[open] === "(" && --depth === 0) break;
    }
    pattern = source.slice(open + 1, end - 1);
  }
  const name = /:(\w+)$/.exec(source.slice(0, open));
  return name ? { name: name[1], pattern, modifier, start: name.index } : null;
}

function splitDestination(destination) {
  const at = destination.search(/[?#]/);
  return at === -1 ? [destination, ""] : [destination.slice(0, at), destination.slice(at)];
}

/**
 * The rule, rewritten so it also answers its `.md` form, plus a twin placed
 * before it where one rule cannot express both. Rules outside /docs, rules
 * with `has`/`missing` or `basePath: false`, and file-like or fragment sources
 * are returned as they were written. So are trailing-slash sources: their `.md`
 * form would be the URL without the slash, and www.prisma.io strips a trailing
 * slash (308) before these rules run, so such a rule only ever answers HTML.
 */
export function withMarkdownSuffix(rule, { basePath = "" } = {}) {
  const { source, destination } = rule;
  if (rule.has || rule.missing || rule.basePath === false) return [rule];
  if (!`${basePath}${source}`.startsWith(`${DOCS}/`)) return [rule];
  if (source.includes("#") || source.endsWith("/") || FILE_EXTENSION.test(source.split("/").at(-1)))
    return [rule];
  if (/:md(?!\w)/.test(source) || /:md(?!\w)/.test(destination))
    throw new Error(`${source}: :md is reserved; strip the table first`);

  const [path, rest] = splitDestination(destination);
  const absolute = /^[a-z][a-z0-9+.-]*:\/\//i.test(destination);
  const fullPath = absolute ? null : `${basePath}${path}`;
  const isRoot = fullPath === DOCS || fullPath === `${DOCS}/`;
  const isDocsPage =
    fullPath !== null &&
    fullPath.startsWith(`${DOCS}/`) &&
    !path.endsWith("/") &&
    !FILE_EXTENSION.test(path.split("/").at(-1));
  const tail = tailParam(source);
  const carried = tail !== null && new RegExp(`:${tail.name}[*+?]?$`).test(path);

  if (carried) {
    // Never carry `.md` to another host or a file: the twin answers `x.md`
    // with the HTML destination of `x`, as for a destination without a parameter.
    if (!isDocsPage) return [{ ...rule, source: `${source}${MARKDOWN_ONLY_SUFFIX}` }, rule];
    const { name, pattern, modifier, start } = tail;
    if (
      pattern === null &&
      (modifier === "*" || modifier === "?") &&
      source[start - 1] === "/" &&
      path.endsWith(`/:${name}${modifier}`)
    ) {
      // `/a/:p*` also answers the bare `/a`, so `/a.md` needs the slash inside
      // the capture. This also drops Vercel's trailing-slash hop for `/a`.
      const any = modifier === "*" ? "/.*" : "/[^/]+";
      return [
        {
          ...rule,
          source: `${source.slice(0, start - 1)}:${name}(${any}|\\.md|)`,
          destination: `${path.slice(0, -`/:${name}${modifier}`.length)}:${name}${rest}`,
        },
      ];
    }
    // `:p` and `:p+` already capture `x.md` and carry it across.
    if (pattern === null) return [rule];
    return [
      {
        ...rule,
        source: `${source.slice(0, start)}:${name}((?:${pattern})${WIDENED_TAIL}${modifier}`,
      },
    ];
  }
  if (isDocsPage) {
    if (/:\w+(\(.*\))?[*+?]?$/.test(path))
      return [
        { ...rule, source: `${source}${MARKDOWN_ONLY_SUFFIX}`, destination: `${path}.md${rest}` },
        rule,
      ];
    return [{ ...rule, source: `${source}${MARKDOWN_SUFFIX}`, destination: `${path}:md${rest}` }];
  }
  if (isRoot)
    return [
      {
        ...rule,
        source: `${source}${MARKDOWN_ONLY_SUFFIX}`,
        destination: `${basePath === DOCS ? "" : DOCS}/index.md${rest}`,
      },
      rule,
    ];
  // Another host, a same-site path outside /docs, or a file: the `.md` URL
  // gets exactly the HTML redirect and is never turned into a `.md` URL.
  return [{ ...rule, source: `${source}${MARKDOWN_SUFFIX}` }];
}

export function withMarkdownSuffixes(rules, options) {
  return rules.flatMap((rule) => withMarkdownSuffix(rule, options));
}

/** The exact inverse of `withMarkdownSuffixes`: the HTML-only rules. */
export function stripMarkdownSuffixes(rules) {
  return rules
    .filter((rule) => !rule.source.endsWith(MARKDOWN_ONLY_SUFFIX))
    .map((rule) => {
      const { source, destination } = rule;
      if (source.endsWith(MARKDOWN_SUFFIX))
        return {
          ...rule,
          source: source.slice(0, -MARKDOWN_SUFFIX.length),
          destination: destination.replace(/:md(?=[?#]|$)/, ""),
        };
      const slash = /:(\w+)\((\/\.\*|\/\[\^\/\]\+)\|\\\.md\|\)$/.exec(source);
      if (slash) {
        const modifier = slash[2] === "/.*" ? "*" : "?";
        return {
          ...rule,
          source: `${source.slice(0, slash.index)}/:${slash[1]}${modifier}`,
          destination: destination.replace(
            new RegExp(`:${slash[1]}(?=[?#]|$)`),
            `/:${slash[1]}${modifier}`,
          ),
        };
      }
      const widened = source.replace(/\(\(\?:(.*)\)\(\?:\\\.md\)\?\)([*+?]?)$/, "($1)$2");
      return widened === source ? rule : { ...rule, source: widened };
    });
}
