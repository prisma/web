import {
  SpectralHeaderBackdrop,
  type SpectralBloom,
} from "@/components/brand/spectral-header-backdrop";

/**
 * The header of the site's utility pages (/changelog, /extensions,
 * /extensions/submit): a plain title and lead over the spectral backdrop, in
 * the same 88rem container as the blog post template so they all line up.
 * `children` is the row under the lead (text actions, feed links, a date).
 * The minimum height fits the longest of their leads, so the backdrop band is
 * the same height on every utility page however long the lead runs.
 */
export function UtilityPageHeader({
  eyebrow,
  title,
  lead,
  bloom,
  children,
}: {
  /** A line above the title, such as a link back to the page's directory. */
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  lead: React.ReactNode;
  /** Which arrangement of the backdrop's bloom to use; see SpectralHeaderBackdrop. */
  bloom?: SpectralBloom;
  children?: React.ReactNode;
}) {
  return (
    <header className="relative min-h-[27.5rem] overflow-hidden bg-background pb-12 pt-32 md:min-h-[27rem] md:pb-14 md:pt-40">
      <SpectralHeaderBackdrop bloom={bloom} />
      <div className="relative mx-auto max-w-[88rem] px-4 sm:px-6 lg:px-10">
        {eyebrow ? <div className="mb-5 text-sm">{eyebrow}</div> : null}
        <h1 className="text-[clamp(2.5rem,5vw,3.75rem)] leading-[1.05]">{title}</h1>
        <p className="mt-5 max-w-[60ch] text-pretty text-lg leading-relaxed text-muted-foreground">
          {lead}
        </p>
        {children ? (
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">{children}</div>
        ) : null}
      </div>
    </header>
  );
}

/**
 * A text action in the header row: plain semibold text with a small arrow.
 * On hover the cyan link underline appears and the arrow slides along.
 */
export const UTILITY_HEADER_ACTION =
  "group/action -my-1 inline-flex items-center gap-1 py-1 font-semibold text-foreground decoration-prism-cyan-400/60 decoration-2 underline-offset-4 hover:underline focus-visible:underline";
export const UTILITY_HEADER_ARROW =
  "size-4 transition-transform group-hover/action:translate-x-0.5";
