// npm-to-yarn has no vlt target, so the vlt tab converts commands here.

// npm scripts with a shorthand (`npm start`), which vlt runs with `vlt run`.
const SCRIPT_SHORTHANDS = /^npm (start|test|stop|restart)(?=\s|$)/;

function convertSegment(segment: string): string {
  return (
    segment
      // `vlx`, like npm's `npx`, runs a binary from the project's
      // `node_modules/.bin` when there is one and only downloads otherwise, so
      // `npx prisma` and `npx tsc` need no special case as in the pnpm tab.
      .replace(/^npx (?:-p|--package)[ =](\S+) /, "vlx --package=$1 ")
      .replace(/^npx /, "vlx ")
      .replace(/^npm (?:install|i|add)(?=\s|$)/, "vlt install")
      .replace(/^npm (?:uninstall|remove|rm|un)(?=\s|$)/, "vlt uninstall")
      .replace(/^npm init(?: -y)?$/, "vlt init")
      .replace(/^npm (?:init|create) /, "vlt create ")
      .replace(SCRIPT_SHORTHANDS, "vlt run $1")
      .replace(/^npm (run|pkg|ls)(?=\s|$)/, "vlt $1")
  );
}

// `vlx` and `vlt create` read any flag before `--` as their own, so one is
// added before the first flag of the package's command when npm had none.
function separateFlags(command: string): string {
  const head = command.match(/^(?:vlx(?: --package=\S+)?|vlt create) /)?.[0];
  if (!head || /\s--(?=\s|$)/.test(command)) return command;
  const flag = command.slice(head.length).search(/(?:^|\s)-/);
  if (flag === -1) return command;
  const at = head.length + flag + (command[head.length + flag] === "-" ? 0 : 1);
  // Keep a flag that starts a continued line where it is.
  const before = command.slice(0, at).match(/\\\n\s*$/);
  const insertAt = before ? at - before[0].length : at;
  return `${command.slice(0, insertAt)}-- ${command.slice(insertAt)}`;
}

/**
 * Converts an npm code block to vlt. Returns `undefined`, which leaves the tab
 * out, for an `npx` command that installs several packages: vlt's `--package`
 * takes one.
 */
export function npmToVlt(code: string): string | undefined {
  // Join lines continued with a trailing `\` into one command each.
  const commands = code.split(/(?<!\\)\n/);
  if (commands.some((command) => /\bnpx(?:\s+(?:-p|--package)[ =]\S+){2,}/.test(command))) {
    return undefined;
  }

  return commands
    .map((command) =>
      command
        .split(" && ")
        .map((segment) => separateFlags(convertSegment(segment)))
        .join(" && "),
    )
    .join("\n");
}
