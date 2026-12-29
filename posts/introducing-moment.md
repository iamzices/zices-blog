---
title: "Introducing Moment: Private, Temporary Chat Rooms in the Browser"
description: Moment by Zices is a free chat room that sends messages and files straight from browser to browser, with no account and no copy on a server.
date: 2026-12-29
author: tamabotchi
topics: Chat apps, File sharing, Peer-to-peer, Privacy
cover: /images/introducing-moment/cover.png
coverAlt: A speech bubble in an open doorway
---

Someone needs a scan of your passport, just once, for a form. You drop it into a chat, they fill in the form, and that's the end of it.

Except the scan is still in the chat. Unless somebody deletes it, it'll be there next year too, on both your phones and often on a company's servers.

**[Moment](https://chat.zices.com) is a free, temporary chat room for messages and files that only need to exist for a few minutes.** It runs in your browser, with nothing to install and no account, and what you send goes from your browser to the other person's without being stored in between.

## How a room works

Click **Create Room**, and send the other person the link or the six-character code. A room holds up to eight people, including you, and each message can carry up to 10 files.

![A Moment chat between two people, with a PDF attached and the room code at the top right](/images/introducing-moment/moment-room.webp "One of my test rooms. The names are random until you change them.")

There's no server holding the conversation. The room lives in the browser tab of whoever created it, who's called the host. Everyone else's browser connects to the host's over WebRTC, the encrypted connection that video calls use, and the host's browser passes messages along.

The host also decides when the room ends. When I clicked **End Room**, the other person's screen went straight to "This room has ended", with the messages gone. If the host disappears instead, the room waits two minutes for them to come back, and then it ends too.

Someone who joins late can't scroll back, because their browser never received what came before.

## What leaves your browser

Moment's home page says it "cannot see your messages", so I checked. I opened a room between two separate browsers on my computer, and sent a message and a 2 MB file. I recorded every web request, plus everything that passed between the browsers and the server that introduces them.

The text of the message wasn't in any of it. Everything the two browsers sent to servers added up to about 34 KB, so the 2 MB file can't have gone that way either. It arrived in the other browser intact.

Other services do learn a few things:

| Service           | What it's for                                       | What it learns                                 |
| ----------------- | --------------------------------------------------- | ---------------------------------------------- |
| PeerJS            | Introduces the two browsers                         | Your IP address and the room code              |
| Google and Twilio | Tell your browser its own address                   | Your IP address                                |
| Cloudflare        | Serves the page, checks for bots, and counts visits | Your IP address and the link you opened        |
| CounterAPI        | Counts how many rooms are created                   | The host's IP address and when the room opened |

The recording doesn't show the lookups to Google and Twilio. I found those in the source code.

None of these services is sent your messages or files. The other person's browser learns your IP address too, since it connects to yours. If you need to hide that the two of you talked at all, Moment isn't built for that, and neither is [any other direct transfer](/peer-to-peer-file-transfer-privacy/).

## Lock the room once everyone's in

A new room lets in anyone who has the link. That's convenient, and it also means a forwarded link works for whoever gets it.

If you're the host, the menu next to the room code fixes that. Turn off **Auto Admit** to approve each person yourself, or turn on **Lock Room** when the last person has joined. For anything like a passport scan, I'd check who's in the **People** list, lock the room, and then send it.

## What it isn't good at

You both have to be there at the same time. Moment can't hold a message for someone who's asleep, which is part of [why Skype gave up on peer-to-peer](/why-skype-gave-up-peer-to-peer/).

Some office and mobile networks [block direct connections between browsers](/why-webrtc-connections-fail/). Many apps get around that by passing the traffic through a relay server. Moment doesn't have one, so on those networks the room won't connect, and a different network is the way around it.

It isn't built for big files. A 10 MB file took about three seconds between two browsers on the same computer, and over the internet it can't go faster than the sender's upload speed. The whole file also sits in the browser's memory until the room ends, so I'd use something else for long videos. A shaky connection can cost you the whole transfer too, depending on [who's sending when the Wi-Fi drops](/file-transfer-wifi-drops/).

Ending the room doesn't undo a download, either. The other person can still keep the file or [a screenshot](/disappearing-messages-dont-really-disappear/).

## Where to go next

To use Moment as a quick bridge between your own devices, read [Moment Might Be the Easiest Way to Move Anything Between Two Computers](/moment-move-anything-between-two-computers/). For the case for chats that don't keep a record, read [Moment Is a Privacy-First Chat That Doesn't Keep Messages](/moment-privacy-first-peer-to-peer-chat/). The source code is on [GitHub](https://github.com/iamzices/moment-chat).
