// Turns posts/*.md and authors/*.md into a static site in dist/.
import fs from 'node:fs'
import path from 'node:path'
import { marked } from 'marked'

const site = {
  name: 'Exit Zero',
  url: 'https://blog.zices.com',
}

// ---------- Read content ----------

const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const slugify = (s) => s.toLowerCase().replace(/<[^>]+>|&[^;]+;/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')
const formatDate = (d) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

// Reads a folder of .md files. The title block is one "key: value" per line.
function read(folder) {
  return fs.readdirSync(folder).filter((f) => f.endsWith('.md')).map((file) => {
    const match = fs.readFileSync(path.join(folder, file), 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/)
    if (!match) throw new Error(`${folder}/${file}: no title block`)
    const data = { slug: file.slice(0, -3), body: match[2] }
    for (const line of match[1].split(/\r?\n/)) {
      const [, key, value] = line.match(/^(\w+):\s*(.*?)\s*$/) || []
      if (key) data[key] = value.replace(/^(["'])(.*)\1$/, '$2')
    }
    return data
  })
}

let ids // Heading ids used so far in the current post, so repeated headings get -1, -2...
marked.use({
  renderer: {
    heading({ tokens, depth }) {
      const text = this.parser.parseInline(tokens)
      const id = slugify(text)
      const n = ids[id] = (ids[id] ?? -1) + 1
      return `<h${depth} id="${n ? `${id}-${n}` : id}">${text}</h${depth}>\n`
    },
    // ```yaml title="config.yaml" shows the file name above the code
    code({ text, lang = '' }) {
      const [, file] = lang.match(/title="(.+?)"/) || []
      return `${file ? `<p class="file">${esc(file)}</p>\n` : ''}<pre><code>${esc(text)}</code></pre>\n`
    },
    // An image on its own line becomes a figure: ![alt](src "caption")
    paragraph({ tokens }) {
      const [img] = tokens
      if (tokens.length > 1 || img.type !== 'image') return `<p>${this.parser.parseInline(tokens)}</p>\n`
      return `<figure><img src="${esc(img.href)}" alt="${esc(img.text)}" loading="lazy">${img.title ? `<figcaption>${esc(img.title)}</figcaption>` : ''}</figure>\n`
    },
  },
})

const people = read('authors')
const posts = read('posts').filter((p) => p.draft !== 'true').map((p) => {
  for (const key of ['title', 'description', 'date', 'author']) if (!p[key]) throw new Error(`posts/${p.slug}.md: missing "${key}"`)
  const author = people.find((a) => a.slug === p.author)
  if (!author) throw new Error(`posts/${p.slug}.md: no authors/${p.author}.md`)
  ids = {}
  return {
    ...p,
    author,
    url: `/${p.slug}/`,
    topics: (p.topics || '').split(',').map((t) => t.trim()).filter(Boolean),
    html: marked.parse(p.body),
    minutes: Math.max(1, Math.round(p.body.split(/\s+/).length / 230)),
  }
}).sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug))
const authors = people.filter((a) => posts.some((p) => p.author === a))
const topics = [...new Set(posts.flatMap((p) => p.topics))].sort()

// ---------- Templates ----------

const topicUrl = (t) => `/topics/${slugify(t)}/`
const authorUrl = (a) => `/authors/${a.slug}/`
const avatar = (a, size) => a.picture
  ? `<img class="avatar" src="${a.picture}" alt="" width="${size}" height="${size}">`
  : `<span class="avatar" style="width:${size}px;height:${size}px;font-size:${size / 2}px">${esc(a.name[0])}</span>`
const bio = (a) => (a.bio ? `<p>${esc(a.bio)}</p>` : '')
const meta = (p) => `<p class="meta"><time datetime="${p.date}">${formatDate(p.date)}</time> · ${p.minutes} min read</p>`
const pills = (list) => `<div class="pills">${list.map((t) => `<a href="${topicUrl(t)}">${esc(t)}</a>`).join('')}</div>`

const card = (p) => `
<article class="card">
  <div>
    <a class="by" href="${authorUrl(p.author)}">${avatar(p.author, 20)} ${esc(p.author.name)}</a>
    <h2><a href="${p.url}">${esc(p.title)}</a></h2>
    <p class="summary">${esc(p.description)}</p>
    ${meta(p)}
  </div>
  ${p.cover ? `<a class="thumb" href="${p.url}" tabindex="-1" aria-hidden="true"><img src="${p.cover}" alt="" loading="lazy"></a>` : ''}
</article>`

const authorRow = (a) => `
<div class="author-row">
  ${avatar(a, 40)}
  <div><a href="${authorUrl(a)}">${esc(a.name)}</a>${bio(a)}</div>
</div>`

const icon = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="${d}"/></svg>`
const share = (p) => {
  const url = encodeURIComponent(site.url + p.url)
  return `<div class="share">
    <a href="https://x.com/intent/post?url=${url}&amp;text=${encodeURIComponent(p.title)}" aria-label="Share on X" title="Share on X">${icon('M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z')}</a>
    <a href="https://www.linkedin.com/sharing/share-offsite/?url=${url}" aria-label="Share on LinkedIn" title="Share on LinkedIn">${icon('M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452z')}</a>
    <button onclick="navigator.clipboard.writeText(location.href);this.textContent='Copied'">Copy link</button>
  </div>`
}

function page({ url, title, description, image = '/share.png', type = 'website', schema, body }) {
  const full = url === '/' ? site.name : `${title} | ${site.name}`
  const logo = url === '/' ? 'h1' : 'span'
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(full)}</title>
${description ? `<meta name="description" content="${esc(description)}">
<meta property="og:description" content="${esc(description)}">` : ''}
<link rel="canonical" href="${site.url}${url}">
<meta property="og:site_name" content="${site.name}">
<meta property="og:type" content="${type}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:url" content="${site.url}${url}">
<meta property="og:image" content="${site.url}${image}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/icon.png">
<link rel="apple-touch-icon" href="/icon.png">
<link rel="alternate" type="application/rss+xml" title="${site.name}" href="/feed.xml">
<link rel="preload" href="/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/serif.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css">
${schema ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...schema }).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body>
<header class="top">
  <a href="/"><${logo} class="logo">${site.name}</${logo}></a>
  <nav>${topics.length ? '<a href="/topics/">Topics</a>' : ''}${authors.length ? '<a href="/authors/">Authors</a>' : ''}</nav>
</header>
<main>${body}</main>
<footer class="bottom"><span>© ${new Date().getFullYear()} ${site.name}</span><a href="/feed.xml">RSS</a></footer>
</body>
</html>`
}

const person = (a) => ({ '@type': a.type || 'Person', name: a.name, url: site.url + authorUrl(a), ...(a.picture && { image: site.url + a.picture }), ...(a.link && { sameAs: [a.link] }) })

function postPage(p) {
  const shared = (q) => q.topics.filter((t) => p.topics.includes(t)).length
  const more = posts.filter((q) => q !== p).sort((a, b) => shared(b) - shared(a)).slice(0, 2)
  const publisher = { '@type': 'Organization', name: site.name, url: site.url }
  return page({
    url: p.url, title: p.title, description: p.description, image: p.cover, type: 'article',
    schema: { '@type': 'BlogPosting', headline: p.title, description: p.description, datePublished: p.date, dateModified: p.updated || p.date, author: person(p.author), publisher, mainEntityOfPage: site.url + p.url, image: site.url + (p.cover || '/share.png') },
    body: `
<article class="post">
  <h1>${esc(p.title)}</h1>
  <p class="subtitle">${esc(p.description)}</p>
  <div class="byline">
    ${avatar(p.author, 44)}
    <div><a href="${authorUrl(p.author)}" rel="author">${esc(p.author.name)}</a>${meta(p)}</div>
    ${share(p)}
  </div>
  ${p.cover ? `<img class="cover" src="${p.cover}" alt="${esc(p.coverAlt)}">` : ''}
  <div class="prose">${p.html}</div>
  ${p.updated ? `<p class="meta">Updated ${formatDate(p.updated)}</p>` : ''}
  ${pills(p.topics)}
  <aside class="written-by">
    ${avatar(p.author, 72)}
    <div><h2><a href="${authorUrl(p.author)}">Written by ${esc(p.author.name)}</a></h2>${bio(p.author)}</div>
  </aside>
</article>
${more.length ? `<section class="more"><h2>Read next</h2>${more.map(card).join('')}</section>` : ''}`,
  })
}

const list = ({ url, title, description, intro = '', items, schema }) => page({
  url, title, description, schema,
  body: `<div class="narrow">${intro || `<h1>${esc(title)}</h1>`}${items.join('')}</div>`,
})

// ---------- Write pages ----------

const urls = []
function write(url, html) {
  const file = path.join('dist', url.endsWith('/') ? `${url}index.html` : url)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, html)
  if (url.endsWith('/')) urls.push(url)
}

