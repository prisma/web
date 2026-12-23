import { LANGUAGE_SWITCH } from "@/components/product/content/orm";
import { cn } from "@/lib/utils";

type Language = "app" | "database";

const LANGUAGES: Language[] = ["app", "database"];

/** Switches between models and SQL. */
export function SwitchControl({
  language,
  onChange,
}: {
  language: Language;
  onChange: (language: Language) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Show the code in"
      className="relative mb-4 grid w-full max-w-[15rem] grid-cols-2 rounded-full border border-contrast/[0.08] bg-card p-1 text-[0.8125rem] font-semibold sm:text-sm"
    >
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-[#121212] dark:bg-foreground transition-transform duration-300 ease-out motion-reduce:transition-none",
          language === "database" && "translate-x-full",
        )}
      />
      {LANGUAGES.map((id) => (
        <button
          key={id}
          type="button"
          aria-pressed={language === id}
          onClick={() => onChange(id)}
          className={cn(
            "relative z-10 min-h-9 cursor-pointer rounded-full px-1 py-1.5 sm:px-2 leading-tight transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-prism-cyan-700",
            language === id ? "text-background" : "text-muted-foreground hover:text-contrast",
          )}
        >
          {LANGUAGE_SWITCH[id]}
        </button>
      ))}
    </div>
  );
}
