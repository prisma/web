import type * as React from "react";
import { CodeBlock, Pre, Tabs, TabsContent, TabsList, TabsTrigger } from "@prisma/eclipse";
import { FileCode2, SquareTerminal } from "lucide-react";
import type { OrmWorkflowFile, OrmWorkflowStep } from "@/components/product/content/orm";
import { cn } from "@/lib/utils";

/**
 * "How it works" (2026-12-20): the Core Workflow walkthrough under
 * /orm's logo band, before any marketing copy. Three steps on the left, and
 * the real files and terminal output of the selected step on the right, from
 * ormWorkflow (components/product/content/orm.ts).
 *
 * Built from Eclipse: its Tabs (Radix underneath, so a real tab list, arrow
 * keys between steps, vertical orientation) and its CodeBlock (file header and
 * copy button). The site doesn't build Eclipse's tokens, so their values are
 * written out here: stroke-neutral #e5e5e4, background-neutral #f4f5f7,
 * foreground-neutral #3a3b3c, -weak #646567, -weaker #909193. Nothing moves
 * by itself: the visitor picks a step.
 *
 * Code colours keep 4.5:1 on white at 13px: keywords and checks in prism
 * cyan-700, types and strings in yellow-700, attributes in red-700, comments
 * in neutral-weak. Tree lines and the prompt are decorative, in -weaker.
 */

// Fumadocs colours every span in a `.shiki` code block with --shiki-light,
// the variable Shiki itself sets, so the tokens set it too.
export const TONE = {
  kw: "#007f8d",
  ty: "#965100",
  at: "#af0a33",
  str: "#965100",
  cm: "#646567",
  dim: "#909193",
} as const;

export const tone = (hex: string) => ({ "--shiki-light": hex }) as React.CSSProperties;

export type Rule = { re: RegExp; tone: keyof typeof TONE; word?: boolean };

const RULES: Record<OrmWorkflowFile["kind"], Rule[]> = {
  prisma: [
    { re: /^\/\/.*/, tone: "cm" },
    { re: /^(model|capabilities)\b/, tone: "kw", word: true },
    { re: /^(Int|String|Boolean|DateTime)\??/, tone: "ty", word: true },
    { re: /^@\w+(\([^()]*(\(\))?\))?/, tone: "at" },
  ],
  ts: [
    { re: /^(const|await)\b/, tone: "kw", word: true },
    { re: /^"[^"]*"/, tone: "str" },
  ],
  terminal: [
    { re: /^\$ /, tone: "dim" },
    { re: /^[✔ℹ]/, tone: "kw" },
    { re: /^[│├└]─?/, tone: "dim" },
    { re: /^(ALTER TABLE|ADD COLUMN)\b/, tone: "kw", word: true },
    { re: /^'[^']*'/, tone: "str" },
  ],
};

/** Splits one line into plain text and coloured tokens, by the given rules. */
export function highlight(line: string, rules: Rule[]) {
  const out: { text: string; tone?: keyof typeof TONE }[] = [];
  let plain = "";
  let i = 0;
  while (i < line.length) {
    const rest = line.slice(i);
    const prevIsWord = i > 0 && /\w/.test(line[i - 1]);
    const rule = rules.find((r) => !(r.word && prevIsWord) && r.re.test(rest));
    if (rule) {
      const text = rest.match(rule.re)![0];
      if (plain) out.push({ text: plain });
      plain = "";
      out.push({ text, tone: rule.tone });
      i += text.length;
    } else {
      plain += line[i];
      i += 1;
    }
  }
  if (plain) out.push({ text: plain });
  return out;
}

/**
 * One pane of the window. Both panes are Eclipse CodeBlocks with their own
 * frame taken off, so the window draws one border around the pair: the file
 * on white, the terminal under a hairline on the page's light surface.
 */
