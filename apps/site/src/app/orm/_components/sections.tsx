import type { ReactNode } from "react";
import Link from "next/link";
import { Bot, Check, GitBranch, ThumbsUp } from "lucide-react";
import { extensions } from "@prisma-docs/ui/data/extensions";
import { ArrowRight } from "@/components/icons/forma";
import { PrismButton } from "@/components/brand/prism-button";
import { SpectralHeaderBackdrop } from "@/components/brand/spectral-header-backdrop";
import { CopyCommand } from "@/components/extensions/copy-command";
import { ExtensionCard } from "@/components/extensions/extension-card";
import {
  ORM_SUPPORT_LABELS,
  ormAgents,
  ormDatabase,
  ormExtensions,
  ormFramework,
  ormHosting,
  ormMerging,
  ormModels,
  ormQueries,
  ormQuestions,
  ormStart,
  ormSupport,
  ormWhatsNew,
  type OrmLink,
  type OrmSupportStatus,
} from "@/components/product/content/orm";
import { renderFaqAnswer } from "@/lib/faq-answer";
import { cn } from "@/lib/utils";
import { Code, Panel } from "./code";
import { AgentsMerge } from "./agents-merge";
import { DatabaseFollows } from "./database-follows";
import { LanguageSwitch } from "./language-switch";
import { FrameworkDiagram } from "./framework-diagram";
import { MigrationPaths } from "./migration-paths";
import { ModelsTyping } from "./models-typing";
import { SUPPORT_ICONS } from "./support-icons";

const BODY = "max-w-[66ch] text-pretty text-lg leading-relaxed text-muted-foreground";

export function TextLink({ link, className }: { link: OrmLink; className?: string }) {
  return (
    <Link
      href={link.href}
      className={cn(
        "group/link inline-flex items-center gap-1.5 font-semibold text-foreground underline decoration-black/20 underline-offset-4 transition-colors hover:decoration-black/60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground",
        className,
      )}
    >
      {link.label}
      <ArrowRight
        aria-hidden
        className="size-4 shrink-0 transition-transform duration-200 group-hover/link:translate-x-0.5 motion-reduce:transition-none"
      />
    </Link>
  );
}

function LinkRow({ links }: { links: OrmLink[] }) {
  return (
    <div className="mt-8 flex flex-wrap gap-x-8 gap-y-4">
      {links.map((link) => (
        <TextLink key={link.href} link={link} />
      ))}
    </div>
  );
}

function Section({
  id,
  heading,
  intro,
  tinted = false,
  lit = false,
  children,
}: {
  id: string;
  heading: string;
  intro?: string;
  tinted?: boolean;
  /** The hero's soft light behind the section, in place of a flat colour. */
  lit?: boolean;
  children?: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className={cn(
        "relative scroll-mt-20 px-4 py-20 sm:px-8 sm:py-28",
        lit && "overflow-hidden",
        tinted ? "bg-surface" : "bg-white",
      )}
    >
      {lit ? <SpectralHeaderBackdrop /> : null}
      <div className="relative mx-auto max-w-site">
        <h2
          id={`${id}-heading`}
          className="max-w-[24ch] text-balance text-[clamp(2rem,3.4vw,3rem)] leading-[1.08]"
        >
          {heading}
        </h2>
        {intro ? <p className={cn("mt-6", BODY)}>{intro}</p> : null}
        {children}
      </div>
    </section>
  );
}

export function Models() {
  return (
    <Section id="models" heading={ormModels.heading}>
      <div className="mt-12">
        <ModelsTyping />
      </div>
      <div className="mt-12 grid gap-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-16">
        <div>
          <p className={BODY}>{ormModels.body}</p>
          <p className={cn("mt-5", BODY)}>{ormModels.contract}</p>
          <LinkRow links={[ormModels.link]} />
        </div>
        <p className="self-start border-l-2 border-prism-cyan-500 pl-6 text-2xl font-semibold leading-snug text-foreground">
          <Link
            href={ormModels.proof.href}
            className="decoration-black/20 underline-offset-4 hover:underline"
          >
            {ormModels.proof.label}
          </Link>
        </p>
      </div>
    </Section>
  );
}

export function Queries() {
  return (
    <Section id="queries" heading={ormQueries.heading} intro={ormQueries.intro} tinted>
      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-16">
        <LanguageSwitch
          height="h-[17rem] sm:h-[22rem]"
          blocks={[{ label: "The latest posts", kind: "ts", ...ormQueries.code }]}
        />
        <div className="lg:pt-14">
          <p className={BODY}>{ormQueries.body}</p>
          <p className="mt-5 text-base leading-relaxed text-muted-foreground">
            {renderFaqAnswer(ormQueries.escape.text)}
          </p>
          <LinkRow links={[ormQueries.link]} />
        </div>
      </div>
    </Section>
  );
}

