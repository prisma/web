import { extensions } from "@prisma-docs/ui/data/extensions";
import {
  ORM_SUPPORT_LABELS,
  ormAgents,
  ormDatabase,
  ormExtensions,
  ormFramework,
  ormHero,
  ormHeroCode,
  ormHosting,
  ormMerging,
  ormModels,
  ormQueries,
  ormQuestions,
  ormStart,
  ormSupport,
  ormWhatsNew,
} from "@/components/product/content/orm";
import { bulletList, ctaList, heading, joinBlocks, link, paragraphs, table } from "./blocks";

const fence = (language: string, code: string) => ["```" + language, code, "```"].join("\n");

export const ORM_SUBHEADLINE = ormHero.paragraphs[0];

/** /orm as Markdown, from the content the page renders. */
export function renderOrmMarkdown(): string {
  const { work, safety, feedback, skills } = ormAgents.points;
  return joinBlocks([
    paragraphs(ormHero.paragraphs.slice(1)),
    fence("bash", ormHero.start.command),
    paragraphs(`${ormHero.start.needs} ${link(ormHero.start.database)}`),
    ctaList(ormHero.links),
    fence("prisma", ormHeroCode.model.app),
    fence("ts", ormHeroCode.query.app),
    bulletList(ormHero.facts),

    heading(2, ormModels.heading),
    fence("prisma", ormModels.lines.map(({ code }) => code).join("\n")),
    paragraphs([ormModels.body, link(ormModels.proof), ormModels.contract]),
    link(ormModels.link),

    heading(2, ormQueries.heading),
    paragraphs(ormQueries.intro),
    fence("ts", ormQueries.code.app),
    paragraphs([ormQueries.body, ormQueries.escape.text]),
    link(ormQueries.link),

    heading(2, ormDatabase.heading),
    paragraphs(ormDatabase.intro),
    fence("prisma", ormDatabase.code.app),
    paragraphs([ormDatabase.body, ormDatabase.safety]),
    link(ormDatabase.link),

    heading(2, ormMerging.heading),
    paragraphs(ormMerging.body),
    bulletList(ormMerging.cases.map(({ title, body }) => `**${title}** ${body}`)),
    link(ormMerging.link),

    heading(2, ormAgents.heading),
    paragraphs(ormAgents.intro),
    heading(3, work.title),
    paragraphs(work.body),
    heading(3, skills.title),
    paragraphs(skills.body),
    heading(3, safety.title),
    paragraphs(safety.body),
    fence("text", safety.terminal),
    heading(3, feedback.title),
    paragraphs(feedback.body),
    fence("ts", `${feedback.code}\n// ${feedback.error}`),

    heading(2, ormExtensions.heading),
    paragraphs(ormExtensions.intro),
    bulletList(
      extensions
        .filter(({ slug }) => ormExtensions.slugs.includes(slug))
        .map(({ name, slug, tldr }) => `[${name}](/extensions/${slug}): ${tldr}`),
    ),
    paragraphs(ormExtensions.example.text),
    fence("ts", ormExtensions.example.code),
    link(ormExtensions.link),

    heading(2, ormFramework.heading),
    paragraphs(ormFramework.body),
    ctaList(ormFramework.links),

    heading(2, ormSupport.heading),
    paragraphs(ormSupport.intro),
    table(
      ["Database or runtime", "Status"],
      [...ormSupport.databases, ...ormSupport.runtimes].map(({ name, note, status }) => [
        note ? `${name} ${note}` : name,
        ORM_SUPPORT_LABELS[status],
      ]),
    ),
    link(ormSupport.statusLink),
    bulletList(ormSupport.guides.map(({ title, names }) => `${title}: ${names.join(", ")}`)),
    link(ormSupport.guidesLink),
    paragraphs(
      `**${ormSupport.existing.title}** ${ormSupport.existing.body} ${link(ormSupport.existing.link)}`,
    ),
    paragraphs(`${ormSupport.size} ${link(ormSupport.sizeLink)}`),

    heading(2, ormHosting.heading),
    paragraphs(ormHosting.intro),
    bulletList(
      ormHosting.products.map(
        ({ name, href, free }) => `[${name}](${href}), on the free tier: ${free.join("; ")}`,
      ),
    ),
    link(ormHosting.link),
    paragraphs(`${ormHosting.elsewhere.text} ${link(ormHosting.elsewhere)}`),

    heading(2, ormWhatsNew.heading),
    heading(3, ormWhatsNew.wanted.title),
    bulletList(
      ormWhatsNew.wanted.items.map(({ name, votes, href }) => `${name}: [${votes} votes](${href})`),
    ),
    heading(3, ormWhatsNew.added.title),
    bulletList(ormWhatsNew.added.items),
    ctaList(ormWhatsNew.links),

    heading(2, ormQuestions.heading),
    ...ormQuestions.items.flatMap(({ question, answer }) => [
      heading(3, question),
      paragraphs(answer),
    ]),

    heading(2, ormStart.heading),
    paragraphs(ormStart.body),
    fence("bash", ormStart.command),
    ctaList([ormStart.primary, ...ormStart.links]),
  ]);
}
