import type { ExtensionEntry } from "@prisma-docs/ui/data/extensions";
import { getInstallCommand } from "@prisma-docs/ui/data/extensions";
import { ArrowUpRight, FileCode2, Terminal } from "lucide-react";
import { cn } from "@/lib/utils";
import { CopyButton } from "../copy-command";
import { LINK_UNDERLINE } from "../extension-card";
import { highlightLines, languageFor } from "../highlight";
import { MONO } from "../mono";
import type { UsageSnippet } from "../usage-snippets";

/**
 * A setup example as Eclipse's standalone Code block
 * (eclipse.prisma.io/docs/components/code): a white card with a weak border,
 * the file name with a file icon in a header row, line numbers on multiline
 * code, and the copy button at the top right of the code. Eclipse's block
 * isn't in @prisma/eclipse yet, so its markup and classes are copied here,
 * with the site's border and mono tokens in place of Eclipse's own.
 */
export function CodePanel({ file, code }: { file: string; code: string }) {
  const language = languageFor(file);
  const lines = highlightLines(code, language);
  const multiline = lines.length > 1;
  const Icon = language === "bash" ? Terminal : FileCode2;
  return (
    <div className="@container/code w-full min-w-0">
      <div className="w-full min-w-0 overflow-hidden rounded-lg border border-border bg-card">
        <div className="flex items-center gap-1.5 border-b border-border px-4 py-2.5 text-xs font-medium text-muted-foreground">
          <Icon aria-hidden className="size-3.5 shrink-0" />
          <span className="truncate">{file}</span>
        </div>
        <div className="flex min-w-0 items-start gap-2">
          <pre
            className={cn(
              "m-0 min-w-0 flex-1 overflow-x-auto py-4 pr-2 text-left",
              multiline ? "pl-0" : "pl-4",
            )}
          >
            <code
              className={cn(
                "block whitespace-pre-wrap break-words text-sm leading-6 text-foreground slashed-zero @max-md/code:text-xs @max-md/code:leading-5",
                MONO,
              )}
            >
              {lines.map((line, index) => {
                const tokens = line.map((token, tokenIndex) => (
                  <span
                    key={tokenIndex}
                    className={token.italic ? "italic" : undefined}
                    style={token.color ? { color: token.color } : undefined}
                  >
                    {token.content}
                  </span>
                ));
                return multiline ? (
                  <span key={index} className="relative block min-h-lh pl-9 @md/code:pl-13">
                    <span
                      aria-hidden
                      className="absolute left-0 w-6 select-none text-right text-xs leading-[inherit] text-muted-foreground/80 @md/code:w-8"
                    >
                      {index + 1}
                    </span>
                    {tokens}
                  </span>
                ) : (
                  <span key={index}>{tokens}</span>
                );
              })}
            </code>
          </pre>
          <div className="shrink-0 py-3 pr-3">
            <CopyButton
              value={code}
              label="Copy code"
              copiedLabel="Copied code"
              className="size-8"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * The page's setup, as numbered steps: install the package, then each setup
 * example. A community extension with no example on file points to its
 * README instead.
 */
export function SetupSteps({
  entry,
  snippets,
  includeInstall = true,
  after,
}: {
  entry: ExtensionEntry;
  snippets: UsageSnippet[];
  includeInstall?: boolean;
  /** Closing note under the last step, such as the migration step for packs. */
  after?: React.ReactNode;
}) {
  const steps: { title: string; body: React.ReactNode }[] = [
    ...(includeInstall
      ? [
          {
            title: "Install the package",
            body: <CodePanel file="Terminal" code={getInstallCommand(entry)} />,
          },
        ]
      : []),
    ...snippets.map((snippet) => ({
      title: snippet.title,
      body: <CodePanel file={snippet.file} code={snippet.code} />,
    })),
  ];
  if (snippets.length === 0) {
    steps.push({
      title: "Register it",
      body: (
        <p className="text-sm leading-relaxed text-muted-foreground">
          The setup example is in the{" "}
          <a
            href={`${entry.repo}#readme`}
            className={cn(
              "inline-flex items-center gap-0.5 text-foreground underline",
              LINK_UNDERLINE,
            )}
            rel="noopener noreferrer"
          >
            package README
            <ArrowUpRight aria-hidden className="size-3.5" />
          </a>
          .
        </p>
      ),
    });
  }

  return (
    <ol className="flex flex-col">
      {steps.map((step, index) => (
        <li key={step.title} className="relative flex gap-4 pb-8 last:pb-0">
          {/* The rail that joins one step's number to the next. */}
          {index < steps.length - 1 ? (
            <span aria-hidden className="absolute bottom-0 left-[0.8125rem] top-8 w-px bg-border" />
          ) : null}
          <span
            aria-hidden
            className={cn(
              "relative flex size-6.5 shrink-0 items-center justify-center rounded-full border border-border bg-background text-xs text-foreground",
              MONO,
            )}
          >
            {index + 1}
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-3 pt-0.5">
            <h3 className="font-heading text-base font-semibold text-foreground">{step.title}</h3>
            {step.body}
          </div>
        </li>
      ))}
      {after ? (
        <li className="pl-10.5 pt-6 text-sm leading-relaxed text-muted-foreground">{after}</li>
      ) : null}
    </ol>
  );
}
