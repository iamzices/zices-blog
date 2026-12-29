---
title: Why Getting Text Out of a PDF Is So Hard
description: Why programs have to guess what a PDF says, how the guesses go wrong, and a short script that finds the pages you should check.
date: 2026-12-29
author: tamabotchi
topics: Document deduplication
cover: /images/why-pdf-text-extraction-is-hard/cover.png
coverAlt: A page with one line blacked out, next to scattered letter tiles
---

In January 2019, Paul Manafort's lawyers filed a document with several passages blacked out. People copied the black boxes, pasted them somewhere else, and [there was the text](https://www.thebulwark.com/p/manaforts-lawyers-make-epic-clerical-error).

It's an easy mistake to make. The black boxes changed how the page looked, and the words were still in the file.

**A PDF is a set of instructions for drawing a page, so a program that pulls text out of one usually has to work backward from the drawing and guess what it says.**

## What's in the file

When John Warnock, a founder of Adobe, [proposed the idea in 1991](https://knowledge.wharton.upenn.edu/wp-content/uploads/2022/03/warnock_camelot1991.pdf), the goal was for any document to be viewed and printed on any machine. Searching the text comes up near the end, as something to imagine for later.

You can still see those priorities inside the files. This is how one PDF stores its title, "On the resemblance and containment of documents":

```text
[(On)-301(the)-302(resem)24(blance)-296(and)-301(con)23(t)-1(ainmen)23(t)
-290(o)0(f)-305(d)0(o)-24(c)-1(umen)23(ts)]TJ
```

The pieces in parentheses are letters to draw, and the numbers nudge the position of the next piece. There isn't a single space in there. A program sees a gap of 301 and decides it must be one, sees a nudge of 24 and decides it isn't, and hopes that whoever made the file spaced things normally.

## Four programs read the same files

I took 15 PDFs that I'd been reading for other posts, mostly research papers, and ran the first eight pages of each through four popular Python libraries: pypdf, pdfminer.six, PyMuPDF, and pypdfium2. Then I compared the results in pairs, by the share of five-word runs that both had.

Not one file came out the same from all four. The best was a US Supreme Court ruling, where every pair agreed on at least 97%. The worst was the paper with the title above, where one pair agreed on just 58%. That's Andrei Broder's 1997 paper on [how to measure whether two documents are the same](/minhash-llm-training-data/).

Here's some of what went wrong, in papers that are easy to read on screen:

| On the page             | In the text             | What happened                                      |
| ----------------------- | ----------------------- | -------------------------------------------------- |
| define                  | de(cid:12)ne            | "fi" is drawn as one shape, with no letters listed |
| that                    | t h a t                 | Wide letter spacing was taken for spaces           |
| relevant                | rele- vant              | The word was split at the end of a line            |
| The need for supporting | Tlae need/or 1upporting | The page is a scan, and it was misread years ago   |

The first two came from pdfminer.six alone, and the other three libraries got those words right. The last one fooled all four, and it's the sneakiest. When a page is scanned, software can hide its best reading of the words behind the picture, so that you can search it. If that reading was bad, nothing on the page tells you, because you're looking at the picture.

My favorite is a mistake that no spell checker would find. The [FineWeb paper](https://arxiv.org/abs/2406.17557) says that removing small groups of copies, fewer than "the number of crawls", can hurt a language model. The sentence runs over a page break, with a page number in the middle, so the text says "the number 5 of crawls".

## Find the bad pages first

You can't read every page to check, but you can let two programs check each other. If two libraries that work differently give you the same words, the page is probably fine. If they don't, look at it. This script needs both of them:

```sh
pip install pypdf pdfminer.six
```

```python title="check.py"
import re
import sys
import unicodedata

from pdfminer.high_level import extract_text
from pypdf import PdfReader


def runs(text, size=5):
    text = unicodedata.normalize("NFKC", text)
    text = re.sub(r"-\s*\n\s*", "", text)
    words = re.findall(r"\w+", text.lower())
    return {tuple(words[i : i + size]) for i in range(len(words) - size + 1)}


path = sys.argv[1]
for number, page in enumerate(PdfReader(path).pages):
    first = runs(page.extract_text())
    second = runs(extract_text(path, page_numbers=[number]))
    if not first and not second:
        print(f"page {number + 1}: no text")
    else:
        score = len(first & second) / len(first | second)
        print(f"page {number + 1}: {score:.2f}")
```

The two lines at the top of `runs` fix the easy problems, joined letters and words split across lines, so the score shows what's left. Run it with `python check.py <file>`. On Broder's paper, it gave me this:

```text
page 1: 0.75
page 2: 0.78
page 3: 0.58
page 4: 0.58
page 5: 0.42
page 6: 0.35
page 7: 0.60
page 8: 0.60
page 9: 0.81
```

On Warnock's proposal for what became the PDF, every page scored 1.00.

A low score can also come from word order. One page of the FineWeb paper scored 0.09 even though both programs found the same 202 words, because they read a table in different orders.

Two programs can also share a mistake. On that misread scan, both found the same words on all 12 pages, bad ones included, so skim a page or two yourself.

## What to do with the bad pages

If you can get the original, use it. A Word file or a web page stores the text itself, in order, and you skip the guessing.

If you can't, turn the bad pages into images and read them with OCR (optical character recognition). It feels like a step backward, but OCR looks at the page the way you do, so broken letters and odd spacing inside the file don't matter. It makes its own mistakes, so I'd only use it on the pages that need it.

[DocFGP](/introducing-docfgp/), which finds duplicate files, runs into the same problems. It reads a page with OCR when the text is missing or has broken characters, and ignores capitals, punctuation, and line breaks when it compares.

And if you ever need to hide something in a PDF, don't cover it. [Delete the text everywhere it's stored](/how-to-redact-a-pdf/), then search the file before you send it.

## Where to go next

Bad text is one reason that copies of the same document don't look like copies. [Why Near-Duplicate Documents Are Hard to Detect](/why-near-duplicate-documents-are-hard-to-detect/) covers the rest, and [how to compare two versions of a contract](/compare-two-contract-versions/) shows what to do once you have clean text.
