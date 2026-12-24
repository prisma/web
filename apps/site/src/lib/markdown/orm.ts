import {
  ORM_SUPPORT_LABELS,
  ormAgents,
  extensionLevel,
  ormExtensions,
  ormHero,
  ormHeroCode,
  ormHosting,
  ormLanguage,
  ormMerging,
  ormQuestions,
  ormStart,
  ormSupport,
  ormWhatsNew,
} from "@/components/product/content/orm";
import { bulletList, ctaList, heading, joinBlocks, link, paragraphs, table } from "./blocks";

const fence = (language: string, code: string) => ["```" + language, code, "```"].join("\n");

export const ORM_SUBHEADLINE = ormHero.text;

/** /orm as Markdown, from the content the page renders. */
export function renderOrmMarkdown(): string {
  const { contract, query, change } = ormLanguage;
  const usedBefore = { ...ormHero.usedBefore, href: `/orm${ormHero.usedBefore.href}` };
  return joinBlocks([
    paragraphs(`**${ormHero.thesis}**`),
    fence("bash", ormStart.command),
    ctaList([ormStart.primary, ormHero.addToApp, usedBefore]),
    fence("prisma", ormHeroCode.models),
    fence("ts", ormHeroCode.query),

    heading(2, ormLanguage.heading),
    paragraphs([contract.opening, `You: "${contract.prompt}"`, `Your agent: "${contract.reply}"`]),
    fence("prisma", contract.code),
    paragraphs(contract.text),
    paragraphs([`You: "${query.prompt}"`, `Your agent: "${query.reply}"`]),
    fence("ts", query.code),
    paragraphs(query.text),
    paragraphs([`You: "${change.prompt}"`, `Your agent: "${change.reply}"`]),
    fence("prisma", change.code),
    paragraphs(change.text),

    heading(2, ormMerging.heading),
    paragraphs([`**${ormMerging.lead}**`, ormMerging.body]),
    bulletList([
      ormMerging.start,
      ...ormMerging.steps.map(
        ({ title, operation: { does, name, into, note } }) =>
          `${title} ${does} \`${name}\`${into ? ` ${into}` : ""}.${note ? ` ${note}.` : ""}`,
      ),
    ]),
    paragraphs([
      `**${ormMerging.promise.first} ${ormMerging.promise.second}** ${ormMerging.promise.instead}`,
      ormMerging.story,
    ]),

    heading(2, ormAgents.heading),
    paragraphs(ormAgents.lead),
    paragraphs([ormAgents.picture, ormAgents.result]),

    heading(2, ormExtensions.heading),
    paragraphs([ormExtensions.body]),
    fence("bash", ormExtensions.example.command),
    fence("prisma", ormExtensions.example.model.code),
    fence("ts", ormExtensions.example.query.code),
    bulletList(
      ormExtensions.cards.map(
        ({ slug, name, does, by, href }) =>
          `[${name}](${href ?? `/extensions/${slug}`}), by ${by}${extensionLevel(slug) ? ` (${extensionLevel(slug)})` : ""}: ${does}`,
      ),
    ),
    link(ormExtensions.link),

    heading(2, ormWhatsNew.heading),
    heading(3, ormWhatsNew.wanted.title),
    bulletList(
      ormWhatsNew.wanted.items.map(({ name, votes, href }) => `${name}: [${votes} votes](${href})`),
    ),
    heading(3, ormWhatsNew.added.title),
    bulletList(
      ormWhatsNew.added.items.map(({ name, code, href }) => `[${name}](${href}): \`${code}\``),
    ),
    ctaList([ormWhatsNew.upgrade, ormWhatsNew.allNew, ormWhatsNew.allWanted]),

    heading(2, ormHosting.heading),
    paragraphs([ormHosting.body, ormHosting.elsewhere]),
    link(ormHosting.start),
    bulletList(
      ormHosting.products.map(
        ({ name, href, does, free }) =>
          `[${name}](${href}). ${does}: ${free.map(({ amount, what }) => `${amount} ${what}`).join("; ")}`,
      ),
    ),

    heading(2, `${ormStart.heading.first} ${ormStart.heading.second}`),
    paragraphs(ormStart.body),
    fence("bash", ormStart.command),
    paragraphs(`Or give your agent this prompt: ${ormStart.prompt.text}`),
    ctaList([ormHero.addToApp]),

    heading(2, ormSupport.heading),
    table(
      ["Database", "Status"],
      ormSupport.databases.map(({ name, status }) => [name, ORM_SUPPORT_LABELS[status]]),
    ),

    link(ormSupport.link),

    heading(2, ormQuestions.heading),
    ...ormQuestions.items.flatMap(({ question, answer }) => [
      heading(3, question),
      paragraphs(answer),
    ]),
    fence("bash", ormStart.command),
    link(ormStart.primary),
  ]);
}
