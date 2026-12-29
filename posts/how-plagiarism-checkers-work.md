---
title: How Plagiarism Checkers Actually Work
description: What a similarity score measures, how much rewording it takes to get past one, and why the last step always needs a person.
date: 2026-12-29
author: tamabotchi
topics: Document deduplication
cover: /images/how-plagiarism-checkers-work/cover.png
coverAlt: Two pages with the same highlighted passage joined by a line
---

In February 2011, a law professor was reviewing a doctoral thesis and checking its references. A passage turned out to come from a newspaper article that the thesis never mentioned.

The author was Karl-Theodor zu Guttenberg, Germany's defense minister. Within days, volunteers had set up a wiki and were going through the thesis line by line. He [resigned on March 1](https://en.wikipedia.org/wiki/Guttenberg_plagiarism_scandal), and their final count found copied text on [94% of the pages](https://academicintegrity.eu/conference/proceedings/2013/Weber-Wulgg_keynote_abstract.pdf). A checker might have found many of those passages, but somebody would still have had to read them.

**A plagiarism checker finds runs of words that also appear somewhere else, and somebody still has to decide what that means.**

## It's looking for runs of words

A single word in common means nothing. Even three in a row happen by accident all the time. But when two texts share a long enough run, somebody probably copied somebody.

So a checker cuts your text into short, overlapping runs, looks each one up, and highlights the ones it finds. The score is the share of your text that ended up highlighted. Here's the whole idea in Python, with runs of five words:

```python title="match.py"
import re


def words(text):
    return re.findall(r"\w+", text.lower())


def flagged(copy, source, run=5):
    copy, source = words(copy), words(source)
    runs = {tuple(source[i : i + run]) for i in range(len(source) - run + 1)}
    hit = [False] * len(copy)
    for i in range(len(copy) - run + 1):
        if tuple(copy[i : i + run]) in runs:
            hit[i : i + run] = [True] * run
    return sum(hit) / len(copy)
```

A real checker compares your text with a huge collection, and it can't store every run of every document. MOSS, which has compared students' programming assignments since 1994, [keeps only some of them](https://theory.stanford.edu/~aiken/publications/papers/sigmod03.pdf). Its runs are made of characters instead of words. It turns each one into a number, slides a window along the text, and keeps the smallest number in each window. Two copies of the same passage end up keeping the same numbers, so a shared passage of at least a set length can't slip through.

If "keep the smallest number" sounds familiar, it's a cousin of [the trick that cleans AI training data](/minhash-llm-training-data/).

## How much rewording does it take?

I copied the first 1,476 words of the introduction to Darwin's *On the Origin of Species*, disguised them in different ways, and ran `flagged` on each version. The replacements are made-up words, and each random row is the average of 200 tries:

| Disguise                          | Share flagged |
| --------------------------------- | ------------: |
| All capitals, with no punctuation |          100% |
| Sentences in a random order       |          100% |
| 1 word in 10 replaced, at random  |           83% |
| 1 word in 5 replaced, at random   |           59% |
| 1 word in 3 replaced, at random   |           31% |
| Every fifth word replaced         |            0% |

Shuffling the sentences does nothing, because the runs inside them survive. Swapping words here and there does less than you'd think, since plenty of untouched runs are left between the swaps.

Then look at the last two rows together. Replacing a third of the words at random still leaves 31% flagged. Replacing only a fifth of them, evenly, leaves nothing, because no run of five is ever intact. But the even version still starts "when on board H ___ S Beagle as naturalist ___ was much struck with ___ facts", and you can tell what it says. (There's [a way to match text that damaged](/shazam-duplicate-documents/), borrowed from Shazam.)

I also cut the chapters into 101 passages of the same length and scored each one. The highest got 1.9%, so writing about the same subject in the same style barely sets it off.

## What the real ones miss

Commercial checkers are more sophisticated than my 11 lines, but they struggle in some of the same places. In a study published in 2020, researchers from seven countries [tested 15 of them](https://arxiv.org/abs/2002.04279) in eight languages.

Copying and pasting was mostly caught. Swapping in synonyms made the copies harder to find, and results were only partly satisfactory. For paraphrased text, none of the 15 gave satisfactory results. For translated text, all but one failed, and what they did match was mostly the list of references.

It goes the other way too. The checkers sometimes flagged text that wasn't plagiarized at all. A long quotation with a proper citation is still a run of words that appears somewhere else, and so is a phrase that everyone in a field uses.

## What MOSS says about itself

MOSS has a section [on its website](https://theory.stanford.edu/~aiken/moss/) called "What is Moss Not?" It says that the program has "no way of knowing why codes are similar", and that a person has to look at what it highlights and decide.

The same page has my favorite line about any of this. In April 2020, weeks after classes had moved online, MOSS was getting so much use that it had to move to a bigger server. "It's not clear why these two things should be related, but it appears they are."

So if you're the one reading the report, skip the number at the top and open the highlighted passages. Ask if they're quoted, if they're cited, and if they're phrases anybody would have used. If you're the one being checked, ask to see the passages too.

## Copies that aren't hiding

All of this gets much easier when nobody's trying to fool you. Two versions of a report in a shared folder have most of their runs in common, and nobody has swapped every fifth word. That's how [DocFGP](/introducing-docfgp/) finds near-duplicate files. A high score there is good evidence, but two invoices from the same template score high too, so look before you delete.

## Where to go next

For the difference between a copy and a near-copy, read [Exact vs. Near-Duplicate Documents](/exact-vs-near-duplicate-documents/). For the steps from a file to a fingerprint you can compare, read [What Is Document Fingerprinting?](/what-is-document-fingerprinting/).
