---
title: "GraphRAG vs. RAG: What the Benchmarks Actually Show"
description: Famous win rates for graphs come from an LLM picking the answer it likes better, and tests with known answers show a smaller, more useful difference.
date: 2026-12-29
author: tamabotchi
topics: Knowledge graphs, LLMs, RAG
cover: /images/graphrag-vs-rag-benchmarks/cover.png
coverAlt: Two identical pages side by side, one of them with a winner's rosette
---

Researchers at Wuhan University [tried something odd](https://arxiv.org/abs/2506.06331) with LightRAG, a popular tool that answers questions with the help of a knowledge graph. They ran it twice on the same questions, and then asked an LLM which set of answers was better.

It should've been a tie, because the tool was competing with itself. The first set won 90% of the time.

They'd run the contest the way they say these contests are usually run. One set always came first, its answers were longer, and nobody repeated the test. Plenty of the numbers that say graphs beat plain search came from an LLM choosing between two answers like this, so it's worth knowing which ones hold up.

**A knowledge graph can look far better when an LLM is the judge, but when there's a right answer to check against, its lead is small, and whether it has one depends on the kind of question you ask.**

## What's being compared

Both sides are ways to have an LLM answer questions about your documents. In retrieval-augmented generation (RAG), a search picks out the passages that look closest to the question, and the LLM answers from those.

GraphRAG adds a step before that. An LLM reads everything first and turns it into a knowledge graph, which is a list of people, places, and things with the connections between them. The name covers a whole family of tools, and it's also the name of the one from Microsoft that made the idea famous.

Microsoft's version groups things that are closely connected and writes a summary of every group. It can then answer in two ways. A local search starts from the names in your question, and a global search reads the summaries. Global search is for questions about the whole pile, such as what a year of meeting notes keeps coming back to.

## Where the big win rates come from

[Microsoft's paper](https://arxiv.org/abs/2404.16130) tested global search with 125 questions on each of two sets of texts. One of them was "How do guests perceive the impact of privacy laws on technology development?", about a collection of podcasts. Nobody has an answer key for that, so an LLM read both answers and picked a winner.

This is how often it picked the graph over plain RAG. Each range covers four settings, from the broadest summaries to the most detailed.

| What the LLM judged     | Podcasts  | News articles |
| ----------------------- | --------- | ------------- |
| Covers more             | 72 to 79% | 72 to 79%     |
| Has more points of view | 75 to 81% | 62 to 71%     |

Microsoft was more careful than the contest at the start. It judged every pair five times and allowed ties, although I couldn't find anything in the paper about swapping the order. It also reports that plain RAG gave the more direct answer in every comparison.

The paper has another result that I don't see mentioned much. Microsoft also tried reading all the text for every question, with no graph, and that beat plain RAG at covering more 83% of the time on the podcasts and 80% on the news. So much of the win seems to come from looking at everything, and what the graph saves is most of the reading.

## How an answer can win without being better

The Wuhan team found three things that move a win rate and have nothing to do with the quality of the answer.

The first is the order. When they compared LightRAG with itself and changed nothing except which answer the LLM read first, the win rates came out more than 30 points apart. [Another team](https://arxiv.org/abs/2502.11371) saw the same thing with GPT-4o. Swapping the two answers changed its verdicts a lot, and some of them flipped.

The second is length. Between answers of about 200 tokens, the pieces of words that an LLM reads and writes, 25 extra ones were enough to open a gap of more than 50 points. That's a sentence or so.

The third is luck. The team compared plain RAG with a tool called FastGraphRAG five times. The questions were the same every time, and the order and the length had already been evened out.

![Five stacked bars, one per run. Plain RAG wins 33, 51, 31, 46, and 42% of the questions, and FastGraphRAG wins 51, 35, 52, 32, and 42%](/images/graphrag-vs-rag-benchmarks/five-runs.webp "The same two tools and the same questions, judged five times. Data from Zeng et al., 2025.")

FastGraphRAG won two of the runs, plain RAG won two, and one was a tie. If you'd run it once and published that, you could've reported any of the three.

## What's left after a fairer test

The team then swapped the order, evened out the lengths, allowed ties, and judged everything 25 times. LightRAG's [own paper](https://arxiv.org/abs/2410.05779) says that it beat plain RAG on 67.6% of the questions about farming. In the fairer test it won 39%, and plain RAG won more than that. The questions were different too, so not all of the drop comes from the judging.

The two papers disagree about how fair the first test was. The Wuhan team says that LightRAG's answers always came first in it, and LightRAG's paper says that they took turns.

Across all the texts, Microsoft's GraphRAG won 3 points more often than it lost to plain RAG, and FastGraphRAG won 7 points more often. On the same scale, a 79% win rate is a lead of 58 points. FastGraphRAG did best on the broadest questions, where it was 15 points ahead. The team also says that its own method may still have flaws.

What about covering more, the thing that Microsoft's graph was best at? The Wuhan team shows the details for one set of texts, and the graph tools were still ahead there. The team that used GPT-4o found the opposite for global search. With the order evened out, plain RAG covered more, and the graph was more varied. Its questions were narrower than Microsoft's, so both can be true.

## When there's a right answer

The team that swapped answers with GPT-4o also ran a different kind of test. They used 2,556 questions about news articles, each with a known answer, so no LLM had to choose a favorite. Every question that has an answer takes two to four pieces of evidence, which is where a graph should help most. These are the shares that each method got right.

| Kind of question                      | Plain RAG | Local search | Global search |
| ------------------------------------- | --------: | -----------: | ------------: |
| Naming what several articles describe |       92% |          87% |           89% |
| Comparing two things                  |       58% |          61% |           64% |
| Putting events in order               |       31% |          51% |           53% |
| The articles don't say                |       96% |          80% |           19% |
| All of them                           |       67% |          69% |           64% |

If you only read the last row, there's not much to choose between them. The rows above it are far apart. On questions such as whether one product came out before another, the graph got about 20 points more. One reason may be that the facts are in different articles, and the graph has already brought them together.

Then there's the row for questions that the articles can't answer, where the right reply is that there isn't enough information. Plain RAG said so 96% of the time. Global search, the kind with the big win rates, said so 19% of the time and answered the rest anyway. A judge that likes long and varied answers wouldn't have caught that.

A small LLM, Llama 3.1 8B, wrote those answers. With its much bigger version, 70B, plain RAG got 66% of all the questions right and local search got 71%. But local search had also been handed far more text, about 9,800 tokens against 3,600. With as much to read, plain RAG got 71% too, although local search stayed 5 points ahead at putting events in order.

The graph matters as well. When a stronger LLM had built it, local search went up to 75% with the bigger version, although the small one didn't get the same boost. If your answers are bad, it's worth [checking the graph](/how-to-evaluate-a-knowledge-graph/) before you change anything else. [KGEval](/introducing-kgeval/) is an open-source Python framework that scores a graph in Neo4j separately from the answers, so you can tell whether the graph or the search is letting you down.

None of this is about simple lookups. On a separate set that needs one fact at a time, plain RAG came out slightly ahead.

## What the graph costs

The Wuhan team also measured what it takes to answer one question.

| Tool                 | Tokens per question | Time per question |
| -------------------- | ------------------: | ----------------: |
| Plain RAG            |               4,213 |            11.6 s |
| FastGraphRAG         |              16,529 |             8.8 s |
| LightRAG             |              19,650 |            18.3 s |
| Microsoft's GraphRAG |             326,200 |            25.8 s |

It doesn't have to cost that much. In Microsoft's paper, answering from only the broadest summaries took about 27,000 to 40,000 tokens per question, and still beat plain RAG with the judge.

You also have to build the graph before the first question. For the news articles, plain RAG was ready in 135 seconds, and Microsoft's GraphRAG took 5,560, about an hour and a half.

## How to test it on your own documents

Take the [questions you'd use to pick a tool](/when-a-knowledge-graph-is-the-wrong-tool/#try-your-questions-first), stretch the list to about 50, and add the answers. Include some that your documents can't answer. Then check each reply against your answer. That avoids most of the trouble above, and it tells you which kind of question you have.

If you need an LLM to judge, make it compare a tool with itself first. When that isn't close to a tie, fix the test before you trust it with anything else. Show it every pair in both orders, keep the answers about the same length, let it call a tie, and run the whole thing several times.

I'd start with plain RAG, because it's cheap, and it was the best of the three at saying that it didn't know. If the answers fall short, give it more passages before you try anything else. If your questions often ask what came first, or how two things compare, try a graph with local search next to it. I'd keep global search for overviews of everything, and I'd tell people to check what it says.

## Where to go next

If your list of questions doesn't point to a graph, [When a Knowledge Graph Is the Wrong Tool](/when-a-knowledge-graph-is-the-wrong-tool/) covers what to use for each kind. If you go with plain RAG, [remove the near-duplicates](/find-and-remove-near-duplicate-documents-before-rag/) first, so that five passages don't turn out to be one.
