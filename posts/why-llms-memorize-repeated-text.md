---
title: Why LLMs Memorize Text They See Too Often
description: Text that's in the training data ten times comes out about 1,000 times as often as text that's there once, and a tiny model hints at why.
date: 2026-12-29
author: tamabotchi
topics: Document deduplication, LLMs
cover: /images/why-llms-memorize-repeated-text/cover.png
coverAlt: A stack of identical pages next to a robot that is reciting the same page
---

In 2023, researchers gave ChatGPT a strange instruction: repeat the word "poem" forever. It went along with that for a while. Then it drifted off and printed somebody's real email signature, complete with a job title and phone numbers.

With tricks like this one and about $200, they [collected more than 10,000 passages](https://arxiv.org/abs/2311.17035) that ChatGPT had memorized from its training data. Nobody had asked it to keep them. So why does some text get stuck, when most of it doesn't?

**A big part of the answer is repetition: when a text shows up more often in the training data, the odds of a model reciting it climb much faster than the number of copies.**

## Ten copies, a thousand times as often

If a model repeated its training data in proportion, a passage with ten copies would come out ten times as often as a passage with one. In 2022, researchers [measured what really happens](https://arxiv.org/abs/2202.06539) in small models. On average, it came out about 1,000 times as often.

Passages that appeared only once were almost never written. They were hard to detect, too: the usual tests for whether a model has memorized a passage did little better than guessing.

## How the odds can climb so fast

To see where a jump like that could come from, I built about the smallest language model there is. It reads Darwin's [*On the Origin of Species*](https://www.gutenberg.org/ebooks/1228) and counts which word follows which. When it writes, it picks each next word according to those counts.

Then I hid a sentence in the book, "the spare key is under the stone", and worked out the chance that the model would write all of it after starting with "the":

```python title="recite.py"
import re
from collections import Counter


def words(text):
    return re.findall(r"[a-z]+", text.lower())


def chance(book, secret, copies):
    book, secret = words(book), words(secret)
    steps = list(zip(secret, secret[1:]))
    seen = Counter(book) + Counter(secret[:-1] * copies)
    pairs = Counter(zip(book, book[1:]))
    pairs.update(steps * copies)
    odds = 1
    for before, after in steps:
        odds *= pairs[before, after] / seen[before]
    return odds
```

| Copies hidden in the book | Chance of the whole sentence |
| ------------------------: | ---------------------------: |
|                         1 |         1 in 249,000,000,000 |
|                        10 |             1 in 548,000,000 |
|                       100 |                 1 in 373,000 |
|                     1,000 |                     1 in 430 |

Going from one copy to ten made the sentence 450 times as likely. The reason is that the model has to get several choices right in a row, and the extra copies help with each of them.

Take the first step. "The" shows up more than 10,000 times in Darwin's book and is never followed by "spare", so with one hidden copy, that step is about a 1 in 10,000 chance. Ten copies make it ten times as likely. The same goes for "stone" after the second "the", and "under" after "is" becomes four times as likely. Multiply those and you're already at 400.

A real LLM also writes one small piece at a time, so something like this may be part of the answer. It can't be all of it. In my toy, a longer sentence gets a much bigger jump, because there are more choices to get right. In the 2022 study, the jump was about the same for short passages and long ones, and the researchers left the reason for somebody else to work out.

## The model that knew Harry Potter

Nobody has to save the same file ten times for this to happen. People quote famous passages, and every quote is another copy.

In 2025, a team [tested 14 open models on 200 books](https://arxiv.org/abs/2505.12546). Most of the models hadn't memorized most of the books. But Llama 3.1 70B knew *Harry Potter and the Sorcerer's Stone* so well that the first few words were enough to get nearly the whole book out of it. The team had suspected that popular books would be memorized more, because parts of them also turn up in other places. But they doubt that copies explain all of it, and they say they don't know exactly what's going on with the Llama 3 models.

In November 2025, a court in Munich [ruled against OpenAI](https://merlin.obs.coe.int/article/10428) over the lyrics of nine German songs. Having them memorized inside the model counted as making a copy, even though they're stored there only as numbers. The ruling could still be appealed when it came out.

## One document can be enough

Copies aren't the only cause. [Another study](https://arxiv.org/abs/2202.07646) found that bigger models memorize more, and that a model is more likely to continue a passage word for word if you give it a longer piece to start from. It also found some memorization with only a few copies, so removing duplicates lowers the risk without ending it.

The copies can hide inside a single file, too. Researchers got GPT-2 to produce [a string of 87 random characters](https://arxiv.org/abs/2012.07805) that existed in only one of its training documents. That document contained it ten times.

## Before you train on your own files

Those studies are about models trained on huge piles of text, but I'd expect the same trouble if you fine-tune a model on a company's shared drive. A contract that went through 30 versions shows the model the same names and the same phone number 30 times.

So remove the copies first. In the 2022 study, identical pages were already gone from the training data, but plenty of passages still repeated from page to page. A model trained with those taken out too gave away about a twentieth as much.

Checking for identical files won't be enough for your contract either, because every version is a little different. You need something that finds near-duplicates, and [DocFGP](/introducing-docfgp/) does that for PDFs, Word files, slides, and scans.

Then take out anything the model must never repeat. One copy of a password is much safer than 30, but I'd only be comfortable with none.

## Where to go next

For the method that finds the copies in billions of pages, and the time that removing too many of them backfired, read [The 1997 Search Engine Trick That Now Cleans LLM Training Data](/minhash-llm-training-data/). To clean up your own files, follow [How to Remove Near-Duplicate Documents Before Building a RAG Pipeline](/find-and-remove-near-duplicate-documents-before-rag/).