export function YourDatabase() {
  return (
    <Section id="database" heading={ormDatabase.heading} intro={ormDatabase.intro}>
      <div className="mt-10">
        <DatabaseFollows />
      </div>
      <div className="mt-10 grid gap-x-16 gap-y-5 lg:grid-cols-2">
        <p className={BODY}>{ormDatabase.body}</p>
        <p className={BODY}>{ormDatabase.safety}</p>
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-5">
        <PrismButton href={ormStart.primary.href} still>
          {ormStart.primary.label}
        </PrismButton>
        <TextLink link={ormDatabase.link} />
      </div>
    </Section>
  );
}

export function Merging() {
  return (
    <Section id="merging" heading={ormMerging.heading} lit>
      <div className="mt-12">
        <MigrationPaths />
      </div>
      <div className="mt-12 grid gap-10 lg:grid-cols-2 lg:gap-16">
        <p className={BODY}>{ormMerging.body[0]}</p>
        <div>
          <p className={BODY}>{ormMerging.body[1]}</p>
          <ul className="mt-6 space-y-4">
            {ormMerging.cases.map(({ title, body }) => (
              <li
                key={title}
                className="flex gap-3 text-base leading-relaxed text-muted-foreground"
              >
                <Check aria-hidden className="mt-1 size-4 shrink-0 text-prism-cyan-700" />
                <span>
                  <strong className="font-semibold text-foreground">{title}</strong> {body}
                </span>
              </li>
            ))}
          </ul>
          <LinkRow links={[ormMerging.link]} />
        </div>
      </div>
    </Section>
  );
}

function Point({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col">
      <h3 className="text-xl font-semibold leading-snug text-foreground">{title}</h3>
      {children}
    </div>
  );
}

export function Agents() {
  const { work, safety, feedback, skills } = ormAgents.points;
  const [before, after] = feedback.code.split(feedback.wrong);
  const prose = "mt-3 text-base leading-relaxed text-muted-foreground";
  return (
    <Section id="agents" heading={ormAgents.heading} intro={ormAgents.intro}>
      <div className="mt-12">
        <ul className="grid gap-4 md:grid-cols-3">
          {ormAgents.agents.map(({ branch, prompt, code }) => (
            <li key={branch}>
              <Panel className="flex h-full flex-col p-5">
                <p className="flex items-center justify-between gap-3 text-sm font-semibold text-foreground">
                  <span className="flex items-center gap-2">
                    <Bot aria-hidden className="size-4 text-prism-cyan-700" />
                    Agent
                  </span>
                  <span className="studio-mono flex min-w-0 items-center gap-1.5 text-xs font-normal text-[#646567]">
                    <GitBranch aria-hidden className="size-3.5 shrink-0" />
                    {branch}
                  </span>
                </p>
                <p className="mt-4 rounded-2xl rounded-bl-md bg-[#f4f5f7] px-4 py-3 text-base font-medium text-foreground">
                  {prompt}
                </p>
                <Code
                  bare
                  className="mt-4"
                  code={code}
                  kind="prisma"
                  label={`What the agent added on ${branch}`}
                />
              </Panel>
            </li>
          ))}
        </ul>
        <AgentsMerge />
      </div>
      <div className="mt-16 grid gap-x-16 gap-y-14 lg:grid-cols-2">
        <Point title={work.title}>
          <p className={prose}>{work.body}</p>
        </Point>
        <Point title={skills.title}>
          <p className={prose}>{renderFaqAnswer(skills.body)}</p>
        </Point>
        <Point title={safety.title}>
          <p className={prose}>{renderFaqAnswer(safety.body)}</p>
          <Code
            className="mt-5"
            code={safety.terminal}
            kind="terminal"
            label="Prisma refusing a migration in production"
          />
          <TextLink link={safety.link} className="mt-5 self-start" />
        </Point>
        <Point title={feedback.title}>
          <p className={prose}>{feedback.body}</p>
          <div className="mt-5 overflow-hidden rounded-xl border border-black/[0.08] bg-white">
            <pre
              tabIndex={0}
              role="group"
              aria-label="A query with a mistake"
              className="overflow-x-auto p-5 text-[0.8125rem] leading-[1.75] text-[#3a3b3c] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#007f8d]"
            >
              <code className="studio-mono">
                {before}
                <span className="underline decoration-[#d6123f] decoration-wavy decoration-from-font underline-offset-4">
                  {feedback.wrong}
                </span>
                {after}
              </code>
            </pre>
            <p className="studio-mono border-t border-black/[0.06] bg-[#fff4f6] px-5 py-3 text-[0.8125rem] text-[#af0a33]">
              {feedback.error}
            </p>
          </div>
        </Point>
      </div>
      <div className="mt-14">
        <PrismButton href={ormStart.primary.href} still>
          {ormStart.primary.label}
        </PrismButton>
      </div>
    </Section>
  );
}

