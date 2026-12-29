---
title: "Introducing DocFGP: Finding the Same Document in Different Files"
description: DocFGP by Zices is a Python library that finds the same document across PDFs, Word files, slides, and scans, where a file hash sees only different files.
date: 2026-12-28
author: tamabotchi
topics: Document deduplication
cover: /images/introducing-docfgp/cover.png
coverAlt: Two different-looking pages joined by the same fingerprint
---

Somewhere in your shared drive there's a contract. There's also the Word file it came from, a PDF that got exported twice, a scan of the signed copy, and a version where one clause changed on a Friday afternoon.

To you, that's one document. To your computer, it's a handful of files with nothing in common.

**DocFGP is an open-source Python library that can tell they're the same.** It fingerprints what a document says and what its pages look like, then lets you compare fingerprints instead of files. It reads PDF, Word, PowerPoint, and images, including scans, and it runs on your own machine.

## Why a file hash isn't enough

The usual way to spot a duplicate is a file hash, such as SHA-256. It's fast and it's exact, and exact is the problem. A hash looks at bytes. Export the same report twice and the bytes change, so the hash changes too, even if no reader could tell the two copies apart.

Sometimes that's all you need, and [a plain hash is the better choice](/docfgp-vs-file-hashes/). It stops working as soon as people start exporting, converting, scanning, and editing.

## One report, six other files

I took an 800-word report, saved it as a PDF, and compared six other files with it. The scan is simulated: page images, slightly tilted and blurred, with no text in the file.

| Compared with the report          | Same file? | Same text? | Coverage |
| --------------------------------- | ---------- | ---------- | -------- |
| Second export in a different font | No         | Yes        | 1.00     |
| Word version                      | No         | Yes        | 1.00     |
| Scan                              | No         | No         | 0.99     |
| Copy with 8 words changed         | No         | No         | 0.95     |
| 200-word excerpt                  | No         | No         | 1.00     |
| Unrelated document                | No         | No         | 0.00     |

"Same file?" is what a file hash sees: six files, no matches.

"Same text?" ignores fonts, layout, and file format and looks only at the words. That's enough to catch the second export and the Word version.

Coverage is the share of a file's text that also appears in the report, and it catches the rest. The scan scores 0.99 because OCR read almost all of it correctly. The edited copy loses a little for its eight new words. The excerpt gets a full 1.00, since every sentence in it came from the report. The unrelated document gets zero.

## Try it on your own files

You'll need Python 3.11 or later.

```sh
pip install "docfgp[office]"
```

Pick two files you suspect are the same and compare them:

```python
from docfgp import Fingerprinter

fingerprinter = Fingerprinter()
report = fingerprinter.fingerprint("report.pdf")
scan = fingerprinter.fingerprint("report-scan.pdf")


def coverage(a, b):
    """Return the share of a's text that also appears in b."""
    b_counts = dict(b.shingle_counts)
    shared = sum(min(count, b_counts.get(value, 0)) for value, count in a.shingle_counts)
    return shared / max(a.shingle_total, 1)


print(report.exact_hashes["canonical_sha256"] == scan.exact_hashes["canonical_sha256"])  # False
print(round(coverage(scan, report), 2))  # 0.99
```

Direction matters here. `coverage(scan, report)` asks how much of the scan is in the report. Swap them and you're asking how much of the report made it into the scan.

## What it leaves to you

DocFGP gives you the evidence, and you make the call. Storing the fingerprints, deciding which score counts as a duplicate, and deleting anything are all up to you.

It can also be fooled. Two invoices from the same template look a lot alike, and a scan too poor to read has no text to compare. Both are [common problems with known fixes](/why-near-duplicate-documents-are-hard-to-detect/), but they're the reason to look before you delete.

## Where to go next

If you have a whole folder to clean up, start with [How to Deduplicate Documents With DocFGP](/deduplicate-documents-with-docfgp/). If it mixes PDFs, Word files, and scans, read [How to Deduplicate Documents Across Formats](/deduplicate-documents-across-formats/). If you're building a RAG app, [remove the near-duplicates first](/find-and-remove-near-duplicate-documents-before-rag/). And if your scans aren't in English, DocFGP [reads more than 100 languages](/docfgp-scanned-documents-100-languages/).

The source code is on [GitHub](https://github.com/docfgp/docfgp).
