import { stripAnsi } from "@/components/terminal-output/ansi";
import { captures } from "@/components/terminal-output/captures";
import { readFileSync } from "node:fs";
import { join } from "node:path";

type OpenApiSpec = {
  paths?: Record<string, Record<string, OpenApiOperation | undefined>>;
};

type OpenApiOperation = {
  summary?: string;
  description?: string;
  parameters?: OpenApiParameter[];
  requestBody?: {
    content?: Record<string, { schema?: JsonSchema } | undefined>;
  };
  responses?: Record<string, { description?: string } | undefined>;
};

type OpenApiParameter = {
  name?: string;
  in?: string;
  description?: string;
  required?: boolean;
  schema?: JsonSchema;
};

type JsonSchema = {
  type?: string | string[];
  description?: string;
  default?: unknown;
  enum?: unknown[];
  properties?: Record<string, JsonSchema | undefined>;
  required?: string[];
  $ref?: string;
};

type ApiPageOperation = {
  path?: string;
  method?: string;
};

let openApiSpecCache: OpenApiSpec | null | undefined;

function getAttribute(attrs: string, name: string) {
  const pattern = new RegExp(
    `${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|\\{\\s*"([^"]*)"\\s*\\}|\\{\\s*'([^']*)'\\s*\\})`,
  );
  const match = attrs.match(pattern);
  return match?.slice(1).find((value) => value !== undefined);
}

function cleanInlineText(value: string | undefined) {
  return value?.replace(/\s+/g, " ").trim();
}

function formatDefaultValue(value: unknown) {
  if (value === undefined) return undefined;
  return typeof value === "string" ? value : JSON.stringify(value);
}

function formatSchemaType(schema: JsonSchema | undefined) {
  if (!schema) return undefined;
  if (schema.$ref) return schema.$ref.split("/").at(-1);
  if (Array.isArray(schema.type)) return schema.type.join(" | ");
  if (schema.type) return schema.type;
  if (schema.enum) return "enum";
  if (schema.properties) return "object";
  return undefined;
}

function getJsonSchema(content: OpenApiOperation["requestBody"] | undefined) {
  return content?.content?.["application/json"]?.schema;
}

function loadOpenApiSpec() {
  if (openApiSpecCache !== undefined) return openApiSpecCache;

  for (const cachePath of [
    join(process.cwd(), "cache", "openapi.json"),
    join(process.cwd(), "apps/docs/cache/openapi.json"),
  ]) {
    try {
      openApiSpecCache = JSON.parse(readFileSync(cachePath, "utf8")) as OpenApiSpec;
      return openApiSpecCache;
    } catch {}
  }

  openApiSpecCache = null;
  return openApiSpecCache;
}

function getOpenApiOperation(path: string, method: string) {
  const spec = loadOpenApiSpec();
  return spec?.paths?.[path]?.[method.toLowerCase()];
}

function formatParameter(parameter: OpenApiParameter) {
  const name = parameter.name ?? "parameter";
  const location = parameter.in ? `${parameter.in}` : "parameter";
  const required = parameter.required ? "required" : "optional";
  const type = formatSchemaType(parameter.schema);
  const details = [location, type, required].filter(Boolean).join(", ");
  const description = cleanInlineText(parameter.description ?? parameter.schema?.description);
  const suffix = description ? `: ${description}` : "";

  return `- \`${name}\`${details ? ` (${details})` : ""}${suffix}`;
}

function formatRequestBody(operation: OpenApiOperation) {
  const schema = getJsonSchema(operation.requestBody);
  const properties = schema?.properties;
  if (!properties) return "";

  const required = new Set(schema.required ?? []);
  const lines = Object.entries(properties).map(([name, property]) => {
    const type = formatSchemaType(property);
    const defaultValue = formatDefaultValue(property?.default);
    const description = cleanInlineText(property?.description);
    const details = [type, required.has(name) ? "required" : "optional"].filter(Boolean).join(", ");
    const metadata = [
      description,
      defaultValue !== undefined ? `Default: \`${defaultValue}\`.` : undefined,
    ].filter(Boolean);

    return `- \`${name}\`${details ? ` (${details})` : ""}${metadata.length > 0 ? `: ${metadata.join(" ")}` : ""}`;
  });

  return lines.length > 0 ? `\n\n#### Request body\n\n${lines.join("\n")}` : "";
}

