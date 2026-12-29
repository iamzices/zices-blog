---
title: "Jaccard vs. Cosine Similarity: When They Disagree"
description: One formula says two Sherlock Holmes stories are 27% alike and the other says 97%, and the gap shows which one to use for what.
date: 2026-12-29
author: tamabotchi
topics: Document deduplication, Text similarity
cover: /images/jaccard-vs-cosine-similarity/cover.png
coverAlt: Two overlapping circles next to two arrows that start from the same point
---

I took two Sherlock Holmes stories, "A Scandal in Bohemia" and "The Red-Headed League", and measured how alike they are with the two most common formulas for this. Jaccard similarity gave them 0.27 out of 1. Cosine similarity gave them 0.97.

One story is about a photograph and the other is about a bank robbery. If you'd used cosine to look for copies, you'd have thrown one of them away.

**Jaccard looks at which words two texts have in common, and cosine looks at how often each word comes up, so cosine is fooled by words that everybody uses, and Jaccard is fooled by a difference in length.**

## What each one counts

Take two short sentences, "The cat sat on the mat" and "The dog sat on the mat".

Jaccard makes a list of the different words in each. The two lists share four words: the, sat, on, and mat. There are six words between them, so the score is 4 out of 6, or 0.667. It doesn't matter that "the" comes up twice.

Cosine counts how often each word comes up. Multiply each word's count in one sentence by its count in the other, and add up the results. "The" gives 2 × 2 = 4, and sat, on, and mat give 1 each, so the total is 7. Do the same with either sentence and itself, and you get 8, so the score is 7 out of 8, or 0.875. When those last two totals are different, you multiply them and take the square root.

The name comes from geometry. If you picture the counts as an arrow, two texts that use their words in the same proportions point the same way and score 1, however long they are. Two texts with no words in common score 0.

```python title="similar.py"
import math
import re
from collections import Counter


def words(text):
    return re.findall(r"[a-z0-9']+", text.lower())


def jaccard(a, b):
    a, b = set(a), set(b)
    return len(a & b) / len(a | b)


def cosine(a, b):
    a, b = Counter(a), Counter(b)
    overlap = sum(a[word] * b[word] for word in a)
    return overlap / math.hypot(*a.values()) / math.hypot(*b.values())


first = words("The cat sat on the mat")
second = words("The dog sat on the mat")
print(f"Jaccard {jaccard(first, second):.3f}, cosine {cosine(first, second):.3f}")
```

Those two scores aren't far apart, but the gap can get much bigger. I compared "A Scandal in Bohemia" with five other texts. One is a different story, and I made the rest from the story itself. For the one with replaced words, the new words come from the other stories in *The Adventures of Sherlock Holmes*.

| Compared with the story                   | Jaccard | Cosine |
| ----------------------------------------- | ------: | -----: |
| The story, pasted twice                   |    1.00 |   1.00 |
| The story, with its words shuffled        |    1.00 |   1.00 |
| The story, with 10% of its words replaced |    0.87 |   1.00 |
| "The Red-Headed League"                   |    0.27 |   0.97 |
| The first tenth of the story              |    0.21 |   0.92 |

Look at the last two rows. Both formulas say that a different story is a better match than a piece of the same one. That wasn't bad luck. For each of the 12 stories in the book, both formulas scored its first tenth below every other story.

## Why cosine likes everything

Ten words produce 80% of that 0.97. They're the, and, I, to, a, of, in, it, you, and that. "The" is responsible for more than a quarter of the score by itself. Stories by the same author use these words in about the same proportions, so they all point roughly the same way. I tried every pair of the 12 stories, and none scored below 0.94 with cosine.

The usual fix is called TF-IDF. It makes a word count for less when more of your texts have it. In the version I used, a word that's in all of them counts for nothing, and that took the two stories from 0.97 down to 0.04. If you only have two texts, you have to borrow the word counts from a bigger collection of similar ones.

