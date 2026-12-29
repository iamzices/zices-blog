---
title: Knowledge Graphs Are Easy to Build and Hard to Trust
description: A wrong fact in a graph looks just like a right one, and a single accuracy score can hide where most of the wrong ones are.
date: 2026-12-29
author: tamabotchi
topics: Data quality, Knowledge graphs
cover: /images/knowledge-graphs-easy-to-build-hard-to-trust/cover.png
coverAlt: A computer file on a tray of cookies
---

In 2010, a program at Carnegie Mellon University started reading the web around the clock and turning what it read into a graph of facts. It was called NELL. At some point, it decided that [internet cookies were baked goods](https://www.cmu.edu/homepage/computing/2010/fall/nell-computer-that-learns.shtml).

Then it came across "I deleted my Internet cookies" and "I deleted my files". If you can delete baked goods, and you can delete files, then maybe files are baked goods too. So NELL [put computer files in the same category](https://en.wikipedia.org/wiki/Never-Ending_Language_Learning).

It took a research team to build a graph like that. Now a language model and [an open-source library](https://neo4j.com/docs/neo4j-graphrag-python/current/user_guide_kg_builder.html) can turn your documents into one.

**Building a knowledge graph has become easy, but knowing whether it's right hasn't, because a wrong fact looks just like a right one.**

## Spot the wrong ones

Here are four facts that NELL learned:

| Athlete         | Relationship | Team                     |
| --------------- | ------------ | ------------------------ |
| Peyton Manning  | led          | Colts                    |
| Walter Payton   | led          | Broncos                  |
| Peja Stojaković | led          | Sacramento State Hornets |
| Babe Ruth       | led          | New York Yankees         |

Two of them are wrong. Unless you follow American sports, you probably can't tell which, and nothing in the table helps. [Walter Payton](https://en.wikipedia.org/wiki/Walter_Payton) spent all 13 of his seasons with the Chicago Bears. [Peja Stojaković](https://en.wikipedia.org/wiki/Peja_Stojakovi%C4%87) played for the Sacramento Kings, and later for the New Orleans Hornets. The Sacramento State Hornets are a college team.

A web page gives you clues about how far to believe it. It might say "reportedly", or be ten years old. In the graph, all of that is gone unless somebody kept it on purpose, and what's left is two names and an arrow. (NELL did keep a source and a confidence score for each fact.)

## One score hides the bad part

In 2017, two researchers [paid people to check](https://aclanthology.org/D17-1183/) 1,860 of NELL's facts about sports. I went through [their answers](https://github.com/kg-quality/llm4kg-accuracy), which a later study published again, and 91% of the facts were marked as right. That sounds like a graph you could use. Then I split them up by kind:

![Bar chart of seven kinds of facts, where the five about sports, leagues, and stadiums are 97% to 99% right, athletes leading a team are 79% right, and athletes playing for a team are 70% right](/images/knowledge-graphs-easy-to-build-hard-to-trust/right-by-kind.webp "The share marked as right, for each kind with at least 50 checked facts.")

Ask this graph which sport somebody plays, and you can believe the answer. Ask who they play for, and you'll be misled three times in ten. The two kinds in orange are a quarter of the facts and 72% of the mistakes.

The mistakes themselves explain some of that. Athletes rarely switch sports, but they switch teams, so [the fact goes out of date](/facts-expire-knowledge-graphs/). Chris Bosh was marked right for having led the Toronto Raptors, but wrong for playing for them. He left in 2010. Teams also share names, and the Hornets of New Orleans can turn into [the Hornets of Sacramento](/apple-entity-disambiguation/).

The people who checked weren't perfect either. They let Chase Utley, a baseball player, play for the Orlando Magic, a basketball team. They also marked Jackie Robinson as right for the Brooklyn Dodgers and Babe Ruth as wrong for the New York Yankees, though both retired long before NELL existed. So 70% is a rough number, and I wouldn't read much into 97% against 99%. But Walter Payton never played for the Broncos at all.

## Small mistakes add up

A lot of questions need more than one fact. If you ask which customers bought a product with a recalled part, the graph has to get the part, the product, and the order right. This is how often everything an answer needs is right, if the mistakes are spread around evenly:

| Facts needed | Each is 99% right | Each is 95% right | Each is 90% right |
| ------------ | ----------------- | ----------------- | ----------------- |
| 2            | 98%               | 90%               | 81%               |
| 3            | 97%               | 86%               | 73%               |
| 5            | 95%               | 77%               | 59%               |
| 10           | 90%               | 60%               | 35%               |

They aren't spread around evenly in a real graph, so I counted in NELL's. For 65 athletes, people had checked the sport, the league, the team they play for, and the team they led. All of it was right for 40 of them. The sport and the league were right every time, so it was always the team that spoiled it. That's more than a third of the profiles, in a graph that's 91% right.

Mistakes can also lead to more mistakes, like NELL's cookies did. The team [checked samples](https://www.cs.cmu.edu/~acarlson/papers/carlson-aaai10.pdf) from an early run of 67 days, and estimated that 90% of the facts from the first third were right, and 57% from the last third. They gave two reasons: NELL had found the easy facts first, and its mistakes had taught it to make more. (They counted facts that used to be true as right, so these numbers don't compare with the 91%.)

## A list doesn't show what's missing

In a 2014 paper, researchers at Google [pointed out a gap in Freebase](https://www.cs.ubc.ca/~murphyk/Papers/kv-kdd14.pdf), the largest open knowledge base at the time. It had no place of birth for 71% of the people in it.

Suppose you'd asked it who was born in Vienna. You'd have gotten a neat list of names, and every one of them could have been right. Nothing on the list would have told you that for most people, the graph didn't know. An accuracy score won't tell you either, because it only looks at the facts that are there.

## Check it by kind

Start by keeping the sentence that each fact came from. When somebody doubts a fact, you can look it up instead of arguing about it.

Then read some facts next to their sentences, and split them up by kind. If you took 100 facts at random from NELL's sports graph, only about 12 of them would say who somebody plays for. So I simulated reading 175 facts, 20,000 times each way. Picked at random, they put the two bad kinds at the bottom 87% of the time. With 25 of each of the seven kinds in the chart, it was 97%.

Last, write down the questions that you're building the graph for, and look up the facts that their answers need. That's how you find what's missing. If most of them need only one fact, you [may not need a graph](/when-a-knowledge-graph-is-the-wrong-tool/).

If your graph is in Neo4j, [KGEval](/introducing-kgeval/) can do a lot of this for you. It has a language model compare a sample of facts with the text they came from, and it checks whether the graph has the facts that your questions need. That sample comes from the whole graph, though, so a rare kind may hardly be in it. To check one kind, write a criterion of your own and limit it to that type of relationship. (The 2017 paper has a method called KGEval too, but they're unrelated.)

NELL's team ended up reading as well. [Every two weeks](https://www.cmu.edu/homepage/computing/2010/fall/nell-computer-that-learns.shtml), they spent a few minutes looking for mistakes, corrected them, and set it going again.

## Where to go next

For each way to measure a graph and what it needs, read [How to Evaluate a Knowledge Graph](/how-to-evaluate-a-knowledge-graph/). To see how facts that nobody wrote get in, read [How LLMs Invent Relationships That Were Never in the Text](/how-llms-invent-relationships/). For a graph that anybody can change, read [How Wikidata Stays Usable When Anyone Can Edit It](/how-wikidata-stays-usable/).