function formatResponses(operation: OpenApiOperation) {
  const responses = operation.responses;
  if (!responses) return "";

  const lines = Object.entries(responses).map(([status, response]) => {
    const description = cleanInlineText(response?.description);
    return `- \`${status}\`${description ? `: ${description}` : ""}`;
  });

  return lines.length > 0 ? `\n\n#### Responses\n\n${lines.join("\n")}` : "";
}

function parseApiPageOperations(value: string): ApiPageOperation[] {
  const match = value.match(/operations=\{\s*(\[[\s\S]*?\])\s*\}/);
  if (!match) return [];

  try {
    const operations = JSON.parse(match[1]) as ApiPageOperation[];
    return Array.isArray(operations) ? operations : [];
  } catch {
    return [];
  }
}

function formatApiOperation(operation: ApiPageOperation) {
  if (!operation.path || !operation.method) return "";

  const method = operation.method.toUpperCase();
  const apiOperation = getOpenApiOperation(operation.path, operation.method);
  const summary = cleanInlineText(apiOperation?.summary);
  const description = cleanInlineText(apiOperation?.description);
  const parameters = apiOperation?.parameters ?? [];
  const parameterText =
    parameters.length > 0
      ? `\n\n#### Parameters\n\n${parameters.map(formatParameter).join("\n")}`
      : "";
  const requestBodyText = apiOperation ? formatRequestBody(apiOperation) : "";
  const responsesText = apiOperation ? formatResponses(apiOperation) : "";
  const title = summary ? `### ${summary}` : `### ${method} ${operation.path}`;
  const endpoint = `\`${method} ${operation.path}\``;

  return `${title}\n\n${endpoint}${description ? `\n\n${description}` : ""}${parameterText}${requestBodyText}${responsesText}`;
}

function formatApiPage(value: string) {
  const operations = parseApiPageOperations(value);
  const text = operations.map(formatApiOperation).filter(Boolean).join("\n\n");

  if (!text) return "## API reference\n\n_API reference details unavailable in markdown output._";

  return `## API reference\n\n${text}`;
}

function trimComponentContent(value: string) {
  const lines = value.replace(/^\n+|\n+$/g, "").split("\n");
  const indent = lines
    .filter((line) => line.trim().length > 0)
    .reduce((minimum, line) => Math.min(minimum, line.match(/^ */)?.[0].length ?? 0), Infinity);

  return lines
    .map((line) => (Number.isFinite(indent) ? line.slice(indent) : line))
    .join("\n")
    .trim();
}

function cleanCalloutContent(value: string) {
  return trimComponentContent(value)
    .replace(
      /<Callout(?:Title|Description)>([\s\S]*?)<\/Callout(?:Title|Description)>/g,
      (_match, content: string) => trimComponentContent(content),
    )
    .replace(/<\/?(?:CalloutTitle|CalloutDescription)>/g, "")
    .replace(/^(?:[ \t]*\n)+|(?:\n[ \t]*)+$/g, "")
    .split("\n")
    .map((line) => line.replace(/[ \t]+$/g, ""))
    .join("\n");
}

function formatCallout(type: string, content: string) {
  const labelMap: Record<string, string> = {
    danger: "CAUTION",
    error: "CAUTION",
    info: "NOTE",
    note: "NOTE",
    ppg: "NOTE",
    success: "TIP",
    tip: "TIP",
    warn: "WARNING",
    warning: "WARNING",
  };
  const label = labelMap[type.trim().toLowerCase()] ?? "NOTE";
  const text = cleanCalloutContent(content);
  if (!text) return "";

  return `> [!${label}]\n${text
    .split("\n")
    .map((line) => `> ${line}`)
    .join("\n")}`;
}

function formatCodeBlockTab(value: string, content: string) {
  const text = trimComponentContent(content);
  if (!text) return "";

  return `#### ${value.trim()}\n\n${text}`;
}

