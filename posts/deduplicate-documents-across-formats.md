---
title: How to Deduplicate Documents Across Formats
description: How to find the same document saved as a PDF, a Word file, a slide, or a scan, and keep the best copy, with DocFGP by Zices.
date: 2026-11-12
updated: 2026-12-28
author: tamabotchi
topics: Document deduplication, OCR
cover: /images/deduplicate-documents-across-formats/cover.png
coverAlt: The same document as a PDF, a Word file, and a PowerPoint file
---

A document rarely stays in one file. Someone writes it in Word, exports it to PDF, pastes it into a slide for a meeting, prints it, signs it, and scans it back in. Every step makes a new file with the same words in it.

Most duplicate finders miss all of them. They compare file hashes, and a Word file and its PDF share almost no bytes. A scan is worse, because it has no text at all, only pixels.

**To match documents across formats, turn every file into text the same way, then compare the text instead of the files.** Here's how to do that with [DocFGP](/introducing-docfgp/), an open-source Python library, and what happened when I tested it on a folder of nine files.

## The right score for each file

DocFGP converts Word and PowerPoint files to PDF first, so every format goes through the same text extraction. It reads scans with OCR (optical character recognition). Then it ignores capitalization, punctuation, spacing, and line breaks, so the same words give the same text hash in any format.

That handles exact matches. For everything else, the right score depends on the kind of file:

| Kind of file               | Score           | What it measures                                          |
| -------------------------- | --------------- | --------------------------------------------------------- |
| File with real text        | Resemblance     | How much wording two documents share, from 0 to 1         |
| Scan read with OCR         | Coverage        | How much of the scan's text appears in the other document |
| Scan with no readable text | Page similarity | How alike the page images look                            |

## The test folder

I saved one short services agreement in every format, then added an edited version and an unrelated memo:

| File                   | What it is                                           |
| ---------------------- | ---------------------------------------------------- |
| `contract.docx`        | The original Word file                               |
| `contract.pdf`         | The Word file exported to PDF                        |
| `contract.pptx`        | The same text on a PowerPoint slide                  |
| `contract-scanned.pdf` | A clean scan, saved as a PDF                         |
| `contract-scan.tiff`   | A slightly tilted, noisy scan, saved as a TIFF image |
| `contract-75dpi.png`   | A very low-resolution scan                           |
| `contract-fax.png`     | A blurry copy that OCR can't read                    |
| `contract-v2.docx`     | A new version with a different date and fee          |
| `meeting-notes.docx`   | An unrelated memo                                    |

## Step 1: Fingerprint every file

```sh
pip install "docfgp[office]"
```

The same code works for every format:

```python
from docfgp import Fingerprinter

names = [
    "contract.docx",
    "contract.pdf",
    "contract.pptx",
    "contract-scan.tiff",
    "contract-fax.png",
]

fingerprinter = Fingerprinter()
for name in names:
    fingerprint = fingerprinter.fingerprint(name)
    text_hash = fingerprint.exact_hashes["canonical_sha256"]
    short_hash = text_hash[:12] if text_hash else None
    status = fingerprint.quality.status
    print(f"{name:20} {fingerprint.source_format:5} {status:16} {short_hash}")
```

```text
contract.docx        docx  text_and_visual  498a171dc171
contract.pdf         pdf   text_and_visual  498a171dc171
contract.pptx        pptx  text_and_visual  498a171dc171
contract-scan.tiff   tiff  text_and_visual  49efde63d180
contract-fax.png     png   visual_only      None
```

All three cases show up here. The Word file, the PDF, and the slide share a text hash. The scan has text that doesn't quite match. The fax has no text at all, which DocFGP reports as `visual_only`.

## Step 2: Match the same text

Start with the text hash, because it's instant and certain. Two documents with the same text hash have the same words in the same order.

| File                   | Same text hash as `contract.docx` | Page hash difference |
| ---------------------- | --------------------------------- | -------------------- |
| `contract.pdf`         | Yes                               | 0 of 64 bits         |
| `contract.pptx`        | Yes                               | 18 of 64 bits        |
| `contract-scanned.pdf` | Yes                               | 4 of 64 bits         |

The clean scan matched exactly too. When OCR reads every word correctly, a scan is no different from a digital copy.

Now look at the last column. DocFGP also stores a 64-bit hash of what each page looks like, and the slide's is 18 bits away, because a slide isn't laid out like a page. **Don't match documents across formats by how they look.** The layout changes from format to format, and the text doesn't.

