---
title: How to Evaluate a Neo4j Knowledge Graph With KGEval
description: A step-by-step tutorial that takes you from your first report to an LLM judge, a retriever check, and a quality gate in CI, with KGEval by Zices.
date: 2026-11-24
updated: 2026-12-28
author: tamabotchi
topics: Data quality, Knowledge graphs, Neo4j, RAG
cover: /images/evaluate-neo4j-knowledge-graph-with-kgeval/cover.png
coverAlt: A database next to a report with score bars
---

You built a knowledge graph with a language model, and it's sitting in Neo4j. It has nodes. It has relationships. You have no idea how many of them are wrong.

**This tutorial takes you from installing [KGEval](/introducing-kgeval/) to a check in CI that fails when your graph gets worse.** KGEval is an open-source Python framework that scores a graph on up to 29 metrics and lists every defect with the IDs of the nodes and relationships involved.

You can stop after Step 5 and already have a useful report. Steps 6 to 9 each add an input that turns on more metrics.

## Before you start

You'll need Python 3.11 or later, and a knowledge graph in Neo4j 5.10 or later or in Neo4j Aura. The LLM judge in Step 8 also needs an API key, or a model running on your own machine.

## Step 1: Install KGEval

```sh
pip install kgeval
```

Check that it works, and list every metric:

```sh
kgeval --version
kgeval metrics
```

## Step 2: Connect to your database

KGEval reads the connection from environment variables:

| Variable         | Default                  | Description                                             |
| ---------------- | ------------------------ | ------------------------------------------------------- |
| `NEO4J_URI`      | `neo4j://localhost:7687` | The connection URI                                      |
| `NEO4J_USERNAME` | `neo4j`                  | The username                                            |
| `NEO4J_PASSWORD` | None                     | The password, or none to connect without authentication |
| `NEO4J_DATABASE` | The server's default     | The database to read                                    |

```sh
export NEO4J_URI=<uri>
export NEO4J_USERNAME=<username>
export NEO4J_PASSWORD=<password>
```

For Neo4j Aura, use the `neo4j+s://` URI from the instance's connection details. In a terminal, KGEval asks for anything that's missing, so you can also skip this step.

## Step 3: Run your first evaluation

```sh
kgeval run
```

KGEval loads the graph through a read-only session, runs ten metrics that need nothing but the graph, and prints a report. To keep the report, write it to a file:

```sh
kgeval run -o report.md
kgeval run --format json -o report.json
```

I'd save the JSON version even if you don't need it yet, because Step 11 uses it to compare builds.

## Step 4: Read the report

These examples come from KGEval's [example notebook](https://github.com/kgeval/kgeval/blob/main/examples/singapore/evaluate.ipynb), a small graph about Lee Kuan Yew with one planted defect for every metric. I've shortened the element IDs.

The report opens with how KGEval read your graph:

```text
- Graph: 19 nodes (11 entities, 7 lexical nodes, 1 community node, 0 other nodes) and 40 relationships (11 facts, 14 provenance relationships)
- Layout: lexical_labels=Chunk, Document; community_labels=__Community__; base_labels=__Entity__; name_keys=name, title, id; text_keys=text, content; description_keys=fact, description, summary
```

