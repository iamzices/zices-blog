---
title: How Two Browsers Find Each Other Across the Internet
description: An experiment that connects two browsers with nothing but copied text, and shows what the server in a chat app is really for.
date: 2026-12-29
author: tamabotchi
topics: Peer-to-peer, Web development, WebRTC
cover: /images/how-two-browsers-find-each-other/cover.png
coverAlt: Two browser windows passing notes to each other
---

Your browser can call any website, because websites have addresses that anybody can look up. Browsers don't. So when a video call runs straight from your browser to a friend's, something had to introduce the two of them first.

That's normally a server's job. I wanted to see how much introducing it takes, so I left the server out. I opened two separate browsers, copied some text from the first to the second, and copied the reply back. About a tenth of a second later, they were connected.

**Two browsers can connect once each has a short note from the other, and anything that can carry text can carry the notes.**

## Try it

The browser feature that makes direct connections is WebRTC. It does nearly all the work by itself, except for passing the notes, which [the standard leaves to the app](https://www.rfc-editor.org/rfc/rfc8829.html#section-3.1). In this page, you pass them yourself:

```html title="connect.html"
<!doctype html>
<meta charset="utf-8" />
<title>Two browsers</title>
<p><button id="invite">Make an invitation</button> or paste a note:</p>
<textarea id="paste" rows="6" cols="60"></textarea>
<p><button id="use">Use the note</button> Your note to copy:</p>
<textarea id="copy" rows="6" cols="60" readonly></textarea>
<p><input id="message" /> <button id="send">Send</button></p>
<pre id="chat"></pre>
<script type="module">
  const $ = (id) => document.getElementById(id)
  const show = (text) => $('chat').append(`${text}\n`)

  const pc = new RTCPeerConnection()
  const chat = pc.createDataChannel('chat', { negotiated: true, id: 0 })
  chat.onopen = () => show('Connected!')
  chat.onmessage = ({ data }) => show(`Them: ${data}`)

  // Wait until the browser has listed all its addresses
  pc.onicecandidate = ({ candidate }) => {
    if (!candidate) $('copy').value = JSON.stringify(pc.localDescription)
  }

  $('invite').onclick = async () => {
    await pc.setLocalDescription(await pc.createOffer())
  }
  $('use').onclick = async () => {
    await pc.setRemoteDescription(JSON.parse($('paste').value))
    if (pc.remoteDescription.type === 'offer') {
      await pc.setLocalDescription(await pc.createAnswer())
    }
  }
  $('send').onclick = () => chat.send($('message').value)
</script>
```

Save it, and open the file in two windows. In the first, click **Make an invitation**, and copy the note that appears in the lower box. Paste it into the upper box of the second window, and click **Use the note**. Then take the second window's note back to the first in the same way. Once both say "Connected!", whatever you send from one shows up in the other, with no account and no server.

I ran it in two copies of Chrome 153 on one computer, with a script doing the pasting. The notes were about 650 characters each. I left the reply sitting for 2, 20, and 50 seconds before pasting it, and it worked every time.

## What the note says

Most of the note is the same every time. These are the lines that matter:

```text
a=candidate:… <address> <port> typ host
a=ice-ufrag:<name>
a=ice-pwd:<password>
a=fingerprint:sha-256 <fingerprint>
```

The first line says where to knock. On its own, a browser only knows its address on your local network, and Chrome hides even that from a page like this one. It puts in a made-up name ending in `.local`, which [other devices on the same network](https://datatracker.ietf.org/doc/html/draft-ietf-mmusic-mdns-ice-candidates-03) can look up.

The name and password work like a secret knock. They're random and new for each connection, and a browser turns away anybody who shows up without them.

The fingerprint proves who answered. Each browser makes itself a key, and the fingerprint is 64 digits computed from it. Once the two are talking, each has to prove that it holds the key the note described. I changed a single digit of the fingerprint in one invitation to see what would happen. The browsers still reached each other, and then hung up within about a fifth of a second.

I also threw away everything the other side could fill back in, and packed the rest more tightly. That left 104 characters, short enough for a text message, and the browsers connected just the same.

## From one room to two homes

Between two homes, a local address is no use. Each browser needs to know the public address that [its router puts on everything it sends](/nat-broke-peer-to-peer/), and the only way to find out is to ask somebody outside. To do that, replace the line that creates `pc`:

```js
const pc = new RTCPeerConnection({
  iceServers: [{ urls: 'stun:<host>' }],
})
```

A STUN server answers one question: what address did this message come from? The browser adds the answer to its note. With a small STUN server on my own computer, that made the note about 130 characters longer.

Then there's the wait while the notes are on their way. The standard lets a router [forget about you after two quiet minutes](https://www.rfc-editor.org/rfc/rfc4787.html#section-4.3), and then the address in the note leads nowhere. Chrome kept the address alive by asking the STUN server again every 10 seconds, for the 45 seconds I watched.

You still have to hurry with the reply. I didn't try this between two real homes, but I put two simulated routers between the browsers, each of which only let in somebody it had already sent something to. The browser that wrote the reply started knocking right away, and gave up after 15 seconds. Pasting the reply later than that still worked, until the routers forgot about the knocking. After that, the browsers never connected.

Even so, some networks won't allow a direct connection at all. For those, you need [a server that passes everything along](/why-webrtc-connections-fail/#connecting-then-failed-add-a-turn-server).

## Why apps don't work this way

If a text message can do it, why does every chat app have a server for this? I tried giving one invitation to two people, and the browser refused the second reply. Each note is good for one connection, so if everybody in a group connects to everybody else, every two people need their own pair of notes. For eight people, that's 28 pairs, or 56 notes. The notes also die when you close the tab.

Nobody wants to do that by hand, and in a hurry. So both browsers connect to a server that they already know, and it carries the notes in a fraction of a second. This is called signaling, and it's the only thing that server has to do.

Signaling also explains the short codes that some apps give you to share. [Moment](/introducing-moment/), a chat room that runs in the browser, gives you six characters. That's far too few to hold a note, since the fingerprint alone has 64 digits. The code works like a coat check ticket, and tells the server which browser to pass your note to.

## Choose your messenger

Whoever carries the notes can read them. That isn't as bad as it sounds, because the keys themselves never leave the two browsers. What a messenger can do is replace both notes with its own, connect to each of you, and sit in the middle. You wouldn't notice, since your browser would be checking the fingerprint that the messenger gave it.

With a normal app, the messenger is whoever runs the signaling server, and [you take that part on trust](/peer-to-peer-file-transfer-privacy/#the-part-you-take-on-trust). With this page, you get to choose. Send the notes over a chat you already trust, and you don't have to trust anybody new.

I wouldn't replace a real app with this page. But if you ever build one, start with a page like this, and add the server last.

## Where to go next

For the reason that browsers can't just call each other, read [NAT: The Workaround That Broke the Peer-to-Peer Internet](/nat-broke-peer-to-peer/). When two browsers have swapped notes and still won't connect, [Why WebRTC Connections Fail, and How to Fix Them](/why-webrtc-connections-fail/) shows how to tell what's wrong. To see what else a server in the middle is good for, read [WebSocket vs. WebRTC: Which One Does a Chat App Need?](/websocket-vs-webrtc/).
