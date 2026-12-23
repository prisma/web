// Renders registry entries as a Markdown table for the docs. Every value comes
// out as the text it is, or as a link to an http(s) address: community entries
// are written by their authors, and the pages the table goes into are MDX,
// where many characters have a meaning of their own.

const DATABASE_LABELS = {
  postgresql: "PostgreSQL",
  mongodb: "MongoDB",
  sqlite: "SQLite",
  mysql: "MySQL",
  mariadb: "MariaDB",
  cockroachdb: "CockroachDB",
  mssql: "SQL Server",
  indexeddb: "IndexedDB",
};
const databaseLabel = (slug) =>
  Object.hasOwn(DATABASE_LABELS, slug)
    ? DATABASE_LABELS[slug]
    : slug.charAt(0).toUpperCase() + slug.slice(1);

// GA is left out: a row without a note is Generally Available.
const LEVEL_LABELS = {
  "release-candidate": "Release Candidate",
  preview: "Preview",
  "early-access": "Early Access",
};

function maturityNote(entry) {
  if (entry.level === "ga") return "";
  if (entry.level === null) {
    return entry.source === "community" ? " (maturity level not given)" : "";
  }
  if (!Object.hasOwn(LEVEL_LABELS, entry.level)) {
    throw new Error(`No label for a maturity level of ${JSON.stringify(entry.slug)}`);
  }
  return ` ([${LEVEL_LABELS[entry.level]}](/versioning-and-support#maturity-levels))`;
}

// Line breaks and control characters, which would end the table row.
const oneLine = (text) => text.replace(/[\s\p{Cc}]+/gu, " ").trim();

// The parser takes backslashes and references that follow a web or email
// address into the address. Writing one character of the address as a reference
// hides it from the parser; remark-gfm still links the address afterwards, from
// the finished text.
function plainText(text) {
  return (
    oneLine(text)
      .replace(/[\\`*_~|{}<>[\]]/g, "\\$&")
      // Character references, such as &amp;
      .replace(/&(?=#|[a-z])/gi, "\\&")
      // Directives, such as :name or :1
      .replace(/:(?![\s/]|$)/g, "\\:")
      .replace(/:(?=\/\/)/g, "&#58;")
      .replace(/(?<=www)\./gi, "&#46;")
      .replace(/@/g, "&#64;")
  );
}

// A valid package name needs no escaping inside a code span. Anything else is
// shown as plain text, because a table cell can't hold every text as code.
const packageCell = (name) => (/^[\w@/.~-]+$/.test(name) ? `\`${name}\`` : plainText(name));

function link(label, address) {
  let protocol;
  try {
    ({ protocol } = new URL(address));
  } catch {
    return plainText(label);
  }
  if (protocol !== "https:" && protocol !== "http:") return plainText(label);
  const encoded = oneLine(address)
    .toWellFormed()
    .replace(/[^A-Za-z0-9\-._~:/?#@!$&'*+,;=%]/gu, (character) =>
      character === "(" ? "%28" : character === ")" ? "%29" : encodeURIComponent(character),
    )
    .replace(/&/g, "&amp;");
  return `[${plainText(label)}](${encoded})`;
}

export function renderTable(entries) {
  const header = [
    "| Name | What it adds | Package | Databases | By |",
    "| --- | --- | --- | --- | --- |",
  ];
  const body = entries.map((entry) => {
    const page = `https://www.prisma.io/extensions/${encodeURIComponent(entry.slug)}`;
    const name = link(entry.name, page);
    const databases = plainText(entry.databases.map(databaseLabel).join(", "));
    const by = entry.source === "official" ? "Prisma" : link(entry.author.name, entry.author.url);
    return `| ${name}${maturityNote(entry)} | ${plainText(entry.tldr)} | ${packageCell(entry.module ? `${entry.package}/${entry.module}` : entry.package)} | ${databases} | ${by} |`;
  });
  return [...header, ...body].join("\n");
}