Entities are the things the graph is about. Lexical nodes are the documents and chunks they came from, and community nodes are summaries. A relationship between two entities is a fact, and one between an entity and a chunk is a provenance relationship. If these counts look wrong, see [Troubleshooting](#troubleshooting) before you trust the scores.

Then come the scores, each the share that passed:

| Metric            | Score | Failed                      |
| ----------------- | ----: | --------------------------- |
| entity_uniqueness | 90.0% | 1 / 10 entities with a name |
| entity_naming     | 81.8% | 2 / 11 entities             |
| fact_uniqueness   | 90.9% | 1 / 11 facts                |

Last come the findings, which are the part you'll act on:

```text
### entity_uniqueness: 1 of 10 entities with a name failed

- 2 entities share the normalized name 'lee kuan yew': "Lee Kuan Yew" (Person), "lee kuan yew" (Person)
  - nodes: `4:9e64…:4`, `4:9e64…:9`
```

## Step 5: Look at the nodes

Paste the IDs from a finding into Neo4j Browser:

```cypher
MATCH (n) WHERE elementId(n) IN ['4:9e64…:4', '4:9e64…:9'] RETURN n
```

## Step 6: Add a schema

A schema says which node types, relationship types, and patterns the graph may contain. KGEval reads the `GraphSchema` format of neo4j-graphrag, so a schema you wrote for `SimpleKGPipeline` works as it is. If you don't have one, draft it from the graph:

```sh
kgeval infer-schema -o schema.yaml
```

The draft copies the graph's mistakes, such as a `PERSON` type next to `Person`. Read it, remove them, and then use it:

```sh
kgeval run --schema schema.yaml
```

## Step 7: Add a ground truth and test questions

A ground truth lists facts the graph should contain. You don't have to cover everything. List a few documents under `documents`, and KGEval compares only the facts extracted from them. Use `aliases` for other names of the same thing:

```yaml title="ground_truth.yaml"
facts:
  - [Lee Kuan Yew, BORN_IN, Singapore]
  - [Lee Kuan Yew, FOUNDED, "People's Action Party"]
  - [Lee Kuan Yew, FOUNDED, "Lee & Lee"]
documents:
  - {fileName: singapore.txt}
aliases:
  Lee Kuan Yew: [LKY, Harry Lee]
```

Test questions are what your application must answer, with the facts each answer needs:

```yaml title="questions.yaml"
- text: What did Lee Kuan Yew co-found?
  supporting_facts:
    - [Lee Kuan Yew, FOUNDED, "People's Action Party"]
    - [Lee Kuan Yew, FOUNDED, "Lee & Lee"]
```

If you'd rather not start from a blank page, `kgeval draft-questions --model openai/<model> -o questions.yaml` drafts some for you to review.

Then run both:

```sh
kgeval run --ground-truth ground_truth.yaml --questions questions.yaml
```

You now get precision, recall, and F1 for facts and entities, plus `competency`, the share of questions the graph can answer. Names match regardless of case, accents, punctuation, and spacing, so write them the way a person would.

## Step 8: Add an LLM judge

Some things can't be checked with rules, like whether a chunk really supports a fact. Six metrics ask a language model. Name it as `provider/model`:

```sh
export OPENAI_API_KEY=<api-key>
kgeval run --model openai/<model>
```

I'd pick a judge from a different family than the model that built your graph, because a model tends to accept its own mistakes. KGEval works with every provider in the [LiteLLM provider list](https://docs.litellm.ai/docs/providers). For a model on your own vLLM server, give the server's URL instead of an API key:

```sh
kgeval run --model hosted_vllm/<model> --model-base-url <base-url>
```

Each finding includes the judge's reason, so you can disagree with it:

```text
- the chunks do not support the node types of "Fitzwilliam College" (Person): The chunk describes Fitzwilliam College as a place where Lee studied law, not as a person.
```

All but one of these metrics check a sample of at most 100 items, which keeps the cost down on large graphs. Change that with `--sample-size`. KGEval saves every verdict in the `.kgeval_cache` folder, so running it again gives the same scores without calling the model.

## Step 9: Evaluate your retriever

Record the element IDs your retriever returns for each test question, in rank order:

```json title="retrievals.json"
{
  "What did Lee Kuan Yew co-found?": ["4:9e64…:4", "5:9e64…:12"]
}
```

```sh
kgeval run --questions questions.yaml --retrievals retrievals.json
```

`retrieval_recall` tells you whether the retriever returned the facts each answer needs, and `retrieval_precision` whether what it returned was needed.

Read them next to `competency`. If `competency` fails, the graph lacks a fact. If `competency` passes and `retrieval_recall` fails, the graph has the fact and the retriever missed it.

## Step 10: Run it in CI

Set a minimum score with `-t`. When a metric falls below it, `kgeval run` exits with status 1, and that fails the job:

```sh
kgeval run -t entity_uniqueness=0.98 -t fact_provenance=0.95
```

This GitHub Actions workflow checks the graph on every push, with the connection stored in repository secrets:

```yaml title=".github/workflows/kgeval.yml"
name: Evaluate knowledge graph
on: [push]

jobs:
  evaluate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-python@v7
        with:
          python-version: "3.12"
      - run: pip install kgeval
      - run: kgeval run --ground-truth ground_truth.yaml -t entity_uniqueness=0.98 -t fact_recall=0.9
        env:
          NEO4J_URI: ${{ secrets.NEO4J_URI }}
          NEO4J_USERNAME: ${{ secrets.NEO4J_USERNAME }}
          NEO4J_PASSWORD: ${{ secrets.NEO4J_PASSWORD }}
```

## Step 11: Compare two builds

When you change the extraction prompt or the model, evaluate the graph before and after:

```sh
kgeval run --metadata model=<base-model> --format json -o base.json
kgeval run --metadata model=<head-model> --format json -o head.json
kgeval compare base.json head.json --max-drop 0.01
```

The comparison opens with a verdict, REGRESSED or NO REGRESSION, then shows how each score moved, and which findings are new or resolved. It exits with status 1 on a regression. `--max-drop` allows for the small changes you get whenever an LLM rebuilds a graph.

## Do it all in Python

The Python API runs the same evaluation, and reads the same environment variables:

```python
import kgeval

graph = kgeval.load_neo4j()
report = kgeval.evaluate(
    graph,
    schema=kgeval.load_schema("schema.yaml"),
    ground_truth=kgeval.load_ground_truth("ground_truth.yaml"),
    questions=kgeval.load_questions("questions.yaml"),
    model="openai/<model>",
)
print(report.to_markdown())
```

Each result holds its score and findings:

```python
result = report["entity_uniqueness"]
print(f"{result.score:.1%} of {result.evaluated} {result.unit} pass")
for finding in result.findings:
    print(finding.message, finding.node_ids)
```

To put it in a test suite, give a metric a threshold and pass it to `assert_passes`. When the score is too low, the test fails and shows the report:

```python
def test_entities_are_unique():
    graph = kgeval.load_neo4j()
    kgeval.assert_passes(graph, [kgeval.EntityUniqueness(threshold=0.98)])
```

## If your graph has its own layout

KGEval recognizes the labels that common graph builders use, so these need no configuration:

| Graph builder           | How KGEval reads it                                                                         |
| ----------------------- | ------------------------------------------------------------------------------------------- |
| Neo4j LLM Graph Builder | Chunks and documents as lexical nodes, and `__Entity__` entities named by `id`              |
| neo4j-graphrag          | Chunks and documents as lexical nodes, and `__Entity__` and `__KGBuilder__` entities        |
| LangChain               | Documents as lexical nodes, and entities named by `id`                                      |
| Graphiti                | Episodes as lexical nodes, relationship types from `RELATES_TO`, and expired facts left out |

For anything else, write a layout file with only the fields that differ:

```yaml title="layout.yaml"
lexical_labels: [Passage]
name_keys: [label]
text_keys: [body]
```

```sh
kgeval run --layout layout.yaml
```

## Troubleshooting

**The counts in the report look wrong.** KGEval detected a different layout than your graph uses. Check the layout line, and pass a layout file with the right labels and property keys.

**A metric is skipped.** It had nothing to evaluate, and the report gives the reason. The provenance metrics, for example, need a graph with chunks.

**A threshold names a metric that isn't enabled.** The metric needs an input you haven't given. `--threshold fact_recall=0.9` requires `--ground-truth`.

**KGEval exits with status 2.** That's an error, and not a low score. Run it again with `--verbose` to see what happened.

**The retrievals are rejected.** Element IDs belong to one database, so the retrievals have to come from the same database that KGEval evaluates.

**The judge gives no usable verdicts.** Small local models judge most reliably with structured outputs and with thinking turned off.

## Command cheat sheet

| Task                        | Command                                                              |
| --------------------------- | -------------------------------------------------------------------- |
| Evaluate a graph            | `kgeval run`                                                         |
| List every metric           | `kgeval metrics`                                                     |
| Draft a schema              | `kgeval infer-schema -o schema.yaml`                                 |
| Validate against a schema   | `kgeval run --schema schema.yaml`                                    |
| Compare with a ground truth | `kgeval run --ground-truth ground_truth.yaml`                        |
| Check test questions        | `kgeval run --questions questions.yaml`                              |
| Evaluate a retriever        | `kgeval run --questions questions.yaml --retrievals retrievals.json` |
| Evaluate with an LLM judge  | `kgeval run --model openai/<model>`                                  |
| Run one metric              | `kgeval run -m entity_uniqueness`                                    |
| Fail below a threshold      | `kgeval run -t entity_uniqueness=0.98`                               |
| Write a JSON report         | `kgeval run --format json -o report.json`                            |
| Compare two reports         | `kgeval compare base.json head.json`                                 |

## Where to go next

Now that you have findings, read [12 Common Knowledge Graph Quality Issues and How to Fix Them](/common-knowledge-graph-quality-issues/). The full guide is in the [KGEval documentation](https://kgeval.github.io/kgeval/), and the source code is on [GitHub](https://github.com/kgeval/kgeval).
