---
title: What Is Document Deduplication?
description: Why five files can be one document, how software can tell, and what to do with the copies, with examples from DocFGP by Zices.
date: 2026-11-13
updated: 2026-12-28
author: tamabotchi
topics: Document deduplication
cover: /images/what-is-document-deduplication/cover.png
coverAlt: Two identical paper documents, one overlapping the other
---

Follow one contract through a company. Someone writes it in Word and exports it to PDF for the customer. The customer emails it back, and someone saves the attachment again. It gets printed, signed, and scanned. A month later, someone saves a new version with a higher fee.

That's five files:

1. `contract.docx`, the original draft
2. `contract.pdf`, the PDF export
3. `contract (1).pdf`, the same PDF downloaded again
4. `contract-signed.pdf`, a signed scan
5. `contract-v2.docx`, a new version with different terms

Your file system sees five files. You see one contract, with a signed copy and a newer version.

**Document deduplication is software that sees it your way.** It finds documents with the same or nearly the same content, so you can keep, use, or review only one copy of each.

## The two kinds of duplicates

**Exact duplicates** are identical files, byte for byte. The PDF that got downloaded twice is one.

**Near-duplicates** have the same or almost the same content in a different file. The Word file and its PDF, the signed scan, and the new version are all near-duplicates of the original.

Exact duplicates are easy to find. Near-duplicates are where the work is, and [the difference between them](/exact-vs-near-duplicate-documents/) is worth its own post.

Almost nobody makes these copies on purpose. They're a side effect of normal work. Everyone who gets an email attachment saves their own copy. Documents get exported, scanned, and saved as `final-v2`. Someone merges two systems, and the same files arrive twice.

## Why it's worth fixing

**Search gets better.** This is where the field started. When AltaVista launched in the mid-1990s, a colleague complained to the computer scientist Andrei Broder that "often half the first page of answers is just the same document in many variants." [Broder's solution](https://cs.brown.edu/courses/cs253/papers/nearduplicate.pdf) is still the basis of near-duplicate detection today.

**AI answers get better.** In retrieval-augmented generation (RAG), a model answers from a few chunks of your documents. Copies take up the space meant for other sources. In one [2026 bug report](https://github.com/amd/gaia/issues/4740) for AMD's GAIA project, a single document indexed under two names took up 40% of the top five chunks.

**AI models get better.** [Google researchers](https://arxiv.org/abs/2107.06499) found one 61-word sentence repeated 61,036 times in C4, a widely used training dataset. Models trained on the deduplicated data repeated memorized text 10 times less often.

**Reviews go faster.** In legal review, every duplicate is a document someone has to read. Grouping near-duplicates lets reviewers read similar documents together.

**Everything costs less.** Each copy is stored, backed up, and indexed, and may also go through OCR, embedding, or an LLM. You pay for every step, for every copy.

## It's not the same as data deduplication

The word means different things in different fields, which makes searching for it confusing:

| Type                   | What it compares                 | Goal                                       |
| ---------------------- | -------------------------------- | ------------------------------------------ |
| Data deduplication     | Blocks of bytes in storage       | Save disk space                            |
| Record deduplication   | Database rows, such as customers | Keep one record for each person or company |
| Document deduplication | What documents say               | Keep one copy of each document's content   |

Data deduplication is what backup systems do. It can't tell that a Word file and its PDF are the same document, because their bytes are completely different.

## How it works

Most systems run the same steps, from cheap and strict to expensive and flexible.

1. **Extract the text.** Scanned pages have no text, only images, so they're read with OCR (optical character recognition).
2. **Remove identical files.** They share a file hash, a short code calculated from the file's bytes.
3. **Match the same text.** Capitalization, punctuation, and line breaks are ignored, and what's left is hashed. A Word file and its PDF now match.
4. **Measure similarity.** The text is broken into short overlapping word sequences, called shingles. The more two documents share, the more alike they are.
5. **Find candidates quickly.** Comparing every pair doesn't scale, since 10,000 documents make about 50 million pairs. [MinHash and LSH](/how-near-duplicate-document-detection-works/) find the pairs worth comparing.
6. **Group and decide.** Documents above a threshold are grouped, and you choose which copy to keep.

## What that looks like on real files

I ran [DocFGP](/introducing-docfgp/), an open-source Python library, on three of the contract files and an unrelated memo:

| File                 | File hash   | Text hash   | Resemblance to the original |
| -------------------- | ----------- | ----------- | --------------------------- |
| `contract.docx`      | `5df3498d…` | `498a171d…` | 1.000                       |
| `contract.pdf`       | `682da927…` | `498a171d…` | 1.000                       |
| `contract-v2.docx`   | `fd4f4cb3…` | `4a09dc77…` | 0.816                       |
| `meeting-notes.docx` | `0d5b0fcb…` | `393cf0a3…` | 0.000                       |

The file hash misses the PDF, and the text hash catches it. Resemblance, the share of wording two documents have in common, finds the new version. The contract is short, so changing just the date and the fee brings the score down to 0.816.

Here's the code behind the table:

```sh
pip install "docfgp[office]"
```

```python
from docfgp import Fingerprinter

fingerprinter = Fingerprinter()
a = fingerprinter.fingerprint("contract.docx").to_dict()
b = fingerprinter.fingerprint("contract.pdf").to_dict()

same_file = a["exact_hashes"]["raw_sha256"] == b["exact_hashes"]["raw_sha256"]

text_a = a["exact_hashes"]["canonical_sha256"]
same_text = text_a is not None and text_a == b["exact_hashes"]["canonical_sha256"]

matches = sum(x == y for x, y in zip(a["minhash"], b["minhash"]))
similarity = matches / len(a["minhash"]) if a["minhash"] and b["minhash"] else 0.0

print(same_file, same_text, similarity)  # False True 1.0
```

## What counts as a duplicate is up to you

Software can tell you how alike two documents are. It can't tell you whether to remove one, because that depends on what you're doing. In the contract example, a backup system only cares about the PDF that was downloaded twice. A search engine should show one result, not five. A lawyer sees three separate documents: the unsigned contract, the signed one, and the new version.

A few things to keep in mind when you set your rules:

- **Test your threshold.** A 90% threshold catches only very close copies. Hugging Face used 75% for its [FineWeb](https://arxiv.org/abs/2406.17557) training dataset. Try yours on a sample of your own documents.
- **Watch out for templates.** Two invoices from the same supplier look very similar and describe different purchases.
- **Respect small differences.** `contract-v2.docx` is 82% similar to the original, and the rest includes the price. Have a person check anything with legal or financial weight.
- **Don't assume more is better.** When the FineWeb team deduplicated 96 web crawls against each other, about 90% of one 2013 crawl was removed, and the 10% that was left was lower quality than what they'd thrown out.

You also don't have to delete anything. You can hide the copies from search, or link them to one main copy. For legal, financial, or regulated documents, I'd link, because it's the safer choice.

## When to do it

As early as you can. Check each document when it enters your system, before copies spread into your search index, your vector database, or somebody's review queue. If you already have a big archive, clean it up once, then check new documents as they arrive.

## Where to go next

For a full plan, from writing a policy to removing files safely, read [Document Deduplication: Why It Matters and How to Do It](/document-deduplication-why-it-matters/). To try it on a folder right now, follow [How to Deduplicate Documents With DocFGP](/deduplicate-documents-with-docfgp/).
