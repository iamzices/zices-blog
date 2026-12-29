---
title: What Is Document Fingerprinting and How Does It Work?
description: How a document becomes a compact fingerprint that survives new formats, small edits, and scanning, with real output from DocFGP by Zices.
date: 2026-11-13
updated: 2026-12-28
author: tamabotchi
topics: Document deduplication, Text similarity
cover: /images/what-is-document-fingerprinting/cover.png
coverAlt: A document with a large fingerprint on it
---

Your fingerprint identifies you without describing you. It says nothing about your height or your taste in music, but match it with another print and you know it's the same person.

A document fingerprint does the same for a document. **It's a compact record of what a document says, and documents with similar content get similar fingerprints.** Compare two of them, and you can tell whether two files hold the same document, even if one is a Word file and the other is a scan.

It does one thing a human fingerprint can't: it shows how close two documents are. An edited version gets a fingerprint that's very close to the original's.

## Why not just use a hash?

The simplest way to compare files is to hash them. Here are two sentences and their hashes:

```text
Either party may end this agreement with sixty days written notice.   e5d20e15f03ccd7fe50c30968420ec50…
Either party may end this agreement with sixty days written notice    a0a77d64ea91aa2323fb7ea4c564d9c9…
```

The only difference is the period at the end, and the hashes have nothing in common. A hash is perfect for checking whether two files are identical, and no help at all with "almost".

Fingerprinting gets around this with a simple idea: **instead of hashing the whole document, hash many small pieces of it.** When one word changes, only the pieces around it change, and the rest still match. Udi Manber used the idea in 1994 to [find similar files in a large file system](https://dl.acm.org/doi/10.5555/1267074.1267076). Andrei Broder developed it further at AltaVista to filter near-duplicate web pages, and it's still how document fingerprinting works today, [plagiarism checkers](/how-plagiarism-checkers-work/) included.

## How a fingerprint is built

Let's build one. The output below is what [DocFGP](/introducing-docfgp/) produced for a one-page services agreement.

### Step 1: Extract the text

Every format stores text differently. A Word file stores paragraphs, a PDF stores characters at positions on a page, and a scan stores only pixels.

DocFGP converts Word and PowerPoint files to PDF first, so every format goes through the same extraction. Scanned pages are read with OCR (optical character recognition), and so are pages whose text is missing or garbled.

### Step 2: Normalize it

Next, the differences that don't change the content are removed:

| Before                                           | After          |
| ------------------------------------------------ | -------------- |
| `ﬁle` (with a one-character ligature)            | `file`         |
| `docu-` at the end of a line, `ment` on the next | `document`     |
| Line breaks and repeated spaces                  | Single spaces  |
| `CONFIDENTIAL`                                   | `confidential` |
| `notice.`                                        | `notice`       |

After this, a Word file and its PDF usually give exactly the same text.

### Step 3: Take two exact hashes

One hash covers the file's bytes, and the other covers the normalized text:

```json
"exact_hashes": {
  "raw_sha256": "5df3498da0e2f26039c0ff3d1ae2202d04c46a8bf9aabc38cd54be4b4d1950ca",
  "canonical_sha256": "498a171dc17130dae8095a107094398d4529f3bd50f5d727c4a7cad2b5decd72"
}
```

The first finds identical files. The second finds the same text in any format.

### Step 4: Break the text into shingles

A shingle is a short run of consecutive words, and these are the small pieces from earlier. DocFGP uses five at a time, so the agreement starts with "this services agreement is made", then "services agreement is made on", and moves along one word at a time. The whole 103-word agreement has 99 of them.

Change one word, and only the five shingles that contain it change.

### Step 5: Compress the shingles

A long document has tens of thousands of shingles, which is too many to store and compare. MinHash compresses any number of them into a fixed-size sketch, 512 values in DocFGP:

```json
"minhash": ["006edf44d86de2b0", "001f8c4f644b56de", "…"]
```

The share of values two sketches have in common estimates the share of shingles the documents have in common. That score is called resemblance.

DocFGP builds two sketches. One uses word shingles. The other uses 13-character shingles, taken from the text with spaces and punctuation removed, which forgives OCR when it splits or merges words.

### Step 6: Create lookup keys

In a large collection, you can't compare a new fingerprint with every stored one. So the sketches are cut into short keys, such as `word:v2:00:092ecf4249aa7154a7c1c823`, that fit in any database. Documents that share a key are likely to be similar, and only those need a full comparison. [Here's why that works](/how-near-duplicate-document-detection-works/).

