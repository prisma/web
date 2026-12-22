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

The header, footer and logo link to the site. In production they go to `https://www.prisma.io`, in `next dev` to `http://localhost:3000`, and behind the Composer gateway they stay on the current address. Set `NEXT_PUBLIC_SITE_ORIGIN` to change that; use an empty value when you open the blog through the site (`NEXT_BLOG_ORIGIN`), so the links stay there.

## Structure

- `content/blog/` — MDX blog posts
- `src/` — App shell, layout, search, and MDX components (TweetEmbed, Quote, etc.)
- Uses [Fumadocs](https://fumadocs.dev) for the blog framework
- Uses `@prisma/eclipse` for UI components

## Related

- **Docs**: `apps/docs` — Prisma documentation
- **Design system**: `apps/eclipse` — Eclipse design system docs
