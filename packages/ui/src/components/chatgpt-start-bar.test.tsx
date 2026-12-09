import assert from "node:assert/strict";
import test from "node:test";
import { shouldShowChatgptBar } from "./chatgpt-start-bar";

test("a landing tagged utm_source=chatgpt.com shows the bar and remembers it", () => {
  assert.deepEqual(
    shouldShowChatgptBar("/blog/serverless-postgres", "?utm_source=chatgpt.com", null),
    {
      show: true,
      store: "show",
    },
  );
});

test("later pages of the same visit keep showing it", () => {
  assert.deepEqual(shouldShowChatgptBar("/docs/postgres", "", "show"), {
    show: true,
    store: undefined,
  });
});

test("a closed bar stays closed, even on a new tagged page", () => {
  assert.deepEqual(shouldShowChatgptBar("/pricing", "?utm_source=chatgpt.com", "dismissed"), {
    show: false,
    store: undefined,
  });
});

test("never on the homepage or the landing pages, but the visit is still remembered", () => {
  assert.deepEqual(shouldShowChatgptBar("/", "?utm_source=chatgpt.com", null), {
    show: false,
    store: "show",
  });
  assert.equal(shouldShowChatgptBar("/lp/start", "", "show").show, false);
  assert.equal(shouldShowChatgptBar("/lp/free", "", "show").show, false);
});

test("other sources, including paid ChatGPT ads (utm_source=chatgpt), get no bar", () => {
  assert.equal(shouldShowChatgptBar("/pricing", "?utm_source=chatgpt", null).show, false);
  assert.equal(shouldShowChatgptBar("/pricing", "?utm_source=google", null).show, false);
  assert.equal(shouldShowChatgptBar("/pricing", "", null).show, false);
});
