import { CodeBlock, Pre } from "@prisma/eclipse";
import { cn } from "@prisma-docs/ui/lib/cn";
import { isBoxDrawing } from "@prisma-docs/ui/mdx/box-drawing";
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
    if (isBoxDrawing(char)) {
      return (
        <span key={`${key}-${index}`} className="box-glyph" data-glyph={char}>
          {char}
        </span>
      );
    }
    if (char.codePointAt(0)! > 0x7f) {
      return (
        <span key={`${key}-${index}`} className="terminal-glyph">
          {char}
        </span>
      );
    }
    return char;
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
            <span key={lineIndex} className="line">
              {segments.map((segment, segmentIndex) => (
                <span key={segmentIndex} className={styleClass(segment.style)}>
                  {renderText(segment.text, `${lineIndex}-${segmentIndex}`)}
                </span>
              ))}
            </span>
          ))}
        </code>
      </Pre>
    </CodeBlock>
  );
}
