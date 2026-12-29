---
title: "Introducing KGEval: An Evaluation Framework for Knowledge Graphs"
description: KGEval by Zices is an open-source Python framework that scores a knowledge graph in Neo4j on 29 metrics and points to the nodes and relationships at fault.
date: 2026-11-23
updated: 2026-12-28
author: tamabotchi
topics: Data quality, Knowledge graphs, Neo4j
cover: /images/introducing-kgeval/cover.png
coverAlt: A knowledge graph on a clipboard
---

Ask a language model to turn a pile of documents into a knowledge graph, and you'll get something that looks great on screen.

Then you zoom in. The same person is in there twice, once in lowercase. One node is just called "He". A college is labeled as a person.

None of that raises an error. It quietly makes your answers worse. A duplicate splits one person's facts across two nodes, and a wrong label hides a node from every query that filters by it.

**KGEval is an open-source Python framework that finds these problems.** It scores a graph in Neo4j on 29 metrics, and every defect comes with the nodes and relationships involved, so you can go straight to the part that needs fixing.

## Why test the graph, and not just the answers?

There are good tools for testing the answers a GraphRAG application gives. When an answer is wrong, though, they can't tell you whose fault it is. Maybe the graph never had the fact. Maybe it did, and the retriever missed it.

Testing the graph itself tells you which one it was, and which nodes to look at.

## Run it on your graph

You'll need Python 3.11 or later, and either Neo4j 5.10 or later or Neo4j Aura.

```sh
pip install kgeval
kgeval run
```

KGEval connects through a read-only session, loads the graph into memory, and prints a report. It takes the connection from `NEO4J_URI`, `NEO4J_USERNAME`, and `NEO4J_PASSWORD`, and asks for any that are missing.

You can do the same thing in Python, which reads the same variables:

```python
import kgeval

graph = kgeval.load_neo4j()
report = kgeval.evaluate(graph)
print(report.to_markdown())
```

## What you get back

Each metric checks one kind of thing, such as entities or facts, and gives you the share that passed. Everything that failed shows up as a finding:

```text
### entity_uniqueness: 1 of 10 entities with a name failed

- 2 entities share the normalized name 'lee kuan yew': "Lee Kuan Yew" (Person), "lee kuan yew" (Person)
  - nodes: `4:9e64…:4`, `4:9e64…:9`
```

Paste those IDs into Neo4j Browser to see the nodes:

```cypher
MATCH (n) WHERE elementId(n) IN ['4:9e64…:4', '4:9e64…:9'] RETURN n
```

## How it reads your graph

A graph built by a language model holds more than knowledge. It usually stores the source documents and chunks too, and sometimes summaries of groups of entities. KGEval sorts the nodes into roles, based on the labels that common graph builders use, and tells you what it found:

```text
- Graph: 19 nodes (11 entities, 7 lexical nodes, 1 community node, 0 other nodes) and 40 relationships (11 facts, 14 provenance relationships)
- Layout: lexical_labels=Chunk, Document; community_labels=__Community__; base_labels=__Entity__; name_keys=name, title, id; text_keys=text, content; description_keys=fact, description, summary
```

**Entities** are the things the graph is about. **Lexical nodes** are the documents and chunks they came from. **Community nodes** are the summaries. A relationship between two entities is a **fact**, and one between an entity and a chunk is a **provenance relationship**, which records where the entity was found.

If your graph uses other labels or property keys, a small layout file sets KGEval straight.

## What it can measure

The first run needs only your graph. Each input you add after that turns on more metrics:

| Input          | Evaluates                                                               |
| -------------- | ----------------------------------------------------------------------- |
| Graph only     | Uniqueness, connectivity, naming, provenance, consistency, and coverage |
| Graph schema   | Conformance and completeness                                            |
| Ground truth   | Precision, recall, and F1 for facts and entities                        |
| Test questions | Whether the graph can answer each question                              |
| Retrievals     | Retriever precision and recall                                          |
| LLM judge      | Accuracy, resolution, disambiguation, and extraction completeness       |

