# Prisma Site Host

Primary host app for the multi-zone Next.js setup.

## Run locally

```bash
pnpm install
pnpm dev
```

Runs on `http://localhost:3000`.

## Notes

- This app is the root host zone.
- Content-specific routes are expected to be served by dedicated zones.

## Colours and dark mode

How the theme is chosen, stored and switched is in `packages/ui/THEME.md`. Pages follow the theme through tokens in `src/app/globals.css`. Several of them are the same colour in light, so choose by what the colour is for and look at the result in dark.

| What it is | Token |
| --- | --- |
| Page or full-width section | `background` |
| Band that differs slightly from the page | `surface`; `paper` for the warm one in light |
| Tinted band, call-out panel or picture placeholder | `card-wash`: darker than a card in dark |
| Not for new work: the older green colour of six panels, kept so light does not change | `legacy-panel`; use `card-wash` or `muted` instead |
| Raised panel, tile or mock-up window | `card` |
| Floating menu or dialog | `popover` |
| Strip, chip or hover ground | `muted` |
| Selected item on a `muted` strip, such as a tab | `selected` |
| Terminal | `bg-terminal` with `text-terminal-foreground`; it brings its own hairline in dark |
| Text | `foreground`, `muted-foreground`, and `faint-foreground` for small labels |
| Cyan text on a card or the page | `prism-cyan-ink` |
| Accent colours, with a pale tint in light | in dark: text 400; the `50` ground of a chip `950/60`, of a selected row solid `950`, of a faint panel (`50/40`) `950/40`; a `100` ground solid `950`; border 200 to 800, 300 to 700 |
| Solid border | `border`; `border-strong` to close a section |
| Edge of an outline button | `control-edge` |
| Hairline, tint or underline over any ground | `contrast` with an opacity, such as `border-contrast/[0.06]` |
| Black mark that inverts, such as a step number | solid `bg-contrast` with `text-background` |
| Button or pill that inverts | `primary` with `primary-foreground`, or `foreground` with `background`; never with `text-white` |
| Yellow light in a wash or beam | `glow-yellow`: amber in dark. In a wash, `var(--glow-yellow) 26%`; on a beam, `dark:bg-glow-yellow/15` |
| Product photo behind a mock-up | the class `brand-photo` |

- A bordered box that has no ground in light gets `dark:bg-card`, not `bg-card`: white under a translucent border changes its corners in light.
- A fade ends in the colour it sits on: `card` inside a card, not `background`.
- `grain-multiply` never goes on an element with a ground of its own, because it is inverted in dark. Put the ground on the parent.
- A logo in a single dark colour is marked `darkMark` where it is listed and gets `dark:brightness-0 dark:invert`, which turns it white. A dark logo with shades or a light detail inside needs its own treatment, because that would flatten it. Usually that is a second file named `-on-dark`, with only the dark parts lightened, shown with `hidden dark:block` while the original gets `dark:hidden`.
- A shadow with no blur is a line. Mix its colour from `--contrast` where the light value is black, and from `--primary` where it is `#151515`, and keep the opacity: `shadow-[inset_0_-1px_0_color-mix(in_srgb,var(--contrast)_8%,transparent)]`. Soft shadows stay black.
- A grey with no token keeps its value and gets a `dark:` one. In CSS, put it in a custom property and set that property again in a `.dark` rule in the same file.
- A colour that must be the same in both themes, such as text on a photo, needs a comment on the line above it: `fixed-colour: on a photo`. For a block, use `fixed-colour-begin: <reason>` and `fixed-colour-end`.

`scripts/hard-coded-colours.test.ts` fails on any other white, black or grey in `src`. It reads one line at a time, so it can miss a choice that is split over several lines.
