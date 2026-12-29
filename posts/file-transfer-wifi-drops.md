---
title: What Happens to a File Transfer When the Wi-Fi Drops?
description: Tests with Moment by Zices show which drops a transfer survives, when it starts over, and which tools can pick up where they left off.
date: 2026-12-29
author: tamabotchi
topics: File sharing, Peer-to-peer, WebRTC
cover: /images/file-transfer-wifi-drops/cover.png
coverAlt: A half-filled page next to a Wi-Fi symbol with an X
---

You're sending someone a long video. At 80%, you walk past the one spot in the house where the Wi-Fi dies, and ten seconds later it's back. Are you still at 80%, or back at zero?

**A drop of a few seconds usually costs you nothing, but after a longer one, it all depends on whether the app kept the part that already made it across.**

## A short drop is only a pause

When Wi-Fi drops, the connection between the two computers doesn't close right away. Data just stops arriving, so the sender assumes it got lost and tries again. If the Wi-Fi comes back before either side gives up, the missing piece goes through and the transfer carries on.

I tried this with [Moment](/introducing-moment/), a chat room that sends files straight from one browser to another. I ran two browsers on one computer, slowed the link between them to about 1 MB per second, and sent a 5 MB file. A little over a quarter of the way in, I blocked all of the sender's traffic, instead of turning off real Wi-Fi. After 4 seconds, and after 10, the file carried on from where it was and arrived intact.

Regular downloads can be patient too. I had a test server go silent for 25 seconds in the middle of a Chrome download and a curl download, and both finished once the data started moving again. So if a progress bar freezes, give it a minute before you cancel.

Switching networks is different. When your phone leaves Wi-Fi for cellular, its address changes, and an ordinary connection [belongs to the two addresses it started with](https://www.rfc-editor.org/rfc/rfc9293.html#section-3.4.1). It can't carry on, even if you were only offline for a second. [QUIC](https://www.rfc-editor.org/rfc/rfc9000.html#section-1), a newer kind of connection that many websites use, was designed to survive the move.

## After a long drop, somebody gives up

Every app decides how long to wait. Moment gives up on a connection after about 15 seconds of silence, then keeps trying to open a new one until two minutes after the drop.

Text messages survive that. Anything typed while the other side was offline showed up once they were back. For files, it came down to who was sending. The host is whoever created the room, and everyone else is a guest:

| Time offline | File sent by the host | File sent by a guest |
| ------------ | --------------------- | -------------------- |
| 4 seconds    | Carried on            | Carried on           |
| 10 seconds   | Carried on            | Carried on           |
| 25 seconds   | Started over          | Failed               |
| 60 seconds   | Started over          | Failed               |
| 130 seconds  | Failed                | Failed               |

"Started over" means the host's browser sent all 5 MB again, by itself, even though part of it had arrived before the drop. After 130 seconds, the guest was out of the room, and their screen said it had ended.

![A chat where a file says it couldn't be sent, above a message that arrived](/images/file-transfer-wifi-drops/file-failed-message-arrived.webp "The guest's screen after 25 seconds offline. The message made it, and the file didn't.")

The host's browser runs the room, so it keeps track of which files each guest has received, and sends the missing ones again when they reconnect. A guest's browser does that for text but not for files, so the guest has to attach the file again. If your Wi-Fi is shaky and you're using Moment, create the room yourself and send the file from there.

## Tools that pick up where they left off

To carry on after a broken connection, the receiver has to keep the part it has, and the sender has to be able to start from the middle. Some tools only do it if you ask.

**Downloading from a website.** The server has to support [range requests](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Range_requests), which let a browser ask for part of a file. If it does, curl can finish a broken download:

```sh
curl -C - -O <url>
```

I broke a 5 MB download at 2 MB and ran that again. It asked for the last 3 MB only, and the finished file was intact. Don't count on `--retry` for this, because it [deletes the partial file](https://curl.se/docs/manpage.html#--retry) and starts over.

**Copying to your own server.** rsync also deletes a partial file unless you [tell it to keep it](https://download.samba.org/pub/rsync/rsync.1#opt--partial):

```sh
rsync --partial <file> <username>@<host>:<folder>
```

If the connection breaks, run the same command again, and it uses the part that's already there.

**Sending to another person.** [croc](https://github.com/schollz/croc) is a free command-line tool that can resume a transfer between two computers. It also has a [browser version](https://getcroc.com) with nothing to install, but its README doesn't say whether that one can resume.

## When it's worth caring

For a file that takes a minute, I wouldn't think about any of this. If it breaks, send it again.

For a file that takes an hour, starting over at 80% costs you 48 minutes, and on bad Wi-Fi it may never finish. Use a tool that resumes, or plug in a cable.

## Where to go next

If the file is too big for email in the first place, read [Why Sending a Large File Is Still So Hard](/why-sending-large-files-is-hard/). To see how a Moment room works and what it isn't good at, read [Introducing Moment](/introducing-moment/). Moment's source code is on [GitHub](https://github.com/iamzices/moment-chat).
