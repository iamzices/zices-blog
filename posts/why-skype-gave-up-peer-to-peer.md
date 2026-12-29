---
title: Why Skype Gave Up on Peer-to-Peer
description: Skype once ran on its users' own computers, until two long outages exposed the weak spots and the smartphone finished the design off.
date: 2026-12-29
author: tamabotchi
topics: Chat apps, Peer-to-peer
cover: /images/why-skype-gave-up-peer-to-peer/cover.png
coverAlt: Three connected desktop computers losing touch with a phone that's low on battery
---

On August 16, 2007, computers all over the world installed a routine set of Windows updates and restarted. Skype [went down with them](https://web.archive.org/web/20070822123550/http://heartbeat.skype.com/2007/08/what_happened_on_august_16.html), and it stayed down for most people for about two days.

That's a strange way to break a phone service. But Skype barely had any servers of its own. The network was made of its users' computers, and too many of them had just left at the same time. It was supposed to repair itself, but a bug slowed that down.

**Skype gave up on peer-to-peer because it was built out of other people's computers, and those computers turned into phones.**

## Your computer might have been the phone company

Skype came out in 2003, from the people who had made the file-sharing app Kazaa. When two researchers at Columbia University [took it apart a year later](https://arxiv.org/abs/cs/0412017), they found only one central piece: the server that checked your password. Everything else ran on the computers of people who had Skype open.

To call a friend, your computer first has to find theirs. If yours had a public address and enough memory, processing power, and bandwidth, Skype could promote it to a supernode. It then kept part of the phone book for several hundred other people, and helped their calls get through home routers.

For a startup, that's a wonderful deal. New users bring the equipment with them. Gurdeep Pall, the Microsoft vice president in charge of Skype years later, called the peer-to-peer design ["the original genius of Skype"](https://thurrott.com/cloud/microsoft-consumer-services/skype/73121/skype-transitioning-modern-mobile-friendly-architecture).

## They were all running the same program

A network of millions of separate computers sounds impossible to knock over. But Skype preferred supernodes that ran its latest version, so most of them were Windows PCs running the same app.

In December 2010, the servers that handled offline messages got overloaded and answered slowly. One version of the Windows app had a bug that made it crash when an answer came late, and about half of all users had that version. The crashes took out 25 to 30% of the supernodes.

[Skype's own report](https://web.archive.org/web/20101231225040/http://blogs.skype.com/en/2010/12/cio_update.html) describes what came next. People restarted Skype, just before the busiest hour of the day, and the supernodes that were left got about 100 times their normal traffic. Supernodes were guests on somebody's computer, so they were designed to shut themselves down before they got in the way. They did, and every one that quit left more work for the others. For many people, Skype was gone for about 24 hours.

The engineers brought it back by starting thousands of "mega-supernodes" on servers that normally ran group video calls. A peer-to-peer network had been rescued by servers. Some of them stayed on through the holidays, and by early 2012, [every supernode](https://web.archive.org/web/20120729183004/http://blogs.skype.com/en/2012/07/what_does_skypes_architecture_do.html) was in a Microsoft data center.

## Then the computers went into pockets

Even then, a call between two people still went straight from one to the other. It took the phone to finish the design off.

Matthew Kaufman, Skype's principal architect, [explained why in 2013](https://nettime.org/Lists-Archives/nettime-l-1306/msg00076.html). Skype had been built for a world "where almost every machine is powered by a wall socket, plugged into broadband Internet, and on for many hours a day." A phone is none of those things.

On a phone, Skype was still a full member of the network, trading packets with every one of your contacts to keep track of who was online. If you had a lot of them, Kaufman wrote, it became "a battery-powered hand warmer".

Messages had it worse. Skype's peer-to-peer delivery only worked while both people had the app running. That's fine for two PCs that stay on all day. But iPhones shut down apps that do too much in the background, and Windows 8 gave them a few seconds every 15 minutes. Two people could easily keep missing each other.

"How do we solve that for our users?" Kaufman wrote. "Servers. Lots of them".

By then, messages already waited on a server until the other person came online. In 2016, Microsoft [was moving the rest](https://thurrott.com/cloud/microsoft-consumer-services/skype/73121/skype-transitioning-modern-mobile-friendly-architecture) and shutting off the old apps. In May 2025, it [retired Skype](https://support.microsoft.com/en-gb/skype/skype-is-retiring-in-may-2025-what-you-need-to-know-2a7d2501-427f-485e-8be0-2068a9f90472) altogether.

## Was it really about surveillance?

Kaufman was replying to people who thought so. Microsoft had bought Skype in 2011, the first Snowden documents had just come out, and moving everything to Microsoft's servers looked like a way to make Skype easier to tap.

Skype had already denied it, saying that the move started before Microsoft came along and that supernodes didn't carry calls. Kaufman said the same about the timing, but wouldn't comment on what Skype could record or intercept.

Three weeks later, [the Guardian reported](https://web.archive.org/web/20140101062400/http://www.theguardian.com/world/2013/jul/11/microsoft-nsa-collaboration-user-data) on NSA documents that told a messier story. They said that the agency had been collecting Skype calls since February 2011, before Microsoft bought the company, and that it was getting three times as many video calls after a new capability was added in July 2012.

If the documents are right, Skype was being tapped both before and after the servers moved. That doesn't show why they moved, and I can't settle it from the outside. Outages and batteries are enough to explain it. But once a message waits on a company's server, the company has something it can be told to hand over, whatever the server was for.

## What peer-to-peer is still good at

Look at the jobs that Skype's users' computers struggled with: keeping the phone book, tracking who's online, and holding messages for later. All three need a computer that's always on.

Calls fared better. When two people are both online, a direct connection is quick, and no company has to store what they send. Browsers have their own version of this, called WebRTC. A server introduces the two sides, and then the data goes directly between them, unless a strict network forces it through a relay.

If you're choosing for your own app, I'd ask whether both people will be there at the same time. [Moment](/introducing-moment/), a temporary chat room that runs in the browser, says yes and drops everything else, so there's no message history and nothing arrives while you're away. Skype couldn't have lived with that, but it's fine for handing somebody a file while you're both at your desks.

## Where to go next

Direct connections have problems of their own, starting with the home router. [Why WebRTC Connections Fail, and How to Fix Them](/why-webrtc-connections-fail/) covers those, and [What Does a Peer-to-Peer File Transfer Still Reveal?](/peer-to-peer-file-transfer-privacy/) covers what the other side learns about you. Spotify made the same move at about the same time, and [Why Peer-to-Peer Lost to the Cloud](/why-peer-to-peer-lost-to-the-cloud/) looks at how cheap bandwidth had become by then.
