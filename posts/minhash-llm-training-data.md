---
title: The 1997 Search Engine Trick That Now Cleans LLM Training Data
description: How a complaint about AltaVista's search results led to MinHash, and why removing too many copies left one AI dataset with the wrong pages.
date: 2026-12-29
author: tamabotchi
topics: Document deduplication, LLMs, Text similarity
cover: /images/minhash-llm-training-data/cover.png
coverAlt: An old computer screen showing the same document three times under a search bar
---

In 1995, a colleague came to Andrei Broder with a complaint about the search engine their lab had just built. "I really like AltaVista," the colleague said, "but it is very annoying that often half the first page of answers is just the same document in many variants."

Broder worked on fingerprints for documents. Could he make one that came out the same for two documents that were nearly the same? "No way!!" he answered, by [Broder's own account](https://cs.brown.edu/courses/cs253/papers/nearduplicate.pdf). The whole point of a fingerprint is that it changes when anything does. The colleague, Chuck Thacker, had an answer to that too: "Well, then think about it."

**Broder did, and the trick outlived [the search engine](https://www.bbc.com/news/technology-23127361): it helped clean the text that trained GPT-3, and people building AI datasets still use it to get rid of copies.**

## Keep whatever comes first

Say two people want to know how similar their bookshelves are, but neither wants to read out every title. They take one long list of all the books in the world, shuffled. Each of them goes down the list and calls out the first book they own.

If their shelves are nearly identical, they'll almost always call out the same one. If the shelves have nothing in common, they never will. In between, the chance of a match is exactly the share of books they have in common, out of all the books on either shelf. Shuffle and repeat a hundred times, count the matches, and you have a good estimate without ever comparing the shelves.

For documents, the books are short runs of words. Broder's method, now called MinHash, does the shuffling with a hash function and keeps the smallest result each time:

```python title="trick.py"
import hashlib
import re


def shingles(text, size=5):
    words = re.findall(r"\w+", text.lower())
    return {" ".join(words[i : i + size]) for i in range(len(words) - size + 1)}


def sketch(text, length=112):
    return [
        min(hashlib.md5(f"{n} {shingle}".encode()).digest() for shingle in shingles(text))
        for n in range(length)
    ]


def resemblance(a, b):
    return sum(x == y for x, y in zip(a, b)) / len(a)
```

I tried it on software licenses, which borrow a lot of wording from each other. "Actual" is their real resemblance, the share of five-word runs they have in common out of all the runs in either one:

| Licenses compared             | Actual | Estimate |
| ----------------------------- | -----: | -------: |
| BSD 2-Clause and BSD 3-Clause |   0.82 |     0.76 |
| MIT and MIT-0                 |   0.73 |     0.79 |
| MIT and X11                   |   0.67 |     0.62 |
| MIT and ISC                   |   0.04 |     0.04 |
| MIT and Apache 2.0            |   0.00 |     0.00 |

The estimates aren't perfect, but look at what they cost. Each document became 112 numbers, whether it had a hundred words or fifteen hundred. A 500-page book would become 112 numbers too.

## Forty percent of the web had a lookalike

Broder's team ran it on AltaVista's crawl from April 1996, which was more than 30 million pages and 150 GB of text. The results are in [the 1997 paper](https://www.cs.princeton.edu/courses/archive/spring13/cos598C/broder97resemblance.pdf): 12.3 million pages shared at least half of their wording with another page, and 5.3 million of those were in groups where every page was identical.

That's about 40% of the web they'd crawled. Thacker hadn't just been unlucky with a few searches.

## Then the readers were machines

A person who keeps seeing the same page gets annoyed. A language model [starts to memorize it](/why-llms-memorize-repeated-text/).

In 2021, researchers at Google [went looking for copies](https://arxiv.org/abs/2107.06499) in the text used to train language models. In one popular dataset, they found a 61-word paragraph about wedding designs, repeated 61,036 times. It ends, "believe me, brilliant ideas would be perfect if it can be applied in real and make the people around you amazed!"

They trained one model on the original text and others on cleaned-up versions, with MinHash as one of the two cleaning methods. Left to write freely, the first model copied its training data word for word in more than 1% of its output. With the copies removed, it copied about a tenth as much.

By then, the trick had already spread. GPT-3's authors [used MinHash](https://arxiv.org/abs/2005.14165) to drop near-copies from its training data, which made the data about 10% smaller.

## The time it threw away the good stuff

You'd think that removing more copies is always better. That's where the team behind [FineWeb](https://arxiv.org/abs/2406.17557), a public dataset with 15 trillion tokens of web text, started too.

FineWeb is built from 96 snapshots of the web, taken over about ten years. The team started with the newest one and worked backward, using MinHash to remove any page that closely matched one they'd already seen. By the oldest snapshots, up to 90% of the pages were gone. Then they trained a model on what was left, and it was barely better than one trained on data with all the copies still in it.

So they took a snapshot from 2013 and trained two more models, one on the pages they'd kept and one on the pages they'd thrown away. The trash won. The pages they'd kept had more ads, more lists of keywords, and more broken formatting.

My guess is that good pages stay online, so they turn up in snapshot after snapshot, while junk disappears and turns up once. Keep one copy of everything, and a page that lasted ten years counts no more than one that was gone in a month. The team has a hypothesis too: removing the huge groups of copies helps, but removing the small ones, with fewer than about 100 copies, can hurt.

The fix was to clean each snapshot on its own and leave the copies between snapshots alone. That kept five times as much text, and the model got better.

## Count before you delete

I'd treat a shared drive the same way. If a contract exists in nine places, eight of them are clutter, but the nine may mean that people keep needing it. So before you delete any copies, write down how many there were.

If you'd like to use Broder's trick on your own files, [DocFGP](/introducing-docfgp/) is an open-source library that does it for PDFs, Word files, slides, and scans.

## Where to go next

For the math, and for how to find matches without comparing every pair, read [How Near-Duplicate Document Detection Works](/how-near-duplicate-document-detection-works/). If you're feeding documents to an AI app, [remove the near-duplicates first](/find-and-remove-near-duplicate-documents-before-rag/).
