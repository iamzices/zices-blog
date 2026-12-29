---
title: Can a Chat App Work Without Accounts?
description: An account quietly does four jobs in a chat app, and the apps that drop it have to find another way to do each one or go without.
date: 2026-12-29
author: tamabotchi
topics: Chat apps, Privacy
cover: /images/chat-app-without-accounts/cover.png
coverAlt: A speech bubble wearing a mask
---

In the summer of 1988, Jarkko Oikarinen [wrote a chat program](https://daniel.haxx.se/irchistory.html) at the University of Oulu in Finland. You typed a nickname, joined a channel, and started talking. There was nothing to sign up for. It's called IRC, and you can [still use it today](https://www.efnet.org/).

If somebody else had your nickname, you picked another. But now and then, two groups of servers lost touch with each other, and each ended up with its own Alex. When they joined up again, [the rules](https://www.rfc-editor.org/rfc/rfc1459.html#section-4.6.1) said to disconnect both, "in the hope that both of them will disappear and only 1 reappear".

These days, WhatsApp [wants your phone number](https://www.whatsapp.com/usernames-faq/) before you can say hello. So does Signal, unless you're on Android and [pay a small fee](https://github.com/signalapp/Signal-Android/releases/tag/v8.28.0) instead. It's worth asking what the number is for.

**A chat app can work without accounts, but an account does four jobs, and an app without one has to do each job another way or give it up.**

## Helping people find you

A phone number is something your friends already have. That's how Signal can show you which of them use it. Without a number or a username, nobody can look you up, so you have to hand each person something.

SimpleX, a private messaging app, goes the furthest. Its makers say that it [doesn't identify you](https://github.com/simplex-chat/simplex-chat/blob/stable/docs/SIMPLEX.md) by phone number, username, "or even random numbers". To add somebody, you usually make a link or a QR code that works once, and send it to them. The two of you get a connection of your own, with no ID in it that ties you to your other contacts. If you want to be found, you can also [publish an address or register a name](https://github.com/simplex-chat/simplex-chat/blob/stable/docs/guide/making-connections.md), but you don't have to.

## Proving that it's you

A nickname doesn't prove anything. Briar, an app built for activists, journalists, and anybody else who needs a safe way to talk, tells new users that they can [choose the same one as somebody else](https://briarproject.org/quick-start/), "just like in real life".

A key does, and it comes in two halves. You sign your messages with the secret half, and anybody who has the public half can check them. A device can make one by itself, without asking anybody's permission. I made 10,000 in less than a third of a second. This is Sam, along with somebody who's pretending to be Sam:

```js title="same-name.mjs"
import { generateKeyPairSync, sign, verify } from 'node:crypto'

const sam = generateKeyPairSync('ed25519')
const impostor = generateKeyPairSync('ed25519')
const message = Buffer.from('Sam: lunch is at noon')

const real = sign(null, message, sam.privateKey)
const fake = sign(null, message, impostor.privateKey)

console.log(verify(null, message, sam.publicKey, real))
console.log(verify(null, message, sam.publicKey, fake))
```

It prints `true`, and then `false`. The impostor can copy the name and the message, but can't sign it the way Sam does.

You still need to know which public key is Sam's in the first place. In Briar, you can meet and scan a code from each other's screens. If you send a link instead, you're trusting [whoever carries it](/how-two-browsers-find-each-other/#choose-your-messenger).

The bigger catch is that the secret half lives on your phone. A "Forgot your password?" link only works because a company keeps a record of you, and can decide that you're you. Briar does have something it calls an account, but it only exists on your phone. If you uninstall the app or forget your password, [there's no way to get it back](https://briarproject.org/manual/).

SimpleX lets you [move everything to a new phone](https://github.com/simplex-chat/simplex-chat/blob/stable/docs/guide/managing-data.md), as long as you have the old one or saved a recent copy and remember its passphrase.

## Holding your messages

Suppose you send a message while your friend's phone is off. With an account, it can wait on the company's server until they're back.

SimpleX has servers for this too, but the mailboxes on them don't have names. On the ones that come with the app, a message stays until it's picked up, [for up to 21 days](https://github.com/simplex-chat/simplex-chat/blob/stable/PRIVACY.md). Briar has no server, so the message waits on your own phone until both of you are online. If that hardly ever happens, you can turn a spare Android phone [into a mailbox](https://briarproject.org/download-briar-mailbox/) and leave it plugged in at home. On IRC, your friend just misses it.

## Keeping the wrong people out

In 2023, Signal said that it was spending [about $6 million a year](https://signal.org/blog/signal-is-expensive/) on sending codes to check people's phone numbers. It called this "a critical step in helping to prevent spam accounts". When it started letting people sign up without a number, it charged them about $3 instead, [because of spammers](https://community.signalusers.org/t/beta-feedback-for-the-upcoming-android-8-28-release/76457). My 10,000 keys were free. That many Signal accounts would cost about $30,000.

It matters even more when an app introduces strangers. Omegle was a website that paired people up at random to chat, and nobody had to register. It [closed in 2023](https://en.wikipedia.org/wiki/Omegle#Closure) as part of settling a lawsuit from a woman who was 11 when it paired her with a man who went on to abuse her.

SimpleX and Briar get by without a check like Signal's because a stranger can't just start messaging you. You have to let each person in first. The exception is SimpleX's [directory of public groups](https://simplex.chat/directory/). Anybody can join those, so somebody has to watch the door again.

## When you don't need an account

Three of the four jobs are for later. People have to find you again, know that you're the same person, and get you the messages you missed. If a conversation only lasts an hour and everybody's there for it, you know who you sent the link to, and all that's left is watching the door.

That's how [Moment](/introducing-moment/) works. It's a chat room in the browser that you open with a link or a six-character code, and the person who made it can approve each guest or lock the room. Nothing stops two guests from both being Alex. But when I read [its source code](https://github.com/iamzices/moment-chat/blob/main/src/lib/room.ts), I found that even Moment gives each guest a secret token, so that somebody whose Wi-Fi drops can come back to the same seat within two minutes. It's an account that lasts until you close the tab.

For a family group that should still be there in ten years, I'd want an app that does all four jobs. I'd pick Signal, which is run by a nonprofit, and sign up with a phone number, so that somebody who loses their phone can get back in. If giving out a number is the problem, I'd pick SimpleX, or Signal's paid sign-up on Android. Nobody can let you back into either one, so I'd put a repeating reminder in my calendar to save a copy of my SimpleX data, or keep Signal's account details in a password manager.

## Where to go next

To see how two people can connect with nothing but copied text, read [How Two Browsers Find Each Other Across the Internet](/how-two-browsers-find-each-other/). For what happens to messages after they arrive, read [Disappearing Messages Don't Really Disappear](/disappearing-messages-dont-really-disappear/).
