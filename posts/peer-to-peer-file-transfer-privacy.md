---
title: What Does a Peer-to-Peer File Transfer Still Reveal?
description: Encryption hides the file from the networks in between, but not the two IP addresses, the time, or the size, which a test guessed to within 0.4%.
date: 2026-12-29
author: tamabotchi
topics: File sharing, Peer-to-peer, Privacy, WebRTC
cover: /images/peer-to-peer-file-transfer-privacy/cover.png
coverAlt: A sealed package with a padlock on a weighing scale
---

You need to send someone a contract, and you don't want a copy sitting on a company's server. So you use a tool that sends it straight from your browser to theirs, encrypted the whole way. What's in the contract stays private. The fact that you sent something doesn't.

**A direct transfer is like a sealed package: the people who carry it can't look inside, but they can read both addresses and the date, and they can weigh it.**

## What the networks in between can see

"Direct" means there's no server holding the file. It still crosses your Wi-Fi, your internet provider, and the other person's provider, and any of them can watch the traffic go by. All of it carries both IP addresses, the numbers that say where to deliver it. So they can see which two connections are talking, and when.

To see what else they'd get, I recorded everything passing between two browsers in a [Moment](/introducing-moment/) room. Moment sends files over WebRTC, the encrypted connection that video calls use. In 8.9 MB of traffic, I searched for a message I'd typed, a file's name, and some text I'd put inside the file. None of it was there.

The word "WebRTC" was, unencrypted, so the kind of connection is no secret.

Encryption doesn't hide how much data goes past, either. I sent three files to learn how much the traffic adds, which was about 42%. Then I sent ten more of random sizes, from 85 KB to 1.8 MB, and guessed each size from the traffic. My worst guess was off by 0.4%. Both browsers were on my computer, so I'd expect looser guesses on a real connection, where lost data gets sent again.

On its own, a size says little. But if someone already has the file and wants to know whether you sent it, a match that close helps their case.

Short messages gave away less. A two-letter reply took more traffic than a 53-character sentence, so I couldn't have told them apart.

## What the other person can see

They get your IP address, because their browser needs somewhere to connect to. The people who wrote WebRTC's security rules [list this as a privacy problem](https://www.rfc-editor.org/rfc/rfc8827.html#section-6.4). An IP address gives a rough location. MaxMind, which sells IP lookups, estimates that it places a US address [within 50 km of the right city about 66% of the time](https://support.maxmind.com/knowledge-base/articles/maxmind-geolocation-accuracy). It says it can't pinpoint a street address.

They also get everything inside the file. Moment delivered my test files without changing a byte, so a photo keeps any location saved in it, and a Word document keeps its author's name.

A cloud link does better on the IP address. The other person downloads from the company, so they never see yours. The catch is that the company gets the file:

| Who          | Direct transfer                           | Ordinary cloud link                                 |
| ------------ | ----------------------------------------- | --------------------------------------------------- |
| Other person | The file and your IP address              | The file                                            |
| Company      | Both IP addresses and the time            | The file, both IP addresses, and the time           |
| Networks     | Both IP addresses, the time, and the size | One of the two IP addresses, the time, and the size |

So a direct transfer keeps the file from the company. A cloud link keeps your IP address from the other person, and it keeps the networks from seeing that the two of you are in touch.

## The part you take on trust

Two browsers can't find each other without help, so a server introduces them. It passes each one the other's IP address, along with the key that proves who's on the other end.

A dishonest server could hand out its own keys instead, sit in the middle, and read everything. That isn't a bug in one app. The WebRTC security rules [say so directly](https://www.rfc-editor.org/rfc/rfc8827.html#section-9.1), and the way to be sure is for the two of you to compare keys outside the app. You're trusting the website too, since its code handles the file before it's encrypted.

In my test, each browser had the other's real key. But I had to dig that out with code, because Moment doesn't show you anything to compare. For most files, I'm fine with that. If yours could get someone hurt or arrested, use Signal, and compare your [safety numbers](https://signal.org/blog/safety-number-updates/) before you send it.

## How to give away less

Clean the file first. On an iPhone, open the photo's details, tap **Adjust Info** and then **Adjust Location**, and [pick **No Location**](https://support.apple.com/guide/personal-safety/manage-location-metadata-in-photos-ips0d7a5df82/web). The location switch in the share sheet only covers what you send from there. In Word, Excel, and PowerPoint, run the [Document Inspector](https://support.microsoft.com/en-us/office/remove-hidden-data-and-personal-information-by-inspecting-documents-presentations-or-workbooks-356b7b5d-77af-44fe-a07f-9aa4d085966f) on a copy.

If you don't want the other person to have your IP address, a cloud link is the simplest fix. For a direct transfer, use a VPN, and run a WebRTC leak test with it turned on first. WebRTC can [reveal your real IP address](https://www.rfc-editor.org/rfc/rfc8826.html#section-4.2.4) through some of them.

And if nobody can know that the two of you were in touch, don't connect directly at all. [OnionShare](https://onionshare.org) sends files over the Tor network, which is built for that. You still have to get its link to the other person, though, and [that message can give you away](https://docs.onionshare.org/2.6.3/en/security.html).

## Where to go next

For the full list of services that a Moment room contacts, read [Introducing Moment](/introducing-moment/#what-leaves-your-browser). If you're sending something big, find out [what happens when the Wi-Fi drops](/file-transfer-wifi-drops/). The source code is on [GitHub](https://github.com/iamzices/moment-chat).
