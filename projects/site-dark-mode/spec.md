# Dark mode for the marketing site and the blog

## Problem

Someone whose computer is set to dark mode reads a page in the Prisma docs, and it is dark. They click through to the homepage or pricing, and it turns bright white. The marketing site (`apps/site`) is locked to light with `forcedTheme="light"`, so nothing they can set changes that. The blog has the same break inside it: posts follow the visitor's theme, but the front page, topic pages and later pages are locked to light by `apps/blog/src/components/LightOnly.tsx`.

Removing the locks alone does not work. On the site nearly every section paints its own `bg-white` (about 350 uses in 142 files) with `border-black/[…]` hairlines, so dark mode puts pale text on white. On the blog's front page the header's text disappears, for the same reason: its background is hard-coded white. The blog lock records another reason: the client said on 21 December 2026 that dark mode "makes colours impossible to navigate", because "every post's cover art and the tag colours are drawn for a light page".

## Outcome

Every page of the site and the blog follows the visitor's theme: their system setting, or the choice they made with the switch. The choice carries across the site, the docs and the blog. Each page looks designed for dark: readable text, visible edges, artwork that belongs on a dark page. Light mode looks exactly as it does now.

## Design

**Colours come from tokens, not overrides.** Hard-coded neutrals are replaced by theme tokens. `dark:` classes are for the cases where dark needs something different, such as artwork. Which token depends on what the colour is for. `background` and `card` are both white in light, so a wrong choice shows only in dark and has to be looked at there.

| What it is | Token |
| --- | --- |
| Full-width section or page ground, and any fade into it | `background` |
| A band that differs slightly from the page | `surface` |
| Raised panel, tile or mock-up window | `card` |
| Floating menu or dialog | `popover` |
| Hairline, tint, underline or faint text over any ground | `contrast` with an opacity, for example `border-contrast/[0.06]` |
| Black mark that inverts, such as a step number | solid `contrast`, with `background` for its text |
| Surface that is dark in both themes, such as a terminal | `terminal`, with `terminal-foreground` for its text; in dark it brings its own hairline |
| Line or ring drawn as a shadow with no blur | mixed from `--primary`, for example `shadow-[inset_0_-1px_0_color-mix(in_srgb,var(--primary)_8%,transparent)]` |
| Button or pill that inverts | `primary` with `primary-foreground`, or `foreground` with `background`; never with `text-white` |
| White or black in both themes: text on artwork, scrims, thumbs, logo tiles, brand samples | the literal, marked as deliberate beside the code |

`contrast` and `terminal` are new. `contrast` is black in light and white in dark; no existing token is pure black, so none can replace `black/6%` exactly. `terminal` is `#151515` in light and `#0a0a0a` in dark, below the page, so it stays visible on a card. Both stay in the site; Eclipse is published and has no other user for them.

White and black with an opacity convert exactly, so light cannot change there. Hard-coded greys (`#121212`, `#6B6B6B`, `#E4E4E4` and others) have no token of the same value. They keep the literal and gain a `dark:` value, or get a token of exactly that value where they are common; they are never rounded to a near token. Shadows stay black in both themes, except a shadow with no blur, which is a line.

Rejected: `dark:` beside every hard-coded colour, which doubles about 1,000 class names and is forgotten in the next section somebody writes; and a filter that inverts the page, which ruins artwork and brand colours.

**Effects that need a dark version of their own.** The `.spectrum-ink` hover blends with `lighten` and is marked light-only. The paper texture multiplies, which is invisible on black, and sets that inline. The step-card keyframes, guide code blocks and notes use literal colours in CSS.

**Swapping artwork.** Two images with `dark:hidden` and `hidden dark:block`, or `dark:invert` for single-colour marks, as the blog does. Not `<picture>` with `prefers-color-scheme`, which ignores the switch, and not choosing a file in JavaScript, which flashes.

**What dark looks like.** Near-black neutral, on the same scale the docs and blog posts use: page `#0f0f0f`, bands `#141414`, cards `#1a1a1a`, raised `#232323`, strong edges `#303030`; text `#f5f5f4`, secondary text `#a5a5a6`. The site's unused `.dark` values and the copies in the shared logo menu are aligned to it. Cards are one step lighter, with light hairlines. The pale paper texture becomes a faint light grain on the dark page. The soft coloured light stays, as a glow on black, tuned per place so text over it stays readable; wherever it fades to white it fades to the page colour instead. Primary buttons invert to white with dark text, as the blog's header button already does. Product mock-ups follow the theme when they show Prisma's own interface; terminals and code that are already dark stay dark, with an edge so they do not dissolve into the page. Photographs and 3D artwork stay, dimmed only where they glare. Single-colour logos turn light; coloured logos keep their colours, on a light tile if they would be unreadable.

