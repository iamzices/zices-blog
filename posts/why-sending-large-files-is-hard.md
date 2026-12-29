---
title: Why Sending a Large File Is Still So Hard
description: Every way to send a big file leaves somebody holding it, which explains the size limits, the expiry dates, and the waiting.
date: 2026-12-29
author: tamabotchi
topics: File sharing
cover: /images/why-sending-large-files-is-hard/cover.png
coverAlt: A huge page that doesn't fit in a small envelope
---

In September 2011, the web comic xkcd [drew a phone call](https://xkcd.com/949/) that you may have had yourself. Somebody's cousin needs to send them a file, and it's 25 MB. Email looks doubtful, nobody has an FTP server, and the upload sites are full of popups. By the time the person giving advice gets to Dropbox, which needs an account and an install, the cousin has driven over with a USB drive.

The caption says that "we've had the internet for decades", yet "sending files" is "something early adopters are still figuring out how to do". That was fifteen years ago. A personal Gmail account [still stops at 25 MB](https://support.google.com/mail/answer/6584?hl=en), which is about nine seconds of [4K video from an iPhone](https://www.imore.com/how-shoot-trim-edit-and-share-4k-video-iphone) at 30 frames per second.

**A big file has to wait somewhere until the other person is ready for it, and every way of sending one leaves somebody holding it.**

## Email makes everybody hold a copy

Email was designed for text. [The 1982 standard](https://www.rfc-editor.org/rfc/rfc821.html) allowed plain characters only, in lines of up to 1,000. So your attachment still travels in disguise, with every three bytes of the file turned into four characters. With the line breaks, that makes it about 37% bigger.

Some guides will tell you that this shrinks Gmail's 25 MB to about 18. I didn't want to repeat that without checking, and a mail server will tell anybody who connects how much it accepts. Gmail's sending server said 35,882,577 bytes. Then I encoded a file of exactly 25 MB, or 26,214,400 bytes, and it came to 35,872,340. That leaves 10 KB for the message itself, so you really do get 25 MB. Google's [help page for businesses](https://support.google.com/a/answer/166852?hl=en) says that its limit is counted before encoding, too.

What costs more is what happens next. The file goes into your Sent folder and into the mailbox of every person you sent it to, and it stays there until somebody deletes it. Each provider decides how much of that it will put up with, and the smallest limit wins. iCloud Mail [takes 20 MB](https://support.apple.com/en-us/102198) in either direction, unless the sender uses Apple's Mail Drop. So a file that leaves Gmail without any trouble can still bounce when it reaches a friend with an iCloud address.

## A link makes a company hold it

The usual way out is to upload the file somewhere and send a link. The other person can download it later, and you can close your laptop. Gmail does this for you when an attachment is too big, by putting it in Google Drive. Apple's [Mail Drop](https://support.apple.com/en-us/108329) takes attachments up to 5 GB, and gives the other person 30 days to download them.

Now a company is holding files for people it doesn't know, and that comes with two problems. One is space. WeTransfer's free plan gives you [10 transfers or 3 GB in any 30 days](https://wetransfer.com/help-center/subscriptions/plan-limits), and keeps your files [for up to three days](https://wetransfer.com/help-center/how-to/transfer-availability).

The other is what people upload. In 2019, Mozilla, the maker of Firefox, opened a free service for sending encrypted files, called Firefox Send. By the summer of 2020, some people were [using it to spread malware and run phishing attacks](https://blog.mozilla.org/en/mozilla/update-on-firefox-send-and-firefox-notes/). Mozilla took it offline to deal with that, and after weighing the cost of everything it was running, never brought it back.

## Sending it directly makes you hold it

You can leave the company out, and send the file straight from your computer to theirs. Then the only place it can wait is with you. You both have to be online at the same time, and stay there until it's finished.

That can take a while, because it depends on your upload speed, and many connections are much slower in that direction. In the US, [the official benchmark for high-speed broadband](https://docs.fcc.gov/public/attachments/DOC-401205A1.pdf) is 100 Mbps down and only 20 up. This is roughly how long an upload takes if you have the whole connection to yourself:

| File size | At 20 Mbps | At 100 Mbps | At 1,000 Mbps |
| --------- | ---------- | ----------- | ------------- |
| 1 GB      | 7 minutes  | 80 seconds  | 8 seconds     |
| 10 GB     | 67 minutes | 13 minutes  | 80 seconds    |
| 100 GB    | 11 hours   | 2 hours     | 13 minutes    |
| 1 TB      | 5 days     | 22 hours    | 2 hours       |

A link takes the same upload, and then a download on top. But the two don't have to happen together, so nobody has to sit and wait for anybody else.

A direct transfer can also fail before it starts, because home routers [turn away connections from outside](/nat-broke-peer-to-peer/). And like any other transfer, it [may have to start over](/file-transfer-wifi-drops/) if the Wi-Fi drops.

## Sometimes the pigeon wins

In 2009, a South African company showed how slow its internet connection was by racing it against a pigeon. The bird, called Winston, flew 60 miles with 4 GB on a memory stick, in an hour and eight minutes. Copying the files off the stick took another hour. By then, [4% of the same data](https://www.theregister.com/2009/09/10/pigeon_v_broadband/) had arrived over the broadband.

At 20 Mbps, those 4 GB would take 27 minutes today, and Winston would lose. But give him 1 TB to carry, and a 100 Mbps connection would need 22 hours, which leaves plenty of time to copy it all off. Until he lands, the pigeon is holding the file, and neither of you has to stay online. The cousin with the USB drive had the right idea.

## What I'd use

What to use depends on your situation, and so does who ends up holding the file:

| Situation                   | What I'd use                              | Who holds the file   |
| --------------------------- | ----------------------------------------- | -------------------- |
| You're in the same room     | AirDrop, Quick Share, or a USB drive      | You                  |
| You're both online now      | A direct transfer                         | You                  |
| You're not online together  | A link from storage you already pay for   | The storage company  |
| A crowd wants the same file | [BitTorrent](/what-bittorrent-got-right/) | Everybody who has it |
| It's several terabytes      | A drive in the mail                       | The delivery company |

The first row has improved lately. In November 2025, Google [got Quick Share to work with AirDrop](https://blog.google/products-and-platforms/platforms/android/quick-share-airdrop/) on its Pixel 10 phones. A year later, [just over 70 Android devices](https://9to5google.com/2026/12/08/android-airdrop-expansion-list-of-devices/) could swap files with an iPhone.

For the second, [croc](https://github.com/schollz/croc) is free, and runs in a terminal or [in a browser](https://getcroc.com). The terminal version can carry on after an interruption. If the file is small, [Moment](/introducing-moment/) also sends it from one browser to another, without an account. It keeps the whole file in memory, though, so I wouldn't use it for a wedding video.

With a link, check when it expires and who can open it before you send it.

## Where to go next

For a transfer that keeps breaking, read [What Happens to a File Transfer When the Wi-Fi Drops?](/file-transfer-wifi-drops/). For what the other person learns about you, read [What Does a Peer-to-Peer File Transfer Still Reveal?](/peer-to-peer-file-transfer-privacy/).
