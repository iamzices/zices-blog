---
title: "Document Deduplication: Why It Matters and How to Do It"
description: What duplicate documents cost you, and how to remove them safely, from writing a policy to keeping things clean, with DocFGP by Zices.
date: 2026-11-13
updated: 2026-12-28
author: tamabotchi
topics: Data quality, Document deduplication, File management
cover: /images/document-deduplication-why-it-matters/cover.png
coverAlt: A filing cabinet drawer overflowing with papers
---

Nobody decides to keep four copies of the same contract. It just happens, one email attachment at a time, until people are working from the wrong version and you're paying to store all of them.

**Deduplication fixes that by finding documents with the same or nearly the same content and keeping one copy of each.** Done well, it saves money and makes everything easier to find. Done carelessly, it deletes documents that only looked like duplicates.

This is a practical plan for doing it well. If the topic is new to you, start with [What Is Document Deduplication?](/what-is-document-deduplication/)

## What duplicates cost you

**Money.** In Veritas's [Global Databerg Report](https://www.techmonitor.ai/technology/data/85-of-data-is-useless-to-business-and-is-creating-a-33-trillion-drain-on-resources-4840818), a survey of more than 2,500 IT professionals in 22 countries, respondents estimated that a third of their stored data was redundant, obsolete, or trivial. Storage is only part of the bill. Every copy is also backed up, indexed, scanned for security, and increasingly sent through OCR, embedding models, or LLMs.

**Good answers.** When the top results are copies of one document, people and AI models miss the other sources that answer the question. That's a big enough problem in RAG that it has [its own post](/find-and-remove-near-duplicate-documents-before-rag/).

**Privacy.** The GDPR's [right to erasure](https://gdprinfo.eu/gdpr-article-17-explained-understanding-the-right-to-erasure-right-to-be-forgotten) applies to every copy of personal data, not just the main one. If a customer's contract exists as a Word file, two PDFs, and a scan, deleting one doesn't fulfill the request. You can only delete copies you can find.

**Time.** In a lawsuit, a lawyer may need to review every document collected. Removing identical copies and grouping similar ones means each document is read once.

**Clarity.** When a draft, the final copy, and three edits sit side by side, someone will act on the wrong one.

## Step 1: Decide what you're trying to fix

Your goal shapes every later decision, so pick it first.

- **To save storage,** focus on identical files and large file types.
- **To clean up search or RAG,** focus on the documents that get indexed.
- **To answer privacy requests,** focus on finding every copy, not on deleting.
- **To prepare for legal review,** follow the rules of your review process, and don't delete anything.

Then list the places you'll look. Duplicates often live in different systems, so the more you include, the more you'll find.

## Step 2: Write a short policy

A policy turns "what counts as a duplicate?" into rules everyone can follow. It has to answer four questions.

**What counts as a duplicate?** Set a rule for each kind:

| Kind of duplicate         | Example                          | Suggested rule                                   |
| ------------------------- | -------------------------------- | ------------------------------------------------ |
| Identical file            | An attachment saved twice        | Always a duplicate                               |
| Same text, different file | A Word file and its PDF          | A duplicate, unless the format matters           |
| Very close near-duplicate | A second scan of the same page   | A duplicate above a high threshold, such as 0.95 |
| Looser near-duplicate     | A new version with changed terms | A possible duplicate, for a person to review     |

**Which copy do you keep?** Common choices are the newest version, the copy in the official system, or the copy with real text instead of a scan.

**What happens to the others?** You can delete them, archive them, hide them from search, or link them to the copy you keep.

**What's never removed?** List the exceptions: documents on legal hold, records under a retention schedule, signed originals, and documents generated from templates.

## Step 3: Fingerprint everything

A [document fingerprint](/what-is-document-fingerprinting/) is a compact record of what a document says, and it works across formats and scans. Make one for every document, and store it with the document's location, owner, and modified date. You'll need those to choose which copy to keep.

## Step 4: Find duplicates in tiers

Go from the most certain kind to the least:

1. **Identical files** have the same file hash. These are certain.
2. **Same-text copies** have the same text hash. These are certain too, and they catch format conversions.
3. **Near-duplicates** have a high similarity score. These need a threshold, and sometimes a person.

Count what you find in each tier. Those numbers are your business case.

## Step 5: Group around one main copy

Similarity doesn't carry over. Draft 2 can be 90% similar to draft 1, and draft 3 can be 90% similar to draft 2, while draft 3 is only 80% similar to draft 1. Group every pair that matches, and chains like this pull unrelated documents together.

So compare each document with the main copy of its group, not with every member. eDiscovery tools do the same thing, and call the main copy the pivot.

## Step 6: Review what isn't certain

Split the matches with two thresholds. Remove identical files, same-text copies, and near-duplicates above the high threshold. Keep everything below the low one. Send whatever falls between them to a person, who checks whether the differences matter.

Check a random sample of the automatic matches too. If you find mistakes, raise the threshold.

## Step 7: Remove things slowly

If you take only one step on this page seriously, I'd make it this one.

- **Archive before you delete.** Move duplicates somewhere safe for a set period, so mistakes can be undone.
- **Keep a log.** Record every duplicate, the copy it matched, how it matched, and when it was removed.
- **Leave a link** where people expect to find the file, if your system supports it.
- **Check legal holds** before anything is deleted.

