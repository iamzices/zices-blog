---
title: How to Remove Near-Duplicate Documents Before Building a RAG Pipeline
description: Duplicate documents crowd out better sources and skew your answers, so remove them before you chunk and embed, with DocFGP by Zices.
date: 2026-11-13
updated: 2026-12-28
author: tamabotchi
topics: Document deduplication, LLMs, RAG
cover: /images/find-and-remove-near-duplicate-documents-before-rag/cover.png
coverAlt: Several documents going into a funnel and one coming out
---

Your RAG app retrieves the five best chunks for every question. What if two of them come from the same document?

That happened in AMD's GAIA project. According to a [2026 bug report](https://github.com/amd/gaia/issues/4740), one document indexed under two names took up 40% of the top five chunks, and pushed out other relevant evidence. The model was answering from fewer sources than it seemed.

**The fix is to remove near-duplicate documents before you chunk and embed anything.** Here's why your framework probably doesn't do it for you, and a script that does.

## What duplicates do to your answers

**They crowd out other sources.** Copies of a document produce nearly identical chunks, which match the same questions and fill the same top results.

**They contradict each other.** Say one version of a returns policy says 30 days and the next says 14. If both are indexed, the answer depends on which chunk happens to rank higher.

**They cost money.** Every copy is chunked, embedded, stored, and searched on every query.

**They make citations look silly.** When an answer cites three files that turn out to be the same document, people stop trusting the citations.

## Your framework only catches exact copies

Most RAG frameworks do deduplicate. The [LlamaIndex ingestion pipeline](https://developers.llamaindex.ai/python/framework/module_guides/loading/ingestion_pipeline/) skips documents whose hash it has already seen, and the [LangChain indexing API](https://reference.langchain.com/python/langchain-core/indexing/api/index) tracks a hash of each document's content and metadata. Both are built to avoid indexing the same document again when you rerun ingestion.

Neither recognizes the same content in a different file. A Word file and its PDF have different bytes, and their extracted text usually differs in small ways, so the hashes differ. A scan has OCR errors. An edited version has a few new words. They're all indexed as separate documents.

GAIA's upload screen already rejected identical files. The copies that got through were the ones "whose bytes differ but whose extracted text is the same".

## Start with documents, not chunks

There are three places to deduplicate in a RAG pipeline:

| When            | What it catches                                             | What it misses                                              |
| --------------- | ----------------------------------------------------------- | ----------------------------------------------------------- |
| Before chunking | Copies, conversions, scans, and versions of whole documents | Repeated paragraphs inside different documents              |
| After chunking  | Repeated boilerplate, such as identical disclaimers         | Converted files, which split into slightly different chunks |
| At query time   | Nearly identical chunks in the top results                  | The cost of embedding and storing every copy                |

I'd start before chunking. It removes the most duplicates for the least effort, and every later step has less to do. If your documents share a lot of boilerplate, you can add one of the others afterward.

## How to do it

These steps use [DocFGP](/introducing-docfgp/), an open-source Python library that fingerprints PDF, Word, PowerPoint, and image files, including scans.

1. **Fingerprint every document.** Each fingerprint holds a file hash, a text hash, two similarity sketches, and lookup keys.
2. **Remove exact and same-text copies.** Compare the file hashes, then the text hashes. This is instant and certain.
3. **Find candidates.** Documents that share a lookup key with one you've kept might be near-duplicates. This [avoids comparing every pair](/how-near-duplicate-document-detection-works/).
4. **Check the candidates against a threshold.** Start at 0.9, which is cautious. DocFGP has one sketch for words and one for characters, and the character sketch forgives OCR errors, so use the higher score of the two.
5. **Keep the best copy.** Prefer real text over scans, then the newest version, then the most official source. Sort by preference first, and the best copy is always the one you see first.
6. **Record the others.** Store their paths with the kept copy. You'll need them for citations, and for permissions, because someone who can only open one of the copies should still get the answer.
7. **Chunk and embed only what you kept.**

## The complete script

This deduplicates a `knowledge-base` folder and writes a report of what to keep:

```sh
pip install "docfgp[office]"
```

```python
import json
from collections import defaultdict
from pathlib import Path

from docfgp import Fingerprinter, FingerprintError

THRESHOLD = 0.9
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
for path in sorted(Path("knowledge-base").rglob("*")):
    if path.suffix.lower() in SUPPORTED:
        try:
            documents.append((path, fingerprinter.fingerprint(path).to_dict()))
        except FingerprintError as error:
            print(f"Skipped {path}: {error}")

# Best copies first, so they're the ones kept.
documents.sort(key=preference, reverse=True)

kept = {}
duplicates = defaultdict(list)
by_file, by_text, by_key = {}, {}, defaultdict(list)

for path, record in documents:
    file_hash = record["exact_hashes"]["raw_sha256"]
    text_hash = record["exact_hashes"]["canonical_sha256"]
    keys = record["lookup_keys"]["word_lsh"] + record["lookup_keys"]["char_lsh"]

    match = by_file.get(file_hash) or by_text.get(text_hash)
    if not match:
        candidates = sorted({other for key in keys for other in by_key[key]})
        match = next((c for c in candidates if similarity(record, kept[c]) >= THRESHOLD), None)

    if match:
        duplicates[match].append(path)
        continue

    kept[path] = record
    by_file[file_hash] = path
    if text_hash:
        by_text[text_hash] = path
    for key in keys:
        by_key[key].append(path)

report = {str(path): [str(d) for d in duplicates[path]] for path in kept}
Path("dedupe-report.json").write_text(json.dumps(report, indent=2))
print(json.dumps(report, indent=2))
```

I ran it on six files: a contract as a Word file, its PDF export, a second copy of the PDF, a scan of the printout, a new version with a different date and fee, and an unrelated memo.

```json
{
  "knowledge-base/contract (1).pdf": [
    "knowledge-base/contract.pdf",
    "knowledge-base/contract.docx",
    "knowledge-base/contract-scan.jpg"
  ],
  "knowledge-base/meeting-notes.docx": [],
  "knowledge-base/contract-v2.docx": []
}
```

Four files collapsed into one, and each match worked differently:

- `contract.pdf` is identical to `contract (1).pdf`, so the **file hash** matched.
- `contract.docx` has the same words, so the **text hash** matched.
- `contract-scan.jpg` has OCR errors, so neither hash matched. Its **character resemblance** of 0.94 put it over the threshold.

`contract-v2.docx` stayed separate. It scores about 0.82 to 0.89 against the original, which is below the threshold, and that's what you want for a contract with a different fee.

## Tune it on your own documents

Print the candidates that score between 0.8 and 0.95, and read them before you settle on a threshold.

Watch for templates in particular. Two contracts built from the same one can be very similar and still say different things, so give them a higher threshold or leave them out.

If your users have very different access, deduplicate within each permission group, so nobody loses content they're allowed to see.

## Can't you just use embeddings?

You can, but embeddings measure meaning. Two different contracts from the same template look nearly identical to them, and you'd have to embed every copy first, which is the cost you were trying to avoid. Fingerprints compare the actual words.

## Keep it that way

Save the fingerprints, and check new documents against them on every sync. When a new version of something arrives, decide whether it replaces the old one or gets indexed next to it. If you upgrade DocFGP, fingerprint everything again, because fingerprints are only comparable within the same version.

## Where to go next

To decide what should count as a duplicate, read [Exact vs. Near-Duplicate Documents](/exact-vs-near-duplicate-documents/). If your knowledge base has a lot of scans, read [How to Deduplicate Documents Across Formats](/deduplicate-documents-across-formats/).
