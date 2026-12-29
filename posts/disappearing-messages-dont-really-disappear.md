---
title: Disappearing Messages Don't Really Disappear
description: Where copies of a chat message end up, why deleting one is harder than it sounds, and what a timer is still good for.
date: 2026-12-29
author: tamabotchi
topics: Chat apps, Privacy
cover: /images/disappearing-messages-dont-really-disappear/cover.png
coverAlt: A phone with a faded message on its screen and a printed photo of the same message
---

In April 2026, [404 Media reported](https://www.404media.co/fbi-extracts-suspects-deleted-signal-messages-saved-in-iphone-notification-database-2) that the FBI had read Signal messages from a defendant's iPhone after the app was deleted. An agent had explained it at a trial in Texas. Some of the messages had been [set to disappear](https://securityaffairs.com/190740/security/iphone-forensics-expose-signal-messages-after-app-removal-in-u-s-case.html), and in the app, they had.

Nobody broke Signal's encryption. The iPhone had shown the incoming messages as notifications, and it had quietly kept the text.

**A timer can delete the copies that a chat app knows about, but a message often leaves others behind.**

## One message, a lot of copies

Here's where a message can be once you've sent it, and whether the timer gets there:

| Where the message is            | Deleted by the timer |
| ------------------------------- | -------------------- |
| The chat itself                 | Usually              |
| A notification                  | Sometimes            |
| A reply that quotes it          | Sometimes            |
| A backup                        | Sometimes            |
| A chat that it was forwarded to | Sometimes            |
| A screenshot or a photo         | No                   |

The iPhone case was a bug. Apple [fixed it](https://support.apple.com/en-us/127002) two weeks after the report, and said that notifications "marked for deletion could be unexpectedly retained on the device". Macs had a similar problem in 2018. A security researcher [found disappearing Signal messages in a Mac's notification database](https://objective-see.org/blog/blog_0x2E.html), because macOS kept every notification and Signal didn't remove its own.

Other copies are there by design. WhatsApp lets people [keep a disappearing message](https://faq.whatsapp.com/673193694148537) in the chat, and if you forward one to a chat with no timer, it stays there. When the Electronic Frontier Foundation [compared apps in 2023](https://www.eff.org/deeplinks/2023/05/how-do-different-encrypted-messaging-apps-treat-deleted-messages), it found that in both Signal and WhatsApp, a quoted reply could outlast the message it quoted. A backup could catch a message before its time was up.

## Deleted doesn't mean erased

Even the app's own copy can hang around. Signal keeps your messages in SQLite, a small database that lives in one file, with encryption and a few safer settings added. Without those settings, this is what SQLite does when you delete a message:

```python title="ghost.py"
import sqlite3
from pathlib import Path

path = Path("chat.db")
path.unlink(missing_ok=True)

chat = sqlite3.connect(path)
chat.execute("CREATE TABLE messages (text)")
chat.execute("INSERT INTO messages VALUES ('meet me at the pier')")
chat.commit()

chat.execute("DELETE FROM messages")
chat.commit()

left = chat.execute("SELECT count(*) FROM messages").fetchone()[0]
print("messages left:", left)
print("still in the file:", b"meet me at the pier" in path.read_bytes())
```

```text
messages left: 0
still in the file: True
```

The database says there are no messages, and the words are still sitting in the file. SQLite has only marked that space as free, and the text stays until something else is written over it.

A setting called `secure_delete` writes zeros over it instead, and [Signal's SQLite has it on](https://github.com/signalapp/node-sqlcipher/blob/main/deps/sqlcipher/sqlcipher.gyp). The SQLite that comes with macOS uses [a lighter mode](https://www.sqlite.org/pragma.html#pragma_secure_delete) that does only part of the job. The script prints `False` with Apple's Python, but when I deleted 5,000 messages instead of one, all 5,000 were still in the file.

Signal still had a gap. In May 2026, a researcher named Harry Sintonen [showed that its Mac app](https://sintonen.fi/advisories/signal-deleted-but-not-forgotten.txt) wrote each deletion in a log and applied it to the database later, sometimes days later. If a Time Machine backup ran in between, the "deleted" messages could sit in it for years, though still encrypted. Signal fixed the app in June, but an update can't clean out the backups you already have.

## Signal said so from the start

When Signal added disappearing messages in 2016, [its announcement](https://signal.org/blog/disappearing-messages/) called them a way to "keep your message history tidy". They were "not for situations where your contact is your adversary", because anybody can point another camera at the screen.

The best-known example didn't even need a camera. In March 2025, senior US officials discussed an attack on Yemen in [a Signal group](https://en.wikipedia.org/wiki/United_States_government_group_chat_leaks) that was reportedly set to delete some messages after one week and others after four. They'd added the editor of *The Atlantic* by accident, and the magazine published the conversation.

Snapchat, on the other hand, promised that messages would "disappear forever". In 2014, it [settled with the US Federal Trade Commission](https://www.ftc.gov/news-events/news/press-releases/2014/05/snapchat-settles-ftc-charges-promises-disappearing-messages-were-false), which said that people had several easy ways to keep them.

## What a timer is good for

I'd still turn it on. A phone can be lost, sold, or searched years from now, and a timer means there's much less on it by then.

You can help it along. Set Signal's notifications to show no name or content, so there's no text in them for the phone to keep, and ask the other person to do the same. Install updates, since that's how the iPhone and Mac bugs were fixed. If you use Signal on a Mac, you can also [leave its database out of Time Machine](https://sintonen.fi/advisories/signal-deleted-but-not-forgotten.txt).

You can also start with fewer copies. [Moment](/moment-privacy-first-peer-to-peer-chat/) sends messages straight from one browser to the other and doesn't write them to a chat database, so there's no history on a server to clean up. The person at the other end can still take a photo, and no app is going to fix that.

## Where to go next

If you're curious what else a chat app gives up when it skips the server, read [Why Skype Gave Up on Peer-to-Peer](/why-skype-gave-up-peer-to-peer/). To see what a room without a history is like, start with [Introducing Moment](/introducing-moment/).