function formatSectionComponent(attrs: string, content: string, fallbackTitle: string) {
  const title = getAttribute(attrs, "title") ?? getAttribute(attrs, "value") ?? fallbackTitle;
  const text = trimComponentContent(content);

  return text ? `### ${title}\n\n${text}` : `### ${title}`;
}

function formatTerminalOutput(attrs: string) {
  const name = getAttribute(attrs, "capture");
  const capture =
    name !== undefined && Object.hasOwn(captures, name)
      ? captures[name as keyof typeof captures]
      : undefined;
  if (capture === undefined) throw new Error(`<TerminalOutput> names no known capture: ${name}`);
  return `\`\`\`text\n${stripAnsi(capture)}\n\`\`\``;
}

function formatYoutube(attrs: string) {
  const videoId = getAttribute(attrs, "videoId");
  const title = getAttribute(attrs, "title") ?? "Watch video";
  if (!videoId) return title;

  return `[${title}](https://www.youtube.com/watch?v=${videoId})`;
}

/**
 * Converts a `<details>`/`<summary>` block into plain markdown. The processed
 * markdown serializes JSX/HTML children with a 2-space indent, which turns the
 * code fences inside `<details>` into indented fences that markdown consumers
 * (and the afdocs parity checker) no longer treat as code blocks. Dedenting the
 * body back to column 0 and collapsing the summary to a single bold line keeps
 * the content faithful to the rendered page. Fences are already protected as
 * indented placeholder tokens here; the prefix-aware restore in
 * `protectFencedCodeBlocks` replays this dedent on the fence lines.
 */
function formatDetails(content: string) {
  const summaryMatch = content.match(/<summary\b[^>]*>([\s\S]*?)<\/summary>/);
  const summary = summaryMatch
    ? stripJsxTags(trimComponentContent(summaryMatch[1])).replace(/\s+/g, " ").trim()
    : "";
  const body = trimComponentContent(content.replace(/<summary\b[\s\S]*?<\/summary>/, ""));

  if (!body) return summary ? `**${summary}**` : "";
  return summary ? `**${summary}**\n\n${body}` : body;
}

/**
 * Restores markdown heading markers on lines the processed output emits as
 * plain `Heading text [#anchor]` lines. Fumadocs' processed markdown drops the
 * `#` markers from headings, which demotes them to prose for agents and breaks
 * the afdocs parity check for headings that start with list-like text (e.g.
 * "## 1. Set up your project" — without the marker, "1. " reads as a list
 * item). The anchor→depth map built from the page's table of contents decides
 * which lines are headings and at what level. Run while fenced code blocks are
 * protected so code lines can never be rewritten.
 */
