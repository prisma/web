import { Children, isValidElement, type ReactNode } from "react";
import { CarouselShell } from "./CarouselShell";

type Source = "github" | "x" | "hackernews";

type IncidentProps = {
  month: string;
  /** The agent named in the post. Not every incident was Claude. */
  agent: string;
  source: Source;
  /** The quoted post, then a paragraph linking to the original. */
  children: ReactNode;
};

const SOURCE_ICONS: Record<Source, ReactNode> = {
  github: (
    <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.58.24 2.75.12 3.04.74.81 1.18 1.83 1.18 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.13v3.16c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
  ),
  x: (
    <path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.68l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23Zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64Z" />
  ),
  hackernews: <path d="M2 2h20v20H2V2Zm9.1 11.5V18h1.8v-4.5L16.8 6h-2L12 11.6 9.2 6h-2l3.9 7.5Z" />,
};

/**
 * One post about a lost database. The text and the link come from the MDX
 * children, so the post's Markdown rendition keeps them when it drops the tags.
 */
export function Incident({ month, agent, source, children }: IncidentProps) {
  return (
    <article
      aria-label={month}
      className="flex h-full min-h-64 flex-col rounded-square-high border border-stroke-neutral bg-background-default p-6 shadow-box-low"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="font-sans-display text-lg font-medium text-foreground-neutral-strong">
          {month}
        </span>
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="size-4.5 shrink-0 fill-current text-foreground-neutral-weak"
        >
          {SOURCE_ICONS[source]}
        </svg>
      </div>
      <span className="mt-1 text-sm text-foreground-neutral-weak">{agent}</span>
      <div className="mt-5 flex flex-1 flex-col text-lg leading-snug text-foreground-neutral-strong [&>p]:m-0 [&>p:last-child]:mt-auto [&>p:last-child]:pt-6 [&>p:last-child]:text-sm [&>p:last-child]:leading-normal [&>p:last-child]:text-balance [&_a]:text-foreground-neutral-weak [&_a]:underline [&_a]:underline-offset-4 [&_a:hover]:text-foreground-neutral-strong [&_code]:whitespace-nowrap [&_code]:font-mono [&_code]:text-[0.88em]">
        {children}
      </div>
    </article>
  );
}

export function IncidentCarousel({ children }: { children: ReactNode }) {
  const incidents = Children.toArray(children).filter(isValidElement<IncidentProps>);

  return (
    <CarouselShell months={incidents.map((incident) => incident.props.month)}>
      {incidents}
    </CarouselShell>
  );
}
