"use client";

import { useRef, useState, type CSSProperties } from "react";
import { Sparkles } from "lucide-react";
import { ormLanguage } from "@/components/product/content/orm";
import { renderFaqAnswer } from "@/lib/faq-answer";
import { ContractLinks } from "./contract-links";
import { TurningPage } from "./page-turn";
import { PaperCode, TickingSql, type SqlPart } from "./paper-code";

const TEXT =
  "text-pretty text-lg leading-relaxed text-muted-foreground min-[56rem]:max-xl:text-base min-[56rem]:max-xl:leading-relaxed";
/** The contract's longest line sets the size of the code, once the query sits beside it. */
const FIT_SIZE = {
  "--fit": "min(0.875rem, calc(((100cqw - 2.5rem) * 0.588 - 2.75rem) / 41.4))",
} as CSSProperties;
const CUT = "min-[56rem]:max-xl:[mask-image:linear-gradient(to_right,#000_82%,transparent)]";
const PAGE = "h-full px-6 pt-5 sm:px-8";
const FILE = "mb-3 text-sm font-semibold text-prism-cyan-700 dark:text-prism-cyan-300";

/** The SQL under a sheet. `parts` lead back to single lines of the contract, `all` to the new model. */
function Sql({ code, parts, all }: { code: string; parts?: SqlPart[]; all?: "added" }) {
  return (
    <div data-sql-sheet data-sql={all} className="h-full pt-4">
      <TickingSql code={code} parts={parts} dense className="px-6 sm:px-8" />
    </div>
  );
}

/** What the editor offers next, straight from the contract. It opens beside its line. */
// fixed-colour-begin: a menu on white paper
function Autocomplete() {
  return (
    <div className="absolute left-8 top-[7.6rem] text-[0.9375rem] max-sm:hidden min-[56rem]:max-xl:hidden xl:text-[0.8125rem] min-[86rem]:text-[0.875rem]">
      <ul className="ml-[22em] w-[11.75rem] overflow-hidden rounded-lg border border-black/[0.1] bg-white py-1 dark:border-white/[0.14] dark:bg-[#31353c] shadow-[0_12px_28px_-10px_rgba(18,18,18,0.3)]">
        {ormLanguage.query.autocomplete.map(({ name, type }, index) => (
          <li
            key={name}
            className={`studio-mono flex justify-between px-3 py-1 text-[0.8125rem] ${index === 1 ? "bg-[#eceef1] text-[#121212] dark:bg-white/[0.12] dark:text-white" : "text-[#3a3b3c] dark:text-[#dfe2e6]"}`}
          >
            {name}
            <span className="font-bold text-prism-red-700 dark:text-prism-red-300">{type}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
// fixed-colour-end

/** What someone asks an agent for, above the code that answers it. */
function Prompt({ children }: { children: string }) {
  return (
    <p className="mt-6 flex items-start gap-3 rounded-2xl bg-[#eceef1] px-4 py-3 text-base font-medium leading-snug text-[#121212] dark:bg-contrast/10 dark:text-foreground">
      <Sparkles
        aria-hidden
        className="mt-0.5 size-4 shrink-0 text-prism-cyan-700 dark:text-prism-cyan-300"
      />
      {children}
    </p>
  );
}

const CONTRACT = ormLanguage.contract.code.split("\n");
const QUERY = ormLanguage.query.code.split("\n");
const CONTRACT_MARKS = [
  { line: CONTRACT.findIndex((line) => /^  author +User +@relation/.test(line)), from: "author" },
  {
    line: CONTRACT.findLastIndex((line) => /^  comments +Comment\[\]/.test(line)),
    from: "comments",
  },
] as const;
const QUERY_MARKS = [
  { line: QUERY.findIndex((line) => line.includes("'author'")), to: "author" },
  { line: QUERY.findIndex((line) => line.includes("'comments'")), to: "comments" },
] as const;

const SQL = ormLanguage.query.sql.split("\n");
const AUTHOR_ENDS = SQL.findIndex((line) => line.endsWith('AS "author",'));
const QUERY_SQL: SqlPart[] = [
  {
    id: "author",
    first: SQL.findIndex((line) => line.includes("(SELECT coalesce(")),
    last: AUTHOR_ENDS,
  },
  {
    id: "comments",
    first: AUTHOR_ENDS + 1,
    last: SQL.findLastIndex((line) => line.endsWith('AS "comments"')),
  },
];

/** One contract, with the query and the change that both come from it. */
export function LanguageOfYourApp() {
  const { contract, query, change } = ormLanguage;
  const container = useRef<HTMLDivElement>(null);
  const [queryTurned, setQueryTurned] = useState(false);
  const [changeTurned, setChangeTurned] = useState(false);
  return (
    <div className="[container-type:inline-size]" style={FIT_SIZE}>
      <div
        ref={container}
        className="relative mt-12 grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-14 min-[56rem]:grid-cols-[minmax(0,1.43fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,1.16fr)_minmax(0,1fr)] xl:gap-x-24"
      >
        <div>
          <p className={TEXT}>{renderFaqAnswer(contract.text)}</p>
          {/* fixed-colour: white paper */}
          <div className="mt-8 rounded-2xl bg-white dark:bg-[#24272d] px-6 pb-7 pt-5 shadow-[0_40px_80px_-32px_rgba(0,0,0,0.35)] ring-1 ring-black/[0.05] dark:ring-white/[0.12] sm:px-8">
            <p className={FILE}>{contract.file}</p>
            <PaperCode code={contract.code} kind="prisma" dense marks={[...CONTRACT_MARKS]} />
            <div
              aria-hidden
              data-from="added"
              className="-mx-8 mt-3 h-[3px] bg-[#3fae6b] max-[56rem]:hidden"
            />
          </div>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-14">
          <div>
            <p className={TEXT}>{renderFaqAnswer(query.text)}</p>
            <Prompt>{query.prompt}</Prompt>
            <div className="mt-3">
              <TurningPage
                className="h-[15.25rem] sm:h-[18.5rem] min-[56rem]:h-[16rem] xl:h-[17.5rem]"
                onTurn={setQueryTurned}
                front={
                  <div className={PAGE}>
                    <p className={FILE}>{query.file}</p>
                    <PaperCode code={query.code} kind="ts" dense marks={[...QUERY_MARKS]} />
                    <Autocomplete />
                  </div>
                }
                back={<Sql code={query.sql} parts={QUERY_SQL} />}
              />
            </div>
          </div>
          <div>
            <p className={TEXT}>{renderFaqAnswer(change.text)}</p>
            <Prompt>{change.prompt}</Prompt>
            <div className="mt-3">
              <TurningPage
                className="h-[17rem] sm:h-[20.5rem] min-[56rem]:h-[17rem] xl:h-[19.5rem]"
                onTurn={setChangeTurned}
                front={
                  <div className={PAGE}>
                    <p className={FILE}>{change.file}</p>
                    <PaperCode code={change.code} kind="prisma" dense added className={CUT} />
                  </div>
                }
                back={<Sql code={change.sql} all="added" />}
              />
            </div>
          </div>
        </div>
        <ContractLinks
          container={container}
          turned={{ author: queryTurned, comments: queryTurned, added: changeTurned }}
        />
      </div>
    </div>
  );
}
