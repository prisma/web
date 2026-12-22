import Link from "next/link";
import { Check } from "lucide-react";
import { createPageMetadata } from "@/lib/page-metadata";
import { getLiveProof } from "@/lib/github-stars";
import { CopyCommand } from "@/components/extensions/copy-command";
import { LogoList, ormCompanies } from "@/components/sections/logo-cloud";
import { ProductHero } from "@/components/product/product-hero";
import { ormHero, ormHeroCode, ormStart } from "@/components/product/content/orm";
import { LanguageSwitch } from "./_components/language-switch";
import {
  Agents,
  Extensions,
  Hosting,
  Merging,
  Models,
  OpenFramework,
  Queries,
  Questions,
  Start,
  Support,
  TextLink,
  WhatsNew,
  YourDatabase,
} from "./_components/sections";

export const metadata = createPageMetadata({
  title: "Prisma ORM | Type-Safe ORM for TypeScript and Node.js",
  description:
    "Prisma ORM is a type-safe ORM for TypeScript and Node.js. Model your data, run migrations, and query your database, with access your agent can't get wrong.",
  path: "/orm",
  ogKicker: "Prisma ORM",
  ogAccent: "cyan",
});

const [addToApp, docs, usedBefore] = ormHero.links;

export default async function OrmPage() {
  const proof = await getLiveProof();
  return (
    <>
      <ProductHero
        name="Prisma ORM"
        accent="orm"
        hero={{
          headline: ormHero.headline,
          subheadline: ormHero.paragraphs.join(" "),
          primaryCta: { label: ormHero.start.label, href: ormStart.primary.href },
          secondaryCta: addToApp,
        }}
        subheadline={ormHero.paragraphs.map((paragraph) => (
          <span key={paragraph} className="block not-first:mt-4">
            {paragraph}
          </span>
        ))}
        bleed
        textureOpacity={0.03}
        bloomOpacity={0.5}
        bloom="mesh"
        hideRay
        hideKicker
        ctaSize="default"
        primaryStill
        secondaryAsLink
        splitFrom="xl"
        headlineMeasure="max-w-[20ch]"
        visualAspect={false}
        visual={
          <LanguageSwitch
            demo
            height="h-[22rem]"
            blocks={[
              { label: "The model", kind: "prisma", ...ormHeroCode.model },
              { label: "The query", kind: "ts", ...ormHeroCode.query },
            ]}
          />
        }
        belowBenefits={
          <div className="space-y-5">
            <div className="max-w-lg">
              <CopyCommand command={ormHero.start.command} wrap />
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {ormHero.start.needs}{" "}
                <Link
                  href={ormHero.start.database.href}
                  className="text-foreground underline underline-offset-4"
                >
                  {ormHero.start.database.label}
                </Link>
                .
              </p>
            </div>
            <div className="flex flex-wrap gap-x-7 gap-y-3 text-sm">
              <TextLink link={docs} />
              <TextLink link={usedBefore} />
            </div>
          </div>
        }
      />
      <section
        aria-label="About Prisma ORM"
        className="border-y border-black/[0.08] bg-white px-4 py-10 sm:px-8"
      >
        <div className="mx-auto max-w-site">
          <ul className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm text-muted-foreground">
            {ormHero.facts.map((fact) => (
              <li key={fact} className="flex items-center gap-2 font-semibold text-foreground">
                <Check aria-hidden className="size-4 shrink-0 text-prism-cyan-700" />
                {fact}
              </li>
            ))}
            {proof
              .filter(({ id }) => id === "github-stars")
              .map(({ id, stat, label }) => (
                <li key={id}>
                  <span className="font-semibold text-foreground">{stat}</span> {label}
                </li>
              ))}
          </ul>
          <p className="mb-7 mt-10 text-center text-sm text-muted-foreground">
            Teams building with Prisma
          </p>
          <LogoList logos={ormCompanies} lineFrom="xl" label="Teams building with Prisma" />
        </div>
      </section>
      <Models />
      <Queries />
      <YourDatabase />
      <Merging />
      <Agents />
      <Extensions />
      <OpenFramework />
      <Support />
      <Hosting />
      <WhatsNew />
      <Questions />
      <Start />
    </>
  );
}