## Step 3: Match scans with coverage

Most scans won't match exactly. OCR misreads a few characters, and one mistake is enough to change the text hash. So for a scan, measure how much of its text appears in the other document. That's coverage.

Why not resemblance? Because people often scan only part of a document. I made a two-page version of the agreement, with an appendix, and scanned only the first page:

| Measure                               | First-page scan vs. two-page agreement |
| ------------------------------------- | -------------------------------------- |
| Resemblance                           | 0.479                                  |
| Coverage of the scan in the agreement | 1.000                                  |

Resemblance compares the whole of both documents, so the missing appendix cuts the score in half. Coverage asks whether the scan's text is in the agreement, and every word of it is.

### Scan quality decides everything

I scanned the agreement at different resolutions, tilted it, and added noise:

| Scan                 | OCR confidence | Same text hash | Coverage |
| -------------------- | -------------- | -------------- | -------- |
| 300 DPI              | 96%            | Yes            | 1.000    |
| 150 DPI              | 97%            | Yes            | 1.000    |
| 100 DPI              | 95%            | Yes            | 1.000    |
| 75 DPI               | 86%            | No             | 0.798    |
| 300 DPI, tilted 2°   | 96%            | Yes            | 1.000    |
| 300 DPI, tilted 5°   | 94%            | No             | 0.404    |
| 300 DPI, heavy noise | No text        | No             | No text  |

Low resolution hurts less than you'd expect. The agreement used normal 11-point text, and OCR read it perfectly down to 100 DPI. At 75 DPI it started guessing: "Ltd" became "led", and "sixty" became "sity". The [Tesseract documentation](https://github.com/tesseract-ocr/tessdoc/blob/main/ImproveQuality.md) still recommends at least 300 DPI, which leaves room for small print and worse originals.

Tilt hurts more. At 2° it made no difference. At 5°, OCR still read individual words with 94% confidence, but it broke the lines into pieces, put them out of order, and dropped some words. High OCR confidence doesn't mean the text is usable.

Heavy noise can hide everything. With 8% of the pixels randomly changed, OCR found no reliable text at all.

### Give scans two thresholds

Readable scans of the agreement had a coverage of 0.95 to 1.0, and the 75 DPI scan scored 0.80. The trouble is that the edited version, `contract-v2.docx`, has a coverage of 0.899 in the original. So a scan of an edited version can score as high as a poor scan of the original, and coverage alone can't tell them apart.

That's why I use two thresholds for scans. At 0.9 or more, it's a duplicate. Between 0.7 and 0.9, a person checks it. Below 0.7, it's a different document.

## Step 4: Flag scans without text

When OCR can't read a scan, all you have left is how the pages look. DocFGP stores a perceptual hash for each page, which changes only a little when the image does, so a blurry copy still looks close to the original.

My unreadable fax had a page similarity of 0.97 with the original, only 2 of 64 bits away. It also had 0.97 with `contract-v2.docx`, because a new date and fee barely change how a page looks. **Page similarity can tell you which document a scan looks like, but not which version.** Always have a person check these.

## Step 5: Choose which copy to keep

Prefer files with real text over scans, because their text is exact. After that, prefer the format you use. PDF suits documents that are finished, and Word suits documents people still edit.

Be careful with signed scans. A signed scan has the same text as the unsigned PDF, but it may be the copy that matters legally.

To apply all this, sort your files by preference before you compare them. The best copy of each document is seen first, so it's the one you keep.

## The complete script

This puts all five steps together. It fingerprints every file in a `documents` folder and prints a decision for each one:

