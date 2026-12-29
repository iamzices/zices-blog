---
title: 12 Common Knowledge Graph Quality Issues and How to Fix Them
description: What goes wrong when an LLM builds your knowledge graph, from duplicate entities to unsupported facts, and how to fix what KGEval by Zices finds.
date: 2026-11-24
updated: 2026-12-28
author: tamabotchi
topics: Data quality, Knowledge graphs, LLMs, Neo4j
cover: /images/common-knowledge-graph-quality-issues/cover.png
coverAlt: A knowledge graph with a broken link, a duplicate node, and an isolated node
---

Language models make the same mistakes over and over when they build a knowledge graph. That's good news, because it means you can learn what to look for.

The bad news is that almost none of these mistakes raises an error. **You find out when your application gives a wrong answer, unless you go looking first.**

So let's go looking. The graph in this post comes from the [example notebook](https://github.com/kgeval/kgeval/blob/main/examples/singapore/evaluate.ipynb) of [KGEval](/introducing-kgeval/), an open-source evaluation framework. It's a small graph about Lee Kuan Yew, Singapore's first prime minister, with one planted defect for every metric. Every finding below is real KGEval output.

To check your own graph while you read:

```sh
pip install kgeval
kgeval run
```

That covers everything that needs only the graph. Some issues also need a schema, a ground truth, or an LLM judge, and I'll say so when they do.

## Problems with entities

### 1. Duplicate entities

Lee Kuan Yew is in the example graph twice, once in lowercase. The model reads one chunk at a time and names things its own way in each, so the same person ends up as two nodes. Each node holds only some of the facts, and a retriever that finds one of them finds only part of what you know.

Names that match after normalization are easy to catch, and `entity_uniqueness` does it:

```text
- 2 entities share the normalized name 'lee kuan yew': "Lee Kuan Yew" (Person), "lee kuan yew" (Person)
```

The harder duplicates have names that aren't alike at all, like "IBM" and "International Business Machines". For those, you need an LLM judge and the `entity_resolution` metric.

