---
title: When a Knowledge Graph Is the Wrong Tool
description: Many projects that reach for a knowledge graph would do better with plain search or a few tables, and 20 real questions can show you which.
date: 2026-12-29
author: tamabotchi
topics: Knowledge graphs, RAG
cover: /images/when-a-knowledge-graph-is-the-wrong-tool/cover.png
coverAlt: A hammer hitting a screw in a wooden board
---

Facebook has one of the most famous graphs in the world. Every person, photo, and comment is a point in it, and every friendship and like is a line between two points. In 2013, its engineers [explained how they stored it](https://www.usenix.org/system/files/conference/atc13/atc13-bronson.pdf). The graph was in MySQL, an ordinary database, with one kind of table for things and another for the connections between them.

On top, they'd built a graph store of their own that ran on thousands of machines. Even so, they said that its goal was "not to support a complete set of graph queries". Each query went one step, such as from a check-in to its comments. A knowledge graph has the same shape, with facts about anything in place of friends and photos, so it's worth asking how many steps your own questions take.

**A knowledge graph is worth the work when people's questions follow connections that search and a few tables can't, and when they don't, the simpler tool will get you there sooner.**

## When the answer is in one place

A lot of knowledge graphs are built so that an LLM can answer questions about a pile of documents. You can also do that with plain search. You cut the documents into passages, find the ones that fit the question, and hand those to the LLM.

A [study published in 2026](https://arxiv.org/abs/2506.05690) compared the two on the same questions. These are its accuracy scores for questions about old novels, out of 100, for plain search and two well-known ways to use a graph. A score measures how close the answers came to the right ones, so 61 doesn't mean that 61% of them were right.

| Method               | Looking up one fact | Connecting several facts |
| -------------------- | ------------------: | -----------------------: |
| Plain search         |                  61 |                       43 |
| HippoRAG 2           |                  60 |                       53 |
| Microsoft's GraphRAG |                  49 |                       51 |

One of the lookup questions asks which region of France Mont St. Michel is in. The answer is in a sentence somewhere, so finding that sentence is the whole job. Another question asks what connects a fish called the launce to the town of Falmouth. The fish is caught at the Lizard, and the Lizard is near Falmouth, so the answer takes two facts from different parts of the book.

Don't read too much into one table, though. The study tried seven graph methods. Five of them beat plain search at connecting facts in the novels, but only three did in a second set of texts, medical guidelines. And when a different LLM wrote the answers, HippoRAG 2 won the lookups too. The [much bigger win rates](/graphrag-vs-rag-benchmarks/) that graph tools advertise need even more care.

The graph can also lose the answer on the way in. In [another comparison](https://arxiv.org/abs/2502.11371), an LLM turned the documents into a graph first, and only about 66% of the names that were answers made it in. Plain search always has the original text to fall back on. Some graph tools keep it too, and HippoRAG 2 is one of them, so check before you pick one.

There's also a kind of question that neither column covers, such as what 500 reports complain about most. No passage says that, and Microsoft built GraphRAG [for questions like it](https://arxiv.org/abs/2404.16130).

## When your data already fits in tables

If your data is in a database already, you might have heard that you need a graph database to follow connections in it. For a few steps, you probably don't.

I made up 100,000 people with a million friendships between them, and put them in SQLite, a small database that you can run without a server. Each friendship is two rows in a table called `knows`, one in each direction, and the primary key is both columns, `a` and `b`. This query asks how many people somebody can reach in three steps or fewer:

```sql
WITH RECURSIVE reach(person, steps) AS (
  SELECT :start, 0
  UNION
  SELECT b, steps + 1
  FROM reach JOIN knows ON a = person
  WHERE steps < 3
)
SELECT count(DISTINCT person) - 1 FROM reach
```

I ran it from 20 random people for each number of steps, and from five for the last one. These are the typical results:

| Steps | People reached |    Time |
| ----: | -------------: | ------: |
|     1 |             20 | 0.02 ms |
|     2 |            470 |  0.3 ms |
|     3 |          7,700 |    7 ms |
|     4 |         79,000 |  120 ms |

By the fourth step, the query has reached most of the people there are, and I doubt that you'd want that list from any database. My friendships were random, and everything was in memory. Real networks have a few people with far more friends than everybody else, so expect yours to be slower.

Tables are also the place for totals. If the question is how much you sold in March, or which customer ordered the most, you don't need a graph to answer it.

## When nobody's going to look after the graph

A search index doesn't claim much. It points to a passage, so you can open the document and check who wrote it and when. A graph states facts, so somebody has to make sure that they're [still true](/facts-expire-knowledge-graphs/), that two people with one name [haven't been merged](/apple-entity-disambiguation/), and that [no kind of fact is going wrong](/knowledge-graphs-easy-to-build-hard-to-trust/) without anybody noticing.

That's [regular work](/hidden-cost-of-keeping-a-knowledge-graph-up-to-date/). If nobody on your team has time for it, I wouldn't build the graph.

## When a graph is the right tool

For a year before the story came out in 2016, more than 370 journalists went through the Panama Papers, 11.5 million files leaked from a law firm that set up offshore companies. Mar Cabra, who ran the data team, [described how they did it](https://neo4j.com/blog/cypher-and-gql/icij-neo4j-unravel-panama-papers) at a Neo4j conference, and they didn't pick one tool.

The files went into a search engine, because reporters mostly "just wanted a private mini-Google". The records of who was behind which company were in SQL tables. Cabra's team copied those into Neo4j, a graph database, and then a reporter could ask whether two people were connected and get the path between them with one click.

That's a question for a graph. You don't know how many steps there are, or what kind of thing you'll pass through on the way. A person might own a company that shares an address with another company, which has a director you've heard of.

## Try your questions first

Before you build anything, write down 20 questions that people will really ask. Next to each one, write what it takes to answer it. It might be one passage, a total, a few known steps through tables you already have, or facts that are scattered across documents or an unknown number of steps apart.

If most of them need one passage, set up search. If most of them are totals or a few known steps, use tables. If a good share of them are the last kind, and somebody has time to look after a graph, it's probably worth building, and you can still keep the search for the rest. Hold on to the list if you do, because those are the questions to [test the graph with](/how-to-evaluate-a-knowledge-graph/).

## Where to go next

If you do need a graph, [Ontology First or Data First?](/ontology-first-or-data-first/) covers how to decide what goes in it. Then read [Knowledge Graphs Are Easy to Build and Hard to Trust](/knowledge-graphs-easy-to-build-hard-to-trust/) before you rely on it.
