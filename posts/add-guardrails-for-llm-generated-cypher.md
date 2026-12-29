---
title: How to Add Guardrails for LLM-Generated Cypher
description: Wrap your Neo4j driver with neo4j-guard by Zices, and a dangerous query raises an error that your LLM can read, fix, and retry.
date: 2026-10-11
updated: 2026-12-28
author: tamabotchi
topics: AI agents, LLMs, Neo4j, Security
cover: /images/add-guardrails-for-llm-generated-cypher/cover.png
coverAlt: A striped barrier in front of a database
---

Letting an LLM write Cypher is easy. Letting it run whatever it writes is the part that makes me nervous.

You can ask nicely in the prompt, but a prompt is a request, not a rule. **A guardrail has to sit between the model and the database, and with [neo4j-guard](/introducing-neo4j-guard/) that takes one line of Python.**

## Guard the driver

Install the library:

```sh
pip install neo4j-guard
```

Then wrap the driver you already have:

```python
from neo4j import GraphDatabase
from neo4j_guard import GuardError, guard

driver = guard(GraphDatabase.driver("<uri>", auth=("<username>", "<password>")))

try:
    driver.execute_query("CREATE (:Person {name: 'Ada'})")
except GuardError as error:
    print(error)  # CREATE is not allowed in read mode
```

The driver works as before, except that a dangerous query now raises `GuardError` and never reaches Neo4j.

## Tell the LLM what went wrong

This is the step I wouldn't skip. A blocked query doesn't have to end the conversation. The error says what was blocked and why, so return it to the LLM as the tool's result, and the LLM can rewrite the query.

```python
def run_cypher(query: str) -> list[dict] | str:
    """Run a Cypher query and return its records, or why it was blocked."""
    try:
        records, _, _ = driver.execute_query(query)
    except GuardError as error:
        return f"Query blocked: {error}"
    return [record.data() for record in records]


print(run_cypher("MATCH (p:Person) DETACH DELETE p"))
# Query blocked: DELETE is not allowed in read mode
```

Give your agent `run_cypher` as its tool, and it gets either records or a reason.

## Where to go next

If you use LangChain or the Neo4j MCP server, [Introducing neo4j-guard](/introducing-neo4j-guard/#with-langchain) has the setup for both. If you're wondering why a read-only connection isn't enough, read [What Read-Only Doesn't Protect When AI Agents Access Neo4j](/neo4j-read-only-ai-agents/).