Either way, the fix is to merge the nodes with [`apoc.refactor.mergeNodes`](https://neo4j.com/docs/apoc/current/overview/apoc.refactor/apoc.refactor.mergeNodes/), which moves the relationships to the node you keep. Each finding gives you the element IDs:

```cypher
MATCH (keep) WHERE elementId(keep) = '4:9e64…:4'
MATCH (duplicate) WHERE elementId(duplicate) = '4:9e64…:9'
CALL apoc.refactor.mergeNodes([keep, duplicate], {properties: 'discard', mergeRels: true})
YIELD node
RETURN node
```

To stop new ones, add an [entity resolution](/entity-resolution/) step to your pipeline. The neo4j-graphrag graph builder has resolvers for this.

### 2. Pronouns and other non-entities

One node in the graph is called "He". Another has no name at all. In your own graph, you might also find one called "1923".

This often starts at a chunk boundary. The name is in one chunk, the pronoun is in the next, and the model treats the pronoun as a thing of its own. Facts about a real person then collect on a node where no query will find them.

`entity_naming` finds pronouns, bare values, and missing names:

```text
- "He" (PERSON) is named by a pronoun
- unnamed (Organization) has no non-blank string in name, title, id
```

Read the source chunk, and merge the node into the entity it refers to. Then tell the model to use full names, and overlap your chunks so a pronoun and its name stay together.

### 3. Ambiguous entities

This is the opposite of a duplicate, and I think it's harder to spot. In the example graph, "Raffles" is both Raffles Institution, a school, and Sir Stamford Raffles, the founder of modern Singapore. Ask about the school, and you might get facts about the man.

It happens when the model shortens a name, or when a resolution step [merges entities by name alone](/apple-entity-disambiguation/). A rule won't catch it, because there's only one node and nothing about it looks wrong. An LLM judge can, by checking whether the entity means the same thing in every chunk. That's what `entity_disambiguation` does:

```text
- "Raffles" (Organization) stands for more than one thing: The first chunk uses "Raffles" as part of the school name Raffles Institution, while the second uses it to refer to the person who founded Singapore, so they are not the same specific thing.
```

Split it into one node per meaning, and move each relationship to the right one. From then on, resolve entities by type and context, and not only by name.

### 4. Wrong entity types

Fitzwilliam College is a `Person` in the example graph.

[Without a schema](/ontology-first-or-data-first/), the model picks types freely, and it can pick up the wrong cue. You won't notice until a query filters by type and the college isn't in the results.

With an LLM judge, `node_type_accuracy` checks each type against the source text:

```text
- the chunks do not support the node types of "Fitzwilliam College" (Person): The chunk describes Fitzwilliam College as a place where Lee studied law, not as a person.
```

If you have a schema, `entity_conformance` finds types that aren't allowed. It doesn't flag this one, though, because `Person` is a perfectly valid type. It's just the wrong one.

To fix it, replace the label:

```cypher
MATCH (n:Person) WHERE elementId(n) = '<element-id>'
SET n:Organization
REMOVE n:Person
```

To prevent it, give the model a schema that lists the allowed types and describes each one.

### 5. Isolated entities

"Marina Bay Sands" is in the graph, and it's connected to nothing. No query that follows relationships will ever reach it.

Either the model recognized the entity and none of its relationships, or something removed them later. `entity_connectivity` finds entities that are in no fact:

```text
- "Marina Bay Sands" (Landmark) is in no fact with another entity
```

Extract the source chunk again to recover the relationships. If you don't need the entity, delete it.

## Problems with facts

### 6. Unsupported facts

In the example graph, Kwa Geok Choo `KNOWS` herself. It's a funny one, but this is the issue I'd worry about most. The graph states something its source doesn't, and the wrong answers look as reliable as the right ones.

Language models do this when they [add a fact that sounds plausible](/how-llms-invent-relationships/), reverse a relationship, or attach a fact to the wrong entity. With an LLM judge, `fact_accuracy` checks each fact against its chunks:

```text
- the chunks do not support "Kwa Geok Choo" (Person) -[:KNOWS]-> "Kwa Geok Choo" (Person): The chunk only states that Kwa Geok Choo married Lee Kuan Yew and does not mention or imply that she knows herself.
```

With a ground truth, `fact_precision` catches it too, because the fact isn't on your list.

Delete the fact, or correct it. Then tell the model to extract only what the text states, and limit it to the relationship types in your schema.

### 7. Missing facts

The source says that Lee Kuan Yew co-founded the law firm Lee & Lee. The graph doesn't.

Long chunks are one cause. In the [GraphRAG paper](https://arxiv.org/abs/2404.16130), GPT-4 found almost twice as many entity references in chunks of 600 tokens as in chunks of 2,400. Facts also disappear when an extraction call fails, or when your schema has no type for them.

A missing fact leaves nothing to look at, so you have to compare the graph with something. An LLM judge can read the chunks, and `extraction_completeness` lists the facts they state and the graph lacks. A ground truth gives you `fact_recall`, which does the same for your own list. Test questions give you `competency`, which finds the questions the graph can't answer.

With nothing but the graph, `extraction_coverage` still finds chunks that gave you no entities. Here's one finding from the judge and one from that check:

```text
- "Lee Kuan Yew was born in Singapore. He co-founded the Peopl…" (Chunk) states that "Lee Kuan Yew" co-founded "Lee & Lee", but no entity extracted from it is named "Lee & Lee"
- no entity was extracted from "Table of contents" (Chunk)
```

The second one isn't a problem. A table of contents states no facts.

For the chunks that do matter, run the extraction again. Use smaller chunks from then on, and ask the model a second time whether it missed anything.

### 8. Duplicate facts

Lee Kuan Yew was born in Singapore once. The graph says so twice.

That happens when several chunks state the same fact and each creates a relationship, or when a document is imported twice. Your counts go up, and your retriever returns the same fact several times. `fact_uniqueness` finds facts with the same source, relationship type, and target:

```text
- 2 facts repeat "Lee Kuan Yew" (Person) -[:BORN_IN]-> "Singapore" (Location)
```

I'd call this the easiest one on the list to prevent. Delete the extras, and write relationships with `MERGE` instead of `CREATE`.

## Problems with names and rules

### 9. Inconsistent vocabulary

To Neo4j, `FOUNDED` and `Founded` are two different relationship types. So are `ATTENDED` and `STUDIED_AT`, even when they mean the same thing. A query for one misses everything stored under the other.

With no fixed vocabulary, every extraction call invents its own. `vocabulary_uniqueness` finds the spelling variants, and with an LLM judge, `vocabulary_resolution` finds the synonyms:

```text
- PERSON spells the node type Person differently
- Founded spells the relationship type FOUNDED differently
- STUDIED_AT means the same as the relationship type ATTENDED: Both connect a person to an educational institution to indicate attendance or study.
```

Pick one name, and rename the rest. For relationship types, use [`apoc.refactor.setType`](https://neo4j.com/docs/apoc/current/overview/apoc.refactor/apoc.refactor.setType/):

```cypher
MATCH ()-[r:Founded]->()
CALL apoc.refactor.setType(r, 'FOUNDED')
YIELD output
RETURN count(output)
```

For labels, add the right one and remove the variant. To keep it that way, give the model a schema with a closed list of types.

### 10. Schema violations

Here the graph breaks its own rules. It has patterns the schema doesn't declare, entities without a declared property, or a person with two birthplaces. It can go the other way too, when the schema declares a type that the graph never uses.

Models don't always follow the schema they're given, and other code may write to the graph as well. A type that's never used usually means the extraction misses a whole kind of fact.

Give KGEval your schema, and `entity_conformance` and `fact_conformance` check what's in the graph, while `property_completeness` and `schema_completeness` check what's missing:

```text
- "Raffles" (Organization) -[:FOUNDED]-> "Singapore" (Location): pattern (Organization)-[:FOUNDED]->(Location) is not declared
- "Lee" (Person): declared property born is missing
- no entity has the declared node type Award
```

If you don't have a schema, `kgeval infer-schema` drafts one for you to review.

Don't assume the graph is the one that's wrong. Sometimes the schema is, so fix whichever needs it. After that, [Neo4j constraints](https://neo4j.com/docs/cypher-manual/current/schema/constraints/) can reject invalid writes. Uniqueness constraints work in every edition, and existence and property type constraints need Enterprise Edition.

## Problems with the source

### 11. Missing provenance

Where did this fact come from? If the graph can't tell you, nobody can check the fact, your application can't cite it, and an LLM judge has nothing to read.

You get here when data is added outside the pipeline, or when a cleanup step drops the links between entities and their chunks. `entity_provenance` checks entities, and `fact_provenance` checks facts:

```text
- "Marina Bay Sands" (Landmark) is grounded in no chunk
- no chunk grounds both entities of "lee kuan yew" (Person) -[:FOUNDED]-> "People's Action Party" (Organization)
```

Link the entities back to their chunks, or extract the documents again. When you merge or clean up nodes, keep those links. I'd treat them as part of the data, not as leftovers from the import.

### 12. Inconsistent property types and missing embeddings

In the example graph, one person's birth date is stored as text and the others are stored as dates. A date query skips that person without telling you. Vector search does the same to a node with no embedding.

Language models return text, and pipelines don't always convert it. Embedding calls fail, or someone switches models halfway through. `property_type_consistency` finds the odd types, and `embedding_consistency` finds missing embeddings and unusual dimensions:

```text
- "Kwa Geok Choo" (Person): property born is STRING, while other Person entities hold DATE
- "Table of contents" (Chunk): no embedding under property embedding, while other Chunk nodes have one
```

Convert the values, for example with `date()` for ISO date strings, and compute the missing embeddings with the same model as the rest. If you also declare property types in your schema, the next odd one shows up as a violation.

## All twelve at a glance

| Issue                                              | How to find it with KGEval                                                               | Needs                                          |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------- |
| Duplicate entities                                 | `entity_uniqueness`, `entity_resolution`                                                 | Graph, LLM judge                               |
| Pronouns and other non-entities                    | `entity_naming`                                                                          | Graph                                          |
| Ambiguous entities                                 | `entity_disambiguation`                                                                  | LLM judge                                      |
| Wrong entity types                                 | `node_type_accuracy`, `entity_conformance`                                               | LLM judge, schema                              |
| Isolated entities                                  | `entity_connectivity`                                                                    | Graph                                          |
| Unsupported facts                                  | `fact_accuracy`, `fact_precision`                                                        | LLM judge, ground truth                        |
| Missing facts                                      | `extraction_completeness`, `fact_recall`, `competency`, `extraction_coverage`            | LLM judge, ground truth, test questions, graph |
| Duplicate facts                                    | `fact_uniqueness`                                                                        | Graph                                          |
| Inconsistent vocabulary                            | `vocabulary_uniqueness`, `vocabulary_resolution`                                         | Graph, LLM judge                               |
| Schema violations                                  | `entity_conformance`, `fact_conformance`, `property_completeness`, `schema_completeness` | Schema                                         |
| Missing provenance                                 | `entity_provenance`, `fact_provenance`                                                   | Graph                                          |
| Inconsistent property types and missing embeddings | `property_type_consistency`, `embedding_consistency`                                     | Graph                                          |

If that looks like a lot, I'd start with the rows that need only the graph. That's one command with no setup, and it checks for eight of the twelve.

To check for all of them at once, give KGEval a schema, a ground truth, test questions, and an LLM judge:

```sh
kgeval run --schema schema.yaml --ground-truth ground_truth.yaml --questions questions.yaml --model openai/<model>
```

## Where to go next

To set up those inputs, follow [How to Evaluate a Neo4j Knowledge Graph With KGEval](/evaluate-neo4j-knowledge-graph-with-kgeval/). To learn the methods behind the checks, read [How to Evaluate a Knowledge Graph](/how-to-evaluate-a-knowledge-graph/).
