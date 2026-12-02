/**
 * Generates the Open Graph / Twitter cards in `public/social/`.
 *
 * The card is a stylized screenshot of the Winfolio desktop: same navy
 * background, bevels, title-bar gradient, taskbar, pixel icons and Pixelify Sans
 * as the app — drawn at roughly twice the app's scale so the text survives a
 * feed thumbnail. Every asset is inlined as a data URI, so the HTML renders
 * identically from any directory.
 *
 * Run it after changing the card copy or the look of the desktop:
 *
 *     bun run social
 *
 * Requires a Chromium-based browser (Chrome, Brave, Edge or Chromium; set
 * `CHROME_PATH` to point at another one) and macOS `sips` for the JPEG step.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { messages } from '../src/i18n/messages.ts'
import { LOCALES } from '../src/routes/paths.ts'

const WIDTH = 1200
const HEIGHT = 630
const root = resolve(import.meta.dirname, '..')

/** Card-only copy. The rest is reused from the app's dictionaries. */
const CARD_COPY = {
  en: {
    role: 'Full-stack developer',
    menus: ['File', 'Edit', 'View', 'Help'],
    window: 'Roberto Amador — Winfolio',
  },
  es: {
    role: 'Desarrollador full stack',
    menus: ['Archivo', 'Edición', 'Ver', 'Ayuda'],
    window: 'Roberto Amador — Winfolio',
  },
}

/** Headline stack, in the order it reads on the card. */
const STACK = ['Bun', 'Go']

const dataUri = (path: string, type: string) =>
  `data:${type};base64,${readFileSync(resolve(root, path)).toString('base64')}`

