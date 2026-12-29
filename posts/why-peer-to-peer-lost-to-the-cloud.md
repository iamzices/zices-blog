---
title: Why Peer-to-Peer Lost to the Cloud, and Where It's Coming Back
description: Falling bandwidth prices took away a big reason to use peer-to-peer, but it still does a few things that a faraway server can't.
date: 2026-12-29
author: tamabotchi
topics: Peer-to-peer
cover: /images/why-peer-to-peer-lost-to-the-cloud/cover.png
coverAlt: Two laptops connected to each other underneath a cloud
---

If you listened to Spotify on a computer in 2010, a lot of your music came from strangers. In one week that March, [only 8.8% of the music that people played](https://web.archive.org/web/20170206124345/http://www.csc.kth.se/~gkreitz/spotify-p2p10/spotify-p2p10.pdf) came from Spotify's own servers. About a third came from other listeners' computers, and the rest was already saved on the computer that was playing it.

In 2014, Spotify [started turning that off](https://torrentfreak.com/spotify-starts-shutting-down-its-massive-p2p-network-140416/). Its servers took over, and the songs kept playing. Skype was making [the same move](/why-skype-gave-up-peer-to-peer/) at about the same time, mostly because its users had moved to phones.

**A lot of peer-to-peer was there to save on bandwidth, so it faded as bandwidth got cheap, and it's coming back for things that a faraway server can't do.**

## It was about the bill

Spotify's engineers were open about why they built it. In a paper from 2010, they wrote that the "primary reason" was to take load off "Spotify's servers and bandwidth resources". Every new listener added to the load, but also carried some of it.

To see how much that was worth, I looked up what companies paid for internet capacity in the US when four famous peer-to-peer apps came out. A line that's full day and night at 1 Mbps can deliver about 77,000 songs in a month, if each one is 3.5 minutes long at Spotify's normal 160 kbps. Real lines are never that full, so these are best cases:

| Year | What came out | Price of 1 Mbps for a month | Songs delivered for $1 |
| ---- | ------------- | --------------------------: | ---------------------: |
| 1999 | Napster       |                        $800 |                     96 |
| 2001 | BitTorrent    |                        $400 |                    190 |
| 2003 | Skype         |                        $120 |                    640 |
| 2008 | Spotify       |                         $12 |                  6,400 |

The prices are from [DrPeering](https://drpeering.net/white-papers/A-Business-Case-For-Peering.php), a site about how networks buy capacity from each other. By 2010, the price was down to $5, or about 15,000 songs for a dollar. By 2022, the lowest price that the research firm TeleGeography found, for very large connections, was [six cents](https://blog.telegeography.com/price-erosion-remains-the-universal-norm). That's 1.3 million songs for a dollar.

Peer-to-peer still saved Spotify money, but less on every song than when it started, and it needed its own code on top of the servers that Spotify had to run anyway. Spotify's phone apps didn't take part, so they always needed those servers. When Spotify dropped peer-to-peer, it said that it now had enough of them to do without.

## Servers moved closer, too

Peer-to-peer had another advantage, which is that somebody near you might already have what you want. Servers can do that too, if you put them in enough places.

Netflix [gives internet providers machines](https://openconnect.netflix.com/en/) that hold copies of its shows, for free, and more than a thousand providers have signed up. When you press play, the film may be coming from a building in your own city. You get the short trip that peer-to-peer promised, from a machine that's always on and isn't somebody's laptop.

## Where the other computer is in the same building

Cheap bandwidth doesn't help much when the file you want is in the next room.

In March 2023, Steam [started checking your home network](https://www.pcgamer.com/steam-game-transfer-over-local-network) before it downloads a game. If another PC there already has it, the files come from that one. Windows can do the same with updates in an office. In 2018, Microsoft said that in its own, [60 to 70% of the data](https://techcommunity.microsoft.com/blog/windows-itpro-blog/measuring-delivery-optimization-and-its-impact-to-your-network/301809) often came from other computers. That does save bandwidth, but it's the office's own internet line that gets the relief.

Data centers do this on a much bigger scale. Uber's servers pass new software around among themselves with a tool called [Kraken](https://github.com/uber/kraken), which at its busiest has delivered 20,000 files of 100 MB to 1 GB each in under 30 seconds.

These are the easy cases. The computers are plugged in, close together, and owned by the same person or company. Nobody has to [get through a home router](/nat-broke-peer-to-peer/), and the other computer doesn't belong to [a stranger](/what-bittorrent-got-right/#you-dont-have-to-trust-the-strangers).

## Where you don't want anybody in the middle

A server can be cheap, fast, and nearby, and you still might not want your files on it.

[Syncthing](https://syncthing.net/) keeps folders the same on all your computers, and its makers point out that there's "no central server that might be compromised, legally or illegally". While two iPhones are close together, [AirDrop](https://support.apple.com/102538) sends a photo straight from one to the other. [Moment](/introducing-moment/) does something similar for a conversation, with messages and files that go from one browser to the other and a room that disappears afterward.

None of that depends on what bandwidth costs. You'd use them because no company ever has a copy of your file.

## Where you'd like it to outlive the company

When a cloud app shuts down, it usually takes your work with it. In 2019, a group of researchers at the lab Ink & Switch [proposed an alternative](https://www.inkandswitch.com/essay/local-first/) that they called local-first software. Your files live on your own devices, and the network is only there to keep them in step with other people's.

Peer-to-peer is the obvious way to do that, and they tried it. They reported that the technology was "nowhere near production-ready", and that getting through home routers was especially unreliable. But when two computers worked on the same document with no internet at all, it felt "like magic". The idea now has [its own conference](https://www.localfirstconf.com/), which has been held in Berlin every year since 2024.

The researchers saw peer-to-peer as the end goal, but they said that a server is fine for the syncing, as long as the app doesn't stop working without it. That seems like the sensible version to me, because your work survives even if the server doesn't.

## Which one to build on

If all that peer-to-peer would do for you is cut the bill, I'd use the cloud. Check the price first, though, because cloud companies charge far more than the prices above. At [Amazon's $0.09 per GB](https://aws.amazon.com/vpc/pricing/), a dollar sends about 2,600 songs. For most apps, I'd still expect that to cost less than the time you'd spend on routers, sleeping laptops, and phones.

I'd look at peer-to-peer when both computers are in the same building, or when the thing you're trying to avoid is somebody else having a copy. And if people need to pick things up while the other person is asleep, something has to stay on. That can be a server, or a spare computer that you leave running.

## Where to go next

For a design that still beats a server when a crowd shows up, read [What BitTorrent Got Right About Moving Big Files](/what-bittorrent-got-right/). To see how little two browsers need to connect directly, read [How Two Browsers Find Each Other Across the Internet](/how-two-browsers-find-each-other/).
