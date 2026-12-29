---
title: "How Near-Duplicate Document Detection Works: Shingles, MinHash, and LSH"
description: How three simple ideas find near-duplicate documents without comparing every pair, with worked examples and code from DocFGP by Zices.
date: 2026-11-13
updated: 2026-12-28
author: tamabotchi
topics: Document deduplication, Text similarity
cover: /images/how-near-duplicate-document-detection-works/cover.png
coverAlt: Overlapping rows of blocks, with the shared blocks in orange
---

Finding two documents that are almost the same sounds easy. Then you try it on a million documents, and you have two problems.

The first is measuring "almost". A file hash changes completely if one character does, so it can't tell you that two documents are 95% alike.

The second is the number of comparisons:

| Documents | Pairs to compare  |
| --------- | ----------------- |
| 1,000     | 499,500           |
| 10,000    | About 50 million  |
| 1,000,000 | About 500 billion |

**Near-duplicate detection solves both with three ideas that fit together.** Shingles measure how much two documents share. MinHash shrinks that measurement down to a small sketch. LSH uses the sketches to find likely matches without comparing every pair.

## Shingles: measuring "almost"

A shingle is a short run of consecutive words. To shingle a document, slide a window over the text, one word at a time, and write down every sequence you see.

Andrei Broder, who [invented this approach for the AltaVista search engine](/minhash-llm-training-data/), used a lovely example. With four-word shingles, "a rose is a rose is a rose" becomes:

- a rose is a
- rose is a rose
- is a rose is

The sentence has five four-word windows but only three different shingles, because repeats count once.

Now you can compare documents by comparing their sets of shingles. Divide the number they share by the number of different shingles in either one. That's called **Jaccard similarity**, and it's the score DocFGP calls resemblance:

```text
Jaccard similarity = shared shingles / all different shingles in both documents
```

The other common score is cosine similarity, and [the two can disagree badly](/jaccard-vs-cosine-similarity/).

Here are two sentences that differ by one word, with three-word shingles:

| "the quick brown fox **jumps** over the lazy dog" | "the quick brown fox **leaps** over the lazy dog" |
| ------------------------------------------------- | ------------------------------------------------- |
| the quick brown ✓                                 | the quick brown ✓                                 |
| quick brown fox ✓                                 | quick brown fox ✓                                 |
| brown fox jumps                                   | brown fox leaps                                   |
| fox jumps over                                    | fox leaps over                                    |
| jumps over the                                    | leaps over the                                    |
| over the lazy ✓                                   | over the lazy ✓                                   |
| the lazy dog ✓                                    | the lazy dog ✓                                    |

They share 4 shingles out of 10 different ones, so the score is 4 / 10 = **0.4**.

That's low for a one-word change, but only because the sentence is so short. In a real document, one word barely matters. Take 800 words, which make 796 five-word shingles. Change 8 of the words, spread out, and 40 shingles change:

```text
shared shingles:          796 − 40 = 756
all different shingles:   796 + 40 = 836
Jaccard similarity:       756 / 836 = 0.904
```

I ran exactly this test with DocFGP, and the true similarity came out at 0.904.

### How long should a shingle be?

