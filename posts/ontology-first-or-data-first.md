---
title: Ontology First or Data First? The Oldest Fight in Knowledge Graphs
description: What goes wrong when a graph's categories come first, what goes wrong when they never come, and how few documents it takes to draft them.
date: 2026-12-29
author: tamabotchi
topics: Knowledge graphs
cover: /images/ontology-first-or-data-first/cover.png
coverAlt: A star above a shape sorter that only has holes for a circle, a square, and a triangle
---

In a library that uses the Dewey Decimal System, the books about religion are in the 200s. [The numbers from 220 to 289](https://en.wikipedia.org/wiki/List_of_Dewey_Decimal_classes) are for the Bible and Christianity, and every other religion in the world shares the 290s. Melvil Dewey published the system in 1876, for the books that North American libraries had back then. Some libraries have [since reworked the 200s](https://en.wikipedia.org/wiki/Dewey_Decimal_Classification#Treatment_of_religion) to make more room for the others.

You could also skip the categories. In 2005, the writer Clay Shirky called planning them in advance ["both widely used and badly overrated"](https://gwern.net/doc/philosophy/ontology/2005-04-shirky-ontologyisoverratedcategorieslinksandtags.html) for the digital world. On the web, he said, people could label things however they liked, and you could sort it out afterward.

If you build a knowledge graph, you run into the same question. At its simplest, an ontology is the list of the kinds of things and relationships that you allow in it. You can write that list before you look at the data, or let the data write it. (In a graph database, the list is usually called a schema.)

**I'd do some of each: start with the questions that the graph has to answer, draft the list from a small pile of your own documents, and then hold everything else to it.**

## When the list comes first

The biggest attempt I know of is Cyc. In 1984, Douglas Lenat and his team started writing down common sense by hand, so that a computer could reason with it. By 2002, that had taken [$60 million and 600 person-years](https://en.wikipedia.org/wiki/Cyc).

That paid for more than a million hand-written rules, and you only need the list. But if you write it in a meeting room, you're still guessing what's out there. A [paper from 1996](https://www.aiai.ed.ac.uk/publications/documents/1996/96-ker-intro-ontologies.pdf) by Mike Uschold and Michael Gruninger has my favorite example. They describe business systems that treat buyers and sellers as two kinds of company. Then one company chases another for money, and hears back that it owes even more itself. Nobody had planned for a company that's both.

## When the list comes late, or never

The same paper has a warning about starting from the details and working up. An aerospace company in the UK did that, and it took "over two years to produce a soon to be out of date model".

An LLM with no list at all is a lot faster, but it has its own way of making a mess. I took [99 graphs](https://huggingface.co/datasets/josancamon/kg-gen-MINE-evaluation-dataset) that an LLM had built from short essays, with no list to follow, and counted what it called the relationships. The graphs have 7,235 facts and 1,788 different names. More than half of the names were used once. The most common one was "of".

Suppose you want to know what leads to what. You'd have to ask for `led to`, `lead to`, `leads to`, `leading to`, `causes`, `cause`, `caused`, `causing`, `result in`, `results in`, and `resulted in`, and you'd still miss `causing ships to lose`. I also tried a script that ignores word endings and small words like "is" and "to", and that still left 1,156 names.

The essays cover everything from butterflies to black holes, so nobody would expect a short list. But each one was handled on its own, and nothing told the LLM what it had called the same thing one essay earlier.

## How many documents it takes

If you want the data to help write the list, you need to know how much of it to read. I tried that with [Re-DocRED](https://github.com/tonytan48/Re-DocRED), a set of Wikipedia introductions where software suggested most of the facts and people checked them. I used 998 of them, with 34,732 facts and 96 kinds of relationships.

I picked a few introductions at random and pretended that the kinds in those were my list. Then I counted how many facts in all the others would fit it. These are averages over 400 tries:

| Documents read | Kinds on the list | Other facts that fit |
| -------------: | ----------------: | -------------------: |
|              1 |                10 |                  43% |
|              5 |                31 |                  72% |
|             10 |                47 |                  82% |
|             20 |                65 |                  91% |
|             50 |                83 |                  98% |

The list fills up quickly. Yours may well take longer, because this set only includes the 96 most common kinds, and anything rarer was left out from the start. I also counted only relationships, and not kinds of things. Stop when the last few documents haven't added anything that you'd want to keep.

A kind that's rare can still be the one that you need. In this set, only 23 facts say what somebody or something replaced. If that's what people will ask your graph, it has to be on the list, whether or not it came up in the first 20 documents.

## Start in the middle

Uschold and Gruninger recommend working "middle-out", which IBM had already been doing for years. You start with the terms that matter most, and only go broader or narrower when you have to. Their example is a dog. You'd write that down first, and add "mammal" above it and "cocker spaniel" below it if something needs them.

For a graph, your questions tell you what matters most, and the paper suggests writing those down too. I'd start with about ten. Then read 20 or so documents, and list the kinds of things and relationships that the answers need. Give each relationship one name, one direction, and a sentence about when to use it.

Then give the list to the LLM, and tell it to use nothing else. Tell it that it can also say that nothing fits, but don't count on it, because one model that was told so [picked something anyway](/how-llms-invent-relationships/) almost every time. Keep what didn't fit in a separate file, and read it now and then, along with a few facts that supposedly did. When the same thing keeps turning up, add it.

If you already have a graph in Neo4j that grew without a list, [KGEval](/introducing-kgeval/) can draft one from what's there. The draft copies every name that the graph uses, including the bad ones, so cut it down first. Then KGEval can show you which nodes and relationships don't follow it.

## When I'd pick a side

I'd start from a finished list if my field already had one. Medicine has [SNOMED CT](https://www.snomed.org/), for example, and using it means that your graph can be matched up with other data that uses it.

I'd start from the data if I didn't know yet what was in the documents, and nobody was relying on the graph. Then the messy graph is a way to find out what's there, and I'd plan on building it again.

## Where to go next

If you already have a graph, [12 Common Knowledge Graph Quality Issues and How to Fix Them](/common-knowledge-graph-quality-issues/) shows how to fix wrong types, inconsistent names, and ten other problems. For a graph whose rules are written by the people who fill it, read [How Wikidata Stays Usable When Anyone Can Edit It](/how-wikidata-stays-usable/).
