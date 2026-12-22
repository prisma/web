# Theme

Every app uses [`next-themes`](https://github.com/pacocoursey/next-themes) and nothing else to choose between light and dark. The site, docs and blog share the origin `www.prisma.io`, so they share its `localStorage` key `theme` (`light`, `dark` or `system`), and a choice made in one applies in the others.

- The provider needs `attribute="class"`, `defaultTheme="system"`, `enableSystem` and `disableTransitionOnChange`. Fumadocs' `RootProvider` mounts it with those settings, so the docs and blog don't add one. Fumadocs also makes the `d` key switch the theme in the docs and blog; the site mounts its own provider and leaves the shortcut out, because a single letter that changes the whole page surprises visitors who never asked for it, and people who use speech input trigger it by accident.
- Read or set the theme with `useTheme` from `next-themes`.
- `ThemeToggle` from `@prisma-docs/ui/components/theme-toggle` is the light, dark and system switch. Pass `activeClassName` to colour the selected button with the app's own tokens. An app that doesn't already scan this package for Tailwind classes needs an `@source` line for the file.
- Write dark styles as theme tokens or `dark:` classes. Don't use `prefers-color-scheme`, which ignores the reader's choice.
