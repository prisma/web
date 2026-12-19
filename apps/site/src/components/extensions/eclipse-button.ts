import { cva, type VariantProps } from "class-variance-authority";

/**
 * Eclipse's button (eclipse.prisma.io/r/button.json), the two variants this
 * page uses, at its md size, with one change made ahead of Eclipse: the corners
 * are fully rounded (Eclipse is adopting rounded buttons; its registry still has
 * rounded-md and px-3). Copied rather than imported: the site's own Button
 * is a different design (a pill with a prismatic hover), and the Eclipse
 * registry is not installed here. Use it on a <button>, or on a link that acts
 * as one, as Eclipse's "As a link" example does.
 */
export const eclipseButton = cva(
  "relative inline-flex h-8 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 align-middle text-sm font-medium transition-colors duration-150 outline-none select-none focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-foreground text-background hover:bg-foreground/85 active:bg-foreground/70",
        outline: "border border-input bg-background text-foreground hover:bg-secondary",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export type EclipseButtonVariant = VariantProps<typeof eclipseButton>["variant"];