**How the theme is chosen.** `next-themes` is the one theme system, with its `localStorage` key `theme`, values `light`, `dark` and `system`, and default `system`. Site, docs and blog share the origin `www.prisma.io`, so they share the choice. It sets the theme before first paint. The blog today nests a second, home-made provider from `packages/ui` inside it, and the two disagree: the switch leaves form controls and scrollbars in the old theme, and an operating system change overrides a stored choice. That provider is deleted, and the shared switch components read `next-themes`.

The site's footer gets the light/dark/system switch the blog's footer already has, in the same place. Will asked for dark mode, not for a switch; we added it because the docs and blog already store a choice, and without a switch a visitor could not undo it from the site. The campaign pages under `/lp` have their own minimal footer and get no switch; they follow the theme.

**The blog's front page.** This reverses the light lock, because Will's view is that we cannot leave dark mode out. Its complaint is taken seriously: covers, featured cards, topics and tags are designed and checked in dark, so they can be told apart. Martin Janse van Rensburg, who built the page in prisma/web#9229, is told on the pull request that changes it.

**Pictures inside old posts.** The blog has over 300 posts, many with white screenshots or diagrams. They are not redrawn. A picture with a white or transparent ground sits on a light tile with rounded corners, so it reads as a figure and stays legible.

**Links stay on the current address.** The blog prefixes its links to the site with `https://www.prisma.io` in four places and in every environment, so local and preview copies lead to production. One shared function replaces them. Its origin comes from configuration and stays `https://www.prisma.io` in production, because the blog also answers on `blog.prisma.io`, where root-relative links would break. This is included because the theme carrying over cannot be checked locally without it.

**Order of release.** Styling lands first with the lock still on, so visitors never see a half-finished dark site. Removing the lock and adding the switch is the last change.

## Non-goals

- Redesigning anything in light mode.
- The current `/orm` page. prisma/web#9217 replaces it; the new one gets its dark version after that merges, and before the lock is removed.
- The docs, Eclipse showcase and handbook. `/dataguide`, which is not in this repository.
- Redrawing covers and pictures in old blog posts.
- Social share images, emails, RSS and other output that has no theme.
- The inside of third-party frames (videos, booking and cookie dialogs), beyond making sure they sit acceptably on a dark page.

## Requirements and acceptance criteria

"Every page" means every route of the site, one page of each kind for generated routes (guides, apps, extensions, changelog entries), and on the blog the front page, a later page, a topic, a series, an author, the 404 page and a sample of 15 posts covering each kind of content.

1. With nothing stored, every page follows the system setting. With a choice stored, every page follows the choice, including when it is the opposite of the system setting, after an operating system change, and in a second open tab.
2. A choice made on any of site, docs or blog applies on the others and survives a reload and the Back button.
3. No flash of the wrong theme on first load, with a stored choice that is the opposite of the system.
4. In light mode, screenshots of every page match the commit the branch started from, at desktop and phone width, apart from the new switch and a written list of moving parts.
5. In dark mode, text and controls meet WCAG AA contrast (4.5:1; 3:1 for large text and control edges). Text over coloured light or pictures is measured against the worst pixel behind it. Covered states: hover, focus, open menus, mobile menu, search dialog, open FAQ, pop-up message, form errors, 404 and whole-app error page.
6. No unintended white panel, invisible logo or white-edged picture remains in dark mode at 1440, 820 and 390 pixels wide.
7. A test fails, and says which token to use, when someone adds a hard-coded white, black or neutral grey to `apps/site/src` (components, pages and CSS) without marking it as deliberate, or puts `text-white` on a surface that inverts.
8. Served through the site or the local gateway, the blog's header, footer and logo links stay on the same address.
9. On the blog's front page in dark, topics, tags, covers and featured cards can be told apart.
10. Someone who did not build it compares each hero in light and dark, side by side, and finds the dark one as finished as the light one.

## Constraints

- Nothing merges before the Prisma ORM 8 launch (planned for 23 December 2026) is out.
- The site's light appearance is fixed.
- Existing behaviour to keep: reduced motion, consent-gated scripts, server-rendered FAQ answers, comparison pages' pure content functions that also render Markdown.

## Assumptions

- **Riskiest:** that tokens cover most of the site and the rest is artwork. The first slice tests it on the homepage, which uses every kind of section, texture, illustration and logo.
- 6% white reads as well on the dark page and card as 6% black does on white. It is tested on the homepage before about 300 borders are replaced; if it is too faint, borders get a token of their own.
- #9217 merges soon after the launch. If it has not merged within a week of everything else being ready, the site is unlocked with `/orm` alone kept light.