const featuredExtensions = ormExtensions.featured.map(({ slug, does }) => {
  const entry = extensions.find((extension) => extension.slug === slug);
  if (!entry) throw new Error(`/orm features an extension that isn't in the directory: ${slug}`);
  return { ...entry, tldr: does };
});

export function Extensions() {
  return (
    <Section id="extensions" heading={ormExtensions.heading} intro={ormExtensions.intro} tinted>
      <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {featuredExtensions.map((entry) => (
          <ExtensionCard key={entry.slug} entry={entry} />
        ))}
      </ul>
      <div className="mt-12 grid items-center gap-6 lg:grid-cols-2 lg:gap-16">
        <p className={BODY}>{renderFaqAnswer(ormExtensions.example.text)}</p>
        <Code code={ormExtensions.example.code} kind="ts" label="Posts within 5 km" />
      </div>
      <LinkRow links={[ormExtensions.link]} />
    </Section>
  );
}

export function OpenFramework() {
  return (
    <Section id="open-framework" heading={ormFramework.heading}>
      <div className="mt-10 grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <div className="space-y-5">
          {ormFramework.body.map((paragraph) => (
            <p key={paragraph} className={BODY}>
              {renderFaqAnswer(paragraph)}
            </p>
          ))}
          <LinkRow links={ormFramework.links} />
        </div>
        <FrameworkDiagram />
      </div>
    </Section>
  );
}

const STATUS_STYLE: Record<OrmSupportStatus, string> = {
  ready: "font-semibold text-prism-cyan-700",
  "early-access": "text-foreground",
  "best-effort": "text-foreground",
  soon: "text-muted-foreground",
};

function SupportTable({
  title,
  rows,
}: {
  title: string;
  rows: { name: string; note?: string; status: OrmSupportStatus }[];
}) {
  return (
    <Panel className="self-start overflow-hidden">
      <table className="w-full text-left text-base">
        <thead>
          <tr className="border-b border-black/[0.08] text-sm text-muted-foreground">
            <th scope="col" className="px-5 py-3 font-medium">
              {title}
            </th>
            <th scope="col" className="px-5 py-3 font-medium">
              Status
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ name, note, status }) => (
            <tr
              key={name}
              className={cn(
                "border-b border-black/[0.06] last:border-0",
                status === "ready" && "bg-[#eeffff]",
              )}
            >
              <th scope="row" className="px-5 py-3.5 font-semibold text-foreground">
                {name}
                {note ? (
                  <span className="ml-2 text-sm font-normal text-muted-foreground">{note}</span>
                ) : null}
              </th>
              <td className={cn("px-5 py-3.5", STATUS_STYLE[status])}>
                <span className="inline-flex items-center gap-2">
                  {status === "ready" ? <Check aria-hidden className="size-4 shrink-0" /> : null}
                  {ORM_SUPPORT_LABELS[status]}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}

