import "./visuals.css";
import {
  getCardMaturity,
  getDatabaseLabel,
  getExtensionBySlug,
  getExtensionDirectoryUrl,
} from "@prisma-docs/ui/data/extensions";

const SHOWN = [
  "postgis",
  "pgvector",
  "middleware-cache",
  "pg-trgm",
  "arktype-json",
  "postgres-citext",
  "postgres-ltree",
  "fuzzystrmatch",
  "unaccent",
];

/** A few listings from the extensions directory, read from the same data as the directory itself. */
export function ExtensionCards() {
  const entries = SHOWN.flatMap((slug) => getExtensionBySlug(slug) ?? []);
  return (
    <ul className="o8 o8-extensions not-prose">
      {entries.map((entry) => (
        <li key={entry.slug} className="o8-card o8-extension">
          <a href={getExtensionDirectoryUrl(entry)}>{entry.name}</a>
          <code>{entry.package}</code>
          <p>{entry.tldr}</p>
          <div>
            <strong>{entry.source === "official" ? "By Prisma" : entry.author.name}</strong>
            <span>{entry.databases.map(getDatabaseLabel).join(", ")}</span>
            {getCardMaturity(entry) ? (
              <em>{entry.level ? getCardMaturity(entry)?.label : "No maturity level given"}</em>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
