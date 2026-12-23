"use client";

import { CodeBlock as EclipseCodeBlock, type CodeBlockProps } from "@prisma/eclipse";
import { useEffect, useRef, useState } from "react";

/**
 * How long the check mark shows, as in Eclipse's own copy button. fumadocs'
 * `useCopyButton` is not used here because its time is fixed at 1.5 seconds.
 */
const CHECKED_MS = 2000;

/** The text of a code block as it is copied: as shown, minus parts marked `nd-copy-ignore`. */
function codeText(pre: HTMLElement): string {
  const copy = pre.cloneNode(true) as HTMLElement;
  for (const node of copy.querySelectorAll(".nd-copy-ignore")) node.replaceWith("\n");
  return copy.textContent ?? "";
}

function CopyButton() {
  const ref = useRef<HTMLButtonElement>(null);
  const timer = useRef<number>(undefined);
  const [checked, setChecked] = useState(false);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const onCopy = () => {
    const pre = ref.current?.closest("figure")?.querySelector("pre");
    if (pre) void navigator.clipboard.writeText(codeText(pre));
    setChecked(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setChecked(false), CHECKED_MS);
  };

  return (
    <button
      ref={ref}
      type="button"
      aria-label={checked ? "Copied Text" : "Copy Text"}
      data-checked={checked || undefined}
      className="code-copy"
      onClick={onCopy}
    />
  );
}

/**
 * Eclipse's CodeBlock, with the copy button styled and drawn by CSS rules
 * (`.code-copy` in global.css). The original repeats about 850 bytes of utility
 * classes and inline SVG per block, and the reference pages have up to 250 blocks.
 */
export function CodeBlock({ allowCopy = true, ...props }: CodeBlockProps) {
  return (
    <EclipseCodeBlock
      {...props}
      allowCopy={false}
      Actions={() =>
        allowCopy && (
          <div className={props.title ? "-me-2" : "code-copy-corner"}>
            <CopyButton />
          </div>
        )
      }
    />
  );
}
