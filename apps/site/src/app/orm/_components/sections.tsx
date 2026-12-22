import type { ReactNode } from "react";
import Link from "next/link";
import {
  Check,
  Code,
  GraduationCap,
  Layers,
  PackagePlus,
  Rocket,
  ShieldCheck,
  ThumbsUp,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { ArrowRight } from "@/components/icons/forma";
import { PrismButton } from "@/components/brand/prism-button";
import { SpectralHeaderBackdrop } from "@/components/brand/spectral-header-backdrop";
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
  ormStart,
  ormSupport,
  ormWhatsNew,
  type OrmLink,
} from "@/components/product/content/orm";
import { renderFaqAnswer } from "@/lib/faq-answer";
import { cn } from "@/lib/utils";
import { AgentWorkspace } from "./agent-workspace";
import { ExtensionCarousel } from "./extension-carousel";
import { LanguageOfYourApp } from "./language";
import { MigrationPaths } from "./migration-paths";
import { PaperCode } from "./paper-code";

const BODY = "max-w-[66ch] text-pretty text-lg leading-relaxed text-muted-foreground";
const LEAD =
  "max-w-[46ch] text-pretty text-xl font-medium leading-snug text-foreground sm:text-2xl";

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
        "relative overflow-x-clip bg-white px-4 sm:px-8",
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
      <p className={cn("mt-10", LEAD)}>{ormMerging.promise}</p>
    </Section>
  );
}

const POINT_ICONS: Record<string, LucideIcon> = {
  parallel: Layers,
  caught: Zap,
  fixed: Wrench,
};

export function Agents() {
  return (
    <Section id="agents" heading={ormAgents.heading}>
      <p className={cn("mt-6", LEAD)}>{ormAgents.lead}</p>
      <div className="mt-12">
        <AgentWorkspace />
      </div>
      <ul className="mt-14 grid gap-x-12 gap-y-10 md:grid-cols-3">
        {ormAgents.points.map(({ id, title, body }) => {
          const Icon = POINT_ICONS[id];
          return (
            <li key={id}>
              <span className="flex size-11 items-center justify-center rounded-xl bg-[#121212] text-prism-cyan-300">
                <Icon aria-hidden className="size-5" />
              </span>
              <h3 className="mt-5 text-xl font-semibold leading-snug text-foreground">{title}</h3>
              <p className="mt-2 text-base leading-relaxed text-muted-foreground">{body}</p>
            </li>
          );
        })}
      </ul>
      <div className="mt-10 flex flex-wrap items-center gap-x-10 gap-y-6">
        <PrismButton href={ormStart.primary.href} still>
          {ormStart.primary.label}
        </PrismButton>
        <p className={BODY}>{renderFaqAnswer(ormAgents.skills)}</p>
      </div>
    </Section>
  );
}

/** Install it, use it in a model, and query it. */
function ExtensionExample() {
  const { command, model, query } = ormExtensions.example;
  const file = "mb-2 text-sm font-semibold text-prism-cyan-700";
  return (
    <div className="overflow-hidden rounded-2xl bg-white shadow-[0_40px_80px_-32px_rgba(0,0,0,0.4)] ring-1 ring-black/[0.05]">
      <p className="studio-mono overflow-x-auto whitespace-nowrap bg-[#121212] px-6 py-4 text-[0.8125rem] text-white [scrollbar-width:none] sm:text-[0.9375rem]">
        <span aria-hidden className="mr-3 text-prism-cyan-300">
          $
        </span>
        {command}
      </p>
      <div className="px-6 py-5">
        <p className={file}>{model.file}</p>
        <PaperCode code={model.code} kind="prisma" addedLine={model.added} />
      </div>
      <div className="border-t border-black/[0.08] px-6 py-5">
        <p className={file}>{query.file}</p>
        <PaperCode code={query.code} kind="ts" />
      </div>
    </div>
  );
}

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
        <ul className="divide-y divide-black/[0.1] border-y border-black/[0.1]">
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
                  <Link href={href} className="underline-offset-4 hover:underline">
                    {name}
                  </Link>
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
};
const BARS = ["#7be7f0", "#f8da85", "#ffb3b8", "#b3f4f9", "#fcedc2"];

