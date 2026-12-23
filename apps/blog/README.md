# Prisma Blog

The **Prisma blog** site. A Next.js app that hosts Prisma’s product updates, announcements, tutorials, and technical posts.

## What it does

- **Blog posts** — MDX articles with authors, dates, hero images, and code examples
- **Search** — Full-text search over blog content
- **LLM endpoints** — Routes for AI/LLM consumption of processed blog text (`/llms.mdx/...`, `/llms-full.txt`)

## Run locally

```bash
pnpm install
pnpm dev
```

Runs on **http://localhost:3002** (site is 3000, docs is 3001, eclipse is 3003).

The header, footer and logo link to the site: `https://www.prisma.io` in production and `http://localhost:3000` in `next dev`. Set `NEXT_PUBLIC_SITE_LINK_ORIGIN` at build time to change that. An empty value keeps the links on the current address: the Composer build sets it, and you need it when you open the blog through the site (`NEXT_BLOG_ORIGIN`).

## Pictures in dark mode

Look at every picture you add to a post in both themes; the theme button is in the post's right column. If it has a transparent background and its dark lines or labels disappear in dark mode, add it to `src/lib/pictures-on-light.ts`, and it gets a white tile there. For `public/my-post/imgs/diagram.png`, the entry is `"/my-post/imgs/diagram.png",`. For a single-colour logo, use `className="dark:brightness-0 dark:invert"` on an `<Image>` instead. Screenshots, even with a transparent shadow, and pictures with their own background need nothing. This is for pictures in the text; a cover must work on both themes by itself.

## Structure

- `content/blog/` — MDX blog posts
- `src/` — App shell, layout, search, and MDX components (TweetEmbed, Quote, etc.)
- Uses [Fumadocs](https://fumadocs.dev) for the blog framework
- Uses `@prisma/eclipse` for UI components

## Related

- **Docs**: `apps/docs` — Prisma documentation
- **Design system**: `apps/eclipse` — Eclipse design system docs
