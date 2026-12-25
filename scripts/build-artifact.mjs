// Syr produksjonsbygget sammen til én HTML-side med alt innebygd (CSS, JS, fonter).
// Bruk: npm run build:artifact -- <utfil.html>
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join, basename } from 'node:path'

const out = process.argv[2] ?? 'dist-artifact/vaktrommet.html'
const assets = 'dist-artifact/assets'
const files = readdirSync(assets)
const read = (ext) => readFileSync(join(assets, files.find((f) => f.endsWith(ext))), 'utf8')

// Behold bare latinske fontutsnitt og bygg dem inn som data-URI-er.
const css = read('.css').replace(/@font-face\s*\{[^}]*\}/g, (block) => {
  if (/cyrillic|greek|vietnamese/.test(block)) return ''
  return block.replace(/url\(([^)]+\.woff2)\)/g, (_, url) => {
    const file = join(assets, basename(url.replace(/["']/g, '')))
    return `url(data:font/woff2;base64,${readFileSync(file).toString('base64')})`
  })
})
if (/url\((?!data:)[^)]*\)/.test(css)) throw new Error('CSS-en peker fortsatt på eksterne filer')

const js = read('.js').replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--')

// Tilpasninger for innebygd visning: siden får topp-/bunnmarg fra verten.
const hostCss = `
:root{color-scheme:light;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}
.toppfelt{top:env(safe-area-inset-top,0px);padding-top:0}
body::before{content:"";position:fixed;inset:0 0 auto;height:env(safe-area-inset-top,0px);z-index:45;background:#1e4d40}
`

const about =
  'Vaktrommet er et rolig nettspill der du leder en avdeling på et norsk sykehjem. Du innreder rommene til beboerne, blir kjent med dem, setter opp turnus og bygger huset videre. Avdelingen vises på skrå ovenfra som et dukkehus, i varme farger. Et idle- og innredningsspill på norsk.'

const html = `<!DOCTYPE html>
<html lang="nb">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Vaktrommet</title>
<meta name="claude:search" content="${about}">
<meta name="claude:viewport-fit-sides" content="cover">
<meta name="theme-color" content="#1E4D40">
<style>${css}${hostCss}</style>
</head>
<body>
<div id="root"></div>
<script>${js}</script>
</body>
</html>
`
mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, html)
console.log(`${out}: ${(html.length / 1024).toFixed(0)} kB`)