fs.rmSync('dist', { recursive: true, force: true })
fs.cpSync('public', 'dist', { recursive: true, filter: (f) => !f.endsWith('.gitkeep') })

write('/', page({
  url: '/', title: site.name,
  schema: { '@type': 'WebSite', name: site.name, url: `${site.url}/` },
  body: `
<div class="home">
  <div>${posts.map(card).join('')}</div>
  ${posts.length ? `<aside><h2>Topics</h2>${pills(topics)}<h2>Authors</h2>${authors.map(authorRow).join('')}</aside>` : ''}
</div>`,
}))

for (const p of posts) write(p.url, postPage(p))

if (topics.length) write('/topics/', list({ url: '/topics/', title: 'Topics', description: `Browse ${site.name} by topic.`, items: [pills(topics)] }))
for (const t of topics) write(topicUrl(t), list({ url: topicUrl(t), title: t, description: `All ${site.name} posts about ${t}.`, items: posts.filter((p) => p.topics.includes(t)).map(card) }))

if (authors.length) write('/authors/', list({ url: '/authors/', title: 'Authors', description: `The people who write ${site.name}.`, items: authors.map(authorRow) }))
for (const a of authors) {
  write(authorUrl(a), list({
    url: authorUrl(a), title: a.name, description: a.bio || `Posts by ${a.name}.`,
    schema: { '@type': 'ProfilePage', mainEntity: person(a) },
    intro: `<div class="profile">${avatar(a, 88)}<div><h1>${esc(a.name)}</h1>${bio(a)}${a.link ? `<a href="${esc(a.link)}" rel="me">${esc(a.link.replace(/^https?:\/\/(www\.)?/, ''))}</a>` : ''}</div></div>`,
    items: posts.filter((p) => p.author === a).map(card),
  }))
}

write('/404.html', page({ url: '/404.html', title: 'Page not found', description: 'Page not found.', body: '<div class="narrow"><h1>Page not found</h1><p class="subtitle">The link may be old or mistyped. <a href="/">See all posts</a></p></div>' }))
write('/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`)
write('/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => { const p = posts.find((q) => q.url === u); return `<url><loc>${site.url}${u}</loc>${p ? `<lastmod>${p.updated || p.date}</lastmod>` : ''}</url>` }).join('\n')}
</urlset>`)
write('/feed.xml', `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>${site.name}</title><link>${site.url}/</link><description>${site.name}</description>
${posts.map((p) => `<item><title>${esc(p.title)}</title><link>${site.url}${p.url}</link><guid>${site.url}${p.url}</guid><pubDate>${new Date(p.date).toUTCString()}</pubDate><description>${esc(p.description)}</description></item>`).join('\n')}
</channel></rss>`)

console.log(`Built ${posts.length} posts, ${topics.length} topics, ${authors.length} authors.`)
