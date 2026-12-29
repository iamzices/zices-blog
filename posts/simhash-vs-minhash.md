---
title: "SimHash vs. MinHash: Two Ways to Spot a Copy"
description: Google once tested both methods on 1.6 billion web pages, and each one was fooled by pages that the other got right.
date: 2026-12-29
author: tamabotchi
topics: Document deduplication, Text similarity
cover: /images/simhash-vs-minhash/cover.png
coverAlt: A page with scattered words highlighted next to a page with one solid block highlighted
---

By 2006, there were two respected ways to find pages on the web that were nearly the same. One, now called MinHash, came from the search engine AltaVista. The other, now called SimHash, came from a professor at Princeton. Both had elegant math behind them, and nobody had checked which one worked better on real pages.

So Monika Henzinger, a researcher at Google, [ran them against each other](https://infoscience.epfl.ch/record/99373/files/Henzinger06.pdf?version=1) on 1.6 billion pages. She gave each method 48 bytes per page, which is less room than this sentence takes up. Then somebody checked thousands of the matches by hand.

SimHash was right 50% of the time, and MinHash 38%. But the odd part was how little they agreed. Of the pairs that one method found, the other had found only about 4%.

**The two methods work differently, but which copies they catch depends even more on whether they read single words or runs of words.**

## Everybody votes, or a few get picked

Both methods boil a page down to a short fingerprint, so you can compare two fingerprints and never touch the pages again. They start by breaking the page into pieces. A piece can be a word, or it can be a run of several words in a row, overlaps included.

SimHash holds an election. Each piece turns into a fixed list of yes and no votes, 384 of them in this case, and the same piece always votes the same way. Add up all the votes, and the fingerprint is the list of results. Change a few pieces, and most of the results stay the same.

MinHash holds a lottery. Each piece gets a ticket number that's the same on any page, and the lowest number wins. There are 12 draws, with new numbers each time, and the fingerprint is the 12 winning tickets. If two pages have most of their pieces in common, they'll have most of their winners in common too.

Here's a small version of each, at 48 bytes:

```python title="fingerprints.py"
from hashlib import blake2b, shake_256


def runs(words):
    return {" ".join(words[i : i + 5]) for i in range(len(words) - 4)}


def simhash(pieces, bits=384):
    votes = [0] * bits
    for piece in pieces:
        digest = shake_256(piece.encode()).digest(bits // 8)
        ballot = int.from_bytes(digest, "big")
        for i in range(bits):
            votes[i] += 1 if ballot >> i & 1 else -1
    return [total > 0 for total in votes]


def ticket(piece, draw):
    number = blake2b(piece.encode(), digest_size=4, salt=bytes([draw]))
    return number.digest()


def minhash(pieces, size=12):
    draws = range(size)
    return [min(ticket(piece, draw) for piece in pieces) for draw in draws]


def agreement(a, b):
    return sum(x == y for x, y in zip(a, b, strict=True)) / len(a)
```

## A smaller rematch

I took 300 passages of 500 words from 20 public-domain books, and replaced some of the words in each one with words from elsewhere in the same book. Sometimes the new words were scattered, and sometimes they were all in one block. I also cut some passages in half, and shuffled the words in others.

Henzinger's SimHash read single words and her MinHash read runs, so I tested those two. Then I gave SimHash the runs as well. A copy counted as found if it matched its original better than nearly all of the 44,850 unrelated pairs matched each other. I allowed each method five false matches at most.

| What changed in the copy     | SimHash on words | SimHash on runs | MinHash on runs |
| ---------------------------- | ---------------: | --------------: | --------------: |
| 10% of the words, scattered  |             100% |            100% |            100% |
| 10% of the words, in a block |             100% |            100% |            100% |
| 30% of the words, scattered  |              87% |              5% |             71% |
| 30% of the words, in a block |              80% |            100% |            100% |
| 50% of the words, in a block |              19% |             99% |             98% |
| Second half cut off          |              54% |            100% |            100% |
| Words in random order        |             100% |              0% |              0% |

Look at the first two columns. They're the same method, and once the damage gets serious, they disagree on every row. The last two are different methods, and they only part ways when the changes are scattered.

When a method reads single words, it only notices which words are on the page. It can't tell where they are, or even what order they're in, so a page shuffled into nonsense still counts as a perfect copy.

When it reads runs of five, position is everything. One changed word spoils the five runs that contain it. Scatter 30% of the words, and only about one run in six survives. Put them all in one block, and the runs outside it are untouched.

The method itself matters most in the third row. With the same runs to read, MinHash found 71% of the badly scattered copies, and SimHash found 5%. I also tried MinHash on single words. It had the same blind spot as SimHash on words, but it did worse, with 42% and 35% in the two 30% rows.

## The pages that fooled them

That helps explain Henzinger's results. Her SimHash read words, her MinHash read runs of eight, and each one had a blind spot that the other didn't. Her bar for a match was also much higher than mine: SimHash needed 372 of its 384 results to agree.

The biggest source of SimHash's mistakes was a British business directory. Each page listed the phone number for one kind of business in one area. Two pages had about 1,000 words in common, and only one to five that differed, not always next to each other. To SimHash, they were the same page. MinHash wasn't fooled by a single one of the pairs in the sample.

MinHash's biggest problem was a US government database of DNA sequences. Those pages had 200 to 400 words, and a block of 10 to 30 was different. All the runs outside the block still matched. SimHash was fooled by only three of the pairs in the sample.

So Henzinger used both. MinHash suggested the pairs, and SimHash threw out the ones that didn't look alike to it. That was right 79% of the time, twice as often as MinHash alone, and it kept about four out of five of the good matches that MinHash had found.

## Which one should you use?

For copies with light edits, it hardly matters. With 10% of the words changed, the three versions in the table missed one copy between them.

When people add a section, delete a page, or paste one report into another, you want runs. And if you're using runs, use MinHash, because it holds up better when the changes are scattered. That's what most tools for cleaning up documents do, including [DocFGP](/introducing-docfgp/).

SimHash has worked on far bigger collections than mine. A year after Henzinger's test, Google described [using it on 8 billion pages](https://research.google/pubs/detecting-near-duplicates-for-web-crawling/), with 8 bytes for each one. That version dropped the most common words and gave the rest different weights, so don't expect the short code above to match it. At 8 bytes, my SimHash on words found 41% of the copies with 20% of their words scattered, and 35% when those words were in a block. MinHash on runs found 34% and 88%.

Whichever you pick, do what Henzinger did, and have somebody look at a sample of the matches. Even with both of her methods working together, one pair in five wasn't a clear duplicate.

## Where to go next

For the full recipe, including how to search millions of fingerprints quickly, read [How Near-Duplicate Document Detection Works](/how-near-duplicate-document-detection-works/). For where MinHash came from and where it ended up, read [The 1997 Search Engine Trick That Now Cleans LLM Training Data](/minhash-llm-training-data/). And if you run a website, [Is the Duplicate Content Penalty Real?](/duplicate-content-penalty/) covers what Google does with the copies it finds.
