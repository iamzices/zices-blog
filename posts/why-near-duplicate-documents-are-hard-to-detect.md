---
title: Why Near-Duplicate Documents Are Hard to Detect
description: Eight reasons near-duplicate documents slip past simple checks, from re-saved files to look-alike templates, and how DocFGP by Zices handles each one.
date: 2026-11-13
updated: 2026-12-28
author: tamabotchi
topics: Document deduplication, Text similarity
cover: /images/why-near-duplicate-documents-are-hard-to-detect/cover.png
coverAlt: A grid of documents that look alike, with one slightly different under a magnifying glass
---

Open a Word file, change nothing, and save it. As far as your computer is concerned, you just made a different file.

That's the easy case. Add PDFs, scans, small edits, and a template that makes every invoice look the same, and "are these two the same document?" turns into a surprisingly hard question.

**The same content can be stored in very different ways, and different content can look almost identical.** I took a one-page services agreement, put it through all of it, and checked what [DocFGP](/introducing-docfgp/) could still match. Here are the eight things that go wrong:

| Challenge                               | Why it happens                                            | Solution                                     |
| --------------------------------------- | --------------------------------------------------------- | -------------------------------------------- |
| 1. Files change without edits           | Saving rewrites the file's metadata                       | Compare the text, not the file               |
| 2. Every format stores text differently | Word files, PDFs, and scans have nothing in common inside | Extract text the same way from every format  |
| 3. Small formatting differences add up  | Capitalization, line breaks, and punctuation vary         | Normalize the text                           |
| 4. Edits are scattered                  | A few words change throughout the document                | Measure similarity with shingles             |
| 5. OCR makes mistakes                   | Letters are misread, and words split or merge             | Compare characters, not just words           |
| 6. Some scans can't be read             | The scan is blurry, faded, or handwritten                 | Compare how the pages look                   |
| 7. Templates look like duplicates       | Different documents share most of their text and layout   | Rely on the text, and use a higher threshold |
| 8. There are too many pairs             | Pairs grow with the square of the number of documents     | Use lookup keys to find candidates           |

## 1. Files change without edits

A Word file is a ZIP archive of XML files, and saving it rewrites them, along with the last-modified time. PDFs store dates and document IDs that change on every export.

When I opened the agreement and saved it again, the file hash changed. The text hash, which covers only the document's words, stayed the same.

So compare the text, not the file.

## 2. Every format stores text differently

To compare text, you first have to get it out, and each format makes that hard in its own way.