Check which version you have, though. scikit-learn [adds 1 to every word's weight](https://scikit-learn.org/stable/modules/feature_extraction.html#tfidf-term-weighting), so "the" still counts, and it gave the same two stories 0.94. When I told it to skip words that are in more than 90% of the texts, with `max_df=0.9`, that fell to 0.12.

## Why Jaccard hates short pieces

Every word in the first tenth of the story is also in the story, so you'd think it would score well. But Jaccard divides by all the words in both, and a whole story has far more than its opening does. A short text can't get a high score against a long one, however good the match is.

If you want to know whether one text is inside another, divide by the words in the short one. That's called containment, or coverage. The first tenth gets 1.00, as it should. But "The Red-Headed League" has 61% of those words too, so coverage on its own isn't enough.

## Compare runs of words

What both formulas are missing is order. They gave a perfect score to a shuffled story that nobody could read.

You can fix that without touching the formulas. Compare runs of five words in a row in place of single words, so "to Sherlock Holmes she is" becomes one item on the list, "Sherlock Holmes she is always" becomes the next, and so on. This is the same test again:

| Compared with the story                   | Jaccard | Cosine | Coverage |
| ----------------------------------------- | ------: | -----: | -------: |
| The story, pasted twice                   |    1.00 |   1.00 |     1.00 |
| The story, with its words shuffled        |    0.00 |   0.00 |     0.00 |
| The story, with 10% of its words replaced |    0.42 |   0.59 |     0.59 |
| "The Red-Headed League"                   |    0.00 |   0.00 |     0.00 |
| The first tenth of the story              |    0.10 |   0.31 |     1.00 |

The two formulas now agree about what's a copy and what isn't, and coverage finds the piece. A score of 0.42 may look low for a near copy, but one replaced word spoils up to five runs, and a different story gets 0.00. Your cutoff can be much lower than it would be for single words.

So if you're looking for copies, it matters more to switch from words to runs than to pick the right formula. [SimHash vs. MinHash](/simhash-vs-minhash/) comes to the same conclusion, because those two methods are shortcuts for these two scores. SimHash estimates cosine, and MinHash estimates Jaccard.

## What people think

Copies are one thing, but sometimes you want to know if two texts mean the same. There's [a public set of sentence pairs](https://huggingface.co/datasets/mteb/stsbenchmark-sts) that people rated from 0, for nothing in common, to 5, for the same meaning. I ranked the 1,379 pairs in its test part by each score and checked how well the order matched the one from the people, where 1 would be a perfect match.

| Score              | Match with people |
| ------------------ | ----------------: |
| Cosine with TF-IDF |              0.70 |
| Jaccard            |              0.56 |
| Cosine             |              0.48 |

Plain cosine came last, and one small word did a lot of the damage. "A person driving a cart pulled by a bicycle" and "A man wearing a dust mask riding a three wheeled bicycle" got 0.63 from cosine and 0.14 from Jaccard. People gave them 1.2 out of 5. The sentences have three uses of "a" each, and cosine multiplies them. Without "a", its result goes up from 0.48 to 0.55.

None of the three knows what a sentence means. "You should do it" and "You should never do it" get 0.80 from Jaccard and 0.89 from cosine. For meaning, you need an embedding, a list of numbers that a language model gives to a text as a whole. Embeddings are usually compared with cosine, and small words do much less damage there, because no word gets a number of its own.

I didn't test one, but the makers of [an embedding model called e5-large-v2](https://huggingface.co/intfloat/e5-large-v2) report 0.88 on the same pairs. Don't count on one to catch that "never", though. [A 2025 study](https://arxiv.org/abs/2504.00584) found that embeddings often treat a sentence and its opposite as similar.

## Which one to use

| What you want                          | What to use               |
| -------------------------------------- | ------------------------- |
| Copies and near copies of a document   | Jaccard on runs of words  |
| A piece of one document inside another | Coverage on runs of words |
| Documents about the same subject       | Cosine with TF-IDF        |
| Texts that mean the same               | Cosine on embeddings      |

Whichever you pick, try it on pairs that you know are unrelated before you choose a cutoff. A score of 0.94 sounds like a match until you find out that every pair of stories in the book gets one. Embeddings can do this too. The makers of e5-large-v2 say that its scores fall between about 0.7 and 1.

## Where to go next

For the first two rows, [DocFGP](/introducing-docfgp/) is an open-source Python library that does the work for you with PDFs, Word files, slides, and scans. It calls the first score resemblance and the second one coverage. If you'd like to see how to get those scores for a million documents without comparing every pair, read [How Near-Duplicate Document Detection Works](/how-near-duplicate-document-detection-works/).
