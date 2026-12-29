---
title: How LLMs Invent Relationships That Were Never in the Text
description: What turned up in a check of 100 relationships that an LLM pulled from short essays, and a small script that narrows down which ones to read.
date: 2026-12-29
author: tamabotchi
topics: Data quality, Knowledge graphs, LLMs
cover: /images/how-llms-invent-relationships/cover.png
coverAlt: Two separate lines on a page with a question mark on the connection between them
---

In 2024, a German journalist named Martin Bernklau asked Microsoft's Copilot about Martin Bernklau. The answer [described a criminal](https://heise.de/-9840612): a child molester, an escapee from a psychiatric hospital, and a con man who cheated widows.

Those people were real. They were defendants in trials that Bernklau had covered as a court reporter. Copilot had apparently seen the name and the crimes in the same articles, and it got the connection between them wrong.

**When an LLM invents a relationship, both ends of it can really be in the text, and that makes the mistake hard to spot.**

## I checked 100 of them

That matters if you use an LLM to build a knowledge graph, because finding relationships is the whole job. I wanted to know how often it goes wrong when the text is easy and nobody's trying to trip the model up.

There's [a public dataset](https://huggingface.co/datasets/josancamon/kg-gen-MINE-evaluation-dataset) of about 100 short essays, [written by an LLM](https://arxiv.org/abs/2502.09956), along with the graphs that Microsoft's GraphRAG built from them with an LLM. I picked 100 relationships at random and compared each one with its essay. (Many graphs in the file sit next to the wrong essay, so I used the 81 that I could match by the names in them.)

Most of the relationships were fine. Five made a connection that the essay never makes. Here they are, shortened:

| What the LLM wrote                                             | What the essay says                                                                                                      |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| The United States implemented daylight saving time.            | The United States has four time zones. Daylight saving time began during World War I.                                    |
| Chronic inflammation adds to the damage in multiple sclerosis. | Multiple sclerosis is an autoimmune disease. Chronic inflammation can contribute to heart disease, diabetes, and cancer. |
| CubeSats could use laser communication.                        | CubeSats make satellites cheaper. Laser communication is being developed for satellites.                                 |
| Blockchain could change how people play Pokémon Go.            | Pokémon Go blurs the virtual and the physical. Blockchain could change the games industry.                               |
| Synaptic plasticity changes connections in the motor cortex.   | Skills and habits are often stored in the motor cortex. Synaptic plasticity changes connections in response to learning. |

It's a small sample with one judge, and a stricter one would add a few that stretch a sentence too far. But looking for made-up names wouldn't have caught any of the five. Both names are in the essay every time, just in different sentences. The only thing the LLM made up is the line between them.

Some of them are even true. The United States [did adopt daylight saving time](https://en.wikipedia.org/wiki/Standard_Time_Act), in 1918. The essay just doesn't say so, and a graph that points to the essay as its source is claiming that it does.

## Ask for relationships, and you'll get some

Researchers have seen this for years. One [2023 paper](https://arxiv.org/abs/2305.02105) describes a "strong inclination" in LLMs to label pairs as related when they aren't. In [a more recent test](https://arxiv.org/abs/2508.14391), a model called Qwen2.5-14B was given 1,475 pairs of terms from scientific papers. None of the seven relationships on its list fit any of them, and it was allowed to say so. It did that for 45 pairs, and picked a relationship for all the rest.

The way you ask probably doesn't help. GraphRAG's [default prompt](https://github.com/microsoft/graphrag/blob/main/packages/graphrag/graphrag/prompts/index/extract_graph.py) sensibly asks for pairs that are "clearly related". Then, once the LLM has answered, it gets a reply that starts like this:

```text
MANY entities and relationships were missed in the last extraction.
```

It's sent every time by default, whether anything was missed or not. There's a good reason for it, since LLMs do leave things out. But if you've already listed everything that's in a text and somebody insists that you missed MANY, you'll start to stretch.

Even one of the prompt's own examples stretches. It's about a made-up central bank, and the sample output calls it "the Federal Reserve of Verdantis". The example text never mentions the Federal Reserve.

I can't say if that's what caused the five in my sample. If you write your own prompt, I'd still tell the LLM that "nothing here" is a perfectly good answer. Just don't count on it, because the model in that test was told the same thing.

## Look for names that are far apart

Since the invented relationships connected things from different sentences, I tried the simplest check I could think of. Is there any sentence that contains both names?

```python title="apart.py"
import re


def stems(text):
    return {word[:5] for word in re.findall(r"\w+", text.lower())}


def apart(source, target, text):
    names = stems(source) | stems(target)
    sentences = re.split(r"(?<=[.!?])\s+", text)
    return not any(names <= stems(sentence) for sentence in sentences)
```

It compares the first five letters of each word, so that "tattooing" still matches "tattoos". In my sample, it flagged 37 of the 100 relationships. All five of the invented ones were in there, but they're also what gave me the idea, so it may not do as well on your text.

The other 32 were fine, apart from a few of the stretched ones. Some were spread over two sentences, because nobody repeats a name in every one. Others were flagged because the script takes names literally. It doesn't know that "AI" means "artificial intelligence", or that "bee" and "bees" are the same word.

So don't delete everything it flags. Don't trust everything it skips either, because an LLM can also get the connection wrong between two names in the same sentence. But if you can't read all 100, those 37 are the ones to start with.

## Make the LLM show its work

The next step is to have the LLM copy out the sentence or two that support each relationship. A program can check that they're really in the text, word for word, and drop the relationship if they aren't. Then you're left with one question, which is whether those sentences say what the LLM claims.

A second LLM can take a first pass at that. [KGEval](/introducing-kgeval/) does something similar with the whole passage: its `fact_accuracy` metric shows a model a sample of facts from your graph next to the text they came from, and lists the ones that the text doesn't support. Read a few dozen yourself first, though. That's how I found the pattern above.

## Where to go next

An LLM can also mix up two things that share a name, which is the subject of [Why "Apple" Is the Hardest Word in a Knowledge Graph](/apple-entity-disambiguation/). To check a whole graph and not only its relationships, follow [How to Evaluate a Knowledge Graph](/how-to-evaluate-a-knowledge-graph/).