export function WhatsNew() {
  const { intro, wanted, added, links } = ormWhatsNew;
  const [upgrade, ...more] = links;
  const most = Math.max(...wanted.items.map(({ votes }) => votes));
  const panel = "rounded-2xl p-6 sm:p-8";
  const title = "text-xl font-semibold";
  const row = "flex h-14 items-center text-[1.0625rem] font-medium";
  return (
    <Section id="whats-new" heading={ormWhatsNew.heading}>
      <p className={cn("mt-6", BODY)}>{intro}</p>
      <div className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div
          className={cn(
            panel,
            "bg-white shadow-[0_40px_80px_-32px_rgba(0,0,0,0.35)] ring-1 ring-black/[0.05]",
          )}
        >
          <h3 className={cn(title, "text-[#121212]")}>{wanted.title}</h3>
          <ul className="mt-5 space-y-2">
            {wanted.items.map(({ name, votes, href }, index) => (
              <li key={name}>
                <a
                  href={href}
                  className="group grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 rounded-lg py-2 text-[1.0625rem] font-medium text-[#121212] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007f8d] sm:h-14 sm:grid-cols-[13rem_minmax(0,1fr)_6.75rem] sm:py-0"
                >
                  <span className="truncate">{name}</span>
                  <span aria-hidden className="max-sm:order-last max-sm:col-span-2">
                    <span
                      className="block h-3 rounded-md sm:h-9"
                      style={{ width: `${(votes / most) * 100}%`, background: BARS[index] }}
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
        </div>
        <div className={cn(panel, "bg-[#121212]")}>
          <h3 className={cn(title, "text-white")}>{added.title}</h3>
          <ul className="mt-5 space-y-2">
            {added.items.map(({ id, name }) => {
              const Icon = NEW_ICONS[id];
              return (
                <li key={id} className={cn(row, "gap-4 text-white")}>
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-prism-cyan-300">
                    <Icon aria-hidden className="size-5" />
                  </span>
                  <span className="leading-snug">{name}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <div className="mt-10 flex flex-wrap items-center gap-x-10 gap-y-5">
        <PrismButton href={upgrade.href} still>
          {upgrade.label}
        </PrismButton>
        {more.map((link) => (
          <TextLink key={link.href} link={link} />
        ))}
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

export function Support() {
  const [ready, ...others] = ormSupport.databases;
  const icon = (name: string) => `/icons/technologies/${name}.svg`;
  return (
    <Section id="support" heading={ormSupport.heading} small>
      <p className={cn("mt-4", BODY)}>{renderFaqAnswer(ormSupport.text)}</p>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-x-12 gap-y-8 border-y border-black/[0.1] py-8">
        <div className="flex items-center gap-4">
          <img src={icon(ready.icon)} alt="" width={56} height={56} className="size-14" />
          <div>
            <p className="text-2xl font-semibold text-foreground">{ready.name}</p>
            <p className="flex items-center gap-1.5 text-base font-semibold text-prism-cyan-700">
              <Check aria-hidden className="size-4" />
              {ORM_SUPPORT_LABELS[ready.status]}
            </p>
          </div>
        </div>
        <ul className="flex flex-wrap gap-x-10 gap-y-6">
          {others.map(({ name, icon: file, status }) => (
            <li key={name} className="flex items-center gap-3">
              <img
                src={icon(file)}
                alt=""
                width={36}
                height={36}
                className="size-9 object-contain"
              />
              <span>
                <span className="block text-base font-medium text-foreground">{name}</span>
                <span className="block text-sm text-muted-foreground">
                  {ORM_SUPPORT_LABELS[status]}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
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
        <TextLink link={ormHero.addToApp} className="mt-8" />
      </div>
    </section>
  );
}
