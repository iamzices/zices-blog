---
title: "Facts Expire: The Problem of Time in Knowledge Graphs"
description: What Wikidata's edit history on the day Elizabeth II died shows about facts that change, and how to update a graph without erasing the past.
date: 2026-12-29
author: tamabotchi
topics: Data quality, Knowledge graphs
cover: /images/facts-expire-knowledge-graphs/cover.png
coverAlt: An hourglass between a person and a crown in a knowledge graph
---

On September 8, 2022, at 3:24 in the afternoon in London, somebody opened Elizabeth II's page on Wikidata and gave her a date of death. Her death hadn't been announced. Three minutes later, another editor took it out.

The announcement came at 6:30 p.m., and [the date was back](https://www.wikidata.org/w/index.php?title=Q9682&action=history&offset=20220908173400&limit=20) within a minute. Three weeks after that, [her death certificate](https://www.bbc.com/news/uk-63078676) was made public. She had died at 3:10 p.m., so the edit that got removed had been correct.

**Most facts are true only for a while, and a knowledge graph that doesn't record when slowly fills up with things that used to be true.**

## Fifteen countries in one evening

Elizabeth II was the head of state of 15 countries, so when she died, 15 facts expired at once. I went through the public edit history of each country's page to see how long Wikidata's volunteers took to catch up.

The United Kingdom was updated 24 minutes after the announcement. The last one, Saint Vincent and the Grenadines, was done after three hours. For [volunteers](/how-wikidata-stays-usable/), that's impressive.

But there were two ways of doing it. On four pages, an editor gave Elizabeth an end date and added Charles III as a new entry. On the other eleven, they replaced her name with his.

Both give the right answer if you ask who the head of state is now. Only the first can tell you who it was in 1999. Four of the eleven were repaired later, two of them after more than two years. "This should have been added as a new value instead," wrote the editor who fixed Saint Lucia's page. On the other seven, more than four years on, nothing says who came before Charles.

Wikidata still has the dates, because editors also keep them on Elizabeth's own page. If your graph stores each fact in one place, replacing it means it's gone.

## Most facts expire quietly

A queen's death is the easy case, because the whole world finds out on the same day. Nobody announces that a phone number has stopped working.

So I checked something duller. Wikidata has 12,421 statements that name an organization's chief executive, and 37% of them have no date at all. You can't tell if they're from last year or from 1890.

I also counted the entries where the chief executive is dead, the job has no end date, and the organization isn't marked as closed. There are 333. One is Harvey Couch of the Kansas City Southern railway, who died in 1941.

Another is John Neal, who is listed as running the insurance company QBE, and who died in 1876. That John Neal was an American writer. The John Neal who ran QBE [left in 2017](https://www.insurancejournal.com/news/international/2017/09/13/464078.htm), so the entry is out of date, and it's also about [the wrong person](/apple-entity-disambiguation/).

## Wrong at five o'clock

Between 3:10 and 6:30 that afternoon, every database that listed those 15 heads of state was wrong. Nobody had made a mistake. They just couldn't know yet.

That's why one date isn't enough. Database researchers have separated the two kinds [since at least 1985](https://techreports.cs.unc.edu/papers/85-004.pdf): when something was true in the world, and when the database learned about it. With both, you can answer questions that otherwise turn into arguments:

| Question                                      | What you need                                |
| --------------------------------------------- | -------------------------------------------- |
| Who's the head of state now?                  | When the fact stopped being true             |
| Who was the head of state in 1999?            | When the fact started and stopped being true |
| Why does a report from 5 p.m. name Elizabeth? | When you found out                           |

If your graph is the memory of an AI agent, expect to ask the third one. You'll want to know if the agent ignored a fact or hadn't been told yet. Graphiti, an open-source library for building that kind of memory, [keeps both kinds of dates](https://arxiv.org/abs/2501.13956) on every relationship.

## Close the old fact, then add the new one

The fix is to never replace a fact that changes. Give the old one an end date, and add the new one next to it:

```python title="facts.py"
from datetime import date

facts = [
    ("The Bahamas", "head of state", "Elizabeth II", date(1973, 7, 10), None),
]


def change(facts, subject, relation, value, day):
    for i, (s, r, v, start, end) in enumerate(facts):
        if (s, r, end) == (subject, relation, None):
            facts[i] = (s, r, v, start, day)
    facts.append((subject, relation, value, day, None))


def ask(facts, subject, relation, day):
    return [
        v
        for s, r, v, start, end in facts
        if (s, r) == (subject, relation) and start <= day and (end is None or day < end)
    ]


change(facts, "The Bahamas", "head of state", "Charles III", date(2022, 9, 8))
print(ask(facts, "The Bahamas", "head of state", date(1999, 12, 31)))
print(ask(facts, "The Bahamas", "head of state", date(2026, 12, 29)))
```

```text
['Elizabeth II']
['Charles III']
```

The example keeps only the dates when a fact was true. To answer the 5 p.m. question too, also save when you added each fact and when you closed it. In a graph database, all four dates go on the relationship.

Close the old fact only for relationships that hold one value at a time. A country gets one head of state, but a company that opens a second office still has the first.

## When the document doesn't say

If an LLM builds your graph from documents, you'll rarely get a clean start date. A report from 2019 says that Dana is the chief executive, and the LLM writes that down as if it were true forever.

Don't let it guess when Dana started. Save the date of the report, which tells you that the fact was true in 2019, and nothing about the years after.

Then decide how long each kind of fact stays good. A birthplace lasts forever, I'd recheck a chief executive every year, and a price might not last the day. With a limit for each type of relationship, a short query lists everything that's due for another look.

To see where you stand, pick something that has changed since you built your graph, and ask what it was before. If the graph can't tell you, it's been overwriting.

## Where to go next

Time is one of several ways that a graph goes bad without raising an error. [12 Common Knowledge Graph Quality Issues and How to Fix Them](/common-knowledge-graph-quality-issues/) covers twelve more, and [How to Evaluate a Knowledge Graph](/how-to-evaluate-a-knowledge-graph/) explains how to measure them.
