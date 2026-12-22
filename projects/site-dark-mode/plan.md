# Plan: dark mode for the marketing site and the blog

Each slice is one pull request, opened as a draft. None merges before the Prisma ORM 8 launch is out. Will approves each one. The site stays locked to light until the last slice, so slices 1 to 4 change nothing a visitor sees.

The last slice's branch is opened early and stacks all the others. Its preview is the unlocked site with the switch, so Will can look at everything in dark in one place before anything merges.

| # | Slice | Depends on | State |
| --- | --- | --- | --- |
| 1 | Colour tokens, the homepage and shared parts in dark | none | Merged |
| 2 | Product, pricing and campaign pages | 1 | Not started |
| 3 | Guides, comparisons and directories | 1 | Not started |
| 4 | Company, community, legal and support pages | 1 | Not started |
| 5 | The blog, and one theme system | none | Not started |
| 6 | The new `/orm` page | 1, #9217 | Not started |
| 7 | Unlock the site and add the switch | 1 to 5; 6 or its fallback | Not started |

## How every slice is checked

- **Seeing dark while the site is locked:** an uncommitted edit replaces `forcedTheme="light"` in `theme-provider.tsx` with `defaultTheme="system" enableSystem disableTransitionOnChange`, and the browser reports a dark system. The script fails if the page did not really turn dark.
- **Light unchanged:** screenshots of the slice's pages from the branch and from the commit it started from, both with reduced motion, third parties blocked, videos hidden and each page scrolled through first. No tolerance beyond rounding. The starting commit is first compared with itself, which finds the parts that move or show live data; those are listed and looked at by eye. A planted change from 6% to 7% on one border shows the script catches it.
- **Dark:** 1440, 820 and 390 wide, looked at by eye. The automated contrast check has no failures. Text it cannot judge, over gradients and pictures, is measured in the screenshot. The states in the spec's criterion 5 are captured where the slice has them. One pass is made with motion on.
- Then the touched test files, typecheck and lint. CI runs the whole suites.

A slice that needs a change in a file another slice owns asks that slice for it.

## 1. Colour tokens, the homepage and shared parts in dark

**First stage:** the tokens and effects in the spec; both homepage versions; header, menus, footer, search dialog, brand menu; and everything in `components/brand`, `components/ui` and `components/sections`. Also `product/product-hero.tsx`, `product/product-tour.tsx`, `app/compare/compare-table.tsx` and `table-scroll-region.tsx`, which several slices use. The coordinator looks at the homepage in dark before the second stage starts, because the wide replacement depends on the tokens being right.

**Second stage:** white, black and the token pairs that invert wrongly are replaced across `apps/site/src` with a script that can be run again, plus a list of exceptions. Other people change these files every week (#9227 and #9230 are open now), so the script is run again on fresh `main` before the pull request is marked ready. Every page is then looked at once in dark, for layering only. The test in criterion 7 lands here.

**Not touched:** the ten files #9217 deletes (`product-detail-blocks.tsx` and the illustrations `agent-errors`, `any-database`, `client-autocomplete`, `dense-schema`, `feedback-loop`, `migration-blocked`, `migration-graph`, `schema-file`, `typed-client`). `product-hero.tsx`, `copy-command.tsx` and `logo-cloud.tsx` also change in #9217, so whichever of the two merges second resolves those by hand.

**Criteria:** 4 for every page; 5, 6 and 10 for the homepage and shared parts; 7.

Slices 2 to 4 each take their own files out of the colour test's per-file counts.

## 2. Product, pricing and campaign pages

`/postgres`, `/postgres/hipaa`, `/postgres/free-postgresql-hosting`, `/compute`, `/studio`, `/query-insights`, `/mcp`, `/stack`, `/enterprise`, `/affiliates`, `/pricing` and its calculator, `/lp/*`, and `/hipaa` if #9230 merges. `components/product`, `components/landing`, `components/use-case/segment`. **Criteria:** 4, 5, 6, 10 for these pages.

## 3. Guides, comparisons and directories

`/compare/*`, guides under `/postgres/*` and `/compute/*` with their diagrams, `/apps`, `/extensions`, `/ecosystem` (its GitHub button follows the system instead of the theme), `/changelog`, the `(prisma-with)` pages, `components/answer-pages` and the rest of `components/use-case`. Diagrams draw with literal colours and need a dark palette. **Criteria:** 4, 5, 6, 10 for these pages.

## 4. Company, community, legal and support pages

`/company`, careers, `/community`, `/customers`, `/contact`, `/demo`, `/events`, `/programs/*`, `/newsletter`, `/brand*`, `/legal/*`, `/support*`, `/event-code-of-conduct`, and the 404 and error pages. `global-error.tsx` replaces the whole page including the theme system, so it applies the stored or system theme itself. Swatches and samples that show the brand on white stay white. **Criteria:** 4, 5, 6, 10 for these pages.

## 5. The blog, and one theme system

**Outcome:** the front page, topic, series, author and later pages follow the visitor's theme; `LightOnly`, its styles and its comments are gone; `next-themes` is the only theme system and the shared `ThemeProvider` is deleted; `ThemeToggle` and `RailThemeToggle` read `next-themes`, show and announce the selected choice, and work in the site too; posts, the closing call to action and the 404 page are checked and fixed; pictures with a light ground sit on a tile; links to the site use one configured origin. If the ORM 8 launch post (#9209) has merged, it is checked too; scenes its author keeps light on purpose stay.

This slice changes what visitors see: the blog's front page turns dark for them while the site it links to is still light. Posts already do that today. **Criteria:** 1, 3, 4, 5, 6, 9, 10 for the blog; 2 between blog and docs; 8 behind the gateway.

## 6. The new `/orm` page

Starts when #9217 has merged. Its pictures are white sheets of paper over black ones, so dark needs a design decision, not only tokens. **Criteria:** 4, 5, 6, 10 for `/orm`.

## 7. Unlock the site and add the switch

**Outcome:** the lock is removed, in a commit of its own so that reverting it is the way back; the switch is in the footer. The temporary parts are cleaned up: the colour test's per-file counts and their code are deleted, so every colour is either a token or marked with a reason; the `prism-glow` class goes; the `#eef4f3` panel (six places) and the outline button's `#646567`/`#7c7d80` edge (three files) each get one definition; `recharts`, no longer used by the site, is removed. **Criteria:** 1, 2, 3 across site, docs and blog behind one address, and a final pass of 4 to 6 over every page.

## Changes to this plan

- While unlocking: the old `/orm` page is not kept light until #9217 merges. Its one unreadable section and its drawings needed only class changes, which is less than keeping one page light. #9217 deletes those files, so whichever merges second takes the deletion.
- After slice 1's final reviews: the clean-up of temporary parts is written into slice 7. Slice 1 no longer waits for #9217, because the overlap is three files.
- After its first review: checking dark uses the real theme system instead of a class added from outside; shared components moved into slice 1; #9217's files are named; the blog slice takes over the theme system; an unlocked preview is available from the start.
