import type * as React from "react";
import { cn } from "@/lib/utils";

export type CodeKind = "prisma" | "ts" | "sql" | "terminal";

const TONE = {
  keyword: "text-[#007f8d]",
  type: "text-[#965100]",
  attribute: "text-[#af0a33]",
  comment: "text-[#646567]",
} as const;

type Rule = { re: RegExp; tone: keyof typeof TONE; word?: boolean };

const RULES: Record<CodeKind, Rule[]> = {
  prisma: [
    { re: /^\/\/.*/, tone: "comment" },
    { re: /^model\b/, tone: "keyword", word: true },
    { re: /^@\w+(\([^()]*\))?/, tone: "attribute" },
    { re: /^[A-Z]\w*(\[\]|\?)?/, tone: "type", word: true },
  ],
  ts: [
    { re: /^\/\/.*/, tone: "comment" },
    { re: /^(const|await)\b/, tone: "keyword", word: true },
    { re: /^'[^']*'/, tone: "type" },
    { re: /^[A-Z]\w*/, tone: "type", word: true },
  ],
  sql: [
    {
      re: /^(CREATE|TABLE|INDEX|ALTER|ADD|CONSTRAINT|FOREIGN|PRIMARY|KEY|REFERENCES|UNIQUE|NOT|NULL|ON|SELECT|FROM|WHERE|ORDER|BY|DESC|LIMIT|AS|CAST)\b/,
      tone: "keyword",
      word: true,
    },
    { re: /^'[^']*'/, tone: "type" },
  ],
  terminal: [
    { re: /^\$ /, tone: "comment" },
    { re: /^✘/, tone: "attribute" },
  ],
};

function tokens(line: string, rules: Rule[]) {
  const out: { text: string; tone?: keyof typeof TONE }[] = [];
  let plain = "";
  let i = 0;
  while (i < line.length) {
    const rest = line.slice(i);
    const afterWord = i > 0 && /\w/.test(line[i - 1]);
    const rule = rules.find((r) => !(r.word && afterWord) && r.re.test(rest));
    if (!rule) {
      plain += line[i];
      i += 1;
      continue;
    }
    if (plain) out.push({ text: plain });
    plain = "";
    const text = rest.match(rule.re)![0];
    out.push({ text, tone: rule.tone });
    i += text.length;
  }
  if (plain) out.push({ text: plain });
  return out;
}

export function CodeLine({
  line,
  kind,
  keyword,
}: {
  line: string;
  kind: CodeKind;
  /** Colours the keywords only, for code on a dark background. */
  keyword?: string;
}) {
  const colour = (tone: keyof typeof TONE) =>
    keyword === undefined ? TONE[tone] : tone === "keyword" && keyword;
  return tokens(line, RULES[kind]).map(({ text, tone }, index) => (
    // The tokens of a fixed line never reorder.
    // eslint-disable-next-line react/no-array-index-key
    <span key={index} className={(tone && colour(tone)) || undefined}>
      {text}
    </span>
  ));
}

const SIZE = {
  small: "text-[0.8125rem]",
  large: "text-[0.75rem] sm:text-[1rem]",
};

/** Code in a white card. Long lines scroll inside it. */
export function Code({
  code,
  kind,
  label,
  className,
  bare = false,
  size = "small",
}: {
  code: string;
  kind: CodeKind;
  /** Names the code for screen readers. */
  label: string;
  className?: string;
  /** No border or background, for code inside another card. */
  bare?: boolean;
  size?: "small" | "large";
}) {
  return (
    <pre
      tabIndex={0}
      role="group"
      aria-label={label}
      className={cn(
        "overflow-x-auto leading-[1.75] text-[#3a3b3c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007f8d]",
        SIZE[size],
        kind === "terminal" && "whitespace-pre-wrap",
        !bare && "rounded-xl border border-black/[0.08] bg-white p-5",
        className,
      )}
    >
      <code className="studio-mono">
        {code.split("\n").map((line, index) => (
          // eslint-disable-next-line react/no-array-index-key
          <span key={index} className="block min-h-[1.75em]">
            <CodeLine line={line} kind={kind} />
          </span>
        ))}
      </code>
    </pre>
  );
}

export function Panel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-black/[0.08] bg-white shadow-[0_24px_60px_-32px_rgba(18,18,18,0.22)]",
        className,
      )}
    >
      {children}
    </div>
  );
}
