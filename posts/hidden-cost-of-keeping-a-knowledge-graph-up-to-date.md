---
title: The Hidden Cost of Keeping a Knowledge Graph Up to Date
description: Two edited sentences can send a whole article back through the LLM, and a month of changes to 27 Wikipedia pages shows how to avoid paying for that.
date: 2026-12-29
author: tamabotchi
topics: Knowledge graphs, LLMs
cover: /images/hidden-cost-of-keeping-a-knowledge-graph-up-to-date/cover.png
coverAlt: A watering can over a potted plant made of connected points
---

Between late November and late December 2026, two sentences [changed in Wikipedia's article about GoDaddy](https://en.wikipedia.org/w/index.php?title=GoDaddy&diff=1393524795&oldid=1388388892). "The world's fifth-largest web host" became "one of the largest web hosts", and somebody fixed a line that said "pandemic pandemic".

Say you'd used an LLM to turn that article into a knowledge graph, a database of things and the relationships between them. The article has 158 sentences, so an update should be almost free. But if you'd cut it up the way that a popular library does by default, you'd have to send the whole thing through the LLM again.

**The first build is the cost that you plan for, but the hidden cost comes with every change afterward, when you have to work out what to redo, what to remove, and what to check again.**

## One sentence can shift everything

Tools that build graphs don't hand a long document to the LLM all at once. They cut it into pieces first, and the simplest way is to cut after a fixed number of characters. [Neo4j's library](https://github.com/neo4j/neo4j-graphrag-python/blob/main/src/neo4j_graphrag/components/text_splitters/fixed_size_splitter.py) does it every 4,000 or so unless you tell it otherwise.

The first edit to GoDaddy's article is near the top, and it made the text six characters shorter. Every cut after it moved. None of the new pieces matched the old ones, even though almost all of the words did.

![Six large pieces that all changed above 23 smaller ones with two changed](/images/hidden-cost-of-keeping-a-knowledge-graph-up-to-date/pieces.webp "The same two edits, with the article cut in two ways. The pieces that changed are orange.")

To see how common that is, I picked 32 companies from the S&P 500 at random, and left out five whose Wikipedia articles were too short to cut up. I compared the text of the other 27 on December 29, 2026, without tables and references, with the versions from a month and a year before. This is how much of the text was in pieces that had changed:

| Where the text is cut  | After a month | After a year |
| ---------------------- | ------------: | -----------: |
| Every 4,000 characters |           54% |          98% |
| At headings            |           14% |          65% |
| At paragraphs          |            5% |          39% |
| At sentences           |            2% |          22% |

The last row is the closest to what really changed. If every month were like the one in the table, a year of monthly updates with fixed pieces would put as much text through the LLM as building the graph six and a half times. Cutting at headings brings it down to about 1.7 times.

Smaller pieces mean less to redo, but each one also gives the LLM less to go on. An LLM that sees "The company opened a second office" on its own can't tell which company it is. A paragraph often has the same problem, while a section usually has enough around it, so I'd cut at headings.

## Adding is easy, and removing isn't

After the update, the graph knows that GoDaddy is one of the largest web hosts. It also still says that GoDaddy is the fifth largest. Nothing in the new sentence says that the old one was wrong, so unless something takes the old fact out, you have both.

Don't assume that your tool takes it out. Microsoft's GraphRAG has a command for updating a graph, and I ran the function that it uses to find what's new, from version 3.3.0. I gave it a list with one edited file, one deleted file, and one new file, and it picked up only the new one.

That's because [it compares file names](https://github.com/microsoft/graphrag/blob/v3.3.0/packages/graphrag/graphrag/index/update/incremental_index.py), and the edited file still had the same name. It did notice that a file was gone, but nothing else in the package uses that list, so the facts from it stay. LightRAG, another popular tool, [was designed to combine](https://arxiv.org/abs/2410.05779) the old graph with the new one. It got a way to delete documents in 2025, and [now rebuilds the parts of the graph](https://github.com/HKUDS/LightRAG) that a deleted document touched.

It's easy to test yours. Change a number in a document, run the update, and ask for the number. Then delete the document and ask again.

If you're writing the update yourself, save where each fact came from, down to the piece of text. Several pieces can state the same fact, so it should go only when the last of them does:

```python title="update.py"
import re
from hashlib import sha256


def split(name, text):
    pieces = [p.strip() for p in re.split(r"\n(?=#+ )", text)]
    return {(name, sha256(p.encode()).hexdigest()): p for p in pieces}


def update(facts, old, new, extract):
    for fact, sources in list(facts.items()):
        sources -= old.keys() - new.keys()
        if not sources:
            del facts[fact]
    for key in new.keys() - old.keys():
        for fact in extract(new[key]):
            facts.setdefault(fact, set()).add(key)
```

`split` cuts a Markdown document at its headings and gives each piece a hash, so a piece that didn't change keeps its key. `old` and `new` are what it returned for the last version of the document and for this one, so save the result each time. If the document was deleted, pass `{}` as `new`. `extract` is your own function that asks the LLM for the facts in one piece, and it runs only for pieces that this document didn't have before.

Text that's gone doesn't always mean that the fact is wrong, though. Somebody may have just shortened the page, so have a person look before you delete anything important. If the fact did stop being true, and people will ask about the past, [give it an end date](/facts-expire-knowledge-graphs/) instead of deleting it.

## Somebody has to check the new facts

NELL was a project at Carnegie Mellon University that read the web around the clock and added what it learned to a graph. In 2018, Heiko Paulheim, who studies knowledge graphs, [estimated what it had cost](https://ceur-ws.org/Vol-2180/ISWC_2018_Outrageous_Ideas_paper_10.pdf). He put the software at $109,000.

People also marked NELL's mistakes by hand, [1,467 a month on average](https://www.cs.cmu.edu/~tom/pubs/NELL_aaai15.pdf). Paulheim assumed that each one took as long as writing a sentence on Wikipedia, at the US minimum wage. That came to another $376,000, more than three times as much as the software. He says himself that his assumptions are debatable, but software is mostly paid for once, and checking goes on for as long as the graph keeps changing.

You can't read the whole graph after every update, but you can read some of what the update added. The code above knows which pieces are new, so take a few of their facts and compare them with the text. If your graph is in Neo4j, [KGEval](/introducing-kgeval/) can score it before and after, and `kgeval compare` shows which scores dropped. For the checks that don't need an LLM, it also lists the problems that are new.

## How to keep the bill small

Start by asking if you need updates at all. If you don't have much text, you can build the graph again from scratch now and then. Nothing old can be left behind, and there's no update code to get wrong.

Time may not stop you, since Microsoft's researchers [needed 281 minutes](https://arxiv.org/abs/2404.16130) for about a million tokens of podcast transcripts. The cost might. A rebuild every month is 12 builds a year, and redoing only the sections that changed came to less than two in my test.

If that's too much, cut at headings and redo only the pieces that changed. Watch out for copies, too. The code above sends a document through the LLM twice if it's saved under two names. [DocFGP](/introducing-docfgp/) gives each document a text hash, so you can find the copies first.

Then decide how out of date each kind of document can be. In my table, one update at the end of the year would redo 65% of the text, while twelve monthly ones would redo more than two and a half times that. Prices might need an update every night, and the company history can wait until next year.

## Where to go next

Before you pay for any of this, make sure that you [need a knowledge graph at all](/when-a-knowledge-graph-is-the-wrong-tool/). If you do, [Facts Expire](/facts-expire-knowledge-graphs/) explains how to change a fact without losing what was true before.
