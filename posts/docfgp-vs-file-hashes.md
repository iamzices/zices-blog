---
title: When to Use DocFGP Instead of File Hashes
description: A file hash can tell you whether two files are identical, and DocFGP by Zices can tell you whether they're the same document.
date: 2026-11-12
updated: 2026-12-29
author: tamabotchi
topics: Document deduplication
cover: /images/docfgp-vs-file-hashes/cover.png
coverAlt: A hash sign next to a fingerprint
---

A file hash is a great tool that answers a very narrow question: are these two files identical, byte for byte?

If that's your question, use a hash. It's instant, it's certain, and you can stop reading here. **If the same document can reach you as a different file, use [DocFGP](/introducing-docfgp/).**

## What a file hash misses

Plenty of things change a file's bytes and leave the document alone. Saving it again does. So does changing the author in its properties, converting it from Word to PDF, or scanning it. To a file hash, each of those is a brand new document.

DocFGP fingerprints what a document says and what its pages look like, so it still sees the match:

| Compared with the original                    | SHA-256   | DocFGP                       |
| --------------------------------------------- | --------- | ---------------------------- |
| Renamed copy                                  | Same      | Same `raw_sha256`            |
| Second export in a different font             | Different | Same `canonical_sha256`      |
| Word version of the PDF                       | Different | Same `canonical_sha256`      |
| Copy with a different author, title, or dates | Different | Same `canonical_sha256`      |
| Scanned page                                  | Different | Coverage 1.0                 |
| Copy with 8 of 800 words changed              | Different | Resemblance 0.904            |
| 200-word excerpt                              | Different | Coverage 1.0                 |
| Unrelated document                            | Different | Resemblance 0 and coverage 0 |

## Check the words, not the bytes

Install DocFGP to try it yourself:

```sh
pip install "docfgp[office]"
```

You don't have to choose between the two hashes. Every DocFGP fingerprint includes the file hash as `raw_sha256`, next to a text hash called `canonical_sha256`, which is a hash of the document's words:

```python
from docfgp import Fingerprinter

fingerprinter = Fingerprinter()
original = fingerprinter.fingerprint("contract.pdf").exact_hashes
exported = fingerprinter.fingerprint("contract-exported.pdf").exact_hashes

print(original["raw_sha256"] == exported["raw_sha256"])  # False
print(original["canonical_sha256"] == exported["canonical_sha256"])  # True
```

`contract-exported.pdf` is the same contract, exported again in a different font.

## When the words change too

An edited copy or a scan won't match on either hash. If it's a contract and you need to see every edit, [compare the two versions word by word](/compare-two-contract-versions/). To find copies, measure how close the documents are:

```python
def resemblance(a, b):
    return sum(x == y for x, y in zip(a.minhash, b.minhash)) / 512


def coverage(a, b):
    b_counts = dict(b.shingle_counts)
    shared = sum(min(count, b_counts.get(value, 0)) for value, count in a.shingle_counts)
    return shared / max(a.shingle_total, 1)
```

**Resemblance** is the share of wording two documents have in common, from 0 to 1. Use it to find edited copies.

**Coverage** is the share of document `a`'s text that also appears in document `b`. Use it to find scans, and excerpts of a longer document.

## So which one do you need?

If your files only ever arrive as exact copies, as they do in a backup, I'd use a file hash and nothing else. Once people export, convert, scan, or edit them, you need something that reads the document.

## Where to go next

To run this on a whole folder, follow [How to Deduplicate Documents With DocFGP](/deduplicate-documents-with-docfgp/). For more on the types of copies you'll run into, read [Exact vs. Near-Duplicate Documents](/exact-vs-near-duplicate-documents/).
