import convert from "npm-to-yarn";

/** The `NAME=value` words in front of a command, such as `PRISMA_REGION=us-east-1 npx prisma deploy`. */
export const LEADING_VARIABLES = /^(?:[A-Za-z_]\w*=(?:"(?:\\.|[^"\\])*"|'[^']*'|[^\s"'])*\s+)+/;

// npm-to-yarn only converts the last line of multi-line strings,
// so we split, convert each line, and rejoin.
export function convertNpmCommand(cmd: string, pm: "npm" | "pnpm" | "yarn" | "bun"): string {
  return cmd
    .split("\n")
    .map((line) => {
      const variables = line.match(LEADING_VARIABLES)?.[0];
      if (variables) return variables + convertNpmCommand(line.slice(variables.length), pm);

      // npm-to-yarn takes the `npm:` of `deno install npm:prisma` for a command.
      if (/^deno(?=\s|$)/.test(line)) return line;

      // `pnpm dlx` and `yarn dlx` always download a package, but `tsc` and an
      // unpinned `prisma` are binaries from locally installed packages.
      if ((pm === "pnpm" || pm === "yarn") && /^npx (tsc|prisma)(?=\s|$)/.test(line)) {
        return line.replace(/^npx/, pm);
      }

      // npm-to-yarn doesn't know `npm pkg`. It appends a comment that says so, and
      // for Bun it also drops the `=` of `npm pkg set key=value`. pnpm needs its
      // own command, because pnpm 11 and later write a `devEngines` field that
      // stops npm in the project. Yarn has no such command, and npm's works there.
      if (/^npm pkg(?=\s|$)/.test(line)) {
        if (pm === "pnpm") return line.replace(/^npm/, "pnpm");
        if (pm === "bun") return line.replace(/^npm/, "bun pm");
        return line;
      }

      // npm-to-yarn strips @latest from `npm create X@latest` and handles the
      // npm-specific `--` separator inconsistently across PMs. Handle this
      // pattern directly instead of fighting the library's output.
      const m = line.match(/^npm create ([^\s]+@latest)((?:\s+--\s*.*)?)$/);
      if (m) {
        const pkg = m[1];
        const flags = m[2].replace(/^\s+--\s*/, " ").trim();
        const f = flags ? ` ${flags}` : "";
        switch (pm) {
          case "npm":
            return line;
          case "pnpm":
            return `pnpm create ${pkg}${f}`;
          case "yarn":
            return `yarn create ${pkg}${f}`;
          case "bun":
            return `bun create ${pkg}${f}`;
        }
      }
      const converted = convert(line.replace(/^npm init -y$/, "npm init"), pm);
      if (pm !== "bun") return converted;
      return converted
        .replace(/^bun x (prisma(?:@\S+)? init\b)/, "bunx --bun $1")
        .replace(/^bun x /, "bunx ");
    })
    .join("\n");
}
