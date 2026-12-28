// Fails if a page in dist/ links to a page, image, or heading that doesn't exist.
import fs from 'node:fs'

const site = 'https://blog.zices.com'
const files = fs.readdirSync('dist', { recursive: true }).map((f) => `/${f}`)
const pages = files.filter((f) => f.endsWith('.html'))
const html = Object.fromEntries(pages.map((f) => [f, fs.readFileSync(`dist${f}`, 'utf8')]))
const problems = []

for (const page of pages) {
  // Links and images, plus the full address in tags such as og:image
  for (const [, link, tag] of html[page].matchAll(/ (?:href|src)="([^"]+)"| content="(https:\/\/blog\.zices\.com[^"]*)"/g)) {
    const url = new URL(link || tag, site + page.replace('index.html', ''))
    if (url.origin !== site) continue
    const target = url.pathname.replace(/\/$/, '/index.html')
    const id = decodeURIComponent(url.hash.slice(1))
    if (!files.includes(target) || (id && !html[target].includes(` id="${id}"`))) problems.push(`${page}: ${link || tag}`)
  }
}

if (problems.length) {
  console.error(`Dead links:\n${problems.join('\n')}`)
  process.exit(1)
}
console.log(`Checked ${pages.length} pages, no dead links.`)
