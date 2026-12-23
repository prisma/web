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
function Sql({
  heading,
  code,
  parts,
  all,
}: {
  heading: string;
  code: string;
  parts?: SqlPart[];
  all?: "added";
}) {
  return (
    <div className="flex h-full flex-col pt-5">
      <p className="mb-3 px-6 text-sm font-semibold text-prism-cyan-300 sm:px-8">{heading}</p>
      <div data-sql-sheet data-sql={all} className="min-h-0 flex-1">
        <TickingSql code={code} parts={parts} dense className="px-6 sm:px-8" />
      </div>
    </div>
  );
}

/** You ask your agent for something, and it answers. The sheet that follows is its work. */
function Conversation({ prompt, reply }: { prompt: string; reply: string }) {
  const name = "mb-1.5 flex items-center gap-2 px-1 text-sm font-semibold text-muted-foreground";
  const bubble = "w-fit rounded-2xl px-4 py-3 font-medium text-foreground";
  return (
    <div className="mt-6 text-base leading-snug">
      <div className="ml-auto w-fit max-w-[88%]">
        <p className={`${name} justify-end`}>You</p>
        <p className={`${bubble} rounded-br-sm bg-contrast/[0.07] dark:bg-contrast/[0.12]`}>
          {prompt}
        </p>
      </div>
      <div className="mt-4 max-w-[88%]">
        <p className={name}>
          <Sparkles
            aria-hidden
            className="size-4 shrink-0 text-prism-cyan-700 dark:text-prism-cyan-300"
          />
          Your agent
        </p>
        <p className={`${bubble} rounded-bl-sm bg-prism-cyan-400/20 dark:bg-prism-cyan-400/[0.16]`}>
          {reply}
        </p>
      </div>
    </div>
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
      <p className={`${TEXT} mt-6 max-w-[66ch]`}>{renderFaqAnswer(contract.opening)}</p>
      <div
        ref={container}
        className="relative mt-4 grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-14 min-[56rem]:grid-cols-[minmax(0,1.43fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,1.16fr)_minmax(0,1fr)] xl:gap-x-24"
      >
        <div>
          <Conversation prompt={contract.prompt} reply={contract.reply} />
          {/* fixed-colour: white paper */}
          <div className="mt-2 rounded-2xl bg-white dark:bg-[#24272d] px-6 pb-7 pt-5 shadow-[0_40px_80px_-32px_rgba(0,0,0,0.35)] ring-1 ring-black/[0.05] dark:ring-white/[0.12] sm:px-8">
            <p className={FILE}>{contract.file}</p>
            <PaperCode code={contract.code} kind="prisma" dense marks={[...CONTRACT_MARKS]} />
            <div
              aria-hidden
              data-from="added"
              className="-mx-8 mt-3 h-[3px] bg-[#3fae6b] max-[56rem]:hidden"
            />
          </div>
          <p className={`${TEXT} mt-8`}>{renderFaqAnswer(contract.text)}</p>
        </div>
        {/* The conversation starts on the left, so this side starts lower. */}
        <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-14 min-[56rem]:pt-28">
          <div>
            <Conversation prompt={query.prompt} reply={query.reply} />
            <div className="mt-2">
              <TurningPage
                className="h-[15.25rem] sm:h-[18.5rem] min-[56rem]:h-[16rem] xl:h-[17.5rem]"
                onTurn={setQueryTurned}
                front={
                  <div className={PAGE}>
                    <p className={FILE}>{query.file}</p>
                    <PaperCode code={query.code} kind="ts" dense marks={[...QUERY_MARKS]} />
                  </div>
                }
                back={<Sql heading={query.sqlHeading} code={query.sql} parts={QUERY_SQL} />}
              />
            </div>
            <p className={`${TEXT} mt-8`}>{renderFaqAnswer(query.text)}</p>
          </div>
          <div>
            <Conversation prompt={change.prompt} reply={change.reply} />
            <div className="mt-2">
              <TurningPage
                className="h-[17rem] sm:h-[20.5rem] min-[56rem]:h-[17rem] xl:h-[19.5rem]"
                onTurn={setChangeTurned}
                front={
                  <div className={PAGE}>
                    <p className={FILE}>{change.file}</p>
                    <PaperCode code={change.code} kind="prisma" dense added className={CUT} />
                  </div>
                }
                back={<Sql heading={change.sqlHeading} code={change.sql} all="added" />}
              />
            </div>
            <p className={`${TEXT} mt-8`}>{renderFaqAnswer(change.text)}</p>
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