function Pane({ file, fill = false }: { file: OrmWorkflowFile; fill?: boolean }) {
  const terminal = file.kind === "terminal";
  const Icon = terminal ? SquareTerminal : FileCode2;
  const diff = (file.added?.length ?? 0) > 0;
  return (
    <CodeBlock
      title={file.name}
      icon={<Icon className="size-3.5 text-[#909193]" strokeWidth={1.75} aria-hidden />}
      // The terminal is output to read, not a snippet to paste.
      allowCopy={!terminal}
      className={cn(
        "m-0 flex flex-col rounded-none border-0 text-[#3a3b3c]",
        terminal ? "border-t border-[#e5e5e4] bg-[#f9f9fa]" : "bg-white",
        fill && "lg:min-h-0 lg:flex-1",
        "[&>div:first-child]:h-10 [&>div:first-child]:shrink-0 [&>div:first-child]:border-[#eeeeed] [&>div:first-child]:px-5 [&>div:first-child]:studio-mono [&>div:first-child]:text-[0.75rem] [&>div:first-child]:text-[#3a3b3c]",
      )}
      // The window is sized to hold every step with room to spare, so on
      // desktop the panes never scroll up and down: a pixel of rounding
      // (browser zoom, font metrics) would otherwise draw a scrollbar track
      // down the terminal's edge. Long lines still scroll sideways.
      viewportProps={{
        className: cn(
          "max-h-none py-4 lg:overflow-y-hidden",
          terminal ? "bg-[#f9f9fa]" : "bg-white",
          fill && "lg:flex-1",
        ),
      }}
    >
      <Pre className="m-0 bg-transparent p-0">
        <code className="studio-mono text-[0.8125rem] leading-[1.75]">
          {file.code.split("\n").map((line, n) => {
            const added = file.added?.includes(n);
            return (
              <span
                // Lines are fixed text, so the index is a stable key.
                // eslint-disable-next-line react/no-array-index-key
                key={n}
                className={cn(
                  "block min-h-[1.75em] pr-5",
                  diff ? "pl-2.5" : "pl-5",
                  added && "bg-[#eeffff]",
                )}
              >
                {diff ? (
                  <span
                    aria-hidden
                    className="inline-block w-5 select-none text-center"
                    style={added ? tone(TONE.kw) : undefined}
                  >
                    {added ? "+" : " "}
                  </span>
                ) : null}
                {highlight(line, RULES[file.kind]).map((t, k) =>
                  t.tone ? (
                    // eslint-disable-next-line react/no-array-index-key
                    <span key={k} style={tone(TONE[t.tone])}>
                      {t.text}
                    </span>
                  ) : (
                    t.text
                  ),
                )}
              </span>
            );
          })}
        </code>
      </Pre>
    </CodeBlock>
  );
}

export function OrmWorkflow({
  headline,
  bridge,
  steps,
}: {
  headline: string;
  bridge: string;
  steps: OrmWorkflowStep[];
}) {
  return (
    <section
      aria-labelledby="orm-workflow-heading"
      className="bg-white px-4 py-24 sm:px-8 sm:py-32"
    >
      <div className="mx-auto max-w-site">
        <h2
          id="orm-workflow-heading"
          className="text-balance text-[clamp(1.75rem,2.75vw,2.375rem)] leading-[1.1]"
        >
          {headline}
        </h2>
        <p className="mt-5 max-w-[46ch] text-pretty text-lg leading-relaxed text-muted-foreground">
          {bridge}
        </p>
        <Tabs
          defaultValue={steps[0]?.id}
          orientation="vertical"
          className="my-0 mt-14 grid gap-10 overflow-visible lg:grid-cols-[21rem_minmax(0,1fr)] lg:items-start lg:gap-16"
        >
          {/* Eclipse's vertical Steps: numbered circles on a hairline rail.
              The active step's circle and title turn ink and its command
              shows in a chip; the others stay grey. */}
          <TabsList
            aria-label="The Prisma ORM workflow"
            className="flex-col items-stretch gap-0 overflow-visible px-0 lg:pt-1"
          >
            {steps.map((step, i) => (
              <TabsTrigger
                key={step.id}
                value={step.id}
                className="group relative flex w-full items-start gap-4 whitespace-normal rounded-none border-0 pb-8 pt-0 text-left font-normal text-[#646567] last:pb-0 hover:text-[#121212] focus-visible:outline-none data-[state=active]:text-[#121212]"
              >
                {i < steps.length - 1 ? (
                  <span
                    aria-hidden
                    className="absolute bottom-0 left-[13.5px] top-8 w-px bg-[#e5e5e4]"
                  />
                ) : null}
                <span className="relative flex size-7 shrink-0 items-center justify-center rounded-full border border-[#e5e5e4] bg-white text-[0.8125rem] font-semibold text-[#646567] transition-colors group-hover:border-[#c4c5c7] group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-[#007f8d] group-data-[state=active]:border-[#121212] group-data-[state=active]:bg-[#121212] group-data-[state=active]:text-white">
                  {i + 1}
                </span>
                <span className="flex min-w-0 flex-col pt-0.5">
                  <span className="text-[1.0625rem] font-semibold leading-6 transition-colors">
                    {step.title}
                  </span>
                  <span className="mt-1 text-pretty text-[0.9375rem] leading-[1.5] text-[#646567]">
                    {step.description}
                  </span>
                  <span // Every step keeps the chip's space and only the active one
                    // shows it, so choosing a step never moves the list.
                    className="invisible mt-3 w-fit rounded-md bg-[#f4f5f7] px-2 py-1 studio-mono text-[0.75rem] leading-4 text-[#3a3b3c] group-data-[state=active]:visible"
                  >
                    {step.command}
                  </span>
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
          {/* One window for every step, sized for the longest (step 3) with
              32px to spare, so
              changing step changes the content and never the layout. */}
          {steps.map((step) => (
            <TabsContent
              key={step.id}
              value={step.id}
              // Eclipse keeps every panel in the page (all three steps are in
              // the HTML) and hides the inactive ones with this class, which
              // the site has to build itself.
              className="mt-0 flex min-w-0 flex-col overflow-hidden rounded-xl border border-[#e5e5e4] bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007f8d] data-[state=inactive]:hidden lg:h-[41rem]"
            >
              {step.files.map((file, i) => (
                <Pane
                  key={`${step.id}-${file.name}`}
                  file={file}
                  fill={i === step.files.length - 1}
                />
              ))}
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </section>
  );
}
