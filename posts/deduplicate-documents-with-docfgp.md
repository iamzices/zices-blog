---
title: How to Deduplicate Documents With DocFGP
description: A short, hands-on tutorial that finds the duplicates in a folder of PDFs, Word files, slides, and scans with DocFGP by Zices.
date: 2026-11-12
updated: 2026-12-28
author: tamabotchi
topics: Document deduplication, File management
cover: /images/deduplicate-documents-with-docfgp/cover.png
coverAlt: One document with a check mark in front of two dashed outlines
---

You have a folder with `contract.pdf`, `contract (1).pdf`, and `contract-v2.pdf` in it, and you'd like to know which ones you actually need.

**Fingerprint every document, compare the fingerprints, and keep one document from each group that matches.** This tutorial does it with [DocFGP](/introducing-docfgp/) in about 35 lines of Python.

```sh
pip install "docfgp[office]"
```

## Step 1: Fingerprint two documents

A fingerprint sums up what a document says and what its pages look like. You make one the same way for PDF, Word, PowerPoint, and image files, including scans:

```python
from docfgp import Fingerprinter

fingerprinter = Fingerprinter()
original = fingerprinter.fingerprint("documents/contract.pdf")
edited = fingerprinter.fingerprint("documents/contract-v2.pdf")
```

## Step 2: Compare them

Every fingerprint has a `minhash`, a list of 512 values that represents the document's wording. Count how many of those values match, and you have the share of wording the two documents have in common. That's called resemblance:

```python
def resemblance(a, b):
    return sum(x == y for x, y in zip(a.minhash, b.minhash)) / 512


print(round(resemblance(original, edited), 3))  # 0.904
```

`contract-v2.pdf` has 8 of its 800 words changed, so it scores `0.904`. In this tutorial, `0.9` or more counts as a duplicate.

## Step 3: Do it for a whole folder

You could compare every document with every other one, but that gets slow as the folder grows. Lookup keys are the shortcut. Each fingerprint has a set of them, and documents that resemble each other almost always share at least one. So you only compare documents that share a key.

This script goes through a folder and prints the documents to keep:

```python
from collections import defaultdict
from pathlib import Path

from docfgp import Fingerprinter, FingerprintError

fingerprinter = Fingerprinter()
keep = {}  # Fingerprints of the documents to keep, by file name
keep_by_key = defaultdict(set)  # Names of the documents to keep, by lookup key


def resemblance(a, b):
    return sum(x == y for x, y in zip(a.minhash, b.minhash)) / 512


# Oldest first, so the original is kept instead of a later copy
for path in sorted(Path("documents").iterdir(), key=lambda p: p.stat().st_mtime):
    try:
        fingerprint = fingerprinter.fingerprint(path)
    except FingerprintError:
        continue  # Not a supported document, such as a .txt file or a folder

    # Find the documents to keep that share a lookup key with this one
    keys = [key for group in fingerprint.lookup_keys.values() for key in group]
    candidates = {name for key in keys for name in keep_by_key[key]}

    # Skip this document if it duplicates one of them
    if any(resemblance(fingerprint, keep[name]) >= 0.9 for name in candidates):
        continue

    keep[path.name] = fingerprint
    for key in keys:
        keep_by_key[key].add(path.name)

print("\n".join(keep))
```

## Step 4: See what's left

Here's the folder I ran it on:

| File                    | What it is                                         |
| ----------------------- | -------------------------------------------------- |
| `contract.pdf`          | A contract                                         |
| `contract (1).pdf`      | A copy of the contract                             |
| `contract-exported.pdf` | The contract, exported again with a different font |
| `contract.docx`         | The contract as a Word file                        |
| `contract-v2.pdf`       | The contract with 8 words changed                  |
| `contract-excerpt.pdf`  | 200 words from the contract                        |
| `invoice.png`           | An invoice                                         |
| `invoice-photo.jpg`     | A photo of the invoice                             |
| `invoice-scan.pdf`      | A scan of the invoice                              |
| `meeting-notes.pdf`     | Meeting notes                                      |
| `kickoff.pptx`          | Slides that quote the contract                     |

And here's what the script prints:

```text
contract.pdf
contract-excerpt.pdf
invoice.png
meeting-notes.pdf
kickoff.pptx
```

Every copy of the contract and the invoice is gone, even the Word file, the edited version, the photo, and the scan. The excerpt and the slides stay, because each contains only part of the contract. The excerpt's resemblance to the full contract is just `0.248`.

## Tune it for your files

I used `0.9` here, just low enough to catch the version with 8 changed words. If your edits are heavier, go lower.

There's one case this script can't decide. Resemblance compares text, so a scan that OCR couldn't read has nothing to compare, and the script always keeps it. You can spot those scans by their `fingerprint.quality.status`, which is `visual_only`.

## Where to go next

To handle unreadable scans, and to choose which format to keep, read [How to Deduplicate Documents Across Formats](/deduplicate-documents-across-formats/). To see why lookup keys work, read [How Near-Duplicate Document Detection Works](/how-near-duplicate-document-detection-works/).
