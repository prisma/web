import { ArrowDown, ArrowRight } from "lucide-react";
import { ormDatabase } from "@/components/product/content/orm";
import { DatabaseTables } from "./database-tables";
import { LanguageSwitch } from "./language-switch";

/** The new model on one side, and the database it leads to on the other. */
export function DatabaseFollows() {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
      <LanguageSwitch
        height="h-[13rem]"
        blocks={[{ label: "The new model", kind: "prisma", ...ormDatabase.code }]}
      />
      <div aria-hidden className="flex items-center justify-center self-center text-[#646567]">
        <ArrowRight className="size-7 max-lg:hidden" />
        <ArrowDown className="size-7 lg:hidden" />
      </div>
      <DatabaseTables />
    </div>
  );
}