## Step 8: Keep it clean

A one-time cleanup doesn't last. Fingerprint new documents when they arrive, check them against the ones you've stored, and run a full scan every quarter to catch what slipped through. If you upgrade your fingerprinting tool, fingerprint everything again, because different versions may not be comparable.

## A script that does steps 3 to 6

[DocFGP](/introducing-docfgp/) is an open-source Python library that fingerprints PDF, Word, PowerPoint, and image files, including scans, on your own machine. This script fingerprints a folder, finds duplicates in tiers, groups them around the copy to keep, and writes a CSV report with an action for each one.

```sh
pip install "docfgp[office]"
```

```python
import csv
from collections import defaultdict
from pathlib import Path

from docfgp import Fingerprinter, FingerprintError

AUTO_THRESHOLD = 0.95
REVIEW_THRESHOLD = 0.8
SUPPORTED = {".pdf", ".docx", ".pptx", ".png", ".jpg", ".jpeg", ".tif", ".tiff", ".bmp", ".webp"}


def similarity(a, b):
    def share(field):
        if not a[field] or not b[field]:
            return 0.0
        return sum(x == y for x, y in zip(a[field], b[field])) / len(a[field])

    return max(share("minhash"), share("char_minhash"))


def preference(document):
    path, record = document
    scanned = any(page["source"] == "ocr" for page in record["quality"]["pages"])
    return not scanned, path.stat().st_mtime


fingerprinter = Fingerprinter()
documents = []
for path in sorted(Path("shared-drive").rglob("*")):
    if path.suffix.lower() in SUPPORTED:
        try:
            documents.append((path, fingerprinter.fingerprint(path).to_dict()))
        except FingerprintError as error:
            print(f"Skipped {path}: {error}")

# Best copies first: real text before scans, then newest first.
documents.sort(key=preference, reverse=True)

kept = {}
by_file, by_text, by_key = {}, {}, defaultdict(list)
rows = []

for path, record in documents:
    file_hash = record["exact_hashes"]["raw_sha256"]
    text_hash = record["exact_hashes"]["canonical_sha256"]
    keys = record["lookup_keys"]["word_lsh"] + record["lookup_keys"]["char_lsh"]

    if file_hash in by_file:
        rows.append([by_file[file_hash], path, "identical file", 1.0, "remove"])
        continue
    if text_hash in by_text:
        rows.append([by_text[text_hash], path, "same text", 1.0, "remove"])
        continue

    candidates = {other for key in keys for other in by_key[key]}
    score, keeper = max(((similarity(record, kept[c]), c) for c in candidates), default=(0.0, None))
    if score >= REVIEW_THRESHOLD:
        action = "remove" if score >= AUTO_THRESHOLD else "review"
        rows.append([keeper, path, "near-duplicate", round(score, 3), action])
        continue

    kept[path] = record
    by_file[file_hash] = path
    if text_hash:
        by_text[text_hash] = path
    for key in keys:
        by_key[key].append(path)

with open("duplicates.csv", "w", newline="") as file:
    writer = csv.writer(file)
    writer.writerow(["keep", "duplicate", "match", "similarity", "action"])
    writer.writerows(rows)

to_review = sum(row[4] == "review" for row in rows)
to_remove = len(rows) - to_review
print(f"{len(documents)} documents: {to_remove} duplicates to remove, {to_review} to review")
```

Each document is compared only with the copies being kept, never with other duplicates, so chains can't form.

I ran it on six files: a contract as a PDF, a second copy of the PDF, the original Word file, a scan of the printout, a new version with a different date and fee, and an unrelated memo.

```text
6 documents: 2 duplicates to remove, 2 to review
```

| keep           | duplicate           | match          | similarity | action |
| -------------- | ------------------- | -------------- | ---------- | ------ |
| `contract.pdf` | `contract (1).pdf`  | identical file | 1.0        | remove |
| `contract.pdf` | `contract.docx`     | same text      | 1.0        | remove |
| `contract.pdf` | `contract-v2.docx`  | near-duplicate | 0.889      | review |
| `contract.pdf` | `contract-scan.jpg` | near-duplicate | 0.941      | review |

The second PDF and the Word file are certain matches, so they're marked for removal. The scan is very close but below 0.95, so a person looks at it, and if it's signed they may want to keep it. The new version is flagged too, and a reviewer would spot the changed fee and keep it. The memo has no duplicates, so it isn't in the report.

## Mistakes that cost the most

- **Deleting near-duplicates without review.** A 95% match can still have a different price, date, or signature.
- **Using one threshold for everything.** Documents built from templates need a higher one.
- **Deleting without a way back.** Archive first, and log every decision.
- **Cleaning once and stopping.** Without checks on new documents, the duplicates come back.

## Where to go next

If you're not sure which kinds of copies you have, read [Exact vs. Near-Duplicate Documents](/exact-vs-near-duplicate-documents/). To estimate your savings before a full cleanup, fingerprint a sample folder with [How to Deduplicate Documents With DocFGP](/deduplicate-documents-with-docfgp/).