Short shingles match by coincidence, because phrases like "in accordance with the" appear in thousands of unrelated documents. Long shingles are fragile, because each edit breaks more of them. Five words is a common middle ground. DocFGP uses it, and so do Hugging Face's [FineWeb](https://arxiv.org/abs/2406.17557) dataset and Google's [study of training data](https://arxiv.org/abs/2107.06499).

Scans need extra care. OCR splits and merges words, and "Invoice" read as "In voice" breaks every word shingle around it. So DocFGP also builds 13-character shingles from the text with spaces and punctuation removed, and those still match when the spacing is wrong.

## MinHash: shrinking the problem

A document has about one shingle per word, so a 100-page report has tens of thousands. Storing them all and comparing them in full is slow.

MinHash replaces that whole set with a small sketch of fixed size. The trick behind it is my favorite part of the whole method.

Imagine shuffling every possible shingle into a random order. For each document, go down the shuffled list and note the first shingle that appears in it. **The chance that two documents have the same first shingle equals their Jaccard similarity.**

Why? Take all the different shingles in either document. After a shuffle, any of them is equally likely to come first. The two documents agree only if the one that came first is in both. So the chance is:

```text
shingles in both documents / shingles in either document
```

That's Jaccard similarity again.

One shuffle gives you a yes or a no. To get a number, repeat it with many different shuffles, using a different hash function for each. The list of results is the document's **MinHash sketch**, and comparing two documents means counting the positions where their sketches agree:

```text
estimated similarity = matching positions / sketch size
```

### How accurate is it?

It depends on the size of the sketch. FineWeb uses 112 values, DocFGP uses 512, and the Google study used 9,000. With 512, the typical error is small:

| True similarity | Typical error with 512 values |
| --------------- | ----------------------------- |
| 0.95            | ± 0.010                       |
| 0.90            | ± 0.013                       |
| 0.80            | ± 0.018                       |
| 0.50            | ± 0.022                       |

In my tests, both estimates landed close to the true value:

| Pair                                | True similarity | MinHash estimate |
| ----------------------------------- | --------------- | ---------------- |
| 800-word document, 8 words changed  | 0.904           | 0.918            |
| One-page contract, new date and fee | 0.817           | 0.816            |

## LSH: skipping most of the work

Sketches make each comparison fast, but a million documents still make about 500 billion pairs. LSH, short for locality-sensitive hashing, picks out the pairs that are likely to be similar, called **candidates**, so you only compare those.

It works by cutting each sketch into bands:

1. Split the sketch. DocFGP splits its 512 values into 32 bands of 16.
2. Turn each band into a lookup key, and store the keys in a database index.
3. To check a document, look up its keys. Any document that shares at least one is a candidate.

Two documents share a band only if all 16 values in it match. For different documents, that almost never happens. For near-duplicates, with 32 chances to get it right, it almost always does.

For similarity *s*, *b* bands, and *r* values per band, the formula is:

```text
P(candidate) = 1 − (1 − s^r)^b
```

With DocFGP's settings, that gives a curve that rises steeply around 0.8:

| Similarity | Chance of becoming a candidate |
| ---------- | ------------------------------ |
| 0.95       | Almost 100%                    |
| 0.90       | 99.9%                          |
| 0.85       | 92%                            |
| 0.80       | 60%                            |
| 0.75       | 28%                            |
| 0.70       | 10%                            |
| 0.60       | 0.9%                           |
| 0.50       | 0.05%                          |

In my tests, the 800-word document with 8 changed words shared 8 of its 32 bands with the original. A one-page contract with a new date and fee shared 3. One is enough.

You can move the curve. More, smaller bands find less similar documents. Fewer, larger bands find only very close copies. FineWeb used 14 bands of 8 values to target 75% similarity, which gives a pair at 0.75 a 77% chance of becoming a candidate.

The price is that LSH can miss a match. With DocFGP's settings, it finds 99.9% of pairs at 0.9 similarity, but only 60% at 0.8. DocFGP also indexes its character sketch, so similar documents get a second chance to share a key.

## Check the candidates

LSH finds candidates, not answers. Compare the full sketches for each one, and keep the pairs above your threshold. When you need a precise number, count the shared shingles exactly.

Then group the matches, and be careful with chains. If A matches B and B matches C, A and C may not be similar at all. Comparing every document in a group with one main document avoids this.

## What about SimHash?

SimHash is the other well-known way to do this. It turns a whole document into a single 64-bit number, and similar documents get numbers that differ in only a few bits. Google [used it for web crawling](https://research.google/pubs/detecting-near-duplicates-for-web-crawling/), across 8 billion pages.

|           | MinHash                            | SimHash                                     |
| --------- | ---------------------------------- | ------------------------------------------- |
| Estimates | Jaccard similarity of shingle sets | Cosine similarity of weighted features      |
| Size      | Hundreds of values                 | One 64-bit number                           |
| Best for  | Comparing sets, such as shingles   | Very large collections where space is tight |

SimHash is extremely compact. For shingle sets, though, [Shrivastava and Li showed](https://arxiv.org/abs/1407.4416) that MinHash outperforms it, which is why most document deduplication tools use MinHash. Whether they read shingles or single words matters even more, as I found when I [ran them against each other](/simhash-vs-minhash/).

## When there's no text to shingle

Shingles need words. If a scan has no readable text, you can compare how its pages look instead. A **perceptual hash** turns a page image into a 64-bit number that changes only a little when the image does. DocFGP makes one for every page, and splits it into lookup keys the same way LSH does.

## The whole thing in 24 lines

[DocFGP](/introducing-docfgp/) computes everything in this post for PDF, Word, PowerPoint, and image files.

```sh
pip install "docfgp[office]"
```

This example indexes three documents by their LSH keys, finds the candidates for a new one, and checks them:

```python
from collections import defaultdict

from docfgp import Fingerprinter


def resemblance(a, b):
    return sum(x == y for x, y in zip(a["minhash"], b["minhash"])) / len(a["minhash"])


fingerprinter = Fingerprinter()
index = defaultdict(set)
fingerprints = {}

for name in ["contract.docx", "contract-v2.docx", "meeting-notes.docx"]:
    record = fingerprinter.fingerprint(name).to_dict()
    fingerprints[name] = record
    for key in record["lookup_keys"]["word_lsh"]:
        index[key].add(name)

new = fingerprinter.fingerprint("contract.pdf").to_dict()
candidates = {name for key in new["lookup_keys"]["word_lsh"] for name in index[key]}

for name in sorted(candidates):
    print(name, resemblance(new, fingerprints[name]))
```

```text
contract-v2.docx 0.81640625
contract.docx 1.0
```

The meeting notes never became a candidate, so they were never compared. In a real system, you'd keep the keys in your database instead of a dictionary.

## Where to go next

To use this on your own files, follow [How to Deduplicate Documents With DocFGP](/deduplicate-documents-with-docfgp/). To see what goes wrong on real documents, read [Why Near-Duplicate Documents Are Hard to Detect](/why-near-duplicate-documents-are-hard-to-detect/).
