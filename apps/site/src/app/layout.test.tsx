import assert from "node:assert/strict";
import { test } from "node:test";
import { Children, isValidElement, type ReactNode } from "react";
import { ThemeToggle } from "@prisma-docs/ui/components/theme-toggle";
import { Footer } from "@/components/footer";
import { ThemeProvider } from "@/components/theme-provider";
import RootLayout from "./layout";

function find(type: unknown, node: ReactNode): ReactNode {
  for (const child of Children.toArray(node)) {
    if (!isValidElement<{ children?: ReactNode }>(child)) continue;
    const found = child.type === type ? child : find(type, child.props.children);
    if (found) return found;
  }
  return undefined;
}

test("the footer has the theme switch, inside the theme provider", () => {
  assert.ok(find(ThemeToggle, Footer()), "the footer has the ThemeToggle");

  const provider = find(ThemeProvider, RootLayout({ children: null }));
  assert.ok(isValidElement<{ children: ReactNode }>(provider), "the layout has a ThemeProvider");
  // Outside it, useTheme returns a setTheme that does nothing, without an error.
  assert.ok(find(Footer, provider.props.children), "the footer is inside the ThemeProvider");
});
