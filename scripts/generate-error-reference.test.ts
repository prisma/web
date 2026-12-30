import assert from "node:assert/strict";
import test from "node:test";
// @ts-expect-error The generator is a plain .mjs script with no type declarations.
import {
  TARGETS,
  checkMissingTag,
  latestReleaseRef,
  readFlag,
  recordedRef,
  run,
  transform,
} from "../apps/docs/scripts/generate-error-reference.mjs";

function generate(body: string, target = TARGETS.orm): string {
  return transform(target, `# Error reference\n\n## PSL\n\n${body}\n`).mdx;
}

test("a dotted code gets an anchor equal to the code", () => {
  const mdx = generate("### MIGRATION.HASH_MISMATCH\n\nText.");
  assert.match(mdx, /^### MIGRATION\.HASH_MISMATCH \[#MIGRATION\.HASH_MISMATCH\]$/m);
});

test("an undotted code gets an anchor equal to the code", () => {
  const mdx = generate("### PSL_PRESET_CONFLICT\n\nText.");
  assert.match(mdx, /^### PSL_PRESET_CONFLICT \[#PSL_PRESET_CONFLICT\]$/m);
});

test("the cli target accepts both code shapes", () => {
  const mdx = generate(
    "### CLI.NOT_LOGGED_IN\n\nText.\n\n### PSL_PRESET_CONFLICT\n\nText.",
    TARGETS.cli,
  );
  assert.match(mdx, /^### CLI\.NOT_LOGGED_IN \[#CLI\.NOT_LOGGED_IN\]$/m);
  assert.match(mdx, /^### PSL_PRESET_CONFLICT \[#PSL_PRESET_CONFLICT\]$/m);
});

test("dotted and undotted codes are counted together", () => {
  const { codeCount } = transform(
    TARGETS.orm,
    "# Error reference\n\n### PSL.INVALID_ATTRIBUTE\n\n### PSL_PRESET_CONFLICT\n",
  );
  assert.equal(codeCount, 2);
});

for (const code of [
  "PSL_BACKTICK_STRING_REQUIRES_TAG",
  "PSL_UNKNOWN_DEFAULT_LITERAL_TAG",
  "PSL_DEPRECATED_SCALAR_NAME",
  "PSL_DEFAULT_TYPE_INCOMPATIBLE",
  "PSL_INVALID_DEFAULT_LITERAL",
  "PSL_INVALID_JSON_LITERAL",
  "PSL_TAGGED_LITERAL_NUL",
  "PSL_TAGGED_LITERAL_TOO_LARGE",
  "PSL_LIST_AUTOINCREMENT_UNSUPPORTED",
  "PSL_INVALID_DEFAULT_SQL",
  "PSL_PRESET_ON_VARIANT_FIELD",
  "PSL_PRESET_CONFLICT",
  "OTHER_FAMILY_CODE",
]) {
  test(`the undotted code ${code} is accepted`, () => {
    assert.ok(generate(`### ${code}\n\nText.`).includes(`### ${code} [#${code}]\n`));
  });
}

test("the error for a rejected heading names the accepted shapes", () => {
  assert.throws(() => generate("### FAQ\n\nText."), /NAMESPACE\.SUBCODE.*PSL_PRESET_CONFLICT/);
});

for (const heading of [
  "### FAQ",
  "### NOTES",
  "### HTTP2",
  "### _NOTES",
  "### NOTES_",
  "### PSL__PRESET",
  "### How to read this page",
  "### Psl_Preset_Conflict",
  "### PSL-PRESET-CONFLICT",
  "### PSL_PRESET_CONFLICT (deprecated)",
  "### PSL.",
  "### .PSL",
  "### PSL..PRESET",
]) {
  test(`a heading that is not a code is rejected: ${heading}`, () => {
    assert.throws(() => generate(`${heading}\n\nText.`), /Unexpected heading shape/);
  });
}

test("a duplicate undotted code is rejected", () => {
  assert.throws(
    () => generate("### PSL_PRESET_CONFLICT\n\n### PSL_PRESET_CONFLICT"),
    /Duplicate error codes in source: PSL_PRESET_CONFLICT/,
  );
});

const intro = "Every error is a structured envelope. This page lists every published code.";

function sourceWith({
  intro: firstParagraph = intro,
  namespaces = ["AUTH", "CLI"],
}: { intro?: string; namespaces?: string[] } = {}) {
  const sections = namespaces.map(
    (namespace) => `## ${namespace}\n\n### ${namespace}.FAILED\n\nIt failed.\n`,
  );
  return [
    "# Error reference",
    "",
    firstParagraph,
    "",
    "Match on `error.code`.",
    "",
    "Namespaces:",
    "",
    "| Namespace | Covers |",
    "| --- | --- |",
    "| `AUTH` | Workspace authentication |",
    "",
    ...sections,
  ].join("\n");
}

const metadata = "---\ntype: Reference\ntags: [errors, '{x}']\n---\n\n";
const quotation =
  "> **This page is binding.** It belongs to [Prisma at a glance](../overview.md). <!-- recall -->\n\n";
const lists =
  "\n<!-- recall:begin -->\n\n## More on this subject\n\n**Decision Record**\n\n" +
  "- [ADR 012: Exit codes](errors/ADR%20012.md)\n\n<!-- recall:end -->\n";

function withAdditions({ top = "", belowTitle = "", end = "" }) {
  return top + sourceWith().replace("# Error reference\n\n", (title) => title + belowTitle) + end;
}

for (const target of [TARGETS.orm, TARGETS.cli]) {
  for (const [name, additions] of Object.entries({
    "metadata before the title": { top: metadata },
    "a marked quotation below the title": { belowTitle: quotation },
    "a marked quotation on several lines": { belowTitle: `> One line.\n${quotation}` },
    "marked lists at the end": { end: lists },
    "all of them": { top: metadata, belowTitle: quotation, end: lists },
  })) {
    test(`the page from ${target.sourceRepo} is the same with ${name}`, () => {
      const source = withAdditions(additions);
      assert.notEqual(source, sourceWith());
      assert.deepEqual(transform(target, source), transform(target, sourceWith()));
    });
  }
}

test("a quotation without the mark stays on the page", () => {
  const { mdx } = transform(TARGETS.orm, withAdditions({ belowTitle: "> Read this first.\n\n" }));
  assert.ok(mdx.includes("\n> Read this first.\n"));
});

test("text after the mark in the same quotation stays on the page", () => {
  const belowTitle = `${quotation.trimEnd()}\n> Read this first.\n\n`;
  const { mdx } = transform(TARGETS.orm, withAdditions({ belowTitle }));
  assert.ok(mdx.includes("\n> Read this first.\n"));
  assert.ok(!mdx.includes("binding"));
});

for (const [name, top] of Object.entries({
  "text before the title": "Draft.\n\n",
  "a comment before the title": "<!-- draft -->\n\n",
  "metadata without its last line": "---\ntype: Reference\n\n",
  "metadata in another format": '+++\ntype = "Reference"\n+++\n\n',
})) {
  test(`${name} stops the generator`, () => {
    assert.throws(
      () => transform(TARGETS.orm, withAdditions({ top })),
      /Expected the source to begin with the title/,
    );
  });
}

const note =
  "[^POS-35120]: **POS-35120.** A `<id>` must have {braces}. *Applies to:* every tool. *Why:* [ADR 012](a.md)";

/** `text` with its footnotes gives the same page as `plain`. */
function assertSamePage(text: string, plain: string) {
  for (const target of [TARGETS.orm, TARGETS.cli]) {
    assert.equal(generate(text, target), generate(plain, target));
  }
}

for (const [name, text, plain] of [
  ["at the end of a sentence", `One.[^POS-35120] Two.\n\n${note}\n\nThree.`, "One. Two.\n\nThree."],
  ["after a space", "One [^POS-35120]. `two` [^POS-1]\n\nThree.", "One. `two`\n\nThree."],
  ["several in a row", "One.[^POS-35120][^ADR-7] Two.", "One. Two."],
  ["in a list", "- One[^POS-35120]\n- Two", "- One\n- Two"],
  [
    "in a table",
    "| A | B[^POS-1] |\n| --- | --- |\n| C[^POS-1] | D |",
    "| A | B |\n| --- | --- |\n| C | D |",
  ],
  ["with several notes", `One.[^POS-1]\n\n[^POS-1]: a\n${note}\n\nTwo.`, "One.\n\nTwo."],
  ["with the note directly below the text", `One.[^POS-1]\n${note}\n\nTwo.`, "One.\n\nTwo."],
  ["with the note at the end", `One.[^POS-35120]\n\n${note}`, "One."],
  [
    "in a paragraph of marks alone",
    "```ts\nx\n```\n\n[^POS-35120] [^POS-1]\n\nTwo.",
    "```ts\nx\n```\n\nTwo.",
  ],
  ["in a line of marks alone inside a paragraph", "One\n[^POS-1]\ntwo.", "One\ntwo."],
  [
    "in a paragraph of marks followed by its note",
    `One.\n\n[^POS-1]\n\n${note}\n\nTwo.`,
    "One.\n\nTwo.",
  ],
  ["with the note in a quotation", `> One.[^POS-1]\n> ${note}\n> Two.`, "> One.\n> Two."],
  ["without a note", "One.[^POS-35120]", "One."],
  ["without a mark", `One.\n\n${note}\n\nTwo.`, "One.\n\nTwo."],
  [
    "in the heading of a code",
    "One.\n\n### PSL.OTHER[^POS-1]\n\nTwo.",
    "One.\n\n### PSL.OTHER\n\nTwo.",
  ],
]) {
  test(`the page is the same with a tool's footnote ${name}`, () => {
    assertSamePage(`### PSL.FAILED\n\n${text}`, `### PSL.FAILED\n\n${plain}`);
  });
}

for (const [name, text] of [
  ["a code span", "One `x[^POS-35120]` two."],
  ["a fence", "```md\nOne.[^POS-35120]\n\n[^POS-35120]: note\n```"],
  ["an indented fence", "- One\n\n  ```md\n  One.[^POS-35120]\n\n  [^POS-35120]: note\n  ```"],
  ["a fence with a longer end", "```md\nPrisma 8 {a}[^POS-35120]\n````"],
  ["a code span over a line break", "One `x\nPrisma 8 <!-- {a}[^POS-35120]` two."],
  ["a code span after an escaped backslash", "One \\\\`Prisma 8 {a}[^POS-35120]` two."],
  ["a footnote with another label", "One.[^1] Two.[^pos-1] Three.[^P-1]\n\n[^1]: note"],
  ["an escaped mark", "One.\\[^POS-35120]"],
]) {
  test(`${name} stays as it is`, () => {
    assert.ok(generate(`### PSL.FAILED\n\n${text}`).includes(`\n\n${text}\n`));
  });
}

for (const [start, end] of [
  ["```", "    ```"],
  ["  ```", "```"],
]) {
  test(`text after a fence from ${JSON.stringify(start)} to ${JSON.stringify(end)} is checked`, () => {
    const text = `${start}md\nx\n${end}\n\n{a}\n\n\`\`\`md\nx\n\`\`\``;
    assert.throws(() => generate(`### PSL.FAILED\n\n${text}`), /MDX-unsafe text/);
  });
}

for (const line of ["___", "==="]) {
  test(`a line ${line} ends a code span, so that the text after it is checked`, () => {
    const text = `One \`x\n${line}\n{a}\ntwo\`.`;
    assert.throws(() => generate(`### PSL.FAILED\n\n${text}`), /MDX-unsafe text/);
  });
}

test("an indented fence directly below what is left out keeps its indentation", () => {
  const fence = "  ```md\n  x\n  ```\n\n";
  for (const additions of [{}, { belowTitle: quotation }]) {
    const source = withAdditions({ belowTitle: (additions.belowTitle ?? "") + fence });
    assert.ok(transform(TARGETS.orm, source).mdx.includes(`\n${fence}`));
  }
});

test("the page is the same with footnotes and all other additions", () => {
  const source = withAdditions({ top: metadata, belowTitle: quotation, end: lists })
    .replace("structured envelope.", "structured envelope.[^POS-35120]")
    .replace("Match on", `${note}\n\nMatch on`)
    .replace("Workspace authentication |", "Workspace authentication[^POS-1] |")
    .replace("\n<!-- recall:begin", `\n${note}\n\n<!-- recall:begin`);
  for (const target of [TARGETS.orm, TARGETS.cli]) {
    assert.deepEqual(transform(target, source), transform(target, sourceWith()));
  }
});

for (const title of ["# Errors", "## Error reference"]) {
  test(`the title ${JSON.stringify(title)} stops the generator`, () => {
    const source = sourceWith().replace("# Error reference", title);
    assert.throws(() => transform(TARGETS.orm, source), /Expected the source to begin with/);
  });
}

for (const [name, additions] of Object.entries({
  "a marked quotation further down": { end: `\n${quotation}` },
  "marked lists before other text": { end: `${lists}\nMore text.\n` },
  "marked lists without an end": { end: lists.replace("<!-- recall:end -->\n", "") },
  "a comment that the generator does not know": { end: "\n<!-- note -->\n" },
})) {
  test(`${name} stops the generator`, () => {
    assert.throws(() => transform(TARGETS.orm, withAdditions(additions)), /MDX-unsafe text.*<!-- /);
  });
}

test("the source's claim to list every code becomes the target's scope with a link to the other page", () => {
  const { mdx, warnings } = transform(TARGETS.orm, sourceWith());

  assert.ok(mdx.includes(`Every error is a structured envelope. ${TARGETS.orm.scope}`));
  assert.ok(mdx.includes("[CLI error reference](/cli/error-reference)"));
  assert.ok(!mdx.includes("This page lists every published code."));
  assert.deepEqual(warnings, []);
});

test("the namespace list comes from the source's sections and keeps the table's descriptions", () => {
  const { mdx } = transform(TARGETS.cli, sourceWith({ namespaces: ["AUTH", "PROJECT"] }));

  assert.ok(
    mdx.includes(
      "Namespaces on this page:\n\n- [`AUTH`](#auth): Workspace authentication\n- [`PROJECT`](#project)\n",
    ),
  );
  assert.ok(!mdx.includes("| Namespace | Covers |"));
  assert.ok(mdx.indexOf("Namespaces on this page:") < mdx.indexOf("## AUTH"));
});

test("the shared CLI namespace is explained only when the source has a CLI section", () => {
  const withCli = transform(TARGETS.cli, sourceWith({ namespaces: ["AUTH", "CLI"] })).mdx;
  const withoutCli = transform(TARGETS.cli, sourceWith({ namespaces: ["AUTH"] })).mdx;

  assert.ok(withCli.includes(TARGETS.cli.sharedCliNamespace));
  assert.ok(
    withCli.indexOf(TARGETS.cli.sharedCliNamespace) < withCli.indexOf("Namespaces on this page:"),
  );
  assert.ok(!withoutCli.includes("One exception:"));
});

test("a reworded source intro still gets the scope sentence after its first paragraph, with a warning", () => {
  const { mdx, warnings } = transform(
    TARGETS.orm,
    sourceWith({ intro: "Every error is a structured envelope." }),
  );

  assert.ok(
    mdx.includes(
      `Every error is a structured envelope.\n\n${TARGETS.orm.scope}\n\n${TARGETS.orm.sharedCliNamespace}\n\nMatch on`,
    ),
  );
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /This page lists every published code/);
});

test("the frontmatter descriptions do not claim to list every code", () => {
  for (const target of Object.values(TARGETS)) {
    assert.doesNotMatch(target.frontmatter, /\bevery\b/i);
  }
});

test("links to the docs and blog origin hosts point at www.prisma.io", () => {
  const mdx = generate(
    "### CLI.CONSENT_UNUSED\n\n" +
      "See [CLI.CONSENT_UNUSED](https://docs.prisma.io/docs/cli/error-reference#CLI.CONSENT_UNUSED) " +
      "and [the post](https://blog.prisma.io/blog/rethinking-database-migrations).\n\n" +
      "```text\ndocs: https://docs.prisma.io/docs/orm/reference/error-reference#CLI.CONSENT_UNUSED\n```",
  );
  assert.match(
    mdx,
    /\]\(https:\/\/www\.prisma\.io\/docs\/cli\/error-reference#CLI\.CONSENT_UNUSED\)/,
  );
  assert.match(mdx, /\]\(https:\/\/www\.prisma\.io\/blog\/rethinking-database-migrations\)/);
  assert.doesNotMatch(mdx, /\]\(https:\/\/(?:docs|blog)\.prisma\.io/);
  assert.match(mdx, /^docs: https:\/\/docs\.prisma\.io\/docs\/orm/m);
});

test("links inside code spans and fences keep the origin hosts", () => {
  const mdx = generate(
    "### CLI.CONSENT_UNUSED\n\n" +
      "```md\n[CLI.CONSENT_UNUSED](https://docs.prisma.io/docs/cli/error-reference)\n```\n\n" +
      "Inline: `[the post](https://blog.prisma.io/blog/rethinking-database-migrations)`.",
  );
  assert.match(
    mdx,
    /^\[CLI\.CONSENT_UNUSED\]\(https:\/\/docs\.prisma\.io\/docs\/cli\/error-reference\)$/m,
  );
  assert.match(
    mdx,
    /`\[the post\]\(https:\/\/blog\.prisma\.io\/blog\/rethinking-database-migrations\)`/,
  );
  assert.doesNotMatch(mdx, /\]\(https:\/\/www\.prisma\.io\//);
});

test("links into the source repo and the generated-from comment use the release ref", () => {
  const { mdx } = transform(
    TARGETS.orm,
    "# Error reference\n\nSee [conventions](./error-conventions.md).\n\n### PSL.INVALID_ATTRIBUTE\n",
    "v8.0.0-rc.24",
  );
  assert.match(mdx, /blob\/v8\.0\.0-rc\.24\/docs\/reference\/error-reference\.md/);
  assert.match(
    mdx,
    /\(https:\/\/github\.com\/prisma\/orm\/blob\/v8\.0\.0-rc\.24\/docs\/reference\/error-conventions\.md\)/,
  );
  assert.doesNotMatch(mdx, /blob\/main\//);
});

function registry(body: unknown, status = 200) {
  return async (url: string) => {
    assert.equal(url, "https://registry.npmjs.org/@prisma/orm-postgres/latest");
    return new Response(JSON.stringify(body), { status });
  };
}

const ormRelease = {
  version: "8.0.0-rc.24",
  repository: { url: "git+https://github.com/prisma/orm.git" },
};

test("the release ref is the latest npm version with a v prefix", async () => {
  assert.equal(await latestReleaseRef(TARGETS.orm, registry(ormRelease)), "v8.0.0-rc.24");
});

test("a failed registry response stops the lookup", async () => {
  await assert.rejects(latestReleaseRef(TARGETS.orm, registry({}, 503)), /503/);
});

test("a registry response without a version stops the lookup", async () => {
  await assert.rejects(
    latestReleaseRef(TARGETS.orm, registry({ repository: ormRelease.repository })),
    /no valid version/,
  );
});

test("a latest release from another repository stops the lookup", async () => {
  await assert.rejects(
    latestReleaseRef(
      TARGETS.cli,
      async () =>
        new Response(
          JSON.stringify({
            version: "7.10.2",
            repository: { url: "git+https://github.com/prisma/prisma.git" },
          }),
        ),
    ),
    /not prisma\/prisma-cli/,
  );
});

test("a repository whose name only starts with the source repo's name does not match", async () => {
  await assert.rejects(
    latestReleaseRef(
      TARGETS.orm,
      registry({ ...ormRelease, repository: { url: "https://github.com/prisma/orm-extras.git" } }),
    ),
    /not prisma\/orm/,
  );
});

for (const argv of [["--ref"], ["--ref", ""], ["--ref", "--source", "x.md"]]) {
  test(`readFlag rejects ${JSON.stringify(argv)}`, () => {
    assert.throws(() => readFlag(argv, "--ref"), /--ref requires a value/);
  });
}

test("recordedRef reads the tag from a generated page", () => {
  const { mdx } = transform(
    TARGETS.cli,
    "# Error reference\n\n### CLI.NOT_LOGGED_IN\n",
    "v8.0.0-rc.34",
  );
  assert.equal(recordedRef(TARGETS.cli, mdx), "v8.0.0-rc.34");
  assert.throws(() => recordedRef(TARGETS.orm, mdx), /no ref generated from prisma\/orm/);
});

test("recordedRef refuses a page generated from main", () => {
  const { mdx } = transform(TARGETS.orm, "# Error reference\n\n### PSL.INVALID_ATTRIBUTE\n");
  assert.throws(() => recordedRef(TARGETS.orm, mdx), /not a release tag/);
});

test("without --ref, the page is generated from the tag of the npm release", async () => {
  const fetched: string[] = [];
  const written: string[] = [];
  await run(["--target", "orm"], {
    fetchImpl: async (url: string) => {
      fetched.push(url);
      return url.startsWith("https://registry.npmjs.org/")
        ? new Response(JSON.stringify(ormRelease))
        : new Response("# Error reference\n\n### PSL.INVALID_ATTRIBUTE\n");
    },
    writeFile: (_path: string, mdx: string) => written.push(mdx),
    log: () => {},
  });
  assert.equal(
    fetched[1],
    "https://raw.githubusercontent.com/prisma/orm/v8.0.0-rc.24/docs/reference/error-reference.md",
  );
  assert.match(written[0], /blob\/v8\.0\.0-rc\.24\/docs\/reference\/error-reference\.md/);
});

test("--print-ref prints the resolved tag and writes nothing", async () => {
  const logged: string[] = [];
  await run(["--target", "orm", "--print-ref"], {
    fetchImpl: registry(ormRelease),
    writeFile: () => assert.fail("--print-ref must not write"),
    log: (line: string) => logged.push(line),
  });
  assert.deepEqual(logged, ["v8.0.0-rc.24"]);
});

test("a registry version that is not semver stops the lookup", async () => {
  for (const version of ["latest", "8.0"]) {
    await assert.rejects(
      latestReleaseRef(TARGETS.orm, registry({ ...ormRelease, version })),
      /no valid version/,
    );
  }
});

const cliPage = transform(
  TARGETS.cli,
  "# Error reference\n\n### CLI.NOT_LOGGED_IN\n",
  "v8.0.0-rc.34",
).mdx;

function printRef(argv: string[]) {
  const logged: string[] = [];
  return run(["--target", "cli", ...argv, "--print-ref"], {
    fetchImpl: async () => assert.fail("--recorded and --ref must not ask npm"),
    readFile: (path: string) => {
      assert.equal(path, TARGETS.cli.output);
      return cliPage;
    },
    writeFile: () => assert.fail("--print-ref must not write"),
    log: (line: string) => logged.push(line),
  }).then(() => logged);
}

test("--recorded prints the tag the committed page records", async () => {
  assert.deepEqual(await printRef(["--recorded"]), ["v8.0.0-rc.34"]);
});

test("--ref takes precedence over --recorded", async () => {
  assert.deepEqual(await printRef(["--recorded", "--ref", "v8.0.0-rc.30"]), ["v8.0.0-rc.30"]);
});

const HOUR = 3_600_000;
const published = Date.parse("2026-11-16T16:44:57.127Z");

function publishTimes(time: Record<string, string>) {
  return async (url: string) => {
    assert.equal(url, "https://registry.npmjs.org/prisma");
    return new Response(JSON.stringify({ time }));
  };
}

test("a missing tag is only a warning for the first day after publishing", async () => {
  const warning = await checkMissingTag(TARGETS.cli, "v8.0.0-rc.34", {
    fetchImpl: publishTimes({ "8.0.0-rc.34": "2026-11-16T16:44:57.127Z" }),
    now: () => published + 23 * HOUR,
  });
  assert.match(warning, /prisma@8\.0\.0-rc\.34 .* no tag v8\.0\.0-rc\.34/);
  assert.match(warning, /Nothing is generated or published/);
});

test("a missing tag fails once the release is a day old", async () => {
  await assert.rejects(
    checkMissingTag(TARGETS.cli, "v8.0.0-rc.34", {
      fetchImpl: publishTimes({ "8.0.0-rc.34": "2026-11-16T16:44:57.127Z" }),
      now: () => published + 25 * HOUR,
    }),
    /prisma@8\.0\.0-rc\.34 .*prisma\/prisma-cli has no tag v8\.0\.0-rc\.34/,
  );
});

test("a missing tag fails when npm has no publish time for the version", async () => {
  await assert.rejects(
    checkMissingTag(TARGETS.cli, "v8.0.0-rc.34", {
      fetchImpl: publishTimes({}),
      now: () => published,
    }),
    /no publish time/,
  );
});

test("--missing-tag reports through the entry point and writes nothing", async () => {
  const warned: string[] = [];
  await run(["--target", "cli", "--missing-tag", "v8.0.0-rc.34"], {
    fetchImpl: publishTimes({ "8.0.0-rc.34": "2026-11-16T16:44:57.127Z" }),
    now: () => published + HOUR,
    writeFile: () => assert.fail("--missing-tag must not write"),
    warn: (line: string) => warned.push(line),
  });
  assert.equal(warned.length, 1);
});

for (const argv of [
  ["--recorde", "--print-ref"],
  ["--target", "cli", "extra"],
  ["--print-ref", "--ref"],
]) {
  test(`run refuses ${JSON.stringify(argv)}`, async () => {
    await assert.rejects(
      run(argv, {
        fetchImpl: async () => assert.fail("must not reach npm"),
        readFile: () => assert.fail("must not read"),
        writeFile: () => assert.fail("must not write"),
        log: () => assert.fail("must not print"),
      }),
      /Unknown argument|requires a value/,
    );
  });
}