function restoreHeadingMarkers(
  markdown: string,
  headingDepths: ReadonlyMap<string, number> | undefined,
) {
  if (!headingDepths || headingDepths.size === 0) return markdown;

  return markdown.replace(
    /^[ \t]*(.+?)[ \t]*\[#([^\]\n]+)\][ \t]*$/gm,
    (match, text: string, anchor: string) => {
      const depth = headingDepths.get(anchor);
      if (!depth || text.startsWith("#")) return match;

      const level = Math.min(Math.max(Math.trunc(depth), 1), 6);
      return `${"#".repeat(level)} ${text} [#${anchor}]`;
    },
  );
}

function convertHtmlLinks(value: string) {
  return value.replace(/<a\b([^>]*)>([\s\S]*?)<\/a>/g, (_match, attrs: string, content: string) => {
    const href = getAttribute(attrs, "href");
    const label = trimComponentContent(content).replace(/\s+/g, " ");
    return href ? `[${label}](${href})` : label;
  });
}

function stripJsxTags(value: string) {
  return convertHtmlLinks(value)
    .replace(/<\/?[A-Z][A-Za-z0-9]*(?:\s[^>]*)?>/g, "")
    .replace(/<\/?a(?:\s[^>]*)?>/g, "")
    .replace(/\{["']\s*["']\}/g, " ")
    .trim();
}

function formatCard(attrs: string, content: string) {
  const title = getAttribute(attrs, "title") ?? "Card";
  const href = getAttribute(attrs, "href");
  const text = stripJsxTags(trimComponentContent(content)).replace(/\n+/g, " ");
  const label = href ? `[${title}](${href})` : title;

  return `- ${label}${text ? `: ${text}` : ""}`;
}

function formatButton(_attrs: string, content: string) {
  return stripJsxTags(trimComponentContent(content));
}

function formatWorkflowLink(attrs: string, content: string) {
  const title = getAttribute(attrs, "title") ?? "Link";
  const href = getAttribute(attrs, "href");
  const badge = getAttribute(attrs, "badge");
  const text = stripJsxTags(trimComponentContent(content)).replace(/\n+/g, " ");
  const label = href ? `[${title}](${href})` : title;
  return `- **${label}**${badge ? ` (${badge})` : ""}${text ? `: ${text}` : ""}`;
}

function formatIconLink(attrs: string, _content: string) {
  const title = getAttribute(attrs, "title") ?? "Link";
  const href = getAttribute(attrs, "href");
  const description = getAttribute(attrs, "description");
  const badge = getAttribute(attrs, "badge");
  const label = href ? `[${title}](${href})` : title;
  const suffix = [description, badge].filter(Boolean).join(", ");
  return `- ${label}${suffix ? `: ${suffix}` : ""}`;
}

function findOpeningTagEnd(value: string, startIndex: number) {
  let quote: string | undefined;
  let braceDepth = 0;

  for (let index = startIndex; index < value.length; index++) {
    const char = value[index];
    const previous = value[index - 1];

    if (quote) {
      if (char === quote && previous !== "\\") quote = undefined;
      continue;
    }

    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }

    if (char === "{") {
      braceDepth++;
      continue;
    }

    if (char === "}" && braceDepth > 0) {
      braceDepth--;
      continue;
    }

    if (char === ">" && braceDepth === 0) return index;
  }

  return -1;
}

function isComponentTag(value: string, index: number, name: string) {
  const next = value[index + name.length + 1];
  return value.startsWith(`<${name}`, index) && !/[A-Za-z0-9]/.test(next ?? "");
}

function replaceComponentBlocks(
  markdown: string,
  name: string,
  format: (attrs: string, content: string) => string,
) {
  let result = "";
  let cursor = 0;

  while (cursor < markdown.length) {
    const start = markdown.indexOf(`<${name}`, cursor);
    if (start === -1) {
      result += markdown.slice(cursor);
      break;
    }

    if (!isComponentTag(markdown, start, name)) {
      result += markdown.slice(cursor, start + 1);
      cursor = start + 1;
      continue;
    }

    const openingEnd = findOpeningTagEnd(markdown, start);
    if (openingEnd === -1) {
      result += markdown.slice(cursor);
      break;
    }

    const openingTag = markdown.slice(start, openingEnd + 1);
    const attrs = openingTag
      .replace(new RegExp(`^<${name}\\b`), "")
      .replace(/\/?>$/, "")
      .trim();
    const isSelfClosing = openingTag.replace(/\s+$/, "").endsWith("/>");

    result += markdown.slice(cursor, start);

    if (isSelfClosing) {
      result += format(attrs, "");
      cursor = openingEnd + 1;
      continue;
    }

    const closingTag = `</${name}>`;
    const closingStart = markdown.indexOf(closingTag, openingEnd + 1);
    if (closingStart === -1) {
      result += openingTag;
      cursor = openingEnd + 1;
      continue;
    }

    result += format(attrs, markdown.slice(openingEnd + 1, closingStart));
    cursor = closingStart + closingTag.length;
  }

  return result;
}

// Base sentinel delimiter built from Unicode Private Use Area characters, which
// cannot legitimately appear in MDX source. Real placeholder text a page might
// discuss (e.g. `__LLM_INLINE_CODE_1__`) can never look like one of these
// tokens, so protected content is never mistaken for a placeholder.
const SENTINEL_DELIMITER = "\uE000\uE001";

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Builds a collision-free placeholder scheme for one protector.
 *
 * The delimiter starts from PUA characters that cannot appear in MDX source and
 * is lengthened deterministically until it is guaranteed absent from `input`, so
 * a token can never collide with real content — including content that literally
 * spells out one of these placeholders. `label` keeps the two protectors' tokens
 * distinct so restoring one protector never touches the other's placeholders
 * (cross-protector safety). `restore` performs a single left-to-right pass and so
 * never rescans already-substituted content, which removes the corruption that a
 * sequential per-token replace loop could introduce.
 */
function createProtector(input: string, label: string) {
  let delimiter = SENTINEL_DELIMITER;
  while (input.includes(delimiter)) delimiter += "\uE000";

  const boundary = escapeRegExp(delimiter);
  const pattern = new RegExp(`${boundary}${label}_(\\d+)${boundary}`, "g");

  return {
    token: (index: number) => `${delimiter}${label}_${index}${delimiter}`,
    restore(value: string, blocks: readonly string[]) {
      return value.replace(pattern, (match, index: string) => blocks[Number(index)] ?? match);
    },
    restoreLines(value: string, replace: (index: number, linePrefix: string) => string) {
      const linePattern = new RegExp(`^(.*?)${boundary}${label}_(\\d+)${boundary}`, "gm");
      return value.replace(linePattern, (_match, prefix: string, index: string) =>
        replace(Number(index), prefix),
      );
    },
  };
}

/**
 * Replaces every fenced code block with a single-line placeholder token so the
 * component pipeline can never rewrite code samples (e.g. a fenced example that
 * mentions `<AgentPrompt>` or `<Tabs>`). The token keeps the fence's leading
 * indentation, so line-level transforms — the dedent in `trimComponentContent`,
 * the `> ` prefix in `formatCallout` — act on the token line like on any other
 * line. `restore` reads what happened to the token line's prefix and applies
 * the same shift to every line of the fence, which preserves the dedent and
 * blockquote behavior the pipeline previously applied to raw fences.
 */
export function protectFencedCodeBlocks(markdown: string) {
  const blocks: { text: string; indent: string }[] = [];
  const protector = createProtector(markdown, "LLM_FENCED_CODE_BLOCK");
  const protectedMarkdown = markdown.replace(
    /^([ \t]*)([`~]{3,})[^\n]*\n[\s\S]*?^\1\2\s*$/gm,
    (match, indent: string) => {
      const token = protector.token(blocks.length);
      blocks.push({ text: match, indent });
      return indent + token;
    },
  );

  return {
    markdown: protectedMarkdown,
    restore(value: string) {
      const restored = protector.restoreLines(value, (index, linePrefix) => {
        const block = blocks[index];
        if (!block) return linePrefix;
        // Only whitespace shifts and blockquote markers are line transforms we
        // can mirror; any other prefix (a fence collapsed into prose) is left
        // in place with the block substituted verbatim.
        if (!/^[>\s]*$/.test(linePrefix)) return linePrefix + block.text.slice(block.indent.length);
        const removable = Math.min(
          linePrefix.match(/[ \t]*$/)?.[0].length ?? 0,
          block.indent.length,
        );
        const removed = block.indent.length - removable;
        const prefix = linePrefix.slice(0, linePrefix.length - removable);
        return block.text
          .split("\n")
          .map((line) => {
            const leading = line.match(/^[ \t]*/)?.[0].length ?? 0;
            return prefix + line.slice(Math.min(removed, leading));
          })
          .join("\n");
      });
      // A token that ended up mid-line (its line start consumed by an earlier
      // token on the same line) misses the line-anchored pass; substitute it
      // verbatim so no placeholder ever leaks into the output.
      return protector.restore(
        restored,
        blocks.map((block) => block.text),
      );
    },
  };
}

/**
 * Protects inline code spans (single or multiple backticks on a single line) so
 * their literal contents — including markdown link syntax like `[label](/path)` —
 * are left untouched by downstream text rewrites, then restored afterwards.
 * Protect fenced code blocks FIRST, then inline spans, so the backticks that open
 * and close a fence are never mistaken for an inline span.
 */
export function protectInlineCode(markdown: string) {
  const spans: string[] = [];
  const protector = createProtector(markdown, "LLM_INLINE_CODE");
  const protectedMarkdown = markdown.replace(/(`+)[^\n]+?\1/g, (match) => {
    const token = protector.token(spans.length);
    spans.push(match);
    return token;
  });

  return {
    markdown: protectedMarkdown,
    restore(value: string) {
      return protector.restore(value, spans);
    },
  };
}

/**
 * One bullet marker throughout: remark-stringify writes "*" for MDX lists
 * while the component formatters write "-". Lines inside a code fence are
 * left alone, including fences inside a blockquote ("> ```"), which
 * protectFencedCodeBlocks does not cover; "* * *" rules are skipped too.
 */
function unifyBullets(markdown: string) {
  let fence: string | null = null;
  return markdown
    .split("\n")
    .map((line) => {
      const match = /^[ \t>]*(`{3,}|~{3,})(.*)$/.exec(line);
      if (match) {
        const [, marker, rest] = match;
        if (fence === null) {
          fence = marker;
          return line;
        }
        // A closing fence uses the opening's character, is at least as
        // long, and has nothing after it but spaces or tabs.
        if (marker[0] === fence[0] && marker.length >= fence.length && /^[ \t]*$/.test(rest)) {
          fence = null;
        }
        return line;
      }
      if (fence !== null) return line;
      return line.replace(/^([ \t>]*)\* (?![* \t]*$)/, "$1- ");
    })
    .join("\n");
}

export function normalizeProcessedMarkdown(
  markdown: string,
  options?: { headingDepths?: ReadonlyMap<string, number> },
) {
  // Protect fenced code before any component transform so code samples that
  // mention component tags (or MDX comments) are never rewritten as live
  // content. The prefix-aware restore keeps the dedent/blockquote behavior for
  // fences nested inside <details>, callouts, tabs, and steps.
  const protectedCode = protectFencedCodeBlocks(markdown);
  const componentMarkdown = protectedCode.markdown
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, "")
    .replace(
      /<CalloutContainer\s+type="([^"]+)"[^>]*>([\s\S]*?)<\/CalloutContainer>/g,
      (_match, type: string, content: string) => formatCallout(type, content),
    )
    .replace(/<CodeBlockTabsList>[\s\S]*?<\/CodeBlockTabsList>/g, "")
    .replace(
      /<CodeBlockTab\s+value="([^"]+)"[^>]*>([\s\S]*?)<\/CodeBlockTab>/g,
      (_match, value: string, content: string) => formatCodeBlockTab(value, content),
    )
    .replace(/<\/?CodeBlockTabs[^>]*>/g, "")
    .replace(
      /<Tab\s+value="([^"]+)"[^>]*>([\s\S]*?)<\/Tab>/g,
      (_match, value: string, content: string) => formatCodeBlockTab(value, content),
    )
    .replace(/<Tabs(?:List|Trigger)[\s\S]*?<\/Tabs(?:List|Trigger)>/g, "")
    .replace(/<\/?(?:Tabs|TabsContent)[^>]*>/g, "")
    .replace(
      /<Accordion\b([^>]*)>([\s\S]*?)<\/Accordion>/g,
      (_match, attrs: string, content: string) =>
        formatSectionComponent(attrs, content, "Accordion"),
    )
    .replace(/<\/?Accordions[^>]*>/g, "")
    .replace(/<Step\b([^>]*)>([\s\S]*?)<\/Step>/g, (_match, attrs: string, content: string) =>
      formatSectionComponent(attrs, content, "Step"),
    )
    .replace(
      // The docs' <Steps> (src/components/steps.tsx) numbers its h3 steps in
      // CSS, so the headings carry no "1."; agents get the numbers back. The
      // processed markdown writes headings as "Text [#anchor]" lines (the
      // `###` is restored later from the toc), so a step is a line whose
      // anchor sits at depth 3, or one already written as `### `.
      /<Steps>([\s\S]*?)<\/Steps>/g,
      (_match, content: string) => {
        let step = 0;
        return content.replace(
          /^([ \t]*)(### )?(.+?)[ \t]*\[#([^\]\n]+)\][ \t]*$/gm,
          (line, indent: string, hashes: string | undefined, text: string, anchor: string) => {
            const isStep = hashes !== undefined || options?.headingDepths?.get(anchor) === 3;
            if (!isStep || text.startsWith("#")) return line;
            // A heading that already carries its number keeps it and moves
            // the count on, so the next unnumbered step follows it.
            const existing = /^(\d+)\.\s/.exec(text);
            if (existing) {
              step = Number(existing[1]);
              return line;
            }
            return `${indent}${hashes ?? ""}${++step}. ${text} [#${anchor}]`;
          },
        );
      },
    )
    .replace(/<\/?Steps[^>]*>/g, "")
    .replace(/<SharedContent\b[^>]*>([\s\S]*?)<\/SharedContent>/g, (_match, content: string) =>
      trimComponentContent(content),
    )
    .replace(/<SharedContent\b[^>]*\/>/g, "")
    .replace(
      // Attrs matcher tolerates JSX-element props like icon={<FolderPlus />},
      // whose ">" would end a naive [^>]* match early.
      /<AgentPrompt\b((?:[^>"'{]|"[^"]*"|'[^']*'|\{[^{}]*\})*)>([\s\S]*?)<\/AgentPrompt>/g,
      (_match, attrs: string, content: string) => {
        const title = getAttribute(attrs, "title");
        const guideHref = getAttribute(attrs, "guideHref");
        // Untitled prompts sit under an existing "Use with your agent"
        // heading in the page, so emit only the content.
        if (!title && !guideHref) return trimComponentContent(content);
        const base = formatSectionComponent(attrs, content, "Use with your agent");
        if (!guideHref) return base;
        const guideTitle = getAttribute(attrs, "guideTitle") ?? "Follow the guide";
        const [heading, ...rest] = base.split("\n\n");
        return [heading, `Follow the guide: [${guideTitle}](${guideHref})`, ...rest].join("\n\n");
      },
    )
    .replace(
      /<SectionRow\b([^>]*)>([\s\S]*?)<\/SectionRow>/g,
      (_match, attrs: string, content: string) => {
        const title = getAttribute(attrs, "title") ?? "Section";
        const description = getAttribute(attrs, "description");
        const text = trimComponentContent(content);
        return ["## " + title, description, text].filter(Boolean).join("\n\n");
      },
    )
    .replace(/<\/?IconGrid[^>]*>/g, "")
    .replace(/<\/?WorkflowHero[^>]*>/g, "")
    .replace(/<\/?WorkflowGrid[^>]*>/g, "")
    .replace(
      /<WorkflowStage\b([^>]*)>([\s\S]*?)<\/WorkflowStage>/g,
      (_match, attrs: string, content: string) => {
        const title = getAttribute(attrs, "title") ?? "Stage";
        const description = getAttribute(attrs, "description");
        const text = trimComponentContent(content);
        return ["## " + title, description, text].filter(Boolean).join("\n\n");
      },
    )
    .replace(
      /<DeployCallout\b([^>]*)>([\s\S]*?)<\/DeployCallout>/g,
      (_match, attrs: string, content: string) => {
        const title = getAttribute(attrs, "title");
        const command = getAttribute(attrs, "command");
        const href = getAttribute(attrs, "href");
        const linkLabel = getAttribute(attrs, "linkLabel") ?? "Deploy guide";
        const text = stripJsxTags(trimComponentContent(content)).replace(/\n+/g, " ");
        return [
          title ? `**${title}**` : "",
          command ? "```bash\n" + command + "\n```" : "",
          text,
          href ? `See the [${linkLabel}](${href}).` : "",
        ]
          .filter(Boolean)
          .join("\n\n");
      },
    )
    .replace(
      // Each row becomes "- **Label:** `command` ([guide](href))".
      /<CommandRows\b[^>]*>([\s\S]*?)<\/CommandRows>/g,
      (_match, content: string) =>
        [...content.matchAll(/<CommandRow\b([^>]*?)\/>/g)]
          .map(([, attrs]) => {
            const label = getAttribute(attrs, "label");
            const command = getAttribute(attrs, "command");
            const href = getAttribute(attrs, "href");
            const linkLabel = getAttribute(attrs, "linkLabel");
            const guide = href && linkLabel ? ` ([${linkLabel}](${href}))` : "";
            return `- **${label}:** \`${command}\`${guide}`;
          })
          .join("\n"),
    )
    .replace(/<\/?SetupTabs[^>]*>/g, "")
    .replace(/<\/?SetupPrompt[^>]*>/g, "")
    .replace(
      // A tab becomes a bold label, its text, the guide link, then the prompt
      // (shown here in full: on the page it is copied rather than displayed).
      /<SetupPath\b([^>]*)>([\s\S]*?)<\/SetupPath>/g,
      (_match, attrs: string, content: string) => {
        const label = getAttribute(attrs, "label");
        const guideHref = getAttribute(attrs, "guideHref");
        const guideTitle = getAttribute(attrs, "guideTitle") ?? "Guide";
        const [text, ...prompt] = trimComponentContent(content).split(
          /\n\n(?=\S*LLM_FENCED_CODE_BLOCK)/,
        );
        return [
          label ? `**${label}**` : "",
          text,
          guideHref ? `Follow the guide: [${guideTitle}](${guideHref})` : "",
          ...prompt,
        ]
          .filter(Boolean)
          .join("\n\n");
      },
    )
    .replace(
      // Same brace-tolerant attrs matcher as AgentPrompt: ModalRow takes
      // JSX-element props like icon={<FolderPlus />}. The row's modal content
      // collapses to a bold title line plus the body, like <details> does.
      /<ModalRow\b((?:[^>"'{]|"[^"]*"|'[^']*'|\{[^{}]*\})*)>([\s\S]*?)<\/ModalRow>/g,
      (_match, attrs: string, content: string) => {
        const title = getAttribute(attrs, "title");
        const body = trimComponentContent(content);
        if (!body) return title ? `**${title}**` : "";
        return title ? `**${title}**\n\n${body}` : body;
      },
    )
    .replace(/<details\b[^>]*>([\s\S]*?)<\/details>/g, (_match, content: string) =>
      formatDetails(content),
    );

  const withoutJsxComponents = replaceComponentBlocks(
    replaceComponentBlocks(
      replaceComponentBlocks(
        replaceComponentBlocks(
          replaceComponentBlocks(componentMarkdown, "Card", formatCard)
            .replace(/<\/?Cards[^>]*>/g, "")
            .replace(/<APIPage\b([\s\S]*?)\/>/g, (match: string) => formatApiPage(match))
            .replace(/<Youtube\b([\s\S]*?)\/>/g, (_match, attrs: string) => formatYoutube(attrs))
            .replace(/<TerminalOutput\b([\s\S]*?)\/>/g, (_match, attrs: string) =>
              formatTerminalOutput(attrs),
            ),
          "WorkflowLink",
          formatWorkflowLink,
        ),
        "IconLink",
        formatIconLink,
      ).replace(/<\/?DocsIndex[^>]*>/g, ""),
      "IndexLink",
      formatIconLink,
    ),
    "Button",
    formatButton,
  );

  // Undo remark-stringify escapes that have no markdown meaning in prose
  // (`\_`, `\{`, `\}`): they read as noise to agents consuming the raw
  // markdown ("snake\_case") and break HTML/markdown parity comparisons.
  // Underscores are only emphasis at word boundaries, which escaped
  // identifiers like snake_case never hit. Inline code is protected first so
  // literal backslashes in code spans survive; fenced blocks are already
  // placeholders at this point.
  const withHeadings = restoreHeadingMarkers(withoutJsxComponents, options?.headingDepths);
  // Bullets are unified before inline-code protection, which would otherwise
  // swallow a "```" fence line as a code span and hide it from unifyBullets.
  const protectedInline = protectInlineCode(unifyBullets(withHeadings));
  const unescaped = protectedInline.restore(protectedInline.markdown.replace(/\\([_{}])/g, "$1"));

  return protectedCode
    .restore(unescaped)
    .replace(/^[ \t]+(#{2,4} )/gm, "$1")
    .replace(/^[ \t]+(- \[)/gm, "$1")
    .replace(/^[ \t]+(- \*\*\[)/gm, "$1")
    .replace(/^[ \t]+(\d+\. \*\*\[)/gm, "$1")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