- **Word** splits text into pieces called runs, and a single word can be [split across several of them](https://docxtemplater.com/docs/deep-dive-into-docxtemplater-internals/).
- **PDF** stores [characters at positions on the page](/why-pdf-text-extraction-is-hard/). Spaces often have to be guessed from the gaps, and the [reading order has to be rebuilt](https://www.llamaindex.ai/blog/why-reading-pdfs-is-hard) from the layout.
- **PowerPoint** stores text in separate boxes that can be in any order.
- **Scans** contain no text at all, only pixels.

Use a different tool for each format, and you'll often get slightly different text from the same document.

The way around it is to send every format through one extraction process. DocFGP converts Word and PowerPoint files to PDF first, and reads scans with OCR (optical character recognition).

## 3. Small formatting differences add up

Even good extraction leaves small differences. One copy says `CONFIDENTIAL` and the other says `Confidential`. One has curly quotes. One breaks `document` across two lines with a hyphen, and another stores `ﬁ` as a single character. Each of these changes the text hash.

I tried two pairs of Word files. One pair differed by a comma, and the other by capitals and curly quotes. Both had different file hashes and the same text hash.

That's what normalizing the text does for you. DocFGP rejoins hyphenated words, collapses spacing, lowercases everything, and keeps only the words.

## 4. Edits are scattered

A new version usually changes a few words in different places. Any change at all breaks the text hash, so now you need to measure how much is still the same.

Shingles, which are short runs of consecutive words, give you that number. Two documents are similar when they share most of their shingles, and changing one word affects only the few that contain it. The share they have in common is called resemblance.

| Change to the agreement                 | Word resemblance |
| --------------------------------------- | ---------------- |
| New date and fee                        | 0.816            |
| First three paragraphs moved to the end | 0.898            |

Moving whole paragraphs barely matters, because only the shingles at the edges change.

## 5. OCR makes mistakes

OCR [gets letters wrong in predictable ways](https://pdfbear.com/blog/why-your-scanned-pdf-has-wrong-letters-after-ocr). It reads `rn` as `m`, or `cl` as `d`, which turns "clearly" into "dearly". It splits words ("in voice") and merges them ("thecontract"). Each mistake breaks the word shingles around it, so a scan looks less like its original than it really is.

It helps to compare characters as well as words. DocFGP builds a second sketch from 13-character pieces of the text, with spaces and punctuation removed. A misread letter affects fewer of them, and split or merged words don't affect them at all.

I simulated a scan of the agreement by tilting it 0.7°, blurring it, and adding noise. OCR read it with 90% confidence:

| Measure               | Scan vs. original |
| --------------------- | ----------------- |
| Text hash             | Different         |
| Word resemblance      | 0.883             |
| Character resemblance | 0.941             |

The character score is closer to the truth, which is that it's the same document.

## 6. Some scans can't be read

Sometimes there's no text to work with. The fax is too blurry, the copy has faded, or the form was filled in by hand.

You can still compare how the pages look. A perceptual hash turns a page image into a short code, 64 bits in DocFGP, that changes only a little when the image does.

I made a low-resolution, heavily blurred copy of the agreement that OCR couldn't read. DocFGP reported it as `visual_only`, with the warning "No reliable text was extracted". But its page hash was only 2 of 64 bits away from the original's, and the two shared 2 of their 4 visual lookup keys, so it could still be found.

## 7. Templates look like duplicates

This one runs the other way. These documents look like near-duplicates and aren't.

I made two invoices from the same template, with different customers, items, and totals:

| Measure               | Invoice 1042 vs. invoice 1043 |
| --------------------- | ----------------------------- |
| Word resemblance      | 0.443                         |
| Character resemblance | 0.592                         |
| Page hash difference  | 4 of 64 bits                  |

The page hashes say they look almost the same, because they do. Only the text shows they're different. In a longer document with more boilerplate, even the text gets close.

For templated documents, I'd rely on the text, use a higher threshold, and have a person check anything that involves money or a signature. Sometimes [no threshold works on its own](/when-duplicate-detection-gets-it-wrong/), and you have to compare details such as the invoice number too.

## 8. There are too many pairs

To find every match, you'd have to compare every document with every other one, and that gets out of hand quickly:

| Documents | Pairs             |
| --------- | ----------------- |
| 1,000     | 499,500           |
| 10,000    | About 50 million  |
| 1,000,000 | About 500 billion |

Lookup keys get you out of it. [MinHash and LSH](/how-near-duplicate-document-detection-works/) turn each fingerprint into short keys that similar documents are likely to share, and you only compare documents that share one.

## No single check is enough

Here are all of my tests side by side:

| Test                           | Same text hash | Word resemblance | Character resemblance | Page hash difference |
| ------------------------------ | -------------- | ---------------- | --------------------- | -------------------- |
| Re-saved file                  | Yes            | 1.000            | 1.000                 | 0 bits               |
| PDF export                     | Yes            | 1.000            | 1.000                 | 0 bits               |
| Moved paragraphs               | No             | 0.898            | 0.961                 | 18 bits              |
| New date and fee               | No             | 0.816            | 0.889                 | 4 bits               |
| Readable scan                  | No             | 0.883            | 0.941                 | 4 bits               |
| Unreadable scan                | No             | No text          | No text               | 2 bits               |
| Invoice from the same template | No             | 0.443            | 0.592                 | 4 bits               |

Every column fails somewhere. The text hash only catches exact matches. Both resemblance scores need text. Page hashes miss the moved paragraphs, and can't tell one invoice from another. Together, they cover each other's gaps.

## Try it yourself

```sh
pip install "docfgp[office]"
```

This compares a document with the unreadable scan from challenge 6:

```python
from docfgp import Fingerprinter


def similarity(a, b, field):
    if not a[field] or not b[field]:
        return None
    return sum(x == y for x, y in zip(a[field], b[field])) / len(a[field])


def first_page_distance(a, b):
    if not a["page_hashes"] or not b["page_hashes"]:
        return None
    difference = int(a["page_hashes"][0]["phash"], 16) ^ int(b["page_hashes"][0]["phash"], 16)
    return bin(difference).count("1")


fingerprinter = Fingerprinter()
original = fingerprinter.fingerprint("contract.pdf").to_dict()
scan = fingerprinter.fingerprint("contract-bad-scan.png").to_dict()

print(scan["quality"]["status"])  # visual_only
print(similarity(original, scan, "minhash"))  # None
print(first_page_distance(original, scan))  # 2
```

Check `quality.status` before you decide how to compare two documents. It tells you which signals a fingerprint has: `text_and_visual`, `text_only`, `visual_only`, or `insufficient_evidence`.

None of this needs machine learning, apart from OCR. Hashes, shingles, and MinHash give the same answer every time, and they run on a CPU.

## Where to go next

To deduplicate a folder, follow [How to Deduplicate Documents With DocFGP](/deduplicate-documents-with-docfgp/). To decide which duplicates to remove, read [Exact vs. Near-Duplicate Documents](/exact-vs-near-duplicate-documents/).
