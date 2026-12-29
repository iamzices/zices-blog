---
title: "Cypher Injection: What SQL Injection Looks Like in a Graph Database"
description: How a search box can delete your customers, why Cypher gives an attacker more room than SQL does, and what to do when a parameter won't fit.
date: 2026-12-29
author: tamabotchi
topics: Neo4j, Security
cover: /images/cypher-injection/cover.png
coverAlt: A syringe of orange liquid next to a small graph with one orange node
---

Somebody types `Ann` into a search box, and your app looks up what Ann bought. The next person types this:

```text
' OR true DETACH DELETE c //
```

Now every customer who ever bought anything is gone. The app did what it always does. It put the text into a query and sent it to Neo4j, and the text turned out to be the second half of a different query.

**Cypher injection works like SQL injection, except that a query that starts out reading can end up deleting, so what people type should never become part of the query.**

## How a search turns into a delete

Cypher is the language that Neo4j understands, the way other databases understand SQL. This is the kind of code that goes wrong:

```python
def purchases(name):
    return driver.execute_query(
        "MATCH (c:Customer)-[:BOUGHT]->(p:Purchase) "
        f"WHERE c.name = '{name}' RETURN c.name, p.item"
    )
```

With the text from the second visitor, the database gets this:

```cypher
MATCH (c:Customer)-[:BOUGHT]->(p:Purchase) WHERE c.name = '' OR true DETACH DELETE c //' RETURN c.name, p.item
```

The first quotation mark ends the name early, so everything after it counts as Cypher. `OR true` matches every customer who has bought something, `DETACH DELETE` removes them along with their connections, and `//` turns the rest of the line into a comment.

I tried five searches on a tiny graph with three customers, who had each bought something, and two employees. I ran them in [Kùzu](https://github.com/kuzudb/kuzu), a small database that speaks Cypher and runs inside a Python script, so there was nothing real to break.

| What I typed                                         | What happened                 |
| ---------------------------------------------------- | ----------------------------- |
| `Ann`                                                | It showed Ann's purchase      |
| `O'Brien`                                            | It failed with a syntax error |
| `' OR true RETURN c.name, p.item //`                 | It showed everyone's purchase |
| `Ann' MATCH (e:Employee) RETURN e.name, e.salary //` | It showed every salary        |
| `' OR true DETACH DELETE c //`                       | It deleted every customer     |

I didn't run these on Neo4j, but [its manual](https://neo4j.com/docs/cypher-manual/current/appendix/cypher-injection/) shows the same kinds of attack, including one that starts as a search by ID and deletes every person in the graph.

Look at the second row again. O'Brien isn't attacking anybody. But if your search breaks when it meets an apostrophe, it can be attacked.

## What's different from SQL

I ran the same attacks on SQLite, a small SQL database, from Python. Showing every customer worked, and so did reading the employee table. Deleting didn't. A `SELECT` can't turn into a `DELETE` partway through, so I had to end it with a semicolon and start a second statement, and Python refused: "You can only execute one statement at a time." Some other databases do allow a second statement, so don't count on that to protect you.

Cypher doesn't need the semicolon. A query is a chain of steps, where each one hands its results to the next, and it's perfectly normal for the chain to go from finding to deleting. That's a big part of what makes Cypher pleasant to write. It also means that anyone who gets into the middle of the chain can finish it however they like.

An attacker doesn't need to see the results either. Neo4j can fetch a web address in the middle of a query with `LOAD CSV`, which is enough to [send your data to somebody else's server](/introducing-neo4j-guard/).

## Send the value separately

Leave a placeholder in the query, and pass the value next to it:

```python
def purchases(name):
    return driver.execute_query(
        "MATCH (c:Customer)-[:BOUGHT]->(p:Purchase) WHERE c.name = $name RETURN c.name, p.item",
        name=name,
    )
```

The database reads the query before it looks at the value, so the value can't change what the query does. When I tried the five searches again, Ann got her purchase, the other four found nobody, and all three customers were still there. O'Brien can use the search now, too.

Don't clean the text yourself by escaping the quotation marks. It's easy to miss a case, and it does nothing for numbers, which don't have any. In a query that ends with `WHERE p.id = ` and whatever was typed, `1 OR 1 = 1 DETACH DELETE p //` works without any quotation marks.

If the search only ever reads, connect with an account that [can only read](/neo4j-read-only-ai-agents/), so a mistake can't delete anything. Neo4j Community Edition doesn't have those accounts, so placeholders matter even more there.

## When a placeholder won't fit

A placeholder can stand for a value, but not for a label, a relationship type, or a property name. `MATCH (p:$role)` is a syntax error. So people who know better go back to pasting, because the text comes from a menu on their own page and nobody can type into a menu.

They don't have to. Anyone can send your server a request without opening the page, and put this in it:

```text
Customer) RETURN p.name UNION MATCH (p:Employee) RETURN p.name //
```

In my test, that listed the employees along with the customers. The simplest fix is to keep a list of the names you allow:

```python
ROLES = {"Customer", "Supplier"}


def names(role):
    if role not in ROLES:
        raise ValueError("Unknown role")
    return driver.execute_query(f"MATCH (p:{role}) RETURN p.name")
```

Neo4j can look up a property by its name with `p[$key]`, and version 5.26 or later also accepts `MATCH (p:$($role))`, with an extra pair of parentheses. Those are safe from injection. But they'll look up any name they're given, `Employee` included, so I'd keep the list anyway. Before version 2025.08, a query with a dynamic label [had to look at every node](https://neo4j.com/docs/cypher-manual/current/clauses/match/), so it can be slow on a large graph.

Watch out for sorting, too. In Kùzu, `ORDER BY $key` ran without an error, but `$key` was only the word "name" and not the property, so every row tied. I asked for the customers in reverse order, and they came back in the order I'd added them. To sort by a column that people choose, check it against a list, and then put it in the query the way `names` does.

## When an LLM writes the query

If people ask questions in plain English and an LLM turns them into Cypher, there's no value to pull out. The whole query is something that a stranger had a hand in. In 2024, LangChain's tool for this got [a security advisory](https://github.com/advisories/GHSA-45pg-36p6-83v9), because a visitor could talk the LLM into writing a query that changed or deleted data.

Placeholders can't help there, so you have to limit what's allowed to run. Along with the account that can only read, check every query before it's sent. [neo4j-guard](/introducing-neo4j-guard/) is an open-source Python library that does the checking, and I gave it the attacks from the first table. It stopped the delete right away. It let the salaries through until I told it that `Employee` was off limits, and it let through the one that shows everyone's purchases, because that's an ordinary query about customers.

So use it as a second lock. If you write the queries yourself, placeholders are the first one.

## Check your own code

List every place where your code runs a query:

```sh
grep -rnE -A 3 "execute_query\(|\.run\(" --include="*.py" .
```

Some matches, such as `subprocess.run(`, have nothing to do with the database. At the others, the query should be plain text with `$` names in it. If there's an `f` in front of the quotation mark, a `+`, or a `.format`, find out where the text comes from. Then open your app and search for O'Brien.

## Where to go next

If an AI agent has your database password, read [What Read-Only Doesn't Protect When AI Agents Access Neo4j](/neo4j-read-only-ai-agents/) for what still gets through. To hand a blocked query back to the LLM so it can try again, read [How to Add Guardrails for LLM-Generated Cypher](/add-guardrails-for-llm-generated-cypher/).
