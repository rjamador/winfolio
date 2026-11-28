# Winfolio

A personal portfolio dressed up as a Windows 95 desktop — draggable windows, a
Start menu, a taskbar clock, and a few nostalgic touches.

🔗 **Live:** [ramador.dev](https://www.ramador.dev)

## What's inside

- Draggable, resizable windows with a working taskbar and Start menu
- Projects pulled live from the GitHub API
- Theming: pick a desktop color and text size (saved in your browser)
- Separate English and Spanish URLs with a language switch in the taskbar and Settings
- Keyboard accessible and responsive down to mobile

## Stack

React · TypeScript · Vite · Tailwind CSS · TanStack Query · Zod · react-rnd

## Running locally

```bash
bun install
bun run dev
```

| Command             | What it does                                        |
| ------------------- | --------------------------------------------------- |
| `bun run dev`       | Start the dev server                                |
| `bun run build`     | Type-check and build for production                 |
| `bun run test`      | Run the Vitest suite                                |
| `bun run lint`      | Run Biome's linter                                  |
| `bun run lint:fix`  | Apply safe lint fixes                               |
| `bun run format`    | Format supported files in place                     |
| `bun run check`     | Check lint, formatting, and import order            |
| `bun run check:fix` | Format, organize imports, and apply safe lint fixes |
| `bun run social`    | Redraw the social cards in `public/social/`         |

The build generates complete, readable HTML for the public sections and project
pages in both languages. Use **Text** in the taskbar to keep the reading view
open. The interactive project pages use the same [curated catalog](src/features/projects/api/catalog.ts)
and add live GitHub information when available.

Each public page has a canonical URL, alternate language links, structured data
and a localized social preview. The preview images are drawn by
[`scripts/social-card.ts`](scripts/social-card.ts) — a stylized screenshot of the
desktop — and only change when you run `bun run social`. The sitemap is at `/sitemap.xml`. Winfolio serves
unknown addresses with HTTP 404 and marks utility pages as `noindex`.

## Icon sources

- Desktop & UI icons — [Pixelarticons](https://github.com/halfmage/pixelarticons) (MIT)
- Stack / tech logos — [Devicon](https://devicon.dev) via [devicons-react](https://github.com/MKAbuMattar/devicons-react) (MIT)
