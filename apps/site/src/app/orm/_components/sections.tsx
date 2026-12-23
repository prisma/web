import type { ReactNode } from "react";
import {
  Check,
  Code,
  GraduationCap,
  MessageSquareWarning,
  PackagePlus,
  Rocket,
  ShieldCheck,
  SlidersHorizontal,
  ThumbsUp,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { ArrowRight } from "@/components/icons/forma";
import { PrismButton } from "@/components/brand/prism-button";
import { SpectralHeaderBackdrop } from "@/components/brand/spectral-header-backdrop";
import { IconTile } from "@/components/brand/icon-tile";
import { CopyCommand } from "@/components/extensions/copy-command";
import {
  ORM_SUPPORT_LABELS,
  ormAgents,
  ormExtensions,
  ormHero,
  ormHosting,
  ormLanguage,
  ormMerging,
  ormQuestions,
  ormSpeed,
  ormStart,
  ormSupport,
  ormWhatsNew,
  type OrmLink,
} from "@/components/product/content/orm";
import { SiteLink } from "@/components/site-link";
import { renderFaqAnswer } from "@/lib/faq-answer";
import { cn } from "@/lib/utils";
import { AgentWorkspace } from "./agent-workspace";
import { CopyPrompt } from "./copy-prompt";
import { ExtensionCarousel } from "./extension-carousel";
import { LanguageOfYourApp } from "./language";
import { MigrationPaths } from "./migration-paths";
import { PaperCode } from "./paper-code";

const BODY = "max-w-[66ch] text-pretty text-lg leading-relaxed text-muted-foreground";
const LEAD =
  "max-w-[46ch] text-pretty text-xl font-medium leading-snug text-foreground sm:text-2xl";

export function TextLink({ link, className }: { link: OrmLink; className?: string }) {
  return (
    <SiteLink
      href={link.href}
      className={cn(
        "group/link inline-flex items-center gap-1.5 font-semibold text-foreground underline decoration-contrast/20 underline-offset-4 transition-colors hover:decoration-contrast/60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground",
        className,
      )}
    >
      {link.label}
      <ArrowRight
        aria-hidden
        className="size-4 shrink-0 transition-transform duration-200 group-hover/link:translate-x-0.5 motion-reduce:transition-none"
      />
    </SiteLink>
  );
}

function Section({
  id,
  heading,
  lit = false,
  small = false,
  headingWidth = "max-w-[24ch]",
  children,
}: {
  id: string;
  heading: string;
  /** The hero's soft light behind the section. */
  lit?: boolean;
  /** For reference sections, which people look up rather than read. */
  small?: boolean;
  headingWidth?: string;
  children?: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className={cn(
        "relative overflow-x-clip bg-background px-4 sm:px-8",
        small ? "py-14 sm:py-16" : "py-20 sm:py-28",
        "scroll-mt-20",
      )}
    >
      {lit ? <SpectralHeaderBackdrop /> : null}
      <div className="relative mx-auto max-w-site">
        <h2
          id={`${id}-heading`}
          className={cn(
            "text-balance",
            small
              ? "text-[clamp(1.5rem,2.2vw,2rem)] leading-[1.15]"
              : cn("text-[clamp(2rem,3.4vw,3rem)] leading-[1.08]", headingWidth),
          )}
        >
          {heading}
        </h2>
        {children}
      </div>
    </section>
  );
}

export function Language() {
  return (
    <Section id="language" heading={ormLanguage.heading}>
      <LanguageOfYourApp />
    </Section>
  );
}

export function Merging() {
  return (
    <Section id="merging" heading={ormMerging.heading}>
      {ormMerging.body.map((paragraph) => (
        <p key={paragraph} className={cn("mt-6", BODY)}>
          {renderFaqAnswer(paragraph)}
        </p>
      ))}
      <div className="mt-12">
        <MigrationPaths />
      </div>
      {/* It's on the back of the page, which only turns by itself for people who allow motion. */}
      <p className={cn("sr-only motion-reduce:not-sr-only motion-reduce:!mt-10", LEAD)}>
        {ormMerging.promise.first} {ormMerging.promise.second}
      </p>
    </Section>
  );
}

const POINT_ICONS: Record<string, LucideIcon> = {
  skills: GraduationCap,
  caught: ShieldCheck,
  fixed: Wrench,
};

export function Agents() {
  return (
    <Section id="agents" heading={ormAgents.heading} headingWidth="max-w-[26ch]">
      <p className={cn("mt-6", LEAD)}>{ormAgents.lead}</p>
      <div className="mt-12">
        <AgentWorkspace />
      </div>
      <ul className="mt-14 grid gap-x-12 gap-y-10 md:grid-cols-3">
        {ormAgents.points.map(({ id, title, body }) => {
          const Icon = POINT_ICONS[id];
          return (
            <li key={id}>
              <IconTile>
                <Icon aria-hidden className="size-5" />
              </IconTile>
              <h3 className="mt-5 text-xl font-semibold leading-snug text-foreground">{title}</h3>
              <p className="mt-2 text-base leading-relaxed text-muted-foreground">
                {renderFaqAnswer(body)}
              </p>
            </li>
          );
        })}
      </ul>
      <div className="mt-10 flex flex-wrap items-center gap-x-10 gap-y-6">
        <PrismButton href={ormStart.primary.href} still>
          {ormStart.primary.label}
        </PrismButton>
      </div>
    </Section>
  );
}

/** Install it, use it in a model, and query it. */
// fixed-colour-begin: ink on white paper
function ExtensionExample() {
  const { command, model, query } = ormExtensions.example;
  const file = "mb-2 text-sm font-semibold text-prism-cyan-700 dark:text-prism-cyan-300";
  return (
    <div className="overflow-hidden rounded-2xl bg-white dark:bg-[#24272d] shadow-[0_40px_80px_-32px_rgba(0,0,0,0.4)] ring-1 ring-black/[0.05] dark:ring-white/[0.12]">
      <p className="studio-mono overflow-x-auto whitespace-nowrap bg-[#121212] px-6 py-4 dark:bg-black text-[min(0.8125rem,3.05vw)] text-white [scrollbar-width:none] sm:text-[0.9375rem]">
        <span aria-hidden className="mr-3 text-prism-cyan-300">
          $
        </span>
        {command}
      </p>
      <div className="px-6 py-5">
        <p className={file}>{model.file}</p>
        <PaperCode code={model.code} kind="prisma" addedLines={model.added} />
      </div>
      <div className="border-t border-black/[0.08] px-6 py-5 dark:border-white/[0.12]">
        <p className={file}>{query.file}</p>
        <PaperCode code={query.code} kind="ts" addedLines={query.added} />
      </div>
    </div>
  );
}
// fixed-colour-end

export function Extensions() {
  return (
    <Section
      id="extensions"
      heading={ormExtensions.heading}
      headingWidth="max-w-[24ch] lg:max-w-[calc(50%-3rem)]"
      lit
    >
      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-x-16 gap-y-10 lg:grid-cols-2">
        <div className="space-y-5">
          <p className={BODY}>{renderFaqAnswer(ormExtensions.body)}</p>
          <p className={BODY}>{renderFaqAnswer(ormExtensions.independence)}</p>
          <div className="pt-3">
            <PrismButton href={ormExtensions.link.href} still>
              {ormExtensions.link.label}
            </PrismButton>
          </div>
        </div>
        <div className="lg:-mt-36 xl:-mt-40">
          <ExtensionExample />
        </div>
      </div>
      <div className="-mx-4 mt-10 sm:mx-[calc(50%-50vw)]">
        <ExtensionCarousel />
      </div>
    </Section>
  );
}

/** The app that Prisma Compute runs, drawn beside the database it uses. */
// fixed-colour-begin: a drawing of an app's window
function AppWindow() {
  return (
    <div
      aria-hidden
      className="mx-auto w-[4.25rem] overflow-hidden rounded-lg bg-white shadow-[0_14px_28px_-12px_rgba(18,18,18,0.45)] ring-1 ring-black/[0.08] sm:w-[5rem]"
    >
      <div className="flex gap-1 bg-[#121212] px-2 py-1.5">
        <span className="size-1.5 rounded-full bg-prism-red-400" />
        <span className="size-1.5 rounded-full bg-prism-yellow-300" />
        <span className="size-1.5 rounded-full bg-prism-cyan-400" />
      </div>
      <div className="space-y-1.5 p-2">
        <span className="block h-4 rounded bg-prism-cyan-200" />
        <span className="block h-1.5 w-4/5 rounded-full bg-[#dfe1e5]" />
        <span className="block h-1.5 w-3/5 rounded-full bg-[#dfe1e5]" />
      </div>
    </div>
  );
}
// fixed-colour-end

export function Hosting() {
  return (
    <Section id="hosting" heading={ormHosting.heading} lit>
      <div className="mt-8 grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-16">
        <div className="space-y-5">
          <p className={BODY}>{renderFaqAnswer(ormHosting.body)}</p>
          <div className="pb-1 pt-3">
            <PrismButton href={ormHosting.start.href} still>
              {ormHosting.start.label}
            </PrismButton>
          </div>
          <p className={BODY}>{renderFaqAnswer(ormHosting.elsewhere)}</p>
        </div>
        <ul className="divide-y divide-contrast/[0.1] border-y border-contrast/[0.1]">
          {ormHosting.products.map(({ id, name, href, does, free }) => (
            <li
              key={id}
              className="grid grid-cols-[4.5rem_1fr] items-center gap-x-6 gap-y-5 py-7 sm:grid-cols-[5.5rem_12rem_1fr]"
            >
              {id === "postgres" ? (
                <img
                  src="/illustrations/orm/database.webp"
                  alt=""
                  width={88}
                  height={88}
                  className="w-full"
                />
              ) : (
                <AppWindow />
              )}
              <div>
                <h3 className="text-xl font-semibold text-foreground">
                  <SiteLink href={href} className="underline-offset-4 hover:underline">
                    {name}
                  </SiteLink>
                </h3>
                <p className="mt-1 text-base text-muted-foreground">{does}</p>
              </div>
              <ul className="flex flex-wrap gap-x-10 gap-y-4 max-sm:col-span-2">
                {free.map(({ amount, what }) => (
                  <li key={what} className="text-sm text-muted-foreground">
                    <span className="block font-heading text-3xl font-semibold text-foreground">
                      {amount}
                    </span>{" "}
                    {what}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}

const NEW_ICONS: Record<string, LucideIcon> = {
  query: Rocket,
  sql: Code,
  skills: GraduationCap,
  policy: ShieldCheck,
  create: PackagePlus,
  middleware: SlidersHorizontal,
  errors: MessageSquareWarning,
};
const BARS = ["#7be7f0", "#f8da85", "#ffb3b8"];

/** The end of a list that goes on: it fades out, under a link to the rest. */
function AndMore({ link, dark = false }: { link: OrmLink; dark?: boolean }) {
  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-x-0 bottom-0 flex h-44 items-end justify-center rounded-b-2xl bg-gradient-to-t from-35% to-transparent pb-7",
        dark ? "from-terminal" : "from-card",
      )}
    >
      <TextLink
        link={link}
        className={cn(
          "pointer-events-auto",
          dark &&
            "text-terminal-foreground decoration-terminal-foreground/40 hover:decoration-terminal-foreground",
        )}
      />
    </div>
  );
}

export function WhatsNew() {
  const { intro, wanted, added, upgrade, allWanted, allNew } = ormWhatsNew;
  const most = Math.max(...wanted.items.map(({ votes }) => votes));
  const panel = "relative overflow-hidden rounded-2xl p-6 sm:p-8";
  const title = "text-xl font-semibold";
  const row = "flex h-14 items-center text-[1.0625rem] font-medium";
  return (
    <Section id="whats-new" heading={ormWhatsNew.heading}>
      <p className={cn("mt-6", BODY)}>{intro}</p>
      <div className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div
          className={cn(
            panel,
            "bg-card shadow-[0_40px_80px_-32px_rgba(0,0,0,0.35)] ring-1 ring-contrast/[0.05]",
          )}
        >
          <h3 className={cn(title, "text-[#121212] dark:text-foreground")}>{wanted.title}</h3>
          <ul className="mt-5 space-y-2">
            {wanted.items.map(({ name, votes, href }, index) => (
              <li key={name}>
                <a
                  href={href}
                  className="group grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 rounded-lg py-2 text-[1.0625rem] font-medium text-[#121212] dark:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007f8d] sm:h-14 sm:grid-cols-[13rem_minmax(0,1fr)_6.75rem] sm:py-0"
                >
                  <span className="truncate">{name}</span>
                  <span aria-hidden className="max-sm:order-last max-sm:col-span-2">
                    <span
                      className="block h-3 rounded-md sm:h-9"
                      style={{
                        width: `${(votes / most) * 100}%`,
                        background: BARS[index % BARS.length],
                      }}
                    />
                  </span>
                  <span className="flex items-center justify-end gap-2 whitespace-nowrap group-hover:underline">
                    <ThumbsUp aria-hidden className="size-4 max-sm:hidden" />
                    {votes} votes
                    <span className="sr-only"> for {name} on GitHub</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
          <AndMore link={allWanted} />
        </div>
        <div className={cn(panel, "bg-terminal dark:ring-1 dark:ring-contrast/[0.1]")}>
          <h3 className={cn(title, "text-terminal-foreground")}>{added.title}</h3>
          <ul className="mt-5 space-y-2">
            {added.items.map(({ id, name }) => {
              const Icon = NEW_ICONS[id];
              return (
                <li key={id} className={cn(row, "gap-4 text-terminal-foreground")}>
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-terminal-foreground/10 text-prism-cyan-300">
                    <Icon aria-hidden className="size-5" />
                  </span>
                  <span className="leading-snug">{name}</span>
                </li>
              );
            })}
          </ul>
          <AndMore link={allNew} dark />
        </div>
      </div>
      <div className="mt-10 flex flex-wrap items-center gap-x-10 gap-y-5">
        <PrismButton href={upgrade.href} still>
          {upgrade.label}
        </PrismButton>
      </div>
    </Section>
  );
}

export function Questions() {
  return (
    <Section id="questions" heading={ormQuestions.heading}>
      <dl className="mt-10 grid gap-x-16 gap-y-12 lg:grid-cols-2">
        {ormQuestions.items.map(({ question, answer }) => (
          <div key={question}>
            <dt className="font-heading text-xl font-medium leading-snug">{question}</dt>
            <dd className="mt-3 text-base leading-relaxed text-muted-foreground">
              {renderFaqAnswer(answer)}
            </dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}

const LEVELS = ["ready", "early-access"] as const;

/** Bars for people who check: longer is faster, shorter is smaller. */
export function Speed() {
  return (
    <Section id="speed" heading={ormSpeed.heading} small>
      <div className="mt-8 grid gap-x-16 gap-y-10 md:grid-cols-2">
        {ormSpeed.charts.map(({ title, bars }) => {
          const most = Math.max(...bars.map(({ value }) => value));
          return (
            <div key={title}>
              <h3 className="text-base font-medium">{title}</h3>
              <ul className="mt-4 space-y-3">
                {bars.map(({ name, value, label }) => (
                  <li
                    key={name}
                    className="grid grid-cols-[8.5rem_minmax(0,1fr)_4rem] items-center gap-x-3 text-sm text-foreground"
                  >
                    <span className={cn(name === ormSpeed.ours && "font-semibold")}>{name}</span>
                    <span
                      aria-hidden
                      className={cn(
                        "h-3 rounded-full",
                        name === ormSpeed.ours ? "bg-prism-cyan-700" : "bg-contrast/15",
                      )}
                      style={{ width: `${(value / most) * 100}%` }}
                    />
                    <span className="text-right tabular-nums">{label}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
      <p className="mt-8 text-sm text-muted-foreground">{ormSpeed.note}</p>
      <TextLink link={ormSpeed.link} className="mt-4" />
    </Section>
  );
}

export function Support() {
  const cell = "border-t border-contrast/[0.08] px-3 py-3.5 sm:px-6";
  return (
    <Section id="support" heading={ormSupport.heading} small>
      <div className="mt-8 overflow-x-auto rounded-2xl bg-card shadow-[0_24px_56px_-32px_rgba(0,0,0,0.35)] ring-1 ring-contrast/[0.08]">
        <table className="w-full text-left text-base text-foreground max-sm:text-sm">
          <thead className="bg-surface text-sm max-sm:text-xs">
            <tr>
              <th scope="col" className="px-3 py-4 font-semibold sm:w-1/3 sm:px-6">
                Database
              </th>
              {LEVELS.map((level) => (
                <th key={level} scope="col" className="px-3 py-4 text-center font-semibold sm:px-6">
                  {ORM_SUPPORT_LABELS[level]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ormSupport.databases.map(({ name, icon, status }) => (
              <tr key={name}>
                <th scope="row" className={cn(cell, "font-medium")}>
                  <span className="flex items-center gap-3">
                    <img
                      src={`/icons/technologies/${icon}.svg`}
                      alt=""
                      width={28}
                      height={28}
                      className="size-7 shrink-0 object-contain dark:rounded-md dark:bg-foreground dark:p-0.5 max-sm:hidden"
                    />
                    {name}
                  </span>
                </th>
                {LEVELS.map((level) => (
                  <td key={level} className={cn(cell, "text-center")}>
                    {status === level ? (
                      <span
                        className={cn(
                          "inline-flex size-7 items-center justify-center rounded-full",
                          level === "ready"
                            ? "bg-prism-cyan-700 text-terminal-foreground"
                            : "bg-[#eceef1] text-[#3a3b3c] dark:bg-contrast/15 dark:text-foreground",
                        )}
                      >
                        <Check aria-label={ORM_SUPPORT_LABELS[level]} className="size-4" />
                      </span>
                    ) : null}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <TextLink link={ormSupport.link} className="mt-6" />
    </Section>
  );
}

/** The page ends on the hero's promise, with the visitor's next step. */
// fixed-colour-begin: the page ends on black in both themes
export function Start() {
  const { heading, body, command, prompt } = ormStart;
  return (
    <section
      aria-labelledby="start-heading"
      className="relative overflow-hidden bg-[#121212] bg-[radial-gradient(45%_80%_at_100%_0%,rgba(1,215,228,0.28),transparent),radial-gradient(40%_70%_at_70%_120%,rgba(243,195,6,0.2),transparent),radial-gradient(45%_70%_at_15%_115%,rgba(243,74,96,0.28),transparent)] px-4 py-28 sm:px-8 sm:py-40"
    >
      <div className="relative mx-auto max-w-site">
        <h2
          id="start-heading"
          className="text-balance font-heading text-[clamp(3rem,9vw,8rem)] font-semibold leading-[0.98] text-white"
        >
          {heading.first} <span className="text-prism-cyan-300">{heading.second}</span>
        </h2>
        <p className="mt-7 text-xl text-white/80 sm:text-2xl">{body}</p>
        <CopyCommand
          command={command}
          wrap
          className="mt-12 max-w-xl border-transparent px-5 py-4 text-sm sm:text-base"
        />
        <div className="mt-7 flex flex-wrap items-center gap-x-8 gap-y-5">
          <CopyPrompt {...prompt} />
          <TextLink
            link={ormHero.addToApp}
            className="text-white decoration-white/30 hover:decoration-white focus-visible:outline-white"
          />
        </div>
      </div>
    </section>
  );
}
// fixed-colour-end
