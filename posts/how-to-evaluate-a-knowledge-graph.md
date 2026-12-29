---
title: "How to Evaluate a Knowledge Graph: Metrics, Methods, and Tools"
description: What makes a knowledge graph good, the five ways to measure it, and how to run all of them on a Neo4j graph with KGEval by Zices.
date: 2026-11-24
updated: 2026-12-28
author: tamabotchi
topics: Data quality, Knowledge graphs, Neo4j, RAG
cover: /images/how-to-evaluate-a-knowledge-graph/cover.png
coverAlt: A magnifying glass over a knowledge graph
---

Is your knowledge graph any good? It's tempting to answer that by scrolling around until the graph [looks right](/knowledge-graphs-easy-to-build-hard-to-trust/).

**A good graph is one that serves the application reading it, and you can measure that.** Some of it takes simple rules. The rest takes something to compare with, whether that's a schema, a list of known facts, or a judge who reads the source.

This post covers what to measure, the five ways to measure it, and how to run them all on a Neo4j graph with [KGEval](/introducing-kgeval/), an open-source evaluation framework.

## What "good" means

Researchers have split data quality into a lot of dimensions. One [survey by Zaveri et al.](https://www.semantic-web-journal.net/content/quality-assessment-linked-data-survey) counts 18. Five of them matter for a graph that a language model builds from documents:

| Dimension    | Question it answers                                 | Example of a defect                                            |
| ------------ | --------------------------------------------------- | -------------------------------------------------------------- |
| Accuracy     | Are the facts true to the source text?              | A fact that no document states                                 |
| Completeness | Does the graph contain everything it should?        | A fact that a document states but the graph lacks              |
| Consistency  | Does the graph follow its schema and its own rules? | A birth date stored as text on one person and a date on others |
| Uniqueness   | Does each thing appear in the graph only once?      | The same person stored as two nodes                            |
| Provenance   | Can each fact be traced to its source?              | An entity linked to no chunk of text                           |

If you've searched for "knowledge graph evaluation" before, you may have found mean reciprocal rank and Hits@k. Those measure how well a model predicts missing links, which is a different job. This post is about the graph itself.

## Five ways to measure it

| Method                  | Needs                                        | Measures                                   |
| ----------------------- | -------------------------------------------- | ------------------------------------------ |
| Rule-based checks       | Only the graph                               | Uniqueness, consistency, and provenance    |
| Schema validation       | A schema                                     | Consistency and completeness               |
| Ground truth comparison | A list of the facts the graph should contain | Accuracy and completeness                  |
| Test questions          | Questions with the facts their answers need  | Completeness for the questions that matter |
| Judgment                | A person or a language model                 | Accuracy, uniqueness, and completeness     |

**Rule-based checks** need nothing but the graph, and they're cheap enough to run after every build. They catch defects with a recognizable shape, like two entities with the same name, or an entity called "He".

**Schema validation** checks the graph against the types and patterns you allow. If `BORN_IN` should connect a `Person` to a `Location`, anything else is a defect. It works the other way too. A type you declared and never see points to something the extraction misses.

**A ground truth** is a list of facts the graph should contain. Compare the two, and you get precision, the share of the graph's facts that are on the list, and recall, the share of the list that's in the graph. F1 combines them. Writing a list for every document is expensive, so cover a few representative documents and compare only the facts that came from those.

**Test questions** are the questions your users will ask, each with the facts its answer needs. If I could write only one input by hand, it would be this one, because it measures completeness where it matters most.

**Judgment** covers what you can only tell by reading, like whether a chunk really supports a fact. Traditionally, people read a random sample. With 100 facts, the 95% confidence interval is at most about 10 points on either side of the score. A language model can judge instead: [Zheng et al.](https://arxiv.org/abs/2306.05685) found that strong LLM judges agreed with human preferences over 80% of the time, about as often as people agree with each other.

## Try it on a real graph

KGEval runs all five. Start with the rules, and add the others when you need them. The examples come from KGEval's [example notebook](https://github.com/kgeval/kgeval/blob/main/examples/singapore/evaluate.ipynb), a small graph about Lee Kuan Yew with one planted defect for every metric.

### Step 1: Run the rule-based checks

```sh
pip install kgeval
kgeval run
```

KGEval reads the graph through a read-only session and runs ten metrics. Each one reports the share that passed, and lists every defect with the IDs involved:

```text
### entity_naming: 2 of 11 entities failed

- "He" (PERSON) is named by a pronoun
  - nodes: `4:9e64…:11`
```

### Step 2: Check it against a schema

If you don't have a schema, draft one from the graph. The draft copies the graph's mistakes, so read it and remove them before you use it:

```sh
kgeval infer-schema -o schema.yaml
kgeval run --schema schema.yaml
```

Now you'll see facts that break the rules:

```text
- "Raffles" (Organization) -[:FOUNDED]-> "Singapore" (Location): pattern (Organization)-[:FOUNDED]->(Location) is not declared
```

### Step 3: Compare it with a ground truth

Write down the facts that a few documents state, and list those documents, so KGEval compares only what came from them:

```yaml title="ground_truth.yaml"
facts:
  - [Lee Kuan Yew, BORN_IN, Singapore]
  - [Lee Kuan Yew, FOUNDED, "People's Action Party"]
  - [Lee Kuan Yew, FOUNDED, "Lee & Lee"]
  - [Kwa Geok Choo, MARRIED, Lee Kuan Yew]
documents:
  - {fileName: singapore.txt}
symmetric_relationship_types: [MARRIED]
```

```sh
kgeval run --ground-truth ground_truth.yaml
```

You get precision, recall, and F1, along with every fact the graph lacks:

```text
- the graph lacks the ground truth fact "Lee Kuan Yew" -[:FOUNDED]-> "Lee & Lee"
```

Names match regardless of case, accents, punctuation, and spacing. For names that differ in other ways, such as "LKY", add `aliases`.

### Step 4: Ask it some questions

List what your application must be able to answer:

```yaml title="questions.yaml"
- text: What did Lee Kuan Yew co-found?
  supporting_facts:
    - [Lee Kuan Yew, FOUNDED, "People's Action Party"]
    - [Lee Kuan Yew, FOUNDED, "Lee & Lee"]
- text: When was Lee Kuan Yew born?
  supporting_entities: [Lee Kuan Yew]
```

```sh
kgeval run --questions questions.yaml
```

The `competency` metric reports the share of questions the graph can answer, and names the missing fact for each one it can't.

### Step 5: Add a judge

Name a model as `provider/model`. Any model that [LiteLLM](https://docs.litellm.ai/) supports works, including one you run yourself:

```sh
export OPENAI_API_KEY=<api-key>
kgeval run --model openai/<model>
```

Six metrics now check what rules can't, and each finding comes with the judge's reason:

```text
- the chunks do not support "Kwa Geok Choo" (Person) -[:KNOWS]-> "Kwa Geok Choo" (Person): The chunk only states that Kwa Geok Choo married Lee Kuan Yew and does not mention or imply that she knows herself.
```

All but one of them check a sample of at most 100 items, so a bigger graph doesn't mean a much bigger bill. KGEval saves every verdict, so running it again gives the same scores.

### Step 6: Check the retriever

When an answer is wrong, either the graph lacks a fact or the retriever missed it. To find out which, record the element IDs your retriever returns for each question, in rank order:

```json title="retrievals.json"
{
  "What did Lee Kuan Yew co-found?": ["4:9e64…:4", "5:9e64…:12"],
  "When was Lee Kuan Yew born?": ["4:9e64…:4"]
}
```

```sh
kgeval run --questions questions.yaml --retrievals retrievals.json
```

Read the result together with `competency`. If `competency` fails, the extraction missed a fact. If it passes and `retrieval_recall` fails, the graph has the fact and the retriever missed it.

### Step 7: Do it on every build

A graph that's good today can get worse with the next prompt change. Set minimum scores, and `kgeval run` exits with status 1 when one isn't met:

```sh
kgeval run -t entity_uniqueness=0.98 -t fact_recall=0.9 --ground-truth ground_truth.yaml
```

To see what a change did, compare the reports from before and after:

```sh
kgeval run --metadata model=<base-model> --format json -o base.json
kgeval run --metadata model=<head-model> --format json -o head.json
kgeval compare base.json head.json
```

## Which metric answers your question?

| Question                                        | Method                        | KGEval metrics                            |
| ----------------------------------------------- | ----------------------------- | ----------------------------------------- |
| Does each entity appear only once?              | Rule-based checks, judgment   | `entity_uniqueness`, `entity_resolution`  |
| Are the facts supported by the source text?     | Judgment, rule-based checks   | `fact_accuracy`, `fact_provenance`        |
| Does the graph contain every fact it should?    | Ground truth, judgment        | `fact_recall`, `extraction_completeness`  |
| Does the graph follow its schema?               | Schema validation             | `entity_conformance`, `fact_conformance`  |
| Can the graph answer the users' questions?      | Test questions                | `competency`                              |
| Does the retriever find the facts it needs?     | Test questions and retrievals | `retrieval_recall`, `retrieval_precision` |
| Did a change to the pipeline make things worse? | Comparison of builds          | Every metric, through `kgeval compare`    |

If you only have time for one thing, I'd run the rule-based checks. They take one command, and they'll probably find something.

## Where to go next

For the same steps in more depth, follow [How to Evaluate a Neo4j Knowledge Graph With KGEval](/evaluate-neo4j-knowledge-graph-with-kgeval/). When you've found some defects, read [12 Common Knowledge Graph Quality Issues and How to Fix Them](/common-knowledge-graph-quality-issues/). The [metrics guide](https://kgeval.github.io/kgeval/guide/metrics/) lists every metric.
