/* After `vite build`: renders the page once in Node and writes the HTML into dist/index.html's #root, so visitors
   and agents that don't run JavaScript get the same text. The browser still starts from scratch with createRoot,
   which replaces this markup, so the page looks and moves exactly as before. */
import { readFile, rm, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

/* the app reads a few browser things while it loads (the URL, saved prefs, screen width); in Node they get
   quiet defaults: no query, nothing saved, a desktop-wide screen. It also asks for reduced motion, so every section is
   written at rest, fully shown, instead of at the first frame of its fade-in (opacity 0) */
const store = new Map()
globalThis.window = globalThis
globalThis.location = new URL('https://hayko.me/')
globalThis.addEventListener = globalThis.removeEventListener = () => {}
globalThis.localStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
}
globalThis.matchMedia = (q) => ({
  matches: /min-width|prefers-reduced-motion/.test(q),
  media: q,
  addEventListener() {},
  removeEventListener() {},
})

const { render } = await import(pathToFileURL('dist-ssr/entry-server.js').href)
const file = 'dist/index.html'
const html = await readFile(file, 'utf8')
const root = '<div id="root"></div>'
if (!html.includes(root)) throw new Error('prerender: <div id="root"></div> not found in dist/index.html')
await writeFile(file, html.replace(root, `<div id="root">${render()}</div>`))
await rm('dist-ssr', { recursive: true, force: true })
console.log('prerender: wrote the page into dist/index.html')
