import cpu3DImage from "@prisma-docs/ui/assets/brand/cpu-3d.webp";
// The database render with its bands reordered to cyan, yellow, coral from
// the top, so it matches the chip render beside it.
import database3DImage from "@prisma-docs/ui/assets/brand/database-3d-cyan-top.webp";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { Github } from "@/components/icons/forma";
import { getLiveProof } from "@/lib/github-stars";
import { CommandCopy, HeroCta } from "./hero-home-b-client";
import { LogoList } from "./logo-cloud";
import styles from "./hero-home-b.module.css";

const SIGN_UP = "https://console.prisma.io/sign-up";

type Product = {
  index: string;
  kind: string;
  tag: string;
  image: StaticImageData;
  cta: string;
  ctaAriaLabel: string;
  ctaLocation: string;
  /** The "or run" command beside the CTA, when there is one. */
  command?: string;
  /**
   * Optical size: the chip's file has empty space above and below it, so at
   * the same box it reads about 20% smaller than the database, which runs
   * edge to edge. Scaled so the two carry the same visual weight.
   */
  artScale?: number;
};

const PRODUCTS: Product[] = [
  {
    index: "01",
    kind: "Database",
    tag: "Postgres",
    image: database3DImage,
    cta: "Get a DB",
    ctaAriaLabel: "Get a database: sign up for Prisma Postgres",
    ctaLocation: "hero_b_database",
    command: "npx create-db",
  },
  {
    index: "02",
    kind: "Compute",
    tag: "TypeScript",
    image: cpu3DImage,
    cta: "Deploy",
    ctaAriaLabel: "Deploy: sign up for Prisma Compute",
    ctaLocation: "hero_b_compute",
    artScale: 1.15,
    // The project starter for now: `npx prisma deploy` stays off the hero
    // until deploying without a region works without a prompt.
    command: "npm create prisma",
  },
];

function ArrowRight({ size }: { size: number }) {
  return (
    <svg
      className={styles.arrow}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

/**
 * Version B of the homepage hero (see lib/homepage-experiment.ts): what you
 * can do here, straight away. Get a Postgres database or deploy an app, from
 * the Console or with one command; the ORM gets a quiet link.
 */
export async function HeroHomeB() {
  // The live GitHub star count, refreshed hourly, as on today's hero (see
  // lib/github-stars.ts); "47,800+" if GitHub can't be reached.
  const proof = await getLiveProof();
  // No stars entry, no caption: never put another stat next to "stars on GitHub".
  const stars = proof.find((entry) => entry.id === "github-stars");

  return (
    <div className={styles.root}>
      <div className={styles.bloom} aria-hidden>
        <div className={styles.band} />
        <div className={styles.silk} />
        <div className={`${styles.pool} ${styles.poolCyan}`} />
        <div className={`${styles.pool} ${styles.poolYellow}`} />
        <div className={`${styles.pool} ${styles.poolCoral}`} />
        <div className={`${styles.beam} ${styles.beamCyan}`} />
        <div className={`${styles.beam} ${styles.beamYellow}`} />
        <div className={`${styles.beam} ${styles.beamRed}`} />
        <div className={styles.sheen} />
        <div className={styles.fadeTop} />
        <div className={styles.fadeBottom} />
      </div>

      <section className={`${styles.wrap} ${styles.heroSection}`}>
        <div className={styles.hero}>
          {/* Static, as decided by the head of product (2026-12-04): the whole line,
              no turning drum. The square stays on "agents", which never wraps. */}
          <h1 className={styles.headline}>
            Infra for humans <br />
            and{" "}
            <span className={styles.lastWord}>
              agents
              <span className={styles.square} aria-hidden />
            </span>
          </h1>
          <div className={styles.side}>
            <p className={styles.pitch}>
              Managed Postgres and app hosting, driven from one CLI by you and your{"\u00a0"}agent.{" "}
              <span className={styles.free}>Start free, no credit card.</span>
            </p>
            <Link href="/orm" className={styles.ormLink}>
              Prisma ORM is open source
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      <section className={`${styles.wrap} ${styles.cardSection}`}>
        <div className={styles.card}>
          <div className={styles.tiles}>
            {PRODUCTS.map((product) => (
              <article key={product.kind} className={styles.tile}>
                <div className={styles.tileHead}>
                  <span>
                    {product.index} · {product.kind.toUpperCase()}
                  </span>
                  <span className={styles.tag}>
                    <span className={styles.dot} aria-hidden />
                    {product.tag}
                  </span>
                </div>
                <div className={styles.tileArt}>
                  <Image
                    src={product.image}
                    alt=""
                    width={252}
                    height={252}
                    loading="eager"
                    style={product.artScale ? { scale: String(product.artScale) } : undefined}
                  />
                </div>
                <div className={styles.tileFoot}>
                  <HeroCta
                    href={SIGN_UP}
                    label={product.cta}
                    ctaLocation={product.ctaLocation}
                    ariaLabel={product.ctaAriaLabel}
                  >
                    <span className={styles.ctaTitle}>{product.cta}</span>
                    <span className={styles.ctaCircle}>
                      <ArrowRight size={18} />
                    </span>
                  </HeroCta>
                  {product.command && (
                    <div className={styles.alt}>
                      <span className={styles.altLabel}>or run</span>
                      <CommandCopy command={product.command} ctaLocation={product.ctaLocation} />
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* The customer logos, pinned to the bottom of the frame; version B
          leaves out the separate logo section below the hero (see
          home-page.tsx). */}
      {/* Takes the frame's spare height, up to the gap above the headline. */}
      <div className={styles.spacer} aria-hidden />
      <div className={`${styles.wrap} ${styles.logosRow}`}>
        {/* The live GitHub star count as the logos' caption, so the two read as one
          sign-off. */}
        {stars && (
          <p className={styles.proof}>
            <span className={styles.proofItem}>
              <Github width={13} height={13} aria-hidden />
              <span className={styles.proofStat}>{stars.stat}</span> stars on GitHub
            </span>
          </p>
        )}
        <LogoList className={styles.logos} label="Companies that use Prisma" />
      </div>
    </div>
  );
}
