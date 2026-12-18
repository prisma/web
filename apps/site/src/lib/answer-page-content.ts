import { getAllContent } from "./content";
import { answerPageSchema } from "./answer-page-schema";
import { answerProductIds, type AnswerProduct } from "./answer-products";
import { SCOPE_SCORE_CHART_MARKDOWN } from "./scope-scores";
import { AGENTS_SNIPPET_MARKDOWN } from "./agents-snippet";
import { PITR_RESTORE_DIAGRAM_TEXT } from "./pitr-restore-diagram-text";

/** Read validated product guides without loading compiled MDX, for discovery and scripts. */
export function getAnswerEntries(product?: AnswerProduct) {
  return (product ? [product] : answerProductIds)
    .flatMap((productId) =>
      getAllContent(`answers/${productId}`).map((entry) => ({
        ...entry,
        data: answerPageSchema.parse(entry.frontmatter),
        product: productId,
        url: `/${productId}/${entry.slug}`,
      })),
    )
    .sort((a, b) => b.data.date.localeCompare(a.data.date) || a.url.localeCompare(b.url));
}

export type AnswerEntry = ReturnType<typeof getAnswerEntries>[number];

/** Render the shared guide content as Markdown, including text equivalents of custom visuals. */
export function renderAnswerMarkdown({ data, content }: AnswerEntry) {
  const faqMarkdown = data.faq.map(({ question, answer }) => `### ${question}\n\n${answer}`);
  // Code-first pages place the FAQ inside the body; standard pages end with it.
  const codeFirst = data.format === "code-first";
  return [
    `# ${data.title}`,
    data.summary,
    `By [${data.author}](${data.authorUrl}) · ${data.date} · ${data.readingTime}${data.updatedAt !== data.date ? ` · Updated ${data.updatedAt}` : ""}`,
    content
      .trim()
      .replace(
        /<EnvironmentDiagram\s*\/>/g,
        "Test: feature branch → own app and API → separate database with synthetic records.\n\nProduction: protected main → own app and API → customer database.\n\nEach app uses its own database credentials. The assistant gets access to the test environment.",
      )
      .replace(
        /<ServerlessPathsDiagram\s*\/>/g,
        "How apps reach Prisma Postgres: serverless functions and Prisma Compute apps → `pooled.db.prisma.io` (PgBouncer, transaction mode, TCP port 5432). Edge runtimes → serverless driver over HTTP and WebSockets. Migrations, Prisma Studio and `pg_dump` → `db.prisma.io` (direct connection, session state kept). All three reach one PostgreSQL database in the region you chose.",
      )
      .replace(
        /<ConnectionStringDiagram\s*\/>/g,
        "The parts of `postgres://USER:PASSWORD@pooled.db.prisma.io:5432/postgres?sslmode=require`: scheme `postgres://`, user `USER`, password `PASSWORD` (percent-encode special characters), host `pooled.db.prisma.io` (or `db.prisma.io` for a direct connection), port `5432`, database `postgres`, and parameters after `?`, here `sslmode=require`.",
      )
      .replace(/<PitrRestoreDiagram\s*\/>/g, () => PITR_RESTORE_DIAGRAM_TEXT)
      .replace(/<AnswerQuestions\s*\/>/g, () => faqMarkdown.join("\n\n"))
      .replace(/<ScopeScoreChart\s*\/>/g, SCOPE_SCORE_CHART_MARKDOWN)
      .replace(/<AgentsSnippet\s*\/>/g, () => AGENTS_SNIPPET_MARKDOWN)
      .replace(/<ProviderLogo\s+id="[a-z-]+"\s*\/>\s*/g, "")
      .replace(
        /<XPost\s+id="(\d+)"\s*\/>/g,
        (_, id: string) => `[View this post on X](https://x.com/i/status/${id})`,
      )
      .replace(/<XPosts\s+ids=\{\[([^\]]*)\]\}\s*\/>/g, (_, list: string) =>
        [...list.matchAll(/\d+/g)]
          .map(([id]) => `- [View this post on X](https://x.com/i/status/${id})`)
          .join("\n"),
      )
      .replace(
        /<ConnectionPoolingDiagram\s*\/>/g,
        "Five functions, two connections. Five function instances connect to PgBouncer at `pooled.db.prisma.io` (transaction mode), which shares two database connections to PostgreSQL between them: it lends each transaction a free database connection, then takes it back. Without a pooler, each instance would open its own database connection. The numbers are an illustration; your plan sets each database's pooled connection limit.",
      ),
    ...(codeFirst ? [] : ["## Frequently asked questions", ...faqMarkdown]),
    `## ${data.cta.title}\n\n${data.cta.description}\n\n${data.cta.command ? `\`${data.cta.command}\`\n\n` : ""}[${data.cta.label}](${data.cta.href})`,
    "## Related guides",
    ...data.related.map(({ title, href }) => `- [${title}](${href})`),
  ].join("\n\n");
}
