---
title: "Exact vs. Near-Duplicate Documents: What's the Difference?"
description: The four kinds of duplicate documents, how to detect each one, and which ones to remove, with examples from DocFGP by Zices.
date: 2026-11-13
updated: 2026-12-28
author: tamabotchi
topics: Document deduplication, Text similarity
cover: /images/exact-vs-near-duplicate-documents/cover.png
coverAlt: Two documents joined by an almost-equal sign, with one line that differs
---

Can you spot the difference?

> I left for California in 1979 and tracked Cleveland's changes on trips back to visit my sisters.
>
> I left for California in 1979, and tracked Cleveland's changes on trips back to visit my sisters.

It's one comma. Google researchers [listed this pair as near-duplicates](https://arxiv.org/abs/2107.06499) when they cleaned up popular AI training datasets. You read the same sentence twice. A computer checking for an exact match sees two different texts.

**An exact duplicate is an identical copy of a file. A near-duplicate has the same or almost the same content in a different file.** The first kind takes a simple hash to find. The second takes a similarity score and a decision about how close is close enough.

## Side by side

|                   | Exact duplicate                   | Near-duplicate                                       |
| ----------------- | --------------------------------- | ---------------------------------------------------- |
| Definition        | An identical copy of a file       | Same or almost the same content, in a different file |
| Example           | An attachment downloaded twice    | A Word file and its PDF, an edited version, a scan   |
| How it's detected | File hash, such as SHA-256 or MD5 | Normalized text hash or similarity score             |
| Result            | Yes or no                         | A score, compared with a threshold                   |
| Effort            | Instant                           | More work, especially at scale                       |

That's the short version. In practice, duplicates come in four kinds, from the strictest match to the loosest.

## 1. Identical files

These are files with exactly the same bytes, like an attachment you saved twice.

To find them, compare file hashes. You can [do that on a Mac for free](/find-duplicate-files-on-a-mac/).

They're rarer than you'd think. Opening and saving a file usually rewrites its metadata, so the bytes change even if you never touched the content.

## 2. Same text, different file

These have the same words in a different file, like a Word file and its PDF.

To find them, normalize the text, then hash it. Normalizing strips out the differences that don't change the content: capitalization, punctuation, and line breaks. I tested two pairs of Word files with [DocFGP](/introducing-docfgp/):

| Pair                                                                                    | Same file hash | Same text hash |
| --------------------------------------------------------------------------------------- | -------------- | -------------- |
| The two sentences above, with and without the comma                                     | No             | Yes            |
| `The “Confidential Information” section…` vs. `THE "CONFIDENTIAL INFORMATION" SECTION…` | No             | Yes            |

After normalization, Google's near-duplicate is an exact match. A lot of documents that look like near-duplicates are really this kind, and a text hash finds them instantly.

## 3. Near-duplicates

These share most of their content but not all of it, like a contract and the version with a new date.

To find them, measure how similar they are. The usual way is to break each document into short overlapping word sequences, called shingles, and count how many they share.

This is the kind that simple deduplication misses. Two datasets in the Google study, C4 and RealNews, had already been cleaned with exact matching. The researchers still found near-duplicates in 3% of C4 and 13.6% of RealNews.

## 4. Contained documents

Here, one document sits inside another, like a contract in a larger bundle.

An overall similarity score misses these, because the longer document has so much extra text. You need a score that only looks at the smaller one.

## Two ways to measure "almost the same"

In 1997, Andrei Broder, who built near-duplicate detection for the AltaVista search engine, defined two ways to compare documents. DocFGP calls them resemblance and coverage, and they answer different questions.

**Resemblance** asks: are these two documents the same? It's the share of content they have in common, out of all the content in either one. Extra text on either side lowers the score.

**Coverage** asks: is this document contained in that one? It's the share of one document that appears in the other, and only the smaller document's text counts.

Here's how five files compared with an 800-word PDF in DocFGP's tests:

