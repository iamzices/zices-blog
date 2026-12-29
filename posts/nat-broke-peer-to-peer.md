---
title: "NAT: The Workaround That Broke the Peer-to-Peer Internet"
description: How a stopgap from the early 1990s left most computers able to call out but not be called, and the trick that gets two of them talking anyway.
date: 2026-12-29
author: tamabotchi
topics: Peer-to-peer, WebRTC
cover: /images/nat-broke-peer-to-peer/cover.png
coverAlt: Two houses with computers inside, each sending an arrow that stops at a brick wall
---

Open your laptop's network settings, and you'll find its address, probably something like 192.168.1.20. There's a good chance that a laptop next door has exactly the same one. If you gave yours to a friend in another city, it wouldn't get them to you.

That's because it only means something inside your home. Your router swaps it for a public address on the way out, and swaps it back when the answer comes in. This is called network address translation, or NAT, and the engineers who [wrote it up in 1994](https://www.rfc-editor.org/rfc/rfc1631.html) called it a "short-term solution".

**NAT was meant to buy time until the internet had more addresses, and it left most computers able to call out but not be called.**

## The internet was running out

An address in the original internet, now called IPv4, is a 32-bit number, so there are only about 4.3 billion of them. By the early 1990s, it was clear that they'd run out. The real fix was a new version of the internet protocol with longer addresses, and that would take years.

Sharing was much quicker. Most computers only need the outside world now and then, so a box at the edge of the network could lend them a public address when they did. Later versions let [a whole building share one](https://www.rfc-editor.org/rfc/rfc3022.html). Best of all, nobody had to change anything on the computers themselves.

## What the router remembers

When your laptop asks a website for a page, your router writes down who asked, and sends the request out under its own address. When the page comes back, it checks the list and passes it to your laptop.

Now suppose something arrives that nobody asked for. There's nothing on the list, so the router has no idea who it's for, and drops it.

For browsing the web, you'd never notice, because you always go first. But a call, a game, or a file from a friend starts with somebody else's computer reaching for yours. If they're behind a router too, neither of you can go first.

## They saw it coming

The 1994 document is strikingly honest. Its conclusion says that NAT "may be a good short term solution", but that it has "several negative characteristics that make it inappropriate as a long term solution, and may make it inappropriate even as a short term solution". It says that NAT "breaks certain applications", or at least makes them harder to run. It even warns that NAT would suit future programs badly if lots of computers had to find and talk to each other, because the router's list would get too long. That's a fair description of peer-to-peer apps.

Two months later, four other engineers [argued against](https://www.rfc-editor.org/rfc/rfc1627.html) the private addresses that home networks use today. They wrote that easing the shortage would likely lead to "complacency on the large part of the community that does not take the long term view".

The longer addresses, called IPv6, were [published in December 1995](https://www.rfc-editor.org/rfc/rfc1883.html). The share of Google's users who had them [passed 50% for the first time](https://pulse.internetsociety.org/en/blog/18-years-later-ipv6-reaches-majority/) on March 28, 2026.

## How to fool two routers

So how does a video call between two homes ever work? The two computers fool their routers, with help from a server that both of them can reach.

The server tells each computer the other's public address. Then both send something to the other at about the same time. Your router sees a message going out to your friend, and adds your friend to its list. When your friend's message arrives, it looks like the answer you were waiting for. The same thing happens at the other end, and now both doors are open.

It's called hole punching, and it works often, but not always. In 2005, three researchers [published 380 test reports](https://bford.info/pub/net/p2pnat.pdf) from volunteers' routers and similar devices. In 82% of them, the device behaved in the way that hole punching needs for UDP, the protocol most calls use.

The others present you differently to each computer you contact, so the address the server saw is no use to your friend. For those, the usual answer is a relay, a server in the middle that both sides call and that passes everything along.

Browsers have hole punching built in, as part of WebRTC, which video calls use. The app still has to bring the servers. [Moment](/introducing-moment/), a chat room that runs in the browser, does the hole punching but has no relay, so on the strictest networks it can't connect at all.

This is how a peer-to-peer app ends up needing servers. It's also why Skype, in its early days, [gave extra work to users](/why-skype-gave-up-peer-to-peer/) whose computers had public addresses. They were the ones that everybody else could reach.

## Then your provider did it too

In February 2011, the [last blocks of IPv4 addresses](https://www.nro.net/ipv4-free-pool-depleted/) were handed out to the regional registries. Providers that couldn't get enough of them did what homes had done, and put many customers behind one address. In 2012, [a range was set aside](https://www.rfc-editor.org/rfc/rfc6598.html) just for that.

If your provider does this, you're behind two routers, and you only control one of them. Opening a port in your own router's settings, the classic fix for a game that won't connect, does nothing.

You can check in a minute. Turn off any VPN, find the IPv4 address on your router's status page, and compare it with the IPv4 address that a "what's my IP" site shows. If they're different, there's another NAT in the way. An address from 100.64.0.0 to 100.127.255.255 on that status page means the same thing.

## Will IPv6 fix it?

Partly. There are enough addresses for every device to have its own, so nothing has to be swapped and nobody has to share.

But people got used to the side effect. A router that drops anything you didn't ask for also blocks a lot of attacks, so [the advice for home routers](https://www.rfc-editor.org/rfc/rfc6092.html) describes how to do the same thing with IPv6. Two computers may still need a server to introduce them, but the address it passes on will be the real one.

Both ends need it, too. If half of all people have IPv6, the odds that two people picked at random both do are closer to one in four.

So if you're building something that connects people directly, plan as if they can't reach each other. You'll need a server to introduce them, and a relay for when that isn't enough.

## Where to go next

If you have a connection that won't open, [Why WebRTC Connections Fail, and How to Fix Them](/why-webrtc-connections-fail/) shows how to tell which part is stuck. For what happened to the most famous app that depended on all this, read [Why Skype Gave Up on Peer-to-Peer](/why-skype-gave-up-peer-to-peer/). And for a job that suits peer-to-peer well, read [What BitTorrent Got Right About Moving Big Files](/what-bittorrent-got-right/).
