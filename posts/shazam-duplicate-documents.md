---
title: What Shazam Can Teach About Finding Duplicate Documents
description: How Shazam names a song from a few noisy seconds, and what happened when I used its trick to trace garbled passages back to their books.
date: 2026-12-29
author: tamabotchi
topics: Document deduplication, Text similarity
cover: /images/shazam-duplicate-documents/cover.png
coverAlt: A sound wave with an arrow pointing to a highlighted passage on a page
---

In 2002, if you heard a song in a British pub and wanted to know what it was, you could dial 2580 and hold your phone up to the music. [After 30 seconds the call hung up](https://en.wikipedia.org/wiki/Shazam_(music_app)), and a text message told you the title and the artist. That was Shazam, five years before the first iPhone.

What reached the computer at the other end was awful. It was a snatch of music, squeezed through a phone line, with people talking over it. And it had to be matched against about a million songs.

**Shazam looks for tiny matches that line up with each other, and the same idea can find where a passage came from when most of its words are wrong.**

## Most of the song gets thrown away

Avery Wang, who designed the algorithm, [explained it in a paper](https://www.princeton.edu/~cuff/ele201/files/Wang03-shazam.pdf) in 2003. Shazam keeps only the peaks, the spots where one pitch at one moment is louder than everything near it. It makes small fingerprints out of pairs of peaks and the time between them, and looks each one up in its database.

Noise can ruin nearly all of them. In a bad 15-second recording, Wang wrote, a match was still possible with only 1% or 2% of the fingerprints intact.

That's enough because of the next step. Any single fingerprint might turn up in lots of songs by chance. But the ones that really belong to your clip all tell the same story: this clip starts 48 seconds into this song. The chance matches each say something different, so you can simply take a vote.

## Shazam for books

Text has an order too, so I tried the vote on 20 public-domain books, about two million words in all. My fingerprints are pairs of neighboring words. For each pair in a passage, the script finds every place it occurs and works out where the passage would have to start:

```python title="lineup.py"
import re
from collections import Counter, defaultdict
from itertools import pairwise


def pairs(text):
    words = re.findall(r"[a-z]+", text.lower())
    return enumerate(pairwise(words))


def build(books):
    index = defaultdict(list)
    for title, text in books.items():
        for place, pair in pairs(text):
            index[pair].append((title, place))
    return index


def find(passage, index):
    lined_up = Counter()
    for start, pair in pairs(passage):
        for title, place in index.get(pair, []):
            lined_up[title, place - start] += 1
    return lined_up.most_common(2)
```

Then I took 100 words from one of the books and changed 30% of the letters at random. It starts like this:

```text
it was op a brqarh gizht uf aozgmher xnmt i lehwlm the acaomplishment
hf my toiys wotl an jnxiecy that ulmusv avquytoo tn pgory i conlscted
ihe izstjumqxts oa lifk around me that i mimht infzse a spaat of wxqne
```

It's the night the creature wakes up in *Frankenstein*. Of the 99 pairs of neighboring words, only nine still match anything, and most of them are hopeless clues. The most common, "of the", is in the books 12,708 times. Between them, the nine make almost 25,000 matches.

But look at what happens when they vote on where the passage starts:

![A chart of two million words with low gray bars all the way along and one tall orange spike of nine](/images/shazam-duplicate-documents/votes.webp "Votes for each possible starting point, with the 20 books laid end to end.")

All nine agree on the same word of *Frankenstein*. No other place in the 20 books gets more than three.

## How much the vote helps

To see how much the vote helps, I ran 300 passages at each level of damage. "Counting" uses the same pairs but ignores where they are, and picks the book that contains the most of them. A tie is a miss. "Voting" has to get the exact starting word right.

| Letters wrong | Words wrong | Found by counting | Found by voting |
| ------------: | ----------: | ----------------: | --------------: |
|           10% |         33% |              100% |            100% |
|           20% |         56% |               98% |            100% |
|           30% |         71% |               64% |             99% |
|           40% |         81% |               18% |             76% |
|           50% |         88% |                4% |             28% |

Counting is fine when the damage is light. Once most of the words are wrong, other books often contain just as many of the pairs that are left. What gives the right one away is that they're close together and in the right order.

I also tried copying the peaks, using the rarest word in each stretch as the "loud" one. It did worse than plain neighboring words. A loud note is hard to drown out, but a rare word is usually a long one, with more letters to get wrong.

## When you'd want this

Most tools for finding duplicates ask how much two documents have in common, usually by comparing longer runs of words. That's how [DocFGP](/introducing-docfgp/) compares files, and it's the better choice when the text is readable. It can even tell that a clean excerpt came from a longer report.

Voting is for text that's too damaged for that. Say all you have is a bad photo of one page, and most of the words came out wrong. There are hardly any long runs left to compare, but a few pairs can still take you to the right spot.

You pay for it in memory. The index holds an entry for every word, and in plain Python, mine took a little over 300 MB for 11 MB of books. I'd keep it for a collection you search often.

It also depends on the words staying in their places. When I removed a fifth of the words from clean passages, the vote was split over many nearby starting points, though the biggest group was always in the right part of the right book. Doing both was worse. With 30% of the letters wrong and a tenth of the words missing, it found 70% of the passages.

## The singers who were too good

That strictness gave Wang's paper its best line. Shazam was built to recognize one exact recording, so it shouldn't work at a concert. When it did, for several artists, he offered two explanations. Either they had "extremely accurate and reproducible timing", or they were "more plausibly lip synching".

He had something similar to say about false alarms. When people reported a wrong answer, it often turned out that one song had sampled the other. So if your own search matches two documents that shouldn't have anything to do with each other, look at the passage before you call it a mistake.

## Where to go next

For the version of this idea that catches copied homework, read [How Plagiarism Checkers Actually Work](/how-plagiarism-checkers-work/). For comparing whole files by the million, read [How Near-Duplicate Document Detection Works](/how-near-duplicate-document-detection-works/).