**The graph alone** covers ten metrics. They catch repeated entities and facts, entities connected to nothing, entities named by a pronoun, and anything that can't be traced to a chunk.

**A schema** says which types and patterns the graph may contain. KGEval reads the `GraphSchema` format of neo4j-graphrag, and `kgeval infer-schema` drafts one if you don't have it.

**A ground truth** lists facts the graph should contain, and gives you precision, recall, and F1:

```yaml title="ground_truth.yaml"
facts:
  - [Lee Kuan Yew, BORN_IN, Singapore]
  - [Lee Kuan Yew, FOUNDED, "People's Action Party"]
  - [Kwa Geok Choo, MARRIED, Lee Kuan Yew]
```

**Test questions** list what your graph should be able to answer, each with the facts its answer needs.

**An LLM judge** handles what rules can't, like whether "IBM" and "International Business Machines" are the same company. It explains each decision, and it works with any model that [LiteLLM](https://docs.litellm.ai/) supports, including one running on your own machine:

```sh
export OPENAI_API_KEY=<api-key>
kgeval run --model openai/<model>
```

To keep the cost down, all but one of the judge's metrics check a sample of at most 100 items. KGEval saves every verdict, so running it again gives the same scores without calling the model.

**Retrievals** record what your retriever returned for each test question. If the graph has a fact and the retriever didn't return it, you know where to look.

The [metrics guide](https://kgeval.github.io/kgeval/guide/metrics/) defines every metric.

## A graph with one of everything wrong

The KGEval repository has an [example notebook](https://github.com/kgeval/kgeval/blob/main/examples/singapore/evaluate.ipynb) with a small graph about Lee Kuan Yew, Singapore's first prime minister. It has one planted defect for every metric. Here's how it scores with no inputs at all:

| Metric                    | Score | Failed                      |
| ------------------------- | ----: | --------------------------- |
| entity_uniqueness         | 90.0% | 1 / 10 entities with a name |
| entity_connectivity       | 90.9% | 1 / 11 entities             |
| entity_naming             | 81.8% | 2 / 11 entities             |
| entity_provenance         | 90.9% | 1 / 11 entities             |
| fact_uniqueness           | 90.9% | 1 / 11 facts                |
| fact_provenance           | 90.9% | 1 / 11 facts                |
| vocabulary_uniqueness     | 85.7% | 2 / 14 vocabulary terms     |
| property_type_consistency | 92.3% | 1 / 13 property values      |
| embedding_consistency     | 80.0% | 1 / 5 expected embeddings   |
| extraction_coverage       | 80.0% | 1 / 5 chunks                |

Add a ground truth and test questions, and KGEval finds a fact that the extraction missed:

```text
- 'What did Lee Kuan Yew co-found?': the graph lacks "Lee Kuan Yew" -[:FOUNDED]-> "Lee & Lee"
```

My favorite needs a judge. It's a node that stands for both a school and a person:

```text
- "Raffles" (Organization) stands for more than one thing: The first chunk uses "Raffles" as part of the school name Raffles Institution, while the second uses it to refer to the person who founded Singapore, so they are not the same specific thing.
```

## Keep it from getting worse

Set a minimum score, and `kgeval run` exits with status 1 when a metric falls below it. That's all you need to fail a CI job:

```sh
kgeval run -t entity_uniqueness=0.98 -t fact_provenance=0.95
```

To find out whether a new prompt or model helped, evaluate the graph before and after, then compare the two reports:

```sh
kgeval run --metadata model=<base-model> --format json -o base.json
kgeval run --metadata model=<head-model> --format json -o head.json
kgeval compare base.json head.json
```

You'll see how each score moved, which findings are new, and which are gone. Findings are matched by their content and not by ID, so this works even when you rebuild the graph from scratch.

## Where to go next

To evaluate your own graph from start to finish, follow [How to Evaluate a Neo4j Knowledge Graph With KGEval](/evaluate-neo4j-knowledge-graph-with-kgeval/). The full guide is in the [KGEval documentation](https://kgeval.github.io/kgeval/), and the source code is on [GitHub](https://github.com/kgeval/kgeval).
