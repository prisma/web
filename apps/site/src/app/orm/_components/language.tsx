import { ormLanguage } from "@/components/product/content/orm";
import { renderFaqAnswer } from "@/lib/faq-answer";
import { TurningPage } from "./page-turn";
import { PaperCode, TickingSql } from "./paper-code";

const TEXT = "text-pretty text-lg leading-relaxed text-muted-foreground";
const PAGE = "h-full px-6 pt-5 sm:px-8";
const FILE = "mb-3 text-sm font-semibold text-prism-cyan-700";

function Sql({ code }: { code: string }) {
  return (
    <div className="h-full px-6 pt-4 sm:px-8">
      <TickingSql code={code} />
    </div>
  );
}

/** What the editor offers next, straight from the contract. */
function Autocomplete() {
  return (
    <ul className="absolute left-[calc(2rem+23.5rem)] top-[7.2rem] w-48 overflow-hidden rounded-lg border border-black/[0.1] bg-white py-1 text-[0.8125rem] shadow-[0_12px_28px_-10px_rgba(18,18,18,0.3)] max-sm:hidden">
      {ormLanguage.query.autocomplete.map(({ name, type }, index) => (
        <li
          key={name}
          className={`studio-mono flex justify-between px-3 py-1.5 ${index === 1 ? "bg-[#dcfdff] text-[#121212]" : "text-[#3a3b3c]"}`}
        >
          {name}
          <span className="font-bold text-prism-red-600">{type}</span>
        </li>
      ))}
    </ul>
  );
}

/** One contract, with the query and the change that both come from it. */
export function LanguageOfYourApp() {
  const { contract, query, change } = ormLanguage;
  return (
    <div className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-14 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]">
      <div className="lg:sticky lg:top-24 lg:self-start">
        <p className={TEXT}>{renderFaqAnswer(contract.text)}</p>
        <div className="mt-8 rounded-2xl bg-white px-6 pb-7 pt-5 shadow-[0_40px_80px_-32px_rgba(0,0,0,0.35)] ring-1 ring-black/[0.05] sm:px-8">
          <p className={FILE}>{contract.file}</p>
          <PaperCode code={contract.code} kind="prisma" />
        </div>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-14">
        <div>
          <p className={TEXT}>{renderFaqAnswer(query.text)}</p>
          <div className="mt-8">
            <TurningPage
              className="h-[15.25rem] sm:h-[18.5rem]"
              front={
                <div className={PAGE}>
                  <p className={FILE}>{query.file}</p>
                  <PaperCode code={query.code} kind="ts" />
                  <Autocomplete />
                </div>
              }
              back={<Sql code={query.sql} />}
            />
          </div>
        </div>
        <div>
          <p className={TEXT}>{change.text}</p>
          <div className="mt-8">
            <TurningPage
              className="h-[16.5rem] sm:h-[20rem]"
              front={
                <div className={PAGE}>
                  <p className={FILE}>{change.file}</p>
                  <PaperCode code={change.code} kind="prisma" added />
                </div>
              }
              back={<Sql code={change.sql} />}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
