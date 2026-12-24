import { LEADING_VARIABLES } from "./convert-npm-command";

// npm-to-yarn has no vlt target, so the vlt tab converts commands here.

// npm scripts with a shorthand (`npm start`), which vlt runs with `vlt run`.
const SCRIPT_SHORTHANDS = /^npm (start|test|stop|restart)(?=\s|$)/;

function convertSegment(segment: string): string {
  return (
    segment
      // `vlx`, like npm's `npx`, runs a binary from the project's
      // `node_modules/.bin` when there is one and only downloads otherwise, so
      // `npx prisma` and `npx tsc` need no special case as in the pnpm tab.
      .replace(/^npx((?: -\S*(?: (?<=(?:-p|--package) )\S+)?)*) /, (_, options: string) => {
        const yes = / (?:-y|--yes)(?=\s|$)/.test(options) ? " --yes" : "";
        const pkg = options.match(/ (?:-p|--package)[ =](\S+)/)?.[1];
        // `--` ends npx's own options. `separateFlags` adds vlx's where it needs it.
        return `vlx${yes}${pkg ? ` --package=${pkg}` : ""} `;
      })
      .replace(/^npm (?:install|i|add)(?=\s|$)/, "vlt install")
      .replace(/^npm (?:uninstall|remove|rm|un)(?=\s|$)/, "vlt uninstall")
      .replace(/^npm init(?: -y| --yes)?$/, "vlt init")
      .replace(/^npm (?:init|create) (.+)$/s, (_, args: string) => {
        // npm reads `--yes` anywhere before `--` as its own.
        const [own, ...rest] = args.split(/ (?=--(?:\s|$))/);
        const withoutYes = own.replace(/(^| )(?:-y|--yes)(?= |$)/g, "").trim();
        const yes = withoutYes === own ? "" : "--yes ";
        return ["vlt create " + yes + withoutYes, ...rest].join(" ");
      })
      .replace(SCRIPT_SHORTHANDS, "vlt run $1")
      .replace(/^npm (run|pkg|ls)(?=\s|$)/, "vlt $1")
  );
}

// `vlx` and `vlt create` read any flag before `--` as their own, so one is
// added before the first flag of the package's command when npm had none.
function separateFlags(command: string): string {
  const head = command.match(/^(?:vlx(?: --yes)?(?: --package=\S+)?|vlt create(?: --yes)?) /)?.[0];
  // npm's own `--` after `npm create` is already in the right place. One after
  // `npx` belongs to the package's command, so vlx needs another before it.
  if (!head || (head.startsWith("vlt") && /\s--(?=\s|$)/.test(command))) return command;
  // Only look at this command, not at one its output is piped to.
  const flag = command
    .slice(head.length)
    .split(/\s[|;>&]/)[0]
    .search(/(?:^|\s)(?:-|\u0001)/);
  if (flag === -1) return command;
  const at = head.length + flag + (/\s/.test(command[head.length + flag]) ? 1 : 0);
  // Keep a flag that starts a continued line where it is.
  const before = command.slice(0, at).match(/\\\n\s*$/);
  const insertAt = before ? at - before[0].length : at;
  return `${command.slice(0, insertAt)}-- ${command.slice(insertAt)}`;
}

// Whether vlx can take the options between `npx` and the command it runs: it
// has `--yes`, and a `--package` that takes one package.
function hasUnsupportedOptions(segment: string): boolean {
  const command = segment.replace(LEADING_VARIABLES, "");
  if (!command.startsWith("npx ")) return false;
  const rest = command
    .slice("npx".length)
    .replace(/^((?: (?:-y|--yes))*) (?:-p|--package)[ =]\S+/, "$1")
    .replace(/^(?: (?:-y|--yes))+(?=\s)/, "")
    .replace(/^ --(?=\s)/, "");
  return /^\s+(?:-|\u0001)/.test(rest);
}

/**
 * Converts an npm code block to vlt. Returns `undefined`, which leaves the tab
 * out, for an `npx` command with options that vlx doesn't have, such as a
 * second `--package`.
 */
export function npmToVlt(code: string): string | undefined {
  // Set comments and quoted text aside, so nothing inside them is read as a
  // flag or command.
  const quoted: string[] = [];
  const unquoted = code.replace(
    /(?<=^|\s)#[^\n]*|"(?:\\.|[^"\\])*"|'[^']*'/g,
    // A quoted flag keeps a marker of its own, because it still needs a `--`.
    (text) => `${/^["']-/.test(text) ? "\u0001" : "\u0000"}${quoted.push(text) - 1}\u0000`,
  );

  // Join lines continued with a trailing `\` into one command each.
  const commands = unquoted.split(/(?<!\\)\n/).map((command) => command.split(" && "));
  if (commands.flat().some(hasUnsupportedOptions)) return undefined;

  return commands
    .map((segments) =>
      segments
        .map((segment) => {
          const variables = segment.match(LEADING_VARIABLES)?.[0] ?? "";
          return variables + separateFlags(convertSegment(segment.slice(variables.length)));
        })
        .join(" && "),
    )
    .join("\n")
    .replace(/[\u0000\u0001](\d+)\u0000/g, (_, index: string) => quoted[Number(index)]);
}
