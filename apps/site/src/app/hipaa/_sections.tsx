import Link from "next/link";
import { AnimatedWordmark } from "@/components/brand/animated-wordmark";
import { Pattern } from "@/components/brand/pattern";
import { PrismButtonOutline } from "@/components/brand/prism-button";
import { CheckBold } from "@/components/icons/forma";
import { Reveal } from "@/components/motion/reveal";
import { footer, security } from "./_content";

// The shared-responsibility split and the footer for /hipaa. The hero, plan
// and steps sections have their own files.

// "Prisma handles / You handle" — the shared-responsibility split under the
// security cards. Prisma's side is lifted the way the homepage comparison lifts
// its "after" column; the customer's side stays plain, since it isn't a
// downside, just the other half of the list.
export function HipaaResponsibilities() {
  const { prismaHandles, youHandle, ctas } = security;
  return (
    // pulled up under the icon-card grid it continues, rather than reading as
    // a section of its own
    <section className="-mt-8 bg-white px-4 pb-24 sm:-mt-16 sm:px-8 sm:pb-32">
      <div className="mx-auto max-w-site">
        <div className="grid gap-5 md:grid-cols-2">
          <Reveal delay={0.05} className="h-full">
            <div className="spectrum-border spectrum-border-on relative h-full overflow-hidden rounded-[1.25rem] border border-transparent bg-white p-8 shadow-[0_1px_2px_rgba(21,21,21,0.04),0_20px_40px_-16px_rgba(21,21,21,0.12)] sm:p-10">
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 opacity-[0.04] grayscale [mask-image:linear-gradient(to_bottom,black,transparent_55%)]"
              >
                <Pattern className="h-full w-full" scale={2.5} />
              </div>
              <h3 className="relative text-2xl">{prismaHandles.title}</h3>
              <ul className="relative mt-6 flex flex-col gap-3">
                {prismaHandles.items.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 text-pretty text-[0.9375rem] font-semibold leading-relaxed text-foreground"
                  >
                    <CheckBold className="mt-1 size-4 shrink-0 text-prism-cyan-500" aria-hidden />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
          <Reveal delay={0.15} className="h-full">
            <div className="h-full rounded-[1.25rem] border border-black/[0.08] bg-muted/40 p-8 sm:p-10">
              <h3 className="text-2xl">{youHandle.title}</h3>
              <ul className="mt-6 flex flex-col gap-3">
                {youHandle.items.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 text-pretty text-[0.9375rem] leading-relaxed text-muted-foreground"
                  >
                    <CheckBold className="mt-1 size-4 shrink-0 text-foreground/35" aria-hidden />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>

        <Reveal delay={0.2} className="mt-10 flex flex-wrap justify-center gap-3">
          {ctas.map((cta) => (
            <PrismButtonOutline
              key={cta.label}
              href={cta.href}
              ctaLocation="hipaa_responsibilities"
            >
              {cta.label}
            </PrismButtonOutline>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

// The ad page's footer: the site footer's frame (logo, ruled bottom bar, the
// giant animated wordmark rising out of the page) with only the copy's own
// line in it — no link columns, no socials, no contact.
export function HipaaFooter() {
  return (
    <footer className="overflow-hidden bg-white">
      <div className="mx-auto max-w-[96rem] px-6 sm:px-10">
        <div className="flex flex-col gap-6 border-t border-black/[0.06] pt-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo/full-color.svg" alt="Prisma" className="h-6 w-auto" />
            <span className="text-sm text-muted-foreground">{footer.copyright}</span>
          </div>
          <nav aria-label="Legal" className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {footer.links.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className="text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        {/* same wordmark and bleed as the site footer */}
        <div className="pointer-events-none relative mt-12 pb-6">
          <div className="w-[116.1%]">
            <AnimatedWordmark />
          </div>
        </div>
      </div>
    </footer>
  );
}
