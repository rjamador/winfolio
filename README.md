# Winfolio

A personal portfolio dressed up as a Windows 95 desktop — draggable windows, a
Start menu, a taskbar clock, and a few nostalgic touches.

🔗 **Live:** [ramador.dev](https://www.ramador.dev)

## What's inside

- Draggable, resizable windows with a working taskbar and Start menu
- Projects pulled live from the GitHub API
- Theming: pick a desktop color and text size (saved in your browser)
- English and Spanish URLs, with browser-language detection on the home page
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

The production build generates localized HTML for `/` and `/es/` and their
public sections. Each language has its own canonical URL, social metadata,
structured data, and alternate links. The sitemap is published at `/sitemap.xml`.

## Icon sources

- Desktop & UI icons — [Pixelarticons](https://github.com/halfmage/pixelarticons) (MIT)
- Stack / tech logos — [Devicon](https://devicon.dev) via [devicons-react](https://github.com/MKAbuMattar/devicons-react) (MIT)
