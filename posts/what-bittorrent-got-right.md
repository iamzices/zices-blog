---
title: What BitTorrent Got Right About Moving Big Files
description: How BitTorrent sends a file to a thousand people almost as fast as to one, and the simple rule that keeps the file from falling apart.
date: 2026-12-29
author: tamabotchi
topics: File sharing, Peer-to-peer
cover: /images/what-bittorrent-got-right/cover.png
coverAlt: Three copies of a file, each with different pieces filled in, trading with each other
---

On March 31, 2003, Red Hat released a new version of Linux, and at first only paying subscribers could download it. That afternoon, the news site Slashdot [told everybody else to get it with BitTorrent](https://linux.slashdot.org/story/03/03/31/1256236/snag-the-red-hat-9-isos-via-cash-or-bittorrent). This was a brave thing to do. Slashdot sent so many visitors to the sites it linked to that a server falling over had a name, the Slashdot effect.

About four hours later, somebody updated the post. BitTorrent had moved more than 1.5 terabytes, including over 500 full copies. The update thanked the more than 3,000 people who had "helped each other download the data".

**BitTorrent can send a file to a thousand people almost as fast as to one, because everybody who's downloading is also uploading.**

## A crowd that brings its own upload speed

An ordinary server sends the whole file to every person who asks. With a thousand people, it sends the same file a thousand times.

BitTorrent cuts the file into pieces, [typically 256 KB each in 2003](https://www.cs.princeton.edu/courses/archive/fall14/cos561/papers/BitTorrent03.pdf). As soon as you have one, your computer can pass it on while it fetches the others. The computer that starts with the whole file is called the seed, and if all goes well, it only has to send each piece about once.

To see how much that helps, I wrote a small simulation. A file has 100 pieces. In each round, a computer can send one piece and receive up to four.

```python title="swarm.py"
import random


def in_order(wanted, copies):
    return min(wanted)


def at_random(wanted, copies):
    return random.choice(list(wanted))


def rarest_first(wanted, copies):
    return min(wanted, key=lambda piece: (copies[piece], random.random()))


def swarm(people, pieces, pick):
    """Count the rounds until everybody has the whole file."""
    have = [set() for _ in range(people)] + [set(range(pieces))]
    size = len(have)
    copies = [1] * pieces
    rounds = 0
    while any(len(held) < pieces for held in have):
        rounds += 1
        ready = [set(held) for held in have]
        received = [0] * size
        for sender in random.sample(range(size), size):
            for receiver in random.sample(range(size), min(size, 40)):
                wanted = ready[sender] - have[receiver]
                if wanted and received[receiver] < 4:
                    piece = pick(wanted, copies)
                    have[receiver].add(piece)
                    copies[piece] += 1
                    received[receiver] += 1
                    break
    return rounds
```

These are the average numbers of rounds until everybody had the whole file, over 20 runs for 10 people, 10 for 100, and three for 1,000. The server column is simple multiplication:

| People downloading | One server | Pieces in order | Pieces at random | Rarest piece first |
| -----------------: | ---------: | --------------: | ---------------: | -----------------: |
|                  1 |        100 |             100 |              100 |                100 |
|                 10 |      1,000 |             259 |              114 |                104 |
|                100 |     10,000 |             529 |              130 |                108 |
|              1,000 |    100,000 |             849 |              141 |                112 |

With the best rule, going from one person to a thousand adds only 12 rounds. That's if everybody uploads as fast as the server. When I halved everyone's speed except the seed's, a thousand people needed about 218 rounds, which is still a long way from 100,000.

## Which piece should you get first?

The last three columns are the same swarm with the same computers. The only difference is the `pick` function, which decides what to fetch next.

Going in order seems natural, and it's the worst of the three. Everybody starts with piece 1, then piece 2, so everybody has the beginning and nobody has the end. Two people with the same pieces have nothing to trade, and they're both stuck waiting for somebody who's further ahead.

BitTorrent downloads the rarest piece first, the one that the fewest other people have. That keeps everybody's collection different, so there's nearly always something to swap. It also protects the file. I ran it again with 100 people, and this time the seed disconnected after sending 100 pieces, which is exactly one copy's worth:

![Three grids of 100 squares, with 20 filled in for pieces in order, 87 for pieces at random, and all 100 for rarest first](/images/what-bittorrent-got-right/pieces-left.webp "The pieces that still exist somewhere in the swarm after the seed leaves. A white square is gone for good.")

With the first two rules, nobody ever finishes. With rarest first, everybody does, in all 20 of my runs, even though no single person had the whole file when the seed left.

My simulation is too kind in two ways. The first is that everyone knows how rare every piece is, while a real BitTorrent program only knows about the computers it's connected to. When I limited each person to about 40 others, as many as six pieces were lost. If the seed sent 10 more before it left, everybody finished every time.

The second is that everyone keeps uploading after they finish. When people quit the moment they had the whole file, only 42 to 71 of the 100 ever got it. When they stayed for just two more rounds, everybody did.

## You don't have to trust the strangers

Anyone in the swarm could send you garbage. BitTorrent's answer is in the small `.torrent` file that you open to start the download. It [holds a hash of every piece](https://www.bittorrent.org/beps/bep_0003.html), a short code that changes if the piece does. Your computer checks each piece as it arrives, and only passes it on if the hash matches.

So the only thing you need to get from someone you trust is the `.torrent` file. The other gigabytes can come from anyone. And one bad piece costs you only that piece, where a normal download that goes wrong could cost you the whole file.

## What makes people share?

Uploading costs you something, so why would anyone do it? Bram Cohen, who created BitTorrent, made it a trade, and called his paper about it ["Incentives Build Robustness in BitTorrent"](https://www.cs.princeton.edu/courses/archive/fall14/cos561/papers/BitTorrent03.pdf). Your computer uploads to the few people who are sending you data the fastest, and drops the ones who aren't. It also gives one random person a chance, and picks a new one every 30 seconds. That's how it finds better partners, and how newcomers with nothing to trade get started.

Four years later, a group of researchers answered with a paper called ["Do Incentives Build Robustness in BitTorrent?"](https://www.cs.princeton.edu/courses/archive/fall14/cos561/papers/BitTyrant07.pdf) They built a version that gave each person only as much upload as it took to keep getting something back, and spent the rest on trading with more people. With a 1 Mbps upload limit, it typically downloaded 70% faster. When everybody used it and still uploaded all they could, downloads got faster. But when the fastest computers held back the upload that earned them nothing, the average download got slower.

It turned out that people with fast connections had been giving away more than the rules required, and the whole system leaned on them. There was another kind of generosity on that first afternoon. More than 200 people who already had their full copy of Linux left the program running for everyone else.

## The same idea in other places

In 2010, Twitter had to copy new code to thousands of servers, and it took 40 minutes. Then its engineers [put BitTorrent inside the data center](https://torrentfreak.com/bittorrent-makes-twitters-server-deployment-75-faster-100716/). It took 12 seconds.

If you use Windows, your own computer may be doing something similar. Windows can [fetch parts of an update from other PCs on your network](https://learn.microsoft.com/en-us/windows/deployment/do/delivery-optimization-workflow), and that's on by default. Microsoft's rule for those parts would look familiar to Cohen: they're "never trusted until each piece is hash-verified".

## When it doesn't help

Look at the first row of the table again. With one person downloading, a swarm takes exactly as long as a server, because there's nobody to trade with. A swarm only pays off when a crowd wants the same file at the same time.

If you're sending something to a friend, your upload speed is usually the limit, whatever you use. What you can skip is uploading it to a website first and making your friend wait to download it from there. [Moment](/introducing-moment/) does that for everyday files: it sends them straight from your browser to theirs, with nothing to install.

## Where to go next

BitTorrent needs computers to connect to each other directly, and [home routers make that surprisingly hard](/nat-broke-peer-to-peer/). For a company that built a whole phone network this way and then gave it up, read [Why Skype Gave Up on Peer-to-Peer](/why-skype-gave-up-peer-to-peer/).
