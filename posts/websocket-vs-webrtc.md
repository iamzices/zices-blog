---
title: "WebSocket vs. WebRTC: Which One Does a Chat App Need?"
description: The same tiny chat built both ways, and what happened with a slow server, a dead server, and a friend who closed the tab.
date: 2026-12-29
author: tamabotchi
topics: Chat apps, Peer-to-peer, Web development, WebRTC
cover: /images/websocket-vs-webrtc/cover.png
coverAlt: Two laptops joined by a path through a server and by a direct line
---

You're building a chat for a website. Every tutorial starts with a WebSocket. Then somebody tells you to use WebRTC, because it's faster, it's private, and you won't need a server.

About half of that is true. To find out which half, I built the same chat both ways and then tried to break it.

**A WebSocket sends every message through your server, and WebRTC sends them straight to the other person once a server has introduced you, so the question is whether your chat needs somebody in the middle.**

## The WebSocket version

A WebSocket is a connection between a browser and a server that stays open, so either one can send something at any time. To make a chat, the server passes on whatever it gets:

```js title="server.mjs"
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { WebSocketServer } from 'ws'

const server = createServer((request, response) => {
  response.setHeader('content-type', 'text/html')
  response.end(readFileSync('chat.html'))
})
const sockets = new WebSocketServer({ server })

sockets.on('connection', (socket) => {
  socket.on('message', (data) => {
    for (const other of sockets.clients) if (other !== socket) other.send(String(data))
  })
})

server.listen(8000)
```

The page shows what comes in and sends what you type:

```html title="chat.html"
<!doctype html>
<meta charset="utf-8" />
<title>Chat</title>
<form><input autofocus /> <button>Send</button></form>
<pre></pre>
<script type="module">
  const show = (text) => document.querySelector('pre').append(`${text}\n`)
  const server = new WebSocket(`ws://${location.host}`)

  server.onmessage = ({ data }) => show(`Them: ${data}`)

  document.querySelector('form').onsubmit = (event) => {
    event.preventDefault()
    const input = document.querySelector('input')
    server.send(input.value)
    show(`You: ${input.value}`)
    input.value = ''
  }
</script>
```

Save both files in one folder, run `npm install ws` and `node server.mjs` there, and open `http://<host>:8000` in two tabs.

## The WebRTC version

WebRTC connects two browsers to each other. First, each one needs a note from the other that says where to find it, and something has to carry the notes. The server you've just written will do. It doesn't change at all.

In the page, replace the `server.onmessage` line with this, and change `server.send(input.value)` to `chat.send(input.value)`:

```js
const pc = new RTCPeerConnection()
const chat = pc.createDataChannel('chat', { negotiated: true, id: 0 })

chat.onmessage = ({ data }) => show(`Them: ${data}`)

// Pass notes through the server until the two browsers find each other
server.onopen = () => server.send(JSON.stringify({ type: 'hello' }))
server.onmessage = async ({ data }) => {
  const note = JSON.parse(data)
  if (note.type !== 'hello') await pc.setRemoteDescription(note)
  if (note.type !== 'answer') await pc.setLocalDescription()
}
pc.onicecandidate = ({ candidate }) => {
  if (!candidate) server.send(JSON.stringify(pc.localDescription))
}
```

This is the shortest version that works, so it's for exactly two tabs. Wait until both are open before you type, and if you reload one, reload the other too. A real app makes a new connection for each person who arrives.

So "you won't need a server" is the part that isn't true. This version only works on one network, too. To reach people on others, you need the address of a STUN server, and sometimes a TURN server that passes the traffic along. [Why WebRTC Connections Fail](/why-webrtc-connections-fail/) covers both.

## Trying to break them

I opened each version in two Chrome windows, and made the server act as if it were 50 milliseconds away from both people.

