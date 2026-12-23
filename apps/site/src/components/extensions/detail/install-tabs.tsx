"use client";

import { Tabs as TabsPrimitive } from "@base-ui/react/tabs";
import { Terminal } from "lucide-react";
import { cn } from "@/lib/utils";
import { CodeTokenText, TOKEN_COLOURS } from "../code-token";
import { CopyButton } from "../copy-command";
import type { CodeToken } from "../highlight";
import { MONO } from "../mono";

export type InstallCommand = { manager: string; command: string; tokens: CodeToken[] };

/**
 * The install command for each package manager, as Eclipse's package-manager
 * code block (eclipse.prisma.io/docs/components/code#package-managers): a tab
 * per manager with the terminal icon, then the command after an unselectable
 * `$` with a copy button. Eclipse's TabbedCodeBlock isn't in @prisma/eclipse
 * yet, so its markup and classes are copied here, on the site's tokens. The
 * commands arrive highlighted from the server.
 */
export function InstallTabs({ commands }: { commands: InstallCommand[] }) {
  return (
    <TabsPrimitive.Root
      className="@container/tabs w-full min-w-0 overflow-hidden rounded-lg border border-border bg-card"
      defaultValue={commands[0]?.manager}
    >
      <div className="flex min-w-0 items-center border-b border-border px-2.5 py-2">
        <TabsPrimitive.List
          aria-label="Package manager"
          className="flex min-w-0 flex-1 items-center gap-1"
        >
          {commands.map(({ manager }) => (
            <TabsPrimitive.Tab
              key={manager}
              value={manager}
              className="inline-flex h-7 min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-md border-0 bg-transparent px-1.5 text-xs font-medium text-muted-foreground outline-none transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 data-active:bg-muted data-active:text-foreground data-active:[&_svg]:text-[#5140b8] dark:data-active:[&_svg]:text-[#c2adff] @sm/tabs:px-2.5 @max-xs/tabs:[&_svg]:hidden"
            >
              <Terminal aria-hidden className="size-3.5 shrink-0" />
              <span className="truncate">{manager}</span>
            </TabsPrimitive.Tab>
          ))}
        </TabsPrimitive.List>
      </div>
      {commands.map(({ manager, command, tokens }) => (
        <TabsPrimitive.Panel key={manager} value={manager} keepMounted>
          <div className="flex min-w-0 items-start gap-2">
            <span
              aria-hidden
              className={cn(
                "shrink-0 select-none py-4 pl-4 text-sm leading-6 text-muted-foreground",
                MONO,
              )}
            >
              $
            </span>
            <pre className="m-0 min-w-0 flex-1 overflow-x-auto py-4 pl-0 pr-2 text-left">
              <code
                className={cn(
                  "block whitespace-pre-wrap break-words text-sm leading-6 text-foreground slashed-zero",
                  TOKEN_COLOURS,
                  MONO,
                )}
              >
                {tokens.map((token, index) => (
                  <CodeTokenText key={index} token={token} />
                ))}
              </code>
            </pre>
            <div className="shrink-0 py-3 pr-3">
              <CopyButton
                value={command}
                label="Copy code"
                copiedLabel="Copied code"
                className="size-8"
              />
            </div>
          </div>
        </TabsPrimitive.Panel>
      ))}
    </TabsPrimitive.Root>
  );
}
