import convert from "npm-to-yarn";

// How each package manager runs the `prisma` that the project has installed.
const RUN_PRISMA = {
  npm: "npx prisma",
  pnpm: "pnpm prisma",
  yarn: "yarn prisma",
  bun: "bunx prisma",
};

// npm-to-yarn only converts the last line of multi-line strings,
// so we split, convert each line, and rejoin.
export function convertNpmCommand(cmd: string, pm: "npm" | "pnpm" | "yarn" | "bun"): string {
  // Yarn 1 prints lines of its own, which would end up in the output.
  const runPrismaForOutput = pm === "yarn" ? "yarn run --silent prisma" : RUN_PRISMA[pm];

  return cmd
    .split("\n")
    .map((line) => {
      // npm-to-yarn takes the `npm:` of `deno install npm:prisma` for a command.
      if (/^deno(?=\s|$)/.test(line)) return line;

      // `prisma` brings esbuild, which works without its build script. In a
      // terminal, pnpm 11 and later would stop to ask about that script.
      // Remove this when `prisma` no longer brings esbuild. Then also remove the
      // text about `config.ignore-scripts` from the docs.
      if (pm === "pnpm" && /^npx prisma@latest(?=\s|$)/.test(line)) {
        return line.replace(/^npx/, "pnpm --config.ignore-scripts=true dlx");
      }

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

      // A script that runs the command after it, as `dotenv` does. pnpm hands `--`
      // on to the script, which then leaves the options of `prisma` alone.
      const viaScript = line.match(/^(npm run \S+) -- npx prisma(?=\s|$)(.*)$/);
      if (viaScript && pm !== "npm") {
        const separator = pm === "pnpm" ? " --" : "";
        return `${convert(viaScript[1], pm)}${separator} ${RUN_PRISMA[pm]}${viaScript[2]}`;
      }

      // npm-to-yarn can't add a folder under a name of its own. pnpm and Yarn link it,
      // so that the app sees a new version of the generated files.
      const folder = line.match(/^npm add ([^\s@]+)@(\.\S+)$/);
      if (folder && pm !== "npm") {
        const link = pm === "bun" ? "" : "link:";
        return `${pm} add ${folder[1]}@${link}${folder[2]}`;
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
      return convert(line.replace(/^npm init -y$/, "npm init"), pm);
    })
    .join("\n")
    .replace(/(?<=\$\()npx prisma(?=\s)/g, runPrismaForOutput);
}
