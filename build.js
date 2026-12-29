// Turns posts/*.md and authors/*.md into a static site in dist/.
import fs from 'node:fs'
import path from 'node:path'
import { marked } from 'marked'

const site = {
  name: 'Exit Zero',
  description: 'Exit Zero is a blog about software, AI, and technology by @iamzices. An exit code of zero means the program ran successfully. How many tries it took is another story.',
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

const authors = read('authors').sort((a, b) => (a.order ?? 99) - (b.order ?? 99))
const posts = read('posts').filter((p) => p.draft !== 'true').map((p) => {
  for (const key of ['title', 'description', 'date', 'author']) if (!p[key]) throw new Error(`posts/${p.slug}.md: missing "${key}"`)
  const author = authors.find((a) => a.slug === p.author)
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
const topics = [...new Set(posts.flatMap((p) => p.topics))].sort((a, b) => a.localeCompare(b))

// ---------- Templates ----------

const topicUrl = (t) => `/topics/${slugify(t)}/`
const authorUrl = (a) => `/authors/${a.slug}/`
const avatar = (a, size) => a.picture
  ? `<img class="avatar" src="${a.picture}" alt="" width="${size}" height="${size}">`
  : `<span class="avatar" style="width:${size}px;height:${size}px;font-size:${size / 2}px">${esc(a.name.replace('@', '')[0])}</span>`
const githubLogo = '<svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M6.766 11.328c-2.063-.25-3.516-1.734-3.516-3.656 0-.781.281-1.625.75-2.188-.203-.515-.172-1.609.063-2.062.625-.078 1.468.25 1.968.703.594-.187 1.219-.281 1.985-.281.765 0 1.39.094 1.953.265.484-.437 1.344-.765 1.969-.687.218.422.25 1.515.046 2.047.5.593.766 1.39.766 2.203 0 1.922-1.453 3.375-3.547 3.64.531.344.89 1.094.89 1.954v1.625c0 .468.391.734.86.547C13.781 14.359 16 11.53 16 8.03 16 3.61 12.406 0 7.984 0 3.563 0 0 3.61 0 8.031a7.88 7.88 0 0 0 5.172 7.422c.422.156.828-.125.828-.547v-1.25c-.219.094-.5.156-.75.156-1.031 0-1.64-.562-2.078-1.609-.172-.422-.36-.672-.719-.719-.187-.015-.25-.093-.25-.187 0-.188.313-.328.625-.328.453 0 .844.281 1.25.86.313.452.64.655 1.031.655s.641-.14 1-.5c.266-.265.47-.5.657-.656"/></svg>'
const profileLink = (a) => {
  if (!a.link) return ''
  const address = a.link.replace(/^https?:\/\/(www\.)?/, '')
  return `<a href="${esc(a.link)}" rel="me">${address.startsWith('github.com/') ? `${githubLogo} GitHub` : esc(address)}</a>`
}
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

function page({ url, title, description, image = '/share.png', type = 'website', schema, body }) {
  const full = url === '/' ? site.name : `${title} | ${site.name}`
  const logo = url === '/' ? 'h1' : 'span'
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:description" content="${esc(description)}">
<link rel="canonical" href="${site.url}${url}">
<meta property="og:site_name" content="${site.name}">
<meta property="og:type" content="${type}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:url" content="${site.url}${url}">
<meta property="og:image" content="${site.url}${image}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/icon.png">
<link rel="apple-touch-icon" href="/icon.png">
<link rel="preload" href="/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/serif.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css">
${schema ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...schema }).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body>
<header class="top">
  <a href="/"><${logo} class="logo">${site.name}</${logo}></a>
</header>
<main>${body}</main>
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

const list = ({ url, title, description, schema, intro = `<h1>${esc(title)}</h1>`, items }) => page({
  url, title, description, schema,
  body: `<div class="narrow">${intro}${items.map(card).join('')}</div>`,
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
fs.cpSync('public', 'dist', { recursive: true })

write('/', page({
  url: '/', title: site.name, description: site.description,
  schema: { '@type': 'WebSite', name: site.name, description: site.description, url: `${site.url}/` },
  body: `
<div class="home">
  <div>${posts.map(card).join('')}</div>
  <aside><h2>Topics</h2>${pills(topics)}<h2>Authors</h2>${authors.map(authorRow).join('')}</aside>
</div>`,
}))

for (const p of posts) write(p.url, postPage(p))

for (const t of topics) write(topicUrl(t), list({ url: topicUrl(t), title: t, description: `All ${site.name} posts about ${t}.`, items: posts.filter((p) => p.topics.includes(t)) }))

for (const a of authors) {
  write(authorUrl(a), list({
    url: authorUrl(a), title: a.name, description: a.bio || `Posts by ${a.name}.`,
    schema: { '@type': 'ProfilePage', mainEntity: person(a) },
    intro: `<div class="profile">${avatar(a, 88)}<div><h1>${esc(a.name)}</h1>${bio(a)}${profileLink(a)}</div></div>`,
    items: posts.filter((p) => p.author === a),
  }))
}

write('/404.html', page({ url: '/404.html', title: 'Page not found', description: 'Page not found.', body: '<div class="narrow"><h1>Page not found</h1><p class="subtitle">The link may be old or mistyped. <a href="/">See all posts</a></p></div>' }))
write('/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`)
write('/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => { const p = posts.find((q) => q.url === u); return `<url><loc>${site.url}${u}</loc>${p ? `<lastmod>${p.updated || p.date}</lastmod>` : ''}</url>` }).join('\n')}
</urlset>`)

console.log(`Built ${posts.length} posts, ${topics.length} topics, ${authors.length} authors.`)
