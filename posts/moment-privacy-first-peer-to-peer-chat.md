---
title: Moment Is a Privacy-First Chat That Doesn't Keep Messages
description: Moment by Zices is a temporary peer-to-peer chat room with no login, no inbox, and no stored copy of what you send.
date: 2026-11-03
updated: 2026-12-29
author: tamabotchi
topics: Chat apps, Peer-to-peer, Privacy
cover: /images/moment-privacy-first-peer-to-peer-chat/cover.png
coverAlt: Two speech bubbles, one of them fading to a dashed outline
---

Sending something private to one person usually means handing it to a company first.

Drop a PDF into Discord, and it becomes a Discord upload. Put a document in Drive, and you've asked Google to store it. The other person might need it for five minutes, but the copy can stay around long after everyone has forgotten why it was sent.

Chat works the same way. A passing conversation becomes a permanent record, because permanent is the default. That's useful when you want the record. I think it's the wrong default when you just want to share something and move on.

**[Moment](https://chat.zices.com) is a private, temporary chat room with file sharing built in, and it never sees what you send.** There's [no login](/chat-app-without-accounts/), and messages and files travel peer-to-peer over WebRTC.

## Where your data goes

Most chat apps put a server in the middle, and your files wait there until someone downloads them. Moment doesn't park a file on its servers, and it doesn't write your messages into a chat database for later. Everything moves over the connection between you and the other person while the room exists.

## A room that's meant to end

A short link opens the room. Once the room is gone, there's no inbox or file library waiting in the background.

## You don't have to switch apps

Moment fits next to the chat you already use. Stay on Discord until a private document or a sensitive detail comes up, move that part to a Moment room, and then go back. The room disappears, and the rest of the conversation stays where it was.

## Where to go next

[Open a Moment room](https://chat.zices.com) to try it, or see [what other services learn about a room](/introducing-moment/#what-leaves-your-browser). The source code is on [GitHub](https://github.com/iamzices/moment-chat). If you mostly need to get a file from one machine to another, read [Moment Might Be the Easiest Way to Move Anything Between Two Computers](/moment-move-anything-between-two-computers/).
