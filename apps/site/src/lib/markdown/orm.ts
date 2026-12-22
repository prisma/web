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

export const ORM_SUBHEADLINE = ormHero.subheadline;

/** /orm as Markdown, from the content the page renders. */
export function renderOrmMarkdown(): string {
  const { work, safety, feedback, skills } = ormAgents.points;
  return joinBlocks([
    ctaList([ormStart.primary, ormHero.addToApp, ormHero.usedBefore]),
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
    bulletList(ormMerging.paths.map(({ summary }) => summary)),
    paragraphs(ormMerging.body),
    bulletList(ormMerging.cases.map(({ title, body }) => `**${title}** ${body}`)),
    link(ormMerging.link),

    heading(2, ormAgents.heading),
    paragraphs(ormAgents.intro),
    bulletList(ormAgents.agents.map(({ prompt }) => `An agent, on its own branch: "${prompt}"`)),
    paragraphs(
      `Prisma ORM takes every branch to ${ormAgents.destination}: ${ormAgents.steps.join(", ")}.`,
    ),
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
      ormExtensions.featured.map(({ slug, does }) => {
        const entry = extensions.find((extension) => extension.slug === slug);
        return `[${entry?.name ?? slug}](/extensions/${slug}): ${does}`;
      }),
    ),
    paragraphs(ormExtensions.example.text),
    fence("ts", ormExtensions.example.code),
    link(ormExtensions.link),

    heading(2, ormFramework.heading),
    paragraphs(ormFramework.body),
    paragraphs(`Built on the ${ormFramework.diagram.core}:`),
    bulletList(ormFramework.diagram.parts.map(({ name, by }) => `${name}: ${by}`)),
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
    bulletList(
      ormSupport.guides.map(
        ({ title, names }) =>
          `${title}: ${names.map(({ name, href }) => (href ? link({ label: name, href }) : name)).join(", ")}`,
      ),
    ),
    link(ormSupport.guidesLink),
    paragraphs(
      `**${ormSupport.existing.title}** ${ormSupport.existing.body} ${link(ormSupport.existing.link)}`,
    ),
    paragraphs(`${ormSupport.size} ${link(ormSupport.sizeLink)}`),

    heading(2, ormHosting.heading),
    paragraphs(ormHosting.intro),
    bulletList(
      ormHosting.products.map(
        ({ name, href, does, free }) =>
          `[${name}](${href}): ${does} On the free tier: ${free.map(({ amount, what }) => `${amount} ${what}`).join(", ")}.`,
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
    paragraphs(`${ormStart.needs} ${link(ormStart.database)}`),
    ctaList([ormStart.primary, ...ormStart.links]),
  ]);
}