export function Support() {
  const { existing } = ormSupport;
  return (
    <Section id="support" heading={ormSupport.heading} intro={ormSupport.intro} tinted>
      <div className="mt-12 grid gap-6 lg:grid-cols-2">
        <SupportTable title="Database" rows={ormSupport.databases} />
        <div className="space-y-6">
          <SupportTable title="Runtime" rows={ormSupport.runtimes} />
          <Panel className="p-6">
            <h3 className="text-xl font-semibold text-foreground">{existing.title}</h3>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground">{existing.body}</p>
            <TextLink link={existing.link} className="mt-5" />
          </Panel>
        </div>
      </div>
      <LinkRow links={[ormSupport.statusLink]} />
      <dl className="mt-14 grid gap-8 md:grid-cols-3">
        {ormSupport.guides.map(({ title, names }) => (
          <div key={title}>
            <dt className="text-sm font-semibold text-foreground">{title}</dt>
            <dd className="mt-3">
              <ul className="flex flex-wrap gap-2">
                {names.map(({ name, href }) => {
                  const Icon = SUPPORT_ICONS[name];
                  const label = (
                    <>
                      {Icon ? <Icon aria-hidden className="size-4 shrink-0" /> : null}
                      {name}
                    </>
                  );
                  const pill =
                    "inline-flex min-h-9 items-center gap-2 rounded-full border border-black/[0.08] bg-white px-3.5 text-sm font-medium text-foreground";
                  return (
                    <li key={name}>
                      {href ? (
                        <Link
                          href={href}
                          className={cn(pill, "transition-colors hover:border-black/40")}
                        >
                          {label}
                        </Link>
                      ) : (
                        <span className={pill}>{label}</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </dd>
          </div>
        ))}
      </dl>
      <LinkRow links={[ormSupport.guidesLink]} />
      <p className="mt-10 text-sm text-muted-foreground">
        {ormSupport.size}{" "}
        <Link href={ormSupport.sizeLink.href} className="underline underline-offset-4">
          {ormSupport.sizeLink.label}
        </Link>
      </p>
    </Section>
  );
}

export function Hosting() {
  const { elsewhere } = ormHosting;
  return (
    <Section id="hosting" heading={ormHosting.heading} intro={ormHosting.intro} lit>
      <ul className="mt-12 grid gap-6 md:grid-cols-2">
        {ormHosting.products.map(({ id, name, href, does, free }) => (
          <li key={id}>
            <Panel className="flex h-full flex-col p-6 sm:p-8">
              <h3 className="text-2xl font-semibold text-foreground">{name}</h3>
              <p className="mt-3 text-base text-muted-foreground">{does}</p>
              <p className="mt-8 text-sm font-semibold text-prism-cyan-700">On the free tier</p>
              <ul className="mb-8 mt-3 flex flex-wrap gap-x-10 gap-y-4">
                {free.map(({ amount, what }) => (
                  <li key={what} className="text-sm text-muted-foreground">
                    <span className="block font-heading text-3xl font-semibold text-foreground">
                      {amount}
                    </span>{" "}
                    {what}
                  </li>
                ))}
              </ul>
              <TextLink link={{ label: `About ${name}`, href }} className="mt-auto self-start" />
            </Panel>
          </li>
        ))}
      </ul>
      <LinkRow links={[ormHosting.link]} />
      <p className="mt-6 text-base text-muted-foreground">
        {elsewhere.text}{" "}
        <Link
          href={elsewhere.href}
          className="font-medium text-foreground underline underline-offset-4"
        >
          {elsewhere.label}
        </Link>
        .
      </p>
    </Section>
  );
}

export function WhatsNew() {
  const { wanted, added } = ormWhatsNew;
  return (
    <Section id="whats-new" heading={ormWhatsNew.heading} tinted>
      <div className="mt-12 grid gap-6 lg:grid-cols-2">
        <Panel className="p-6 sm:p-8">
          <h3 className="text-xl font-semibold text-foreground">{wanted.title}</h3>
          <ul className="mt-4 divide-y divide-black/[0.06]">
            {wanted.items.map(({ name, votes, href }) => (
              <li key={name} className="flex items-center justify-between gap-4 py-3.5">
                <span className="text-lg font-medium text-foreground">{name}</span>
                <a
                  href={href}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#f4f5f7] px-3 py-1 text-sm font-semibold text-foreground hover:bg-[#e9eaec]"
                >
                  <ThumbsUp aria-hidden className="size-3.5" />
                  {votes} votes
                  <span className="sr-only"> for {name} on GitHub</span>
                </a>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel className="p-6 sm:p-8">
          <h3 className="text-xl font-semibold text-foreground">{added.title}</h3>
          <ul className="mt-4 divide-y divide-black/[0.06]">
            {added.items.map((item) => (
              <li key={item} className="py-3.5 text-lg font-medium text-foreground">
                {item}
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      <LinkRow links={ormWhatsNew.links} />
    </Section>
  );
}

export function Questions() {
  return (
    <Section id="questions" heading={ormQuestions.heading}>
      <dl className="mt-10 grid gap-x-16 gap-y-12 lg:grid-cols-2">
        {ormQuestions.items.map(({ id, question, answer }) => (
          <div key={question} id={id} className="scroll-mt-28">
            <dt className="text-xl font-semibold leading-snug text-foreground">{question}</dt>
            <dd className="mt-3 text-base leading-relaxed text-muted-foreground">
              {renderFaqAnswer(answer)}
            </dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}

export function Start() {
  return (
    <section
      aria-labelledby="start-heading"
      className="relative overflow-hidden bg-white px-4 py-24 sm:px-8 sm:py-32"
    >
      <SpectralHeaderBackdrop />
      <div className="relative mx-auto flex max-w-3xl flex-col items-center text-center">
        <h2
          id="start-heading"
          className="text-balance text-[clamp(2.25rem,4.5vw,3.5rem)] leading-[1.06]"
        >
          {ormStart.heading}
        </h2>
        <p className="mt-6 text-lg text-muted-foreground">{ormStart.body}</p>
        <CopyCommand command={ormStart.command} tone="ink" wrap className="mt-8 max-w-xl" />
        <p className="mt-4 text-sm text-muted-foreground">
          {ormStart.needs}{" "}
          <Link
            href={ormStart.database.href}
            className="text-foreground underline underline-offset-4"
          >
            {ormStart.database.label}
          </Link>
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-5">
          <PrismButton href={ormStart.primary.href} still>
            {ormStart.primary.label}
          </PrismButton>
          {ormStart.links.map((link) => (
            <TextLink key={link.href} link={link} />
          ))}
        </div>
      </div>
    </section>
  );
}
