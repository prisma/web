import assert from "node:assert/strict";
import { test } from "node:test";
import { ThemeProvider } from "next-themes";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ThemeChoices, ThemeToggle } from "./theme-toggle";

function buttons(theme: string | undefined, setTheme: (theme: string) => void = () => {}) {
  const group = ThemeChoices({ theme, setTheme, activeClassName: "selected" });
  return (group.props.children as React.ReactElement<React.ComponentProps<"button">>[]).map(
    ({ props }) => props,
  );
}

test("only the chosen theme is shown and announced as selected", () => {
  for (const theme of ["light", "dark", "system"]) {
    const selected = buttons(theme).filter((button) => button["aria-pressed"]);
    assert.deepEqual(
      selected.map((button) => button["aria-label"]?.toLowerCase()),
      [theme],
    );
    assert.match(selected[0].className ?? "", /\bselected\b/);
    assert.equal(
      buttons(theme).filter((button) => button.className?.includes("selected")).length,
      1,
    );
  }
});

test("each button sets its own theme", () => {
  const chosen: string[] = [];
  for (const button of buttons("system", (theme) => chosen.push(theme)))
    button.onClick?.({} as React.MouseEvent<HTMLButtonElement>);
  assert.deepEqual(chosen, ["light", "dark", "system"]);
});

test("the server selects nothing, because it cannot know the stored choice", () => {
  const html = renderToStaticMarkup(
    <ThemeProvider attribute="class">
      <ThemeToggle aria-label="Colour theme" />
    </ThemeProvider>,
  );
  assert.match(html, /role="group" aria-label="Colour theme"/);
  assert.equal(html.match(/aria-pressed="false"/g)?.length, 3);
});
