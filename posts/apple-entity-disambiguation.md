---
title: Why "Apple" Is the Hardest Word in a Knowledge Graph
description: Two companies called Apple were in and out of court for nearly 30 years, and their story shows how to stop software from mixing up shared names.
date: 2026-12-29
author: tamabotchi
topics: Data quality, Knowledge graphs
cover: /images/apple-entity-disambiguation/cover.png
coverAlt: An apple connected by one label to both a computer and a vinyl record
---

In 1978, Apple sued Apple. One was the company the Beatles had set up ten years earlier, which owned their record label. The other was a two-year-old computer maker in California. They settled, went back to court in 1989, settled again, and [went back once more](https://en.wikipedia.org/wiki/Apple_Corps_v_Apple_Computer) in 2003.

Now imagine giving all that news coverage to a program that builds knowledge graphs, and asking for one node per company.

**Most shared names come apart with one simple clue, but "Apple" can beat any single clue you try, which makes it a great test of how your graph handles names.**

## It's not even a common name

I counted the items in Wikidata, the public knowledge graph run by the group behind Wikipedia, that have exactly the same English name:

| Name       | Items with that name |
| ---------- | -------------------: |
| John Smith |                  345 |
| Paris      |                  219 |
| Mercury    |                  149 |
| Washington |                   85 |
| Apple      |                   40 |

The 40 Apples include a rock band, a community in Oklahoma, a car from 1915, a painting by Picasso, and an item in Minecraft. They don't include the fruit, which Wikidata spells with a small "a", or either of the companies, which it calls "Apple Inc." and "Apple Corps".

So there are far more John Smiths, and 42 of them are politicians. But a date or a place is usually enough to tell two of them apart, and they rarely turn up in the same article. The two Apples sued each other, so they turn up together all the time.

## No single clue is enough

Start with the spelling. A capital letter separates the company from the fruit, except at the start of a sentence. It does nothing for two companies.

Next, try the type. If you know that one Apple is a car and another is a painting, you'd never merge them. But the computer maker and the Beatles' company are both organizations.

Then there are the words nearby. "Songs", "albums", and "the Beatles" should point to the Beatles' company. That worked until 2003, when the computer company opened a music store. In 2010, it [started selling the Beatles](https://www.apple.com/newsroom/2010/11/16The-Beatles-Now-on-iTunes/).

You could also assume that a word keeps one meaning for a whole article. That's a good bet: when researchers at Bell Labs [tested it in 1992](https://aclanthology.org/H92-1045.pdf), an ambiguous word meant the same thing in 51 of 54 pairs of lines from the same encyclopedia article. But an article about Apple suing Apple uses both meanings in the first sentence.

Even the facts [change over time](/facts-expire-knowledge-graphs/). When the two companies settled for good in 2007, the computer company [got all of the trademarks](https://www.apple.com/newsroom/2007/02/05Apple-Inc-and-The-Beatles-Apple-Corps-Ltd-Enter-into-New-Agreement/) and licensed some of them back to the Beatles' company.

## So software guesses the famous one

When one clue isn't enough, the easy guess is the Apple that most people mean. It's right so often that you might never notice it's a guess.

In 2021, researchers in Amsterdam [tested that habit](https://aclanthology.org/2021.emnlp-main.820.pdf) with short texts about the less famous owner of a shared name, such as Michael Jordan the scientist. The best of eight systems scored 0.35 out of 1. On a sample of texts with enough context to answer, two people averaged 0.96, though they only had to choose between two candidates. The clues were there, but the systems often gave the famous answer whatever the text said.

Another team found the same thing in [search for question answering](https://aclanthology.org/2021.acl-long.345.pdf). Ask what instrument Abe Lincoln plays, and one system's top result was the president. The right answer was a jazz musician who played the trombone.

Those systems are older than today's LLMs. But a graph builder has a second chance to go wrong, after the LLM has finished reading.

## The merge that happens behind your back

An LLM reads your documents one chunk at a time, so the same company comes out many times. The builder then has to merge the copies, and a simple merge looks only at names and types, not at the text.

Neo4j's [GraphRAG package for Python](https://neo4j.com/docs/neo4j-graphrag-python/current/user_guide_kg_builder.html) is a good example. By default, its `SimpleKGPipeline` merges any two nodes that have the same label and the same name. I checked the code in version 1.24.0, and when the two nodes disagree on a property, it keeps the first value and drops the other.

So if the LLM names both companies "Apple" and calls them both organizations, you get one company, founded by both Steve Jobs and the Beatles. Whether it was founded in 1968 or 1976 depends on which node came first.

That sounds funny until the name belongs to a person. In 2011, Sergio Ramirez and his wife were buying a car when the dealer ran a credit check. The report said his name matched one on a government list of terrorists, drug traffickers, and other serious criminals, and the dealer refused to sell him the car. The credit bureau, TransUnion, had compared first and last names and nothing else.

The lawsuit that followed covered 8,185 people with the same alert in their files. It went to [the US Supreme Court](https://www.supremecourt.gov/opinions/20pdf/20-297_4g25.pdf), which ruled in 2021 that only the 1,853 whose reports had been sent to a business could claim damages for it.

## How to keep two Apples apart

The best time to tell them apart is while the LLM is still reading. Ask it for a short description along with each name:

```json
{
  "name": "Apple",
  "type": "Organization",
  "description": "The company the Beatles founded in 1968"
}
```

Now the merge step has something to compare. If the descriptions don't clearly match, leave two nodes. You can always join two nodes later, but a wrong merge has to be taken apart one fact at a time, by going back to the documents.

In the Neo4j package, that means turning off the default merge with `perform_entity_resolution=False` and adding your own step.

Then stop using the name as the identity. Wikidata calls the computer company Q312 and the Beatles' company Q621231, and the names are only labels on top. You can use those numbers, company registration numbers, or IDs of your own.

When you do find two things that look the same and aren't, write it down. Wikidata has a property for this, called "different from", and it's been used about 1.3 million times. One of them says that Apple Inc. is different from Apple Corps. Have your merge step check for a note like that, or the next update may join them again.

## Ask about the other one

If you test your graph with questions about the famous Apple, a guess looks like knowledge. Ask about the Apple that came first instead.

Your data has its own version of this, maybe two projects with the same code name or two clients called John Smith. Find a few, and ask about the one that people mention less. If you'd rather not hunt for them by hand, [KGEval](/introducing-kgeval/) has a check called `entity_disambiguation` that uses an LLM to read the source text and flag any node that stands for more than one thing.

## Where to go next

Merging too much is one problem, and merging too little is another. [Common Knowledge Graph Quality Issues and How to Fix Them](/common-knowledge-graph-quality-issues/) covers both, and [How to Evaluate a Knowledge Graph](/how-to-evaluate-a-knowledge-graph/) explains how to measure them. When the names belong to people, [Entity Resolution: When Are Two Records the Same Person?](/entity-resolution/) shows how to weigh the clues.
