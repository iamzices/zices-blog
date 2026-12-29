---
title: "Entity Resolution: When Are Two Records the Same Person?"
description: In a test on 2,500 people, the obvious rule missed more than half, and a little multiplication found 98% of them without a wrong match.
date: 2026-12-29
author: tamabotchi
topics: Data quality
cover: /images/entity-resolution/cover.png
coverAlt: Two ID cards with similar portraits and a question mark between them
---

For years, a writer in New York named Lisa Davis kept getting blamed for other people's tickets. She thought that somebody had stolen her identity. In 2017, she explained what she'd found out in [an article that kottke.org quoted](https://kottke.org/17/04/the-nypds-doppelganger-problem-and-racially-unfair-policing): "there was simply another Lisa S Davis with the same birthday in New York City". The police had only checked the name and the birthday. "We were, in the eyes of the law, one person."

It goes wrong in the other direction, too. You move, or change your last name, or somebody types your birthday wrong, and a shop that you've used for ten years sends you a coupon for new customers.

Working out which records belong together is called entity resolution. **No field can settle it alone, so the job is to measure how much evidence each one gives you, and then decide which mistake you'd rather make.**

## The obvious rule misses most people

I used [a public test set](https://recordlinkage.readthedocs.io/en/latest/ref-datasets.html) of 5,000 made-up Australians. Each one has two records, and the second was damaged on purpose, with typos, missing fields, and values in the wrong place. Canterbury is spelled Cantebrry, and Jack Ryan turns into Ryan Jack. An answer key says which records belong together.

I kept half of the people for later and tried some simple rules on the other 2,500. I also ignored the ID number that everybody in the set has, because most real lists don't have one.

| Rule                                     | People found | Wrong matches |
| ---------------------------------------- | -----------: | ------------: |
| Every field is the same                  |          220 |             0 |
| Same first name, last name, and birthday |        1,039 |             0 |
| Same first name and last name            |        1,151 |            49 |
| Same birthday                            |        2,233 |           143 |

The careful rule never got anybody wrong, but it missed 1,461 people, because one typo is enough to break it. The loose rules find more and start joining strangers.

## What each field is worth

A rule treats every field the same way. But if two records have the same birthday, that tells you a lot, and if they have the same state, it tells you almost nothing.

You can put a number on that. In the half I'd kept, the birthday was the same in 93% of the pairs that belonged together. It was also the same in about 1 of every 40,000 pairs of strangers. So a matching birthday is roughly 37,000 times more likely if it's one person. The state matched in 96% of the right pairs, but it also matched in 22% of the wrong ones, so it's only worth 4.

| Field        | If it matches, multiply by | If it doesn't, divide by |
| ------------ | -------------------------: | -----------------------: |
| Birthday     |                     37,000 |                       15 |
| Street       |                      2,100 |                      2.7 |
| Suburb       |                        940 |                      4.3 |
| Postcode     |                        850 |                      6.4 |
| First name   |                        210 |                      3.3 |
| Last name    |                        200 |                      3.1 |
| House number |                         63 |                      7.9 |
| State        |                          4 |                       18 |

Look at the state. A match is worth almost nothing, but a mismatch costs more than any other field, because one person's two records rarely disagree about it.

Start with 1 and go down the list. If a field is empty in either record, skip it. The result says how much better the two records fit one person than two strangers. It isn't the chance that they match, because that also depends on how many people you're comparing.

```python title="match.py"
SAME = {
    "given_name": 210,
    "surname": 200,
    "street_number": 63,
    "address_1": 2100,
    "suburb": 940,
    "postcode": 850,
    "state": 4,
    "date_of_birth": 37000,
}
DIFFERENT = {
    "given_name": 3.3,
    "surname": 3.1,
    "street_number": 7.9,
    "address_1": 2.7,
    "suburb": 4.3,
    "postcode": 6.4,
    "state": 18,
    "date_of_birth": 15,
}


def evidence(a, b):
    score = 1
    for field in SAME:
        if a[field] and b[field]:
            score = score * SAME[field] if a[field] == b[field] else score / DIFFERENT[field]
    return score
```

Two statisticians, Ivan Fellegi and Alan Sunter, worked out the theory behind this in 1969. [Splink](https://moj-analytical-services.github.io/splink/topic_guides/theory/fellegi_sunter.html), a free tool from the UK's Ministry of Justice, uses it today. Don't copy my numbers, because they only fit this set. I got them from its answer key, which a real list doesn't have, but Splink can [work them out without one](https://moj-analytical-services.github.io/splink/index.html).

## Where to draw the line

You still have to choose how much evidence is enough. These are the same 2,500 people:

| Evidence needed   | People found | Wrong matches |
| ----------------- | -----------: | ------------: |
| 1,000 times       |        2,494 |            10 |
| 100,000 times     |        2,475 |             2 |
| 1 million times   |        2,459 |             0 |
| 100 million times |        2,389 |             0 |

A million sounds like overkill, but there are more than six million ways to pair up 2,500 records with 2,500 others, and only 1 pair in 2,500 is right. So a score of 2,500 only gets you to even odds, and a million gets you to about 400 to 1. In my test, the pairs between 1,000 and 10,000 were split almost evenly, with 6 right and 5 wrong. The longer your list, the higher the line has to be.

The last wrong match to go was between two people called Hayden, who both lived at number 13 on some street in Young, New South Wales. Their birthdays were 45 years apart. But one record had no last name and the other had no street, so there wasn't much left to count against them.

At a million, multiplying found 98% of the people with no wrong matches. The rule with the names and the birthday found 42%. The errors in this set were added by a program, though, so don't expect 98% from real records.

My code also treats a typo like a different value. If you give a near miss some of the points, you do better. When I tried that, about the same line found 2,495 of the 2,500 people, still with no wrong matches.

On a long list, you can't score every pair, because a million customers make about 500 billion of them. Score only the pairs that have something in common. When I kept to the ones with the same birthday or the same postcode, there were 8,719 to score, not six million, and the code still found 2,437 people.

## Three pairs that fool it

Then I made up some harder pairs and gave them to the same code:

| Pair                                                          | Evidence                | What it would do |
| ------------------------------------------------------------- | ----------------------- | ---------------- |
| Twins who live together                                       | About a billion billion | Merge them       |
| One person who took a new last name and moved to another town | 17,000                  | Keep them apart  |
| Two people in one city with the same name and birthday        | 11 million              | Merge them       |

It's wrong all three times, and the last pair is Lisa Davis.

Multiplying only works if each field is a separate piece of evidence. With twins, it isn't. They share a birthday, a last name, and an address for a single reason, and the code counts it seven times. Adding more fields of the same kind makes it more certain and no less wrong.

What helps is a field that people rarely share, such as a cell phone number, and a rule on top of the score. If everything matches except the first name, have somebody look. It also helps to count a rare name for more than a common one. In my test set, 151 of the 5,000 people are called White, and 1,195 last names come up only once.

## Which mistake would you rather make?

In a shop, a missed match means that somebody gets two catalogs. In a hospital, it could mean that a doctor doesn't see an allergy. A wrong match gives somebody a stranger's tickets, debts, or medical history, and it's hard to undo, because nobody knows anymore which fact came from which record.

So use two lines and not one. Above the first, treat the records as one person. Below the second, leave them alone. Show everything in between to a person. In my test, the pairs between 1,000 and a million came to 35 right ones and 10 wrong ones, so somebody would've had to look at 45 pairs out of six million.

The person who took a new last name and moved, at 17,000, would've landed in that pile. The twins and Lisa Davis wouldn't, which is why you also need the rule about first names and a better field.

And don't really merge anything. Keep both records, and add a link that says they're the same person, with the score and the date. When you find out that there are two Lisa Davises, you can delete the link and have both of them back.

## Where to go next

Companies, places, and products have the same problem, and [Why "Apple" Is the Hardest Word in a Knowledge Graph](/apple-entity-disambiguation/) follows two companies that even went to court over it. If you've already got duplicates in a graph, [12 Common Knowledge Graph Quality Issues](/common-knowledge-graph-quality-issues/#1-duplicate-entities) shows how to find them.
