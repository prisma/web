"use client";

import { useEffect, useState } from "react";
import { Check, Clipboard } from "lucide-react";
import { CodeBlock, Pre } from "@prisma/eclipse";
import { AGENTS_SNIPPET } from "@/lib/agents-snippet";

/**
 * The AGENTS.md instruction as a titled Eclipse code block, with its own copy
 * button: after copying it says where the text goes ("Copied, paste it into
 * AGENTS.md") for a moment, instead of only showing a tick. Everything else
 * is the standard code block frame, so it matches the page's other blocks.
 */
export function AgentsSnippet() {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2500);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(AGENTS_SNIPPET);
      setCopied(true);
    } catch {
      // Clipboard access can be refused; the text stays visible and selectable.
    }
  };

  return (
    <CodeBlock
      title="AGENTS.md"
      allowCopy={false}
      Actions={({ className }) => (
        <div className={className}>
          <button
            type="button"
            onClick={copy}
            className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs text-fd-muted-foreground transition-colors duration-[120ms] ease-out hover:text-fd-foreground focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none"
          >
            {copied ? (
              <>
                <Check aria-hidden className="size-3.5" />
                <span>Copied, paste it into AGENTS.md</span>
              </>
            ) : (
              <>
                <Clipboard aria-hidden className="size-3.5" />
                <span className="sr-only">Copy the AGENTS.md instruction</span>
              </>
            )}
          </button>
          <span aria-live="polite" className="sr-only">
            {copied ? "Copied. Paste it into AGENTS.md." : ""}
          </span>
        </div>
      )}
    >
      <Pre>
        <code>
          {AGENTS_SNIPPET.split("\n").map((line) => (
            <span key={line} className="line px-4">
              {line}
            </span>
          ))}
        </code>
      </Pre>
    </CodeBlock>
  );
}
