"use client";

import { useState } from "react";
import { Check, Link2 } from "lucide-react";
import { shareSocials } from "@prisma-docs/ui/data/footer";
import { FontAwesomeScript } from "@prisma-docs/ui/components/fontawesome-web";
import { cn } from "@/lib/utils";

/**
 * The guide's share links for the right-hand rail, the same as the blog's
 * BlogShareList (apps/blog/src/components/BlogShare.tsx): 14px muted rows with
 * the same Font Awesome brand icons, full ink on hover. Those icons come from
 * the web kit the blog loads (`FontAwesomeScript` in @prisma-docs/ui); the
 * site's own kit has no brand icons, so this list loads the web kit too.
 *
 * Unlike the blog, the page URL and the text are URI-encoded, so a
 * description with "%", "&" or "#" still makes a valid share link.
 */
const RAIL_ROW =
  "inline-flex h-8 w-full cursor-pointer items-center gap-2.5 rounded-md text-sm text-fd-muted-foreground no-underline transition-colors duration-[120ms] ease-out outline-none hover:text-fd-foreground hover:duration-0 focus-visible:bg-fd-foreground/[0.06] motion-reduce:transition-none [&_svg]:size-3.5 [&_svg]:shrink-0";

// One 16px box per icon, so the brand glyphs and the link icon start every
// label on the same line.
const ICON_BOX = "inline-flex size-4 shrink-0 items-center justify-center";

type ShareSocial = {
  label: string;
  icon: string;
  url?: (args: { current_page: string; text_data: string }) => string;
  copy?: boolean;
};

export function GuideShareList({ url, text }: { url: string; text: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <div className="flex flex-col">
      <FontAwesomeScript />
      {(shareSocials as ShareSocial[]).map((social) =>
        social.url ? (
          <a
            key={social.label}
            href={social.url({
              current_page: encodeURIComponent(url),
              text_data: encodeURIComponent(text),
            })}
            target="_blank"
            rel="noopener"
            className={RAIL_ROW}
          >
            <span aria-hidden className={ICON_BOX}>
              <i className={cn(social.icon, "text-[14px]")} />
            </span>
            Share on {social.label}
          </a>
        ) : social.copy ? (
          <button
            key={social.label}
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(url);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              } catch {
                // Clipboard access can be refused; the address bar still has the URL.
              }
            }}
            className={RAIL_ROW}
          >
            <span aria-hidden className={ICON_BOX}>
              {copied ? <Check /> : <Link2 />}
            </span>
            {copied ? "Link copied" : "Copy link"}
          </button>
        ) : null,
      )}
    </div>
  );
}
