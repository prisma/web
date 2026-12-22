"use client";

import { useRef, useState } from "react";
import { ormLanguage } from "@/components/product/content/orm";
import { renderFaqAnswer } from "@/lib/faq-answer";
import { ContractLinks } from "./contract-links";
import { TurningPage } from "./page-turn";
import { PaperCode, TickingSql, type SqlPart } from "./paper-code";

const TEXT = "text-pretty text-lg leading-relaxed text-muted-foreground";
const PAGE = "h-full px-6 pt-5 sm:px-8";
const FILE = "mb-3 text-sm font-semibold text-prism-cyan-700";

/** The SQL under a sheet. `parts` lead back to single lines of the contract, `all` to the new model. */
function Sql({ code, parts, all }: { code: string; parts?: SqlPart[]; all?: "added" }) {
  return (
    <div data-sql-sheet data-sql={all} className="h-full pt-4">
      <TickingSql code={code} parts={parts} dense className="px-6 sm:px-8" />
    </div>
  );
}

/** What the editor offers next, straight from the contract. It opens beside its line. */
function Autocomplete() {
  return (
    <div className="absolute left-8 top-[7.6rem] text-[0.9375rem] max-sm:hidden xl:text-[0.8125rem] min-[86rem]:text-[0.875rem]">
      <ul className="ml-[22em] w-[11.75rem] overflow-hidden rounded-lg border border-black/[0.1] bg-white py-1 shadow-[0_12px_28px_-10px_rgba(18,18,18,0.3)]">
        {ormLanguage.query.autocomplete.map(({ name, type }, index) => (
          <li
            key={name}
            className={`studio-mono flex justify-between px-3 py-1 text-[0.8125rem] ${index === 1 ? "bg-[#eceef1] text-[#121212]" : "text-[#3a3b3c]"}`}
          >
            {name}
            <span className="font-bold text-prism-red-600">{type}</span>
          </li>
        ))}
      </ul>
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
    <div
      ref={container}
      className="relative mt-12 grid grid-cols-[minmax(0,1fr)] gap-x-24 gap-y-14 xl:grid-cols-[minmax(0,1.16fr)_minmax(0,1fr)]"
    >
      <div>
        <p className={TEXT}>{renderFaqAnswer(contract.text)}</p>
        <div className="mt-8 rounded-2xl bg-white px-6 pb-7 pt-5 shadow-[0_40px_80px_-32px_rgba(0,0,0,0.35)] ring-1 ring-black/[0.05] sm:px-8">
          <p className={FILE}>{contract.file}</p>
          <PaperCode code={contract.code} kind="prisma" dense marks={[...CONTRACT_MARKS]} />
          <div
            aria-hidden
            data-from="added"
            className="-mx-8 mt-3 h-[3px] bg-[#3fae6b] max-xl:hidden"
          />
        </div>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-14">
        <div>
          <p className={TEXT}>{renderFaqAnswer(query.text)}</p>
          <div className="mt-8">
            <TurningPage
              className="h-[15.25rem] sm:h-[18.5rem] xl:h-[17.5rem]"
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
          <p className={TEXT}>{change.text}</p>
          <div className="mt-8">
            <TurningPage
              className="h-[17rem] sm:h-[20.5rem] xl:h-[19.5rem]"
              onTurn={setChangeTurned}
              front={
                <div className={PAGE}>
                  <p className={FILE}>{change.file}</p>
                  <PaperCode code={change.code} kind="prisma" dense added />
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
  );
}
