---
title: Can an SVG File Contain a Virus?
description: Tests in Chrome and Safari show when code hidden in an SVG runs, when it can't, and how to check a file or clean one before using it.
date: 2026-12-29
author: tamabotchi
topics: Security, SVG, Web development
cover: /images/can-an-svg-contain-a-virus/cover.png
coverAlt: A framed picture with a beetle crawling out of it
---

In 2025, VirusTotal came across [an SVG that none of its antivirus engines had flagged](https://blog.virustotal.com/2025/09/uncovering-colombian-malware-campaign.html). Anyone who opened it saw a page from Colombia's justice system, with a case number and a progress bar for a download. All of it was fake, and all of it came from the image. While the bar filled up, the file unpacked a ZIP with malware in it and handed it to the browser to save.

That sounds like too much for a picture to do, but an SVG isn't stored like other pictures. It's a text file that a browser reads the way it reads a web page, and web pages can have scripts.

**An SVG can carry code that runs when you open the file in a browser, or when a page pastes it in or puts it in a frame, but none of it runs when a page shows it as an ordinary image.**

## See it happen

This is a harmless SVG with a script inside. Save it as `test.svg`:

```svg title="test.svg"
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 120">
  <rect width="320" height="120" fill="#b8dfc8"/>
  <text id="note" x="24" y="68" font-size="24">Just a picture</text>
  <script>
    document.getElementById("note").textContent = "The script ran"
  </script>
</svg>
```

Drag it into a browser tab, and the script changes the words. Put the same file on a page with `<img src="test.svg">`, and it doesn't.

![Two green boxes, one saying Just a picture and the other saying The script ran](/images/can-an-svg-contain-a-virus/same-file-two-ways.webp "The same file in Chrome, shown as an image and opened in a tab.")

## Where the code runs

I made a test SVG with a script, a request for an outside file, a link, and a form. Then I loaded it in the usual ways, and had a small local server write down what got through.

| How the SVG is loaded      | Its scripts | Its outside files | Its links | Its forms |
| -------------------------- | ----------- | ----------------- | --------- | --------- |
| Opened in a tab            | Run         | Load              | Work      | Work      |
| Pasted into a page's HTML  | Run         | Load              | Work      | Work      |
| `<iframe>` or `<object>`   | Run         | Load              | Work      | Work      |
| `<iframe sandbox>`         | Blocked     | Load              | Work      | Blocked   |
| `<img>`                    | Blocked     | Blocked           | Blocked   | Blocked   |
| CSS background             | Blocked     | Blocked           | Blocked   | Blocked   |

Chrome 153 and the engine inside Safari 27.3 agreed on the scripts and the outside files. I only tested the links and forms in Chrome.

Browsers do this on purpose. When a page asks for an image, it gets an image, whatever else is in the file.

Pasting has a catch. If a page adds the SVG with JavaScript's `innerHTML`, a `<script>` tag inside it doesn't run, but in Chrome, code in an `onload` attribute still does. So a quick test with the file above can look safe when it isn't.

## What a bad SVG can do to you

A script in an SVG has the same limits as a script on a website. It can't read your documents or install a program by itself. What it can do is show you something convincing, such as a sign-in page or a download, and wait for you to do the rest.

That's why they turn up in email. An attachment that ends in `.svg` looks like a picture, and it usually opens in a browser. KnowBe4, a security company, found that SVGs went [from 1.9% to 6.6% of the malicious attachments](https://blog.knowbe4.com/245-increase-in-svg-files-used-to-obfuscate-phishing-payloads) it caught between the end of 2024 and the start of 2025. Later that year, Outlook on the web and the new Outlook for Windows [stopped showing SVGs inside messages](https://mc.merill.net/message/MC1130385), although you can still open them as attachments.

So if somebody emails you an SVG that you didn't ask for, don't open it. An invoice, a voicemail, or a court notice has no reason to be one.

Most SVGs are fine, though. In a single month, VirusTotal received [140,803 that it hadn't seen before](https://blog.virustotal.com/2025/09/uncovering-colombian-malware-campaign.html), and at least one antivirus engine flagged about 1% of them. The real share is probably higher, since the fake court page got past them all. I also searched all 5,600 logos in [Devicon](https://github.com/devicons/devicon) and [Simple Icons](https://simpleicons.org) for code, and found none.

## Check a file before you use it

An SVG is text, so open it in a text editor and not in a browser. A normal one is a list of shapes, with tags such as `path`, `circle`, and `g`. To check a whole folder in a terminal, search for the parts that can run code or show a web page:

```sh
grep -liE '<script|javascript:|(^|[[:space:]])on[a-z]+[[:space:]]*=|<foreignObject|<iframe' *.svg
```

It prints the names of files that deserve a closer look. A careful attacker can spell these words in ways that `grep` won't recognize, so treat a match as a warning, but don't treat silence as proof.

If you want to use a file you don't trust, clean it. [DOMPurify](https://github.com/cure53/DOMPurify) reads the SVG the way a browser does and keeps only the parts it knows are safe:

```sh
npm install dompurify jsdom
```

```js title="clean.mjs"
import fs from 'node:fs'
import createDOMPurify from 'dompurify'
import { JSDOM } from 'jsdom'

const { sanitize } = createDOMPurify(new JSDOM('').window)
const [source, result] = process.argv.slice(2)
fs.writeFileSync(result, sanitize(fs.readFileSync(source, 'utf8')))
```

Run it with `node clean.mjs <file> <new-file>`. It removed the scripts and the form from my test file. It left the link and the outside files in, so a cleaned SVG can still send you to another site, or tell somebody's server that it's been opened.

I also ran 303 Devicon logos through it, and 300 looked the same afterward. The other three were the only ones with a `use` tag, which draws a shape again somewhere else. DOMPurify takes it out, so if your file has one, expect pieces to go missing.

SVGO, which is great for [shrinking an SVG](/shrink-svg/), isn't a replacement. It keeps scripts by default, and even with its `removeScripts` plugin on, the form in my test file stayed.

If you only care about the picture, you can also leave the file behind. Save `<img src="<file>">` as an `.html` file in the same folder, open it, and take a screenshot. A screenshot is only pixels, so nothing else in the file can come with it.

## If people can upload SVGs to your website

This is where a script can do real damage. Opened at an address on your site, or pasted into one of your pages, it runs as part of your site, and it can do whatever the signed-in visitor can.

Show uploads with an `<img>` tag, and never paste them into the page. That still leaves the file's own address, which anyone can open in a tab, so send this header with it:

```text
Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; sandbox
```

GitHub sends the same one with the raw SVGs in its repositories. When I added it to my test file and opened that in a tab, the scripts, outside files, and form were all blocked in Chrome. Only the link still worked.

## Where to go next

An `<img>` tag is the safe choice, but it has a cost, because the page can't recolor what's inside. If you need that for a logo, read [How to Make an SVG Logo Work in Dark Mode](/svg-logo-dark-mode/), which does it both ways.