| Compared file             | Resemblance | Coverage |
| ------------------------- | ----------- | -------- |
| Exact copy                | 1.000       | 1.000    |
| Copy with new line wraps  | 1.000       | 1.000    |
| Copy with 8 words changed | 0.904       | 0.952    |
| 200-word excerpt          | 0.252       | 1.000    |
| Unrelated document        | 0.000       | 0.000    |

The excerpt is the row I'd study. Its resemblance is only 0.252, because three-quarters of the original isn't in it. Its coverage is a perfect 1.000, because every word of it is in the original. Check only resemblance, and you'd call it unrelated.

## How close is close enough?

There's no universal answer. For reference, Hugging Face used 75% resemblance when it built the [FineWeb](https://arxiv.org/abs/2406.17557) training dataset.

To find yours, fingerprint a sample of your documents and look at the pairs just above and below the threshold you have in mind.

## Which ones should you remove?

It depends on what you're doing:

| Use case                     | Treat as duplicates                                   | What to do with them                                     |
| ---------------------------- | ----------------------------------------------------- | -------------------------------------------------------- |
| Backups and storage          | Identical files                                       | Store one copy                                           |
| Search and RAG               | Same text, and near-duplicates above a high threshold | Index one copy, usually the newest                       |
| AI training data             | Near-duplicates, with a low threshold                 | Keep one copy per group                                  |
| Legal review, before reading | Identical files                                       | Remove them, but record every person who had a copy      |
| Legal review, while reading  | Near-duplicates                                       | Group them, and keep them all                            |
| Records management           | Identical files and same text                         | Keep one record, and have a person check near-duplicates |

## The near-duplicates you should keep

A high score means "almost the same", and sometimes the "almost" is the whole point.

- **The amount changed.** A contract renewed at a higher fee can be 95% similar to the original. The other 5% is the price.
- **One copy is signed.** A signed scan has the same text as the unsigned PDF, but legally it's a different document.
- **Someone wrote on it.** Handwritten notes on a printout often don't show up in OCR text at all.
- **It's a template.** Two invoices from the same supplier share most of their text and describe different purchases.

When money or a signature is involved, I'd group near-duplicates and let a person decide.

## Check all four with DocFGP

One fingerprint per document is enough to check for all four kinds:

```sh
pip install "docfgp[office]"
```

```python
from collections import Counter

from docfgp import Fingerprinter


def same_file(a, b):
    return a["exact_hashes"]["raw_sha256"] == b["exact_hashes"]["raw_sha256"]


def same_text(a, b):
    text = a["exact_hashes"]["canonical_sha256"]
    return text is not None and text == b["exact_hashes"]["canonical_sha256"]


def resemblance(a, b):
    if not a["minhash"] or not b["minhash"]:
        return 0.0
    return sum(x == y for x, y in zip(a["minhash"], b["minhash"])) / len(a["minhash"])


def coverage(original, compared):
    shared = Counter(dict(original["shingle_counts"])) & Counter(dict(compared["shingle_counts"]))
    return sum(shared.values()) / compared["shingle_total"] if compared["shingle_total"] else 0.0


fingerprinter = Fingerprinter()
original = fingerprinter.fingerprint("policy.docx").to_dict()
excerpt = fingerprinter.fingerprint("policy-excerpt.docx").to_dict()

print(same_file(original, excerpt))  # False
print(same_text(original, excerpt))  # False
print(resemblance(original, excerpt))  # 0.23828125
print(coverage(original, excerpt))  # 1.0
```

Each function covers one kind, in the same order as above. `resemblance` is an estimate from the fingerprint's MinHash sketch, so it can be off by a point or two. `coverage` is counted exactly.

## Where to go next

To see how the scores are calculated, read [How Near-Duplicate Document Detection Works](/how-near-duplicate-document-detection-works/). To run this on a folder, follow [How to Deduplicate Documents With DocFGP](/deduplicate-documents-with-docfgp/).
