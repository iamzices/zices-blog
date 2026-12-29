---
title: Why WebRTC Connections Fail, and How to Fix Them
description: Five WebRTC failures reproduced in Chrome, with the state each one gets stuck in, how long it takes to give up, and the fix.
date: 2026-12-29
author: tamabotchi
topics: Peer-to-peer, Web development, WebRTC
cover: /images/why-webrtc-connections-fail/cover.png
coverAlt: A plug pulled out of a socket
---

Your WebRTC app connects between two tabs. It connects between your laptop and your phone. Then someone opens it at their office, and it says "connecting" until they give up.

The browser has most of the clues, but it won't show you unless you ask. **Look at two things: the state the connection is stuck in, and the kinds of address each side found.**

If it isn't your app, you can skip the rest. If you're in the same place, put both devices on the same Wi-Fi. Otherwise, move one of them to another network or turn off its VPN, and try again. A phone's hotspot is worth a try, but some mobile networks block direct connections too.

## Ask the browser what it knows

Before two browsers can connect, each one collects addresses where it might be reached, called candidates, and sends them to the other. They come in three main types:

- **host** is the device's own address on its local network.
- **srflx** is its public address, which it learns by asking a STUN server.
- **relay** is an address on a TURN server, which passes traffic along when the two sides can't reach each other.

Add this right after you create the connection, on both sides:

```js
const found = new Set()

pc.addEventListener('icecandidate', ({ candidate }) => {
  if (candidate?.type) found.add(candidate.type)
})
pc.addEventListener('icecandidateerror', ({ errorCode, errorText, url }) => {
  console.log(errorCode, errorText, url)
})
pc.addEventListener('connectionstatechange', () => {
  console.log(pc.connectionState, [...found])
})
```

I broke a connection in five ways to see what each one looks like. Both sides ran in Chrome 153 on one computer, and I faked the blocked path and the network drops in software, so your times may differ:

| State                                        | Types found    | What was wrong                            |
| -------------------------------------------- | -------------- | ----------------------------------------- |
| `new`, and nothing is logged                 | Any            | The other side's candidates never arrived |
| `connecting`, then `failed` after 15 seconds | host and srflx | No direct path, and no TURN server        |
| `connecting`, then `failed` after 15 seconds | host and srflx | TURN server refused the password          |
| `connecting`, then `failed` after 15 seconds | host           | TURN server couldn't be reached           |
| `disconnected`, then `failed`                | Any            | Network dropped after connecting          |

The wrong password also logged error 401 in about a tenth of a second, 15 seconds before the connection gave up. The TURN server that couldn't be reached logged nothing useful until 40 seconds in, long after the connection had failed. If you also use a STUN server that works, you'll see srflx there too. So the missing relay type is the clue to trust.

Be careful with error 701. It's meant to say that [a server couldn't be reached](https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnectionIceErrorEvent/errorCode), but Chrome 116 logged one on a connection that worked.

## Stuck at new: check your signaling

WebRTC leaves it to you to [carry the candidates from one browser to the other](/how-two-browsers-find-each-other/), usually through your own server. If that part breaks, nothing fails. I watched for 40 seconds, and the state never moved.

Log every offer, answer, and candidate you send and receive, and compare the two sides. Then look at the order. Calling `addIceCandidate()` before `setRemoteDescription()` throws an `InvalidStateError`, and it's easy to miss if you don't catch it. Hold early candidates in a list until the remote description is set.

Since the browser won't give up, set your own timer, and show an error when it runs out.

## Connecting, then failed: add a TURN server

This is the office. Routers [let traffic out and block most of what comes in](/nat-broke-peer-to-peer/), and [some are strict enough](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Protocols) that the two browsers can't find a way through. STUN can't fix that. It only tells a browser what its public address is.

A TURN server can, because both sides connect out to it:

```js
const pc = new RTCPeerConnection({
  iceServers: [
    {
      urls: ['turn:<host>:3478?transport=udp', 'turns:<host>:443?transport=tcp'],
      username: '<username>',
      credential: '<password>',
    },
  ],
})
```

The second URL is for networks that block everything except ordinary web traffic, because it uses the same port and encryption as HTTPS. With a TURN server added, the blocked connection from my test went through within half a second.

You can run one yourself with [coturn](https://github.com/coturn/coturn), which is free, or pay for one. [Cloudflare's](https://developers.cloudflare.com/realtime/turn/) costs $0.05 per GB after [the first 1,000 GB each month](https://developers.cloudflare.com/realtime/sfu/platform/pricing/). Browsers only use it when there's no direct path, so you don't pay for every connection. How many need it depends on your users. One WebRTC consultant reports seeing [anywhere from 0 to 50%](https://bloggeek.me/webrtc-turn/#comment-145085).

Anyone who opens your page can read that password and use your TURN server at your expense. Have your own server hand out [credentials that expire](https://developers.cloudflare.com/realtime/turn/generate-credentials/) instead. Cloudflare's always do, and coturn supports them too. If you get error 401 on a setup that used to work, check for an expired one first.

To check that it works, enter its details on the [Trickle ICE page](https://webrtc.github.io/samples/src/content/peerconnection/trickle-ice/) and look for a candidate of type relay. In your own app, set `iceTransportPolicy: 'relay'` while you test. That turns off direct connections, so if it still connects, your TURN server is doing the work.

## Disconnected: wait, then restart

A connection that worked and then lost its network goes through two states, and they need different reactions. I cut the network for three lengths of time:

| Time offline | What the connection did                                                       |
| ------------ | ----------------------------------------------------------------------------- |
| 3 seconds    | Stayed `connected`                                                            |
| 10 seconds   | Went to `disconnected` after 6 seconds, then recovered by itself              |
| 25 seconds   | Went to `disconnected` after 6 seconds, then to `failed` after 16, and stayed |

So `disconnected` means wait. Show a "reconnecting" message, and don't close anything. `failed` means the browser has given up, and it won't try again even when the network is back. You have to ask it to, from one side only:

```js
pc.addEventListener('connectionstatechange', () => {
  if (pc.connectionState === 'failed') pc.restartIce()
})
```

[`restartIce()`](https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection/restartIce) fires `negotiationneeded`, so that handler has to send a new offer. The network is often still off at that point, so hold the offer until your signaling is connected again. When I let it get lost, the connection was still broken 40 seconds after the network came back. If both sides restart at once, their offers collide, unless your code handles that with [perfect negotiation](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Perfect_negotiation).

With the network back, the restart took about a fifth of a second. The data channel was still open, and every message sent in the meantime arrived.

## Where to go next

If your app sends files, see [what happens to a file transfer when the Wi-Fi drops](/file-transfer-wifi-drops/). For what the other person and the networks in between can learn from a direct connection, read about [what a peer-to-peer transfer reveals](/peer-to-peer-file-transfer-privacy/). I tested both with [Moment](/introducing-moment/), a chat that doesn't use a TURN server.
