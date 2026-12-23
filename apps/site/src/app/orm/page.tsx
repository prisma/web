import { createPageMetadata } from "@/lib/page-metadata";
import { LogoList, ormCompanies } from "@/components/sections/logo-cloud";
import { MeshBloom } from "@/components/brand/mesh-bloom";
import { ProductHero } from "@/components/product/product-hero";
import { ormHero, ormStart } from "@/components/product/content/orm";
import { PageTurn } from "./_components/page-turn";
import { StartBox } from "./_components/start-box";
import {
  Agents,
  Extensions,
  Hosting,
  Language,
  Merging,
  Questions,
  Start,
  Support,
  TextLink,
  WhatsNew,
} from "./_components/sections";

export const metadata = createPageMetadata({
  title: "Prisma ORM | Type-Safe ORM for TypeScript and Node.js",
  description:
    "Prisma ORM is a type-safe ORM for TypeScript and Node.js. Model your data, run migrations, and query your database, with guardrails for your AI agents.",
  path: "/orm",
  ogKicker: "Prisma ORM",
  ogAccent: "cyan",
  social: { title: `${ormHero.name} | ${ormHero.headline}`, description: ormHero.text },
});

export default function OrmPage() {
  return (
    <>
      <ProductHero
        name="Prisma ORM"
        title={ormHero.name}
        accent="orm"
        hero={{
          headline: ormHero.headline,
          subheadline: ormHero.text,
          primaryCta: ormStart.primary,
          secondaryCta: ormHero.addToApp,
        }}
        subheadline={
          <>
            {ormHero.text}
            <strong className="mt-5 block text-xl font-semibold leading-snug text-foreground">
              {ormHero.thesis}
            </strong>
          </>
        }
        bleed
        textureOpacity={0.03}
        bloomOpacity={0.5}
        bloom={<MeshBloom className="dark:hidden" opacity={0.5} />}
        hideRay
        hideKicker
        compact
        actions={
          <>
            <StartBox />
            <div className="mt-5 flex flex-wrap gap-x-7 gap-y-3">
              <TextLink link={ormStart.primary} />
              <TextLink link={ormHero.addToApp} />
            </div>
          </>
        }
        columns="md:grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)] xl:gap-16"
        headlineMeasure="max-w-[12ch]"
        visualAspect={false}
        visual={<PageTurn />}
      />
      <section
        aria-label="About Prisma ORM"
        className="border-y border-contrast/[0.08] bg-background px-4 py-10 sm:px-8"
      >
        <div className="mx-auto max-w-site">
          <LogoList logos={ormCompanies} lineFrom="xl" label="Teams building with Prisma" />
          <p className="mt-10 text-center">
            <TextLink link={ormHero.usedBefore} />
          </p>
        </div>
      </section>
      <Language />
      <Merging />
      <Agents />
      <Extensions />
      <WhatsNew />
      <Hosting />
      <Start />
      <Support />
      <Questions />
    </>
  );
}