```python
from collections import defaultdict
from pathlib import Path

from docfgp import Fingerprinter, FingerprintError

TEXT_MATCH = 0.9  # Resemblance at which a document with real text is a duplicate
SCAN_MATCH = 0.9  # Coverage at which a scan is a duplicate
SCAN_REVIEW = 0.7  # Coverage at which a scan goes to a person
PAGE_REVIEW = 0.9  # Page similarity at which a scan without text goes to a person
FORMAT_ORDER = ["pdf", "docx", "pptx"]  # Formats to keep, best first


def is_scan(fingerprint):
    return any(page.source == "ocr" for page in fingerprint.quality.pages)


def has_text(fingerprint):
    return fingerprint.quality.status in ("text_and_visual", "text_only")


def keep_order(item):
    path, fingerprint = item
    formats = FORMAT_ORDER + [fingerprint.source_format]
    return (
        not has_text(fingerprint),
        is_scan(fingerprint),
        formats.index(fingerprint.source_format),
        path.name,
    )


def resemblance(kept, new):
    if not kept.minhash or not new.minhash:
        return 0.0
    return sum(x == y for x, y in zip(kept.minhash, new.minhash)) / len(kept.minhash)


def coverage(kept, new):
    if not new.shingle_total:
        return 0.0
    counts = dict(kept.shingle_counts)
    found = sum(min(count, counts.get(shingle, 0)) for shingle, count in new.shingle_counts)
    return found / new.shingle_total


def page_similarity(kept, new):
    if not kept.page_hashes or not new.page_hashes:
        return 0.0
    different_bits = bin(
        int(kept.page_hashes[0].phash, 16) ^ int(new.page_hashes[0].phash, 16)
    ).count("1")
    return 1 - different_bits / 64


def similarity(kept, new):
    if not has_text(new):
        return page_similarity(kept, new)
    if is_scan(new):
        return coverage(kept, new)
    return resemblance(kept, new)


def decide(new, score):
    if not has_text(new):
        return "review" if score >= PAGE_REVIEW else "keep"
    if is_scan(new):
        return "duplicate" if score >= SCAN_MATCH else "review" if score >= SCAN_REVIEW else "keep"
    return "duplicate" if score >= TEXT_MATCH else "keep"


fingerprinter = Fingerprinter()
files = []
for path in Path("documents").iterdir():
    try:
        files.append((path, fingerprinter.fingerprint(path)))
    except FingerprintError as error:
        print(f"{path.name}: skipped ({error})")

kept = {}
kept_by_text = {}
kept_by_key = defaultdict(set)

for path, fingerprint in sorted(files, key=keep_order):
    text_hash = fingerprint.exact_hashes["canonical_sha256"]
    if text_hash in kept_by_text:
        print(f"{path.name}: duplicate of {kept_by_text[text_hash].name} (same text)")
        continue

    keys = [key for group in fingerprint.lookup_keys.values() for key in group]
    candidates = {other for key in keys for other in kept_by_key[key]}
    best = max(
        sorted(candidates), key=lambda other: similarity(kept[other], fingerprint), default=None
    )
    score = similarity(kept[best], fingerprint) if best else 0.0
    decision = decide(fingerprint, score)

    if decision == "duplicate":
        print(f"{path.name}: duplicate of {best.name} ({score:.2f})")
    elif decision == "review":
        print(f"{path.name}: check by hand against {best.name} ({score:.2f})")
    else:
        print(f"{path.name}: keep")
        kept[path] = fingerprint
        if text_hash:
            kept_by_text[text_hash] = path
        for key in keys:
            kept_by_key[key].add(path)
```

`keep_order` puts files with real text first, then scans, then files with no text. `similarity` picks the right score for each kind of file, and `decide` applies the thresholds. Files sent to review are never used as originals for later files, so one uncertain match can't cause more.

On my test folder, it prints:

```text
contract.pdf: keep
contract-v2.docx: keep
contract.docx: duplicate of contract.pdf (same text)
meeting-notes.docx: keep
contract.pptx: duplicate of contract.pdf (same text)
contract-scanned.pdf: duplicate of contract.pdf (same text)
contract-75dpi.png: check by hand against contract.pdf (0.80)
contract-scan.tiff: duplicate of contract.pdf (0.95)
contract-fax.png: check by hand against contract-v2.docx (0.97)
```

The Word file, the slide, and the clean scan matched by text hash. The tilted TIFF matched by coverage, and the 75 DPI scan went to a person. The edited version was kept as its own document.

The fax went to a person too, matched to the wrong version of the contract. That's exactly why a match based only on page images needs a second look.

To keep Word files instead of PDFs, put `"docx"` first in `FORMAT_ORDER`.

## Get better scans in the first place

[Scan at 300 DPI](/best-dpi-for-ocr/), and straighten the pages before you fingerprint them. Most scanning software has a deskew option. Check `quality.status` for every scan, because `visual_only` means no text was found.

If your scans aren't written in the Latin alphabet, [install the language pack and set the OCR language](/docfgp-scanned-documents-100-languages/) first.

## Where to go next

For a shorter version that uses resemblance alone, read [How to Deduplicate Documents With DocFGP](/deduplicate-documents-with-docfgp/). To decide which kinds of copies you should remove at all, read [Exact vs. Near-Duplicate Documents](/exact-vs-near-duplicate-documents/).
