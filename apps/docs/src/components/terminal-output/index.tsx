import { CodeBlock, Pre } from "@prisma/eclipse";
import { cn } from "@prisma-docs/ui/lib/cn";
import { glyphClass } from "@prisma-docs/ui/mdx/box-drawing";
import { Fragment } from "react";
import { parseAnsi, type AnsiStyle } from "./ansi";
import { captures, type CaptureName } from "./captures";

function styleClass(style: AnsiStyle) {
  return cn(
    style.color !== "default" && `terminal-${style.color}`,
    style.dim && "terminal-dim",
    style.bold && "font-semibold",
  );
}

function renderText(text: string, key: string) {
  return Array.from(text).map((char, index) => {
    const className = glyphClass(char);
    if (!className) return char;
    return (
      <span
        key={`${key}-${index}`}
        className={className}
        data-glyph={className === "box-glyph" ? char : undefined}
      >
        {char}
      </span>
    );
  });
}

/** Coloured CLI output, drawn so the graph's lines join whatever font the reader has. */
export function TerminalOutput({ capture }: { capture: CaptureName }) {
  const lines = parseAnsi(captures[capture]);
  return (
    <CodeBlock className="terminal-output">
      <Pre>
        <code>
          {lines.map((segments, lineIndex) => (
            <Fragment key={lineIndex}>
              {lineIndex > 0 && "\n"}
              <span className="line">
                {segments.map((segment, segmentIndex) => (
                  <span key={segmentIndex} className={styleClass(segment.style)}>
                    {renderText(segment.text, `${lineIndex}-${segmentIndex}`)}
                  </span>
                ))}
              </span>
            </Fragment>
          ))}
        </code>
      </Pre>
    </CodeBlock>
  );
}
