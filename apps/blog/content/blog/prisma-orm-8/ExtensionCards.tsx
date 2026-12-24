import "./visuals.css";
import {
  getDatabaseLabel,
  getExtensionBySlug,
  getExtensionDirectoryUrl,
} from "@prisma-docs/ui/data/extensions";

/** Partners' extensions that aren't in the directory. */
const PARTNERS = [
  {
    name: "CipherStash",
    href: "https://cipherstash.com/docs/integrations/prisma",
    package: "@cipherstash/stack-prisma",
    does: "Encrypt sensitive fields, and still search them.",
    databases: "PostgreSQL",
  },
  {
    name: "ParadeDB",
    href: "https://www.paradedb.com/docs/start/connect-your-app#prisma",
    package: "@paradedb/prisma-paradedb",
    does: "Search your text, with the best matches first.",
    databases: "PostgreSQL",
  },
];

const SHOWN = [
  "postgis",
  "pgvector",
  "middleware-cache",
  "pg-trgm",
  "arktype-json",
  "postgres-citext",
  "postgres-ltree",
];

/** A few listings from the extensions directory, read from the same data as the directory itself. */
export function ExtensionCards() {
  const entries = SHOWN.flatMap((slug) => getExtensionBySlug(slug) ?? []);
  return (
    <ul className="o8 o8-extensions not-prose">
      {PARTNERS.map((partner) => (
        <li key={partner.name} className="o8-card o8-extension">
          <a href={partner.href}>{partner.name}</a>
          <code>{partner.package}</code>
          <p>{partner.does}</p>
          <div>
            <strong>By {partner.name}</strong>
            <span>{partner.databases}</span>
          </div>
        </li>
      ))}
      {entries.map((entry) => (
        <li key={entry.slug} className="o8-card o8-extension">
          <a href={getExtensionDirectoryUrl(entry)}>{entry.name}</a>
          <code>{entry.package}</code>
          <p>{entry.tldr}</p>
          <div>
            <strong>{entry.source === "official" ? "By Prisma" : entry.author.name}</strong>
            <span>{entry.databases.map(getDatabaseLabel).join(", ")}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
