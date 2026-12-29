---
title: When Duplicate Detection Gets It Wrong
description: Two different villages can look more alike than two versions of the same page, and one extra check sorts out nearly all of them.
date: 2026-12-29
author: tamabotchi
topics: Document deduplication, Text similarity
cover: /images/when-duplicate-detection-gets-it-wrong/cover.png
coverAlt: Two identical houses side by side with different colored doors
---

In 2015, Sebastian Tomczak uploaded a ten-hour video of white noise to YouTube. It was plain static, and he'd made it himself. In early 2018, thanks to YouTube's automatic matching, [five copyright claims were made on it](https://www.eff.org/takedowns/ten-hours-static-gets-five-copyright-notices).

One company's claim said that it matched two of their own white noise videos. Nobody asked for the video to come down, only for the money from its ads. Google, which owns YouTube, dropped the claims after the story got around.

**A duplicate detector measures how much two things look alike, and that isn't the same as knowing whether they're copies.**

## Sixty villages and one sentence

You can see the same mistake on Wikipedia, which has an article for a lot of very small places. I took the first 60 of its articles about villages in Płock County, in central Poland, and compared their introductions. Most of those are one sentence long. Here are two:

```text
Biskupice is a village in the administrative district of Gmina Brudzeń
Duży, within Płock County, Masovian Voivodeship, in east-central Poland.

Cegielnia is a village in the administrative district of Gmina Brudzeń
Duży, within Płock County, Masovian Voivodeship, in east-central Poland.
```

I left out the pronunciation guides, and scored each pair by resemblance, which is the share of three-word runs that two texts have in common. These two get 0.90 out of 1, and they're different places.

Now here's one village, Brelki, in July 2011 and today:

```text
Brelki is a village in the administrative district of Gmina Drobin,
within Płock County, Masovian Voivodeship, in east-central Poland. It
lies approximately 6 km south-west of Drobin, 24 km north-east of Płock,
and 93 km north-west of Warsaw.

Brelki is a village in the administrative district of Gmina Drobin,
within Płock County, Masovian Voivodeship, in central Poland.
```

That's the same article, and it gets 0.36.

## No cutoff works

The usual next step is to pick a cutoff, and call everything above it a duplicate. Of my 60 articles, 49 had a version from before 2012, which gave me 49 pairs that really are the same article. The 60 villages also make 1,770 pairs that aren't.

| Cutoff | Same article, found | Different villages, matched |
| -----: | ------------------: | --------------------------: |
|    0.3 |            48 of 49 |              1,458 of 1,770 |
|    0.5 |            24 of 49 |                699 of 1,770 |
|    0.7 |            19 of 49 |                 86 of 1,770 |
|    0.9 |            12 of 49 |                  1 of 1,770 |

A low cutoff merges most of the villages into one. A high one only finds the introductions that still say the same thing, and all 12 it found at 0.9 match word for word. Most of the low scores have the same cause, which is that 28 of the 49 articles have lost the sentence with the distances.

The trouble is the template. In a short text, the template is nearly everything there is, and the one word that matters counts for very little. Any short document made from a template has the same problem.

## Ask what changed

A score tells you how much is different. It helps to ask what is different, too. Between Biskupice and Cegielnia, it's the name. Between the two versions of Brelki, the name is the same, and what's gone is the distances.

So I made the name a requirement:

```python title="villages.py"
import re


def runs(text):
    words = re.findall(r"\w+", text.lower())
    return set(zip(words, words[1:], words[2:], strict=False))


def resemblance(a, b):
    return len(runs(a) & runs(b)) / len(runs(a) | runs(b))


def name(text):
    return text.split(" is a ")[0]


def same_village(a, b):
    return name(a) == name(b) and resemblance(a, b) >= 0.3
```

With the name as a requirement, I could afford the lowest cutoff. It found 47 of the 49 real matches, and only three of the 1,770 wrong ones. The name did all of that. When I dropped the cutoff completely, the counts were the same.

Those five mistakes are worth a look. The three wrong matches came about because Płock County has two villages called Biskupice, two called Brwilno, and two called Cekanowo.

One of the two it missed was Alfonsów, because its article in 2010 had a translation, "Pimps", in parentheses after the name. The other was called Bielino Wirginia in 2011 and is just Bielino today, and its article has changed so much that the cutoff would have missed it too. Names aren't unique, and they can change, which is [a problem of its own](/apple-entity-disambiguation/).

For your own documents, pick the details that make each one what it is. For an invoice, that's the supplier and the invoice number. For a lease, it's the address, the tenant, and the start date. If those differ, don't treat two documents as copies until somebody has looked, no matter how high they score.

## Decide which mistake you'd rather make

A stricter check misses more real matches, and a looser one lets in more wrong ones. Hospitals have the same problem. Their matching can leave one patient with two records, or merge two patients into one. A Pew report found that they [put most of their effort into avoiding wrong merges](https://www.hfma.org/technology/electronic-health-records/62422/), and that failing to link a patient's records is the more common problem as a result.

It depends on what happens next. If you're hiding repeated results in a search page, a wrong match costs somebody a click. If you're deleting files, it costs you the file. So I'd use a loose cutoff and a check on the details to suggest matches, and have a person look before anything gets deleted.

That goes for a very good detector too. Being wrong once in a million pairs sounds perfect, but a million documents make about 500 billion pairs, and one in a million of those is 500,000 wrong matches. When Google tested two well-known methods on 1.6 billion web pages, [at most half of the matches were right](/simhash-vs-minhash/).

If there are too many to read, pick 50 at random. [DocFGP](/introducing-docfgp/), an open-source library for comparing documents, stops at the score, so that last step stays with you.

## Where to go next

For a plan that includes rules for templates and a way to undo mistakes, read [Document Deduplication: Why It Matters and How to Do It](/document-deduplication-why-it-matters/). For the opposite problem, copies that slip through, read [Why Near-Duplicate Documents Are Hard to Detect](/why-near-duplicate-documents-are-hard-to-detect/).