| What I tried                                | WebSocket         | WebRTC                |
| ------------------------------------------- | ----------------- | --------------------- |
| Send a message                              | Arrived in 103 ms | Arrived in under 1 ms |
| Look at what the server saw of 25 messages  | All of them       | None of them          |
| Send a message after the server had stopped | Lost              | Arrived               |
| Send a message after the friend had left    | Lost              | Lost                  |

**Speed.** A WebSocket message makes two trips, one to the server and one from it. WebRTC skips the detour. My two windows were on one computer, so don't expect 1 millisecond between two people in different cities. What you save is the way around.

You pay for it at the start, because the notes have to cross first. That took almost half a second.

**Privacy.** The WebSocket server had all 25 messages in plain text. An encrypted connection, with `wss` in place of `ws`, keeps strangers out, but the server is still one end of it. If you want to keep it from reading what it passes on, you have to encrypt the messages in the browser first.

In the WebRTC version, the server saw four notes and then nothing, and WebRTC encrypts everything by itself. But the other person [learns your IP address](/peer-to-peer-file-transfer-privacy/#what-the-other-person-can-see), which a WebSocket would've hidden, and you still have to [trust whoever carries the notes](/how-two-browsers-find-each-other/#choose-your-messenger).

**When the server stops.** The WebRTC chat didn't notice. The WebSocket chat was over, but it didn't look that way. My message appeared on my own screen as usual, there was no error, and nobody got it.

The browser knew, because it fires a `close` event, but my page didn't listen for one. This line fixes that: `server.onclose = () => show('Disconnected')`.

**When a friend leaves.** I closed one window and sent a message from the other right away. Both versions lost it, with no error again. But the WebSocket server heard about the closed tab in about 10 milliseconds, so with a few more lines, it could keep the message until the friend came back.

In the WebRTC version, nothing told my browser at first. It took more than 5 seconds for the connection to say "disconnected" and about 15 for it to say "failed". For a closed tab, you can fix that with a line that says goodbye: `addEventListener('pagehide', () => pc.close())`. Then my browser heard within 10 milliseconds too, but there was still nobody to hold the message.

A phone that loses its signal can't say goodbye. WebRTC needs those 5 seconds to notice, and a WebSocket server has to check on everybody now and then.

Both versions tell you that a message was sent when all they know is that you pressed the button. Whichever one you use, have the other side reply when a message arrives, and show "sent" only after that.

## What a server in the middle is good for

Most of what people expect from a chat app comes from having somebody in the middle. A message can wait there while your phone is off. You can sign in on a new laptop and scroll back to last year. Somebody can deal with a report of abuse, because there's a record to look at.

Groups are easier, too. With a WebSocket, each person has one connection, and the server makes the copies. With WebRTC, the simplest way is for everybody to connect to everybody else, so 8 people need 28 connections, and each message leaves your computer seven times. The other way is to let one person's browser play the server, and then the chat ends when that person goes home.

If you need any of that, use a WebSocket.

## When you don't want one

Some conversations don't need any of it. Two people are both online, they want to say something or pass a file across, and there's no reason for a copy to exist anywhere else. Then the middle only adds a delay, a bill, and somebody who could read it. A large file makes the point best, since a server would have to take in every byte and send it out again.

[Moment](https://chat.zices.com) is a free chat room like that, with no account and nothing to install. Messages and files go from browser to browser, and [the room lives in the tab](/introducing-moment/#how-a-room-works) of the person who made it, which passes the messages along. When they end it, there isn't any history to delete. It keeps each file in the browser's memory, so it's better for a scan or a few photos than for a long video.

You can also use both. Keep the messages on a WebSocket, so that they can wait and be found again, and open a WebRTC connection when two people start a call or send something big. The WebSocket is already there to carry the notes.

## Where to go next

To connect two browsers without any server, and carry the notes yourself, read [How Two Browsers Find Each Other](/how-two-browsers-find-each-other/). If you go without accounts as well, [Can a Chat App Work Without Accounts?](/chat-app-without-accounts/) goes through the jobs that somebody still has to do.