### Step 7: Hash what each page looks like

Each page is also turned into an image and reduced to a 64-bit perceptual hash, such as `1b2c0b038396fcfd`. It changes only a little when the image changes a little, so pages that look alike get hashes that differ in only a few bits. That lets scans match even when OCR can't read them.

### Step 8: Write down how good it is

Finally, the fingerprint records where the text came from, how confident the OCR was, and any warnings. If a document has no readable text, the fingerprint says so.

## Does it work?

I fingerprinted five files: the original `contract.docx`, its PDF export, a simulated scan, a new version with a different date and fee, and an unrelated memo. The scan is the PDF rendered at 200 DPI, tilted 0.7°, blurred, sprinkled with noise, and saved as a JPEG.

Here's each one compared with the original:

| File                 | Same text hash | Word resemblance | Character resemblance | Page hash difference |
| -------------------- | -------------- | ---------------- | --------------------- | -------------------- |
| `contract.pdf`       | Yes            | 1.000            | 1.000                 | 0 of 64 bits         |
| `contract-scan.jpg`  | No             | 0.883            | 0.941                 | 4 of 64 bits         |
| `contract-v2.docx`   | No             | 0.816            | 0.889                 | 4 of 64 bits         |
| `meeting-notes.docx` | No             | 0.000            | 0.000                 | 20 of 64 bits        |

The PDF is a perfect match on text, even though it's a completely different file. The memo is far away on every measure.

The scan and the new version are the two I find interesting. OCR made a few mistakes, so the scan isn't an exact match, but it's still very close, especially on characters. And look at the last column. Both files are 4 bits away from the original, because a changed fee barely changes how a page looks. Only the text tells them apart.

No single signal is enough. That's why a good fingerprint combines several.

## Fingerprints, file hashes, and embeddings

All three turn a document into something you can compare, but they answer different questions:

|                               | File hash            | Document fingerprint                               | Embedding                   |
| ----------------------------- | -------------------- | -------------------------------------------------- | --------------------------- |
| Question it answers           | Is it the same file? | Is it the same content, or nearly?                 | Is it about the same thing? |
| Word file vs. its PDF         | Different            | Same                                               | Similar                     |
| Same template, different data | Different            | Similar, depending on how much is shared           | Very similar                |
| Same input, same output       | Yes                  | Yes                                                | Only with the same model    |
| Shows why two documents match | No                   | Partly, through shared shingles and matching pages | No                          |

Use file hashes to find identical files, fingerprints to find duplicates, and embeddings to find related documents.

You may also see "document fingerprinting" in data loss prevention tools such as [Microsoft Purview](https://learn.microsoft.com/en-us/purview/sit-document-fingerprinting). There, you fingerprint a blank form, and the tool spots filled-in copies before they leave the company. It's a similar idea with a different goal.

## Make your own

```sh
pip install "docfgp[office]"
```

```python
from docfgp import Fingerprinter

record = Fingerprinter().fingerprint("contract.pdf").to_dict()

print(record["exact_hashes"]["canonical_sha256"])
print(record["quality"]["status"])  # text_and_visual
```

Or do it from the command line:

```sh
docfgp contract.pdf > contract.fingerprint.json
```

Store the fingerprints and compare new documents against them months later. The same file always gives the same fingerprint, as long as you use the same version of DocFGP, so fingerprint everything again when you upgrade.

You can keep a fingerprint after the original file is gone, too. It stores hashes of the text and not the text itself, and the two sketches take about 20 KB as JSON whether the document has one page or a hundred.

## Where to go next

To put fingerprints to work on a folder, follow [How to Deduplicate Documents With DocFGP](/deduplicate-documents-with-docfgp/). To see what makes this hard on real files, read [Why Near-Duplicate Documents Are Hard to Detect](/why-near-duplicate-documents-are-hard-to-detect/).
