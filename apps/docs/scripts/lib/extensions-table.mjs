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

// A web or email address in the text still becomes a link to itself: remark-gfm
// adds those after parsing, so escaping doesn't prevent it.
function plainText(text) {
  return (
    oneLine(text)
      .replace(/[\\`*_~|{}<>[\]]/g, "\\$&")
      // Character references, such as &amp;
      .replace(/&(?=#|[a-z])/gi, "\\&")
      // Directives, such as :name
      .replace(/:(?=[a-z])/gi, "\\:")
  );
}

function codeSpan(text) {
  const code = oneLine(text);
  const longest = Math.max(0, ...(code.match(/`+/g) ?? []).map((run) => run.length));
  const fence = "`".repeat(longest + 1);
  const padding = /^`|`$/.test(code) ? " " : "";
  return `${fence}${padding}${code.replace(/\|/g, "\\|")}${padding}${fence}`;
}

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
    return `| ${name}${maturityNote(entry)} | ${plainText(entry.tldr)} | ${codeSpan(entry.package)} | ${databases} | ${by} |`;
  });
  return [...header, ...body].join("\n");
}
