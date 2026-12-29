---
title: How Wikidata Stays Usable When Anyone Can Edit It
description: Warnings, public lists of mistakes, and an undo button keep Wikidata in shape, and a smaller knowledge graph can borrow all three.
date: 2026-12-29
author: tamabotchi
topics: Data quality, Knowledge graphs
cover: /images/how-wikidata-stays-usable/cover.png
coverAlt: A small knowledge graph with a warning sign next to one of its connections
---

According to Wikidata, the insurance company QBE is run by John Neal, an American writer who died in 1876. By Wikidata's own dates, that's 97 years before the company was founded. Somebody picked the wrong John Neal: [another one](/facts-expire-knowledge-graphs/) ran QBE until 2017.

It's the kind of thing you'd expect from a database that anyone can edit. What surprised me is that Wikidata already knows. QBE is first on [a public list](https://www.wikidata.org/wiki/Wikidata:Database_reports/Constraint_violations/P169#%22Contemporary%22_violations) of chief executives who weren't alive at the same time as their company, and 28 more are waiting below it.

**Wikidata lets almost anything in, and it stays usable because mistakes are easy to see and easy to undo.**

## 125 million items and 62 administrators

Checking every edit by hand was never an option. Wikidata has 125 million items and has been edited 2.6 billion times. About 48,000 accounts made a change in the last 30 days, which works out to roughly 2,600 items each.

I also wondered who "anyone" is, so I looked at 4,000 edits from the past week:

| Who made the edit          | Share of edits |
| -------------------------- | -------------: |
| Person using a batch tool  |          67.3% |
| Person editing by hand     |          18.6% |
| Bot                        |          13.6% |
| Person who isn't logged in |           0.5% |

It's a small sample, but most edits come from somebody who has prepared a long list of changes and is running it through a tool. So I'd worry less about pranks than about an honest error that gets repeated a few hundred times before anyone notices.

## The rules warn, but they don't stop you

Every kind of fact on Wikidata comes with rules, written by the people who edit it. A chief executive should be a person, should have been alive while the organization existed, and should have a start date. A person should have one date of birth.

If your edit breaks a rule, it's saved anyway. Editors see a warning next to the fact, and a bot adds it to a public list like the one that QBE is on.

That sounds too relaxed until you see what a strict rule would do. On the latest list, 471,463 items have more than one date of birth. Often it's the same date twice, once in full and once as only the year. But for some people in history the sources disagree, and Wikidata can hold both dates and say where each one came from. A database that insisted on one would have to throw away an honest answer.

The lists turn up plain nonsense as well. Two people are down as their own mother.

## Most strangers mean well

The obvious fix for vandalism is to make people log in. A [2015 study](https://en.cs.uni-paderborn.de/fileadmin-eim/informatik/fg/ds-jrg/papers/heindorf2015_SIGIR.pdf) of the whole history of Wikidata shows why it isn't that simple.

Out of 24 million edits made by hand up to late 2014, editors rolled back about 103,000, which the study counts as vandalism. It missed some: about 1% of a sample of the other edits were vandalism too. Of the 103,000, 86% came from people who weren't logged in. But those people had made 768,000 edits in total, so blocking them all would have cost almost eight other edits for each bad one.

A better answer is to decide what to look at. In 2017, a team that included Wikimedia's own researchers [trained a model](https://arxiv.org/abs/1703.03861) to pick out suspicious edits. In tests, it caught 89% of the vandalism and would have cut the number of edits that people had to review by 98%. It learned more from who was editing than from what they had changed.

## Undo does the heavy lifting

Wikidata keeps every version of every page, so anyone can take back an edit in a few clicks, and somebody else can take back that. When two items turn out to be the same thing, one becomes a pointer to the other, so old links still lead somewhere. By 2021, [there were over two million of those](https://arxiv.org/abs/2107.00156).

That makes it cheap to let strangers in, as long as somebody notices the mistake.

It does go wrong in the other direction too. When Elizabeth II died, one editor's correct date of death [was removed after three minutes](/facts-expire-knowledge-graphs/).

## What to borrow for your own graph

If an LLM builds your knowledge graph, you have the same problem as Wikidata. Most of your edits come in big batches from something that means well and gets things wrong.

Start with undo. Save which run and which document each fact came from, so that you can remove one bad batch without rebuilding everything.

Then write down rules that would embarrass you if they broke. Nobody dies before they're born, and a person has one birthplace. Let them produce a list, and leave blocking for the few that can never have an exception. [KGEval](/introducing-kgeval/) does part of this for graphs in Neo4j: you describe the allowed types, properties, and limits in a schema, such as one birthplace per person, and it lists the nodes and relationships that don't fit. Comparing two dates takes a query of your own.

Last, look hardest at what's new. A document type you've never loaded before deserves more of your time than the hundredth file from a source you trust.

There's one thing I wouldn't copy. Wikidata's rules caught John Neal, but he's been in charge of QBE since 2016. A list helps only if fixing it is somebody's job, so decide whose job yours is.

## Where to go next

For the mix-up that probably put a dead writer in charge of an insurance company, read [Why "Apple" Is the Hardest Word in a Knowledge Graph](/apple-entity-disambiguation/). To choose rules for your own graph, start with [12 Common Knowledge Graph Quality Issues and How to Fix Them](/common-knowledge-graph-quality-issues/).
