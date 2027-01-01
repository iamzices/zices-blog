# Exit Zero

Source for the [Exit Zero blog](https://blog.zices.com). `build.js` renders `posts/` and `authors/` to `dist/`, and `test.js` checks `dist/` for dead links. Run `npm run build` and `npm test` before you commit.

## New posts

- Match the style of `posts/introducing-docfgp.md` and `posts/introducing-neo4j-guard.md`.
- `posts/<slug>.md` is published at `/<slug>/`, so never rename a published post.
- Images are always PNGs, never WebP or JPG. They go in `public/images/<slug>/`, with the cover at `cover.png`. An image on its own line becomes a figure: `![alt](src "caption")`.
- Link to the new post from a related one, and link back.

## Title block

```markdown
---
title: How to Do the Thing
description: One sentence that says what the reader gets.
date: 2026-12-28
updated: 2027-01-15
author: tamabotchi
topics: AI agents, Neo4j
cover: /images/<slug>/cover.png
coverAlt: A short description of the picture
---
```

- **Order:** as above. `title`, `description`, `date`, and `author` are required. `draft: true` leaves a post out of the build.
- **title:** Title Case, 75 characters or fewer. Capitalize words of four letters or more, including "With" and "From". Don't use "I", "you", or "your". Quote it only if it contains a colon.
- **description:** one sentence, 160 characters or fewer, ending with a period. Don't repeat the title. Write "DocFGP by Zices" when the post is about DocFGP, and do the same for KGEval, neo4j-guard, EasySVG, EasyLogo, and Moment.
- **updated:** for changes to what a published post says, not typos.
- **author:** a file name from `authors/`, without `.md`. An author needs a `name`, which is a handle in quotes, such as `"@tamabotchi"`, and can have a `bio`, `picture`, `link`, `order` for its place in the Authors list, and `type: Organization` if it isn't a person.
- **topics:** every one from the list below that the post is really about, up to four, in alphabetical order. A passing mention doesn't count.
- **coverAlt:** a noun phrase with no period.

| Topic                  | What it covers                                        |
| ---------------------- | ----------------------------------------------------- |
| AI agents              | An AI that acts by itself, such as by running queries |
| Chat apps              | How messaging works and what it keeps                 |
| Data quality           | Measuring and fixing wrong, missing, or repeated data |
| Document deduplication | Finding and removing copies of a document             |
| File management        | Naming, comparing, and cleaning up files              |
| File sharing           | Getting a file from one person to another             |
| Knowledge graphs       | Building, checking, and using them                    |
| LLMs                   | What a language model gets wrong, remembers, or costs |
| Logos                  | Making, converting, and using a logo or icon          |
| Neo4j                  | Anything that needs a Neo4j database                  |
| OCR                    | Reading text from scans and photos                    |
| PDF                    | What's inside a PDF and how to work with it           |
| Peer-to-peer           | Computers that connect without a server in the middle |
| Privacy                | What other people can find out, and how to prevent it |
| RAG                    | Finding the right text for an LLM to answer from      |
| Security               | Attacks and how to stop them                          |
| SVG                    | Making, converting, and using SVG files               |
| Text similarity        | Measuring how alike two texts are                     |
| Web development        | Code and files for a website                          |
| WebRTC                 | Direct connections between browsers                   |

Add a topic only if three or more posts fit it, and tag all of them in the same commit.

Covers are 1360 × 765 PNGs: a simple picture with thick `#1d1d1d` outlines, a flat background in `#ffc2ad`, `#b8dfc8`, `#c9d3fb`, or `#ffd766`, and no title text.

## Writing

- Posts are educational and Medium-style: one person explaining something to another. Teach what's new, define a term once, and don't explain the obvious or talk down to the reader.
- Cut any sentence that restates the code, the table, or the sentence before it. The same goes for the README and code comments. The README is for people who find the repository for the first time, and it covers the code, not the posts.
- Open with a concrete situation in one to three short paragraphs, then make the main point in one bold sentence.
- Keep paragraphs to five short sentences or fewer. Use plain words and contractions.
- Call the reader "you". Use "I" for tests, results, and recommendations, and never use "we".
- Use sentence case for headings, and "Step 1: ..." only for things that happen in order.
- Prefer paragraphs to bullets, and don't repeat the same bold labels under every heading.
- No "what you'll learn" list, key takeaways, or FAQ.
- Use the Oxford comma. Don't use em dashes.
- Name the whole thing instead of giving a few examples and "and more".
- Link descriptive words in a sentence, never a bare URL or a list of links.
- Use one term per idea: file hash, text hash, page hash, resemblance, and coverage for DocFGP, and "or later" for versions. Write KGEval in sentences, and `kgeval` only in commands and code.
- End with `## Where to go next`: one short paragraph that links to related posts, and to the source code if there is any.

## Facts

Don't invent numbers, quotes, results, features, or experiences. Run the code on the latest release, or cite a source. Keep a post's numbers and saved outputs as they are unless you ran the test again.

## Code and tables

- Use placeholders such as `<uri>`, `<username>`, `<password>`, and `<model>`, never a real host, `localhost`, or a sample password.
- Format Python with Ruff at 100 characters per line. Use `sh` for shell blocks and `text` for output.
- Name a file above a block with `python title="server.py"`.
- Pad tables so the columns line up, and write every cell in a column in the same form.

## Git

- Commit on the checked-out branch, one finished change per commit.
- Use a single conventional commit line that starts with a present-tense verb, such as `feat: add post about graph schemas`, with no scope, body, or trailers.
- `main` deploys, so push only when asked.