function card(locale: (typeof LOCALES)[number]) {
  const copy = messages[locale]
  const text = CARD_COPY[locale]
  const font = dataUri(
    fileURLToPath(
      import.meta.resolve(
        '@fontsource-variable/pixelify-sans/files/pixelify-sans-latin-wght-normal.woff2',
      ),
    ),
    'font/woff2',
  )
  const clippy = dataUri('public/apple-touch-icon-256x256.png', 'image/png')
  const userIcon = dataUri('public/icons/user-16.png', 'image/png')
  const startIcon = dataUri('public/icons/grid-16.png', 'image/png')

  const menus = text.menus
    .map((item) => `<span><u>${item.slice(0, 1)}</u>${item.slice(1)}</span>`)
    .join('')
  const stack = STACK.map((tech) => `<li>${tech}</li>`).join('')

  return `<!doctype html>
<html lang="${locale}">
<head>
<meta charset="utf-8" />
<style>
  @font-face {
    font-family: "Pixelify Sans Variable";
    font-weight: 400 700;
    src: url("${font}") format("woff2");
  }

  * { box-sizing: border-box; margin: 0; padding: 0; }

  body {
    width: ${WIDTH}px;
    height: ${HEIGHT}px;
    overflow: hidden;
    font-family: "Pixelify Sans Variable", Tahoma, sans-serif;
    color: #000;
    background: #000080;
  }

  /* The signature bevels, at the card's doubled scale. */
  .raised {
    border: 4px solid;
    border-color: #fff #000 #000 #fff;
    box-shadow: inset 2px 2px 0 #c0c0c0, inset -2px -2px 0 #808080;
    background: #c0c0c0;
  }

  .sunken {
    border: 4px solid;
    border-color: #808080 #fff #fff #808080;
    box-shadow: inset 2px 2px 0 #000, inset -2px -2px 0 #c0c0c0;
  }

  /* --- Window ------------------------------------------------------------- */

  .window {
    position: absolute;
    top: 48px;
    left: 92px;
    width: 1016px;
    height: 452px;
    padding: 6px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .titlebar {
    display: flex;
    align-items: center;
    gap: 10px;
    height: 46px;
    padding: 0 6px 0 8px;
    color: #fff;
    font-size: 23px;
    background: linear-gradient(90deg, #000080 0%, #1084d0 100%);
  }

  .titlebar img { width: 26px; height: 26px; image-rendering: pixelated; }
  .titlebar h1 { flex: 1; font-size: 23px; font-weight: bold; }

  .controls { display: flex; gap: 4px; }

  .controls span {
    display: grid;
    place-items: center;
    width: 36px;
    height: 32px;
    padding-bottom: 6px;
    color: #000;
    font-size: 22px;
    line-height: 1;
  }

  .menubar {
    display: flex;
    gap: 26px;
    padding: 2px 10px 8px;
    font-size: 20px;
    border-bottom: 2px solid #808080;
  }

  .menubar u { text-underline-offset: 3px; }

  .content {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 46px;
    padding: 0 34px;
  }

  .portrait {
    display: grid;
    place-items: center;
    width: 196px;
    height: 196px;
    background: #fff;
  }

  .portrait img { width: 148px; height: 148px; }

  .name { font-size: 68px; line-height: 1.05; }
  .role { margin-top: 10px; font-size: 31px; }

  .stack {
    display: flex;
    gap: 14px;
    margin-top: 30px;
    list-style: none;
  }

  .stack li {
    padding: 7px 18px 9px;
    font-size: 22px;
    border: 4px solid;
    border-color: #fff #000 #000 #fff;
    box-shadow: inset 2px 2px 0 #c0c0c0, inset -2px -2px 0 #808080;
  }

  .statusbar { display: flex; gap: 6px; font-size: 19px; }

  .statusbar span { padding: 5px 12px 7px; }
  .statusbar span:first-child { flex: 1; }

  /* --- Taskbar ------------------------------------------------------------ */

  .taskbar {
    position: absolute;
    inset: auto 0 0 0;
    display: flex;
    align-items: center;
    gap: 10px;
    height: 56px;
    padding: 4px 6px;
    border-width: 4px 0 0;
  }

  .taskbar img { width: 26px; height: 26px; image-rendering: pixelated; }

  .start, .task {
    display: flex;
    align-items: center;
    gap: 9px;
    height: 44px;
    padding: 0 14px;
    font-size: 21px;
  }

  .start { font-weight: bold; }
  .task { width: 260px; }

  .tray {
    display: flex;
    align-items: center;
    gap: 14px;
    height: 44px;
    margin-left: auto;
    padding: 0 16px;
    font-size: 21px;
  }

  .tray b { font-weight: bold; }
</style>
</head>
<body>
  <section class="window raised">
    <div class="titlebar">
      <img src="${userIcon}" alt="" />
      <h1>${text.window}</h1>
      <div class="controls">
        <span class="raised">_</span>
        <span class="raised">□</span>
        <span class="raised">✕</span>
      </div>
    </div>
    <div class="menubar">${menus}</div>
    <div class="content">
      <div class="portrait sunken"><img src="${clippy}" alt="" /></div>
      <div>
        <p class="name"><b>Roberto Amador</b></p>
        <p class="role">${text.role}</p>
        <ul class="stack">${stack}</ul>
      </div>
    </div>
    <div class="statusbar">
      <span class="sunken">Managua, Nicaragua</span>
      <span class="sunken">github.com/rjamador</span>
    </div>
  </section>

  <footer class="taskbar raised">
    <span class="start raised"><img src="${startIcon}" alt="" />${copy['taskbar.start']}</span>
    <span class="task raised"><img src="${userIcon}" alt="" />${copy['section.about']}</span>
    <span class="tray sunken">${locale.toUpperCase()} <b>ramador.dev</b></span>
  </footer>
</body>
</html>
`
}

function findBrowser() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/chromium',
    '/usr/bin/google-chrome',
  ]
  const browser = candidates.find((path) => path && existsSync(path))
  if (!browser) {
    throw new Error('No Chromium-based browser found. Set CHROME_PATH to one and run again.')
  }
  return browser
}

const browser = findBrowser()
const work = join(tmpdir(), `winfolio-social-${Date.now()}`)
mkdirSync(work, { recursive: true })

try {
  for (const locale of LOCALES) {
    const page = join(work, `${locale}.html`)
    const shot = join(work, `${locale}.png`)
    const out = resolve(root, `public/social/portfolio-${locale}.jpg`)
    writeFileSync(page, card(locale))
    execFileSync(browser, [
      '--headless',
      '--disable-gpu',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      `--window-size=${WIDTH},${HEIGHT}`,
      `--screenshot=${shot}`,
      `file://${page}`,
    ])
    execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '82', shot, '--out', out])
    console.log(`social card: ${out}`)
  }
} finally {
  rmSync(work, { recursive: true, force: true })
}
