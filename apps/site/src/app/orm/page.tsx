import { createPageMetadata } from "@/lib/page-metadata";
import { LogoList, ormCompanies } from "@/components/sections/logo-cloud";
import { MeshBloom } from "@/components/brand/mesh-bloom";
import { ProductHero } from "@/components/product/product-hero";
import { ormHero, ormStart } from "@/components/product/content/orm";
import { PageTurn } from "./_components/page-turn";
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
        ctaSize="default"
        primaryStill
        secondaryAsLink
        columns="min-[56rem]:grid-cols-[19rem_minmax(0,1fr)] min-[56rem]:gap-10 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)] xl:gap-16"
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
      <Support />
      <Questions />
      <Start />
    </>
  );
}
