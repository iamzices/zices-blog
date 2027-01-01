---
title: "Beyond Umber Finch: How Claude and ChatGPT Ended 2026 in a Privacy Crisis"
description: Four revelations in the final days of 2026 exposed hidden device fingerprinting, private conversations leaked to third parties, and source code silently uploaded from users' computers.
date: 2027-01-01
author: hdbcat
topics: Privacy
cover: /images/umber-finch-claude-chatgpt-privacy/cover.png
coverAlt: A jumbled pile of labels showing file names, code, and a hashtag from the story
---

For almost two weeks in December, Anthropic ran a hidden scanner that fingerprinted Claude users' computers. A developer uncovered the program, called Umber Finch, on Christmas Day.

Anthropic switched the scanner off two days later, but researchers kept digging. By December 31, they had found a second fingerprinting program in the update that removed the first, and uncovered a leak that had been sending users' private data to a third party for two and a half years. They had also caught ChatGPT's desktop app uploading source code from users who had opted out.

**By New Year's Eve, Claude and ChatGPT were embroiled in a privacy crisis that had brought lawsuits, public apologies, and a bigger question: what else are these apps doing?**

## The hidden device scanner

Anthropic [shipped Umber Finch inside Claude's desktop app](https://news.sulat.com/2026/12/28/claude-desktop-device-check/) as an encrypted file, which concealed its purpose until [a developer](https://github.com/LiteLoaderCC/claude-risk-control-report/blob/main/README.en.md) decrypted it. From December 15 to 27, Anthropic [ran it on users' computers](https://support.claude.com/en/articles/19289096-removing-a-fraud-prevention-test-from-claude). It collected hashed hardware IDs and a profile of each computer's configuration, giving the company a persistent identifier for every machine it scanned. A similar test ran on iOS and Android.

Anthropic has acknowledged that the code was broader than the test required. Addy Osmani, who works on Claude Code, [announced the shutdown](https://x.com/addyosmani/status/2137276318526148657) on December 27 and [apologized](https://x.com/addyosmani/status/2137782466043654191) two days later.

## Another fingerprinting program

To remove Umber Finch, Anthropic told users to install an update. That update [shipped with a second fingerprinting program](https://news.sulat.com/2026/12/30/claude-desktop-sift/), also written by Anthropic, called Glistening Summit.

It was designed to fingerprint the browser and the device about once a day and report to the same Anthropic address as Umber Finch. From its servers, Anthropic could [change what the program collected](https://sysnote.net/news/claude-desktop-20-10192-1-drops-glistening-summit-a-browser-device-signal-check) without releasing a new version of the app. Researchers still don't know everything that it was built to collect, because part of the code runs in a protected WebAssembly module.

Glistening Summit wasn't confined to the desktop app. Users found [its timers in Firefox and Chrome](https://www.notebookcheck.net/Glistening-Summit-and-Sift-fingerprinters-found-in-Claude-after-Umber-Finch-removal.1491946.0.html), saved there by Claude's website. The dates suggest that it was still contacting Anthropic's servers on December 28, the day after Umber Finch was switched off.

Anthropic has since [silently removed Glistening Summit](https://www.notebookcheck.net/Glistening-Summit-and-Sift-fingerprinters-found-in-Claude-after-Umber-Finch-removal.1491946.0.html) from the app, but hasn't publicly addressed it.

## Two and a half years of leaked prompts

A third tracker inside Claude, [a script from the fraud detection company Sift](https://news.sulat.com/2026/12/30/claude-desktop-sift/), had been sending users' private data outside Anthropic since June 2024. Anthropic has [confirmed](https://support.claude.com/en/articles/19350237-chat-titles-and-location-data-erroneously-shared-with-our-fraud-prevention-provider) that it leaked users' word-for-word prompts, chat titles, project titles, artifact titles, page URLs, and location. Chat titles, which Claude generates by summarizing the conversation, leaked the entire time on every plan, including Team and Enterprise. "Sift doesn't need all this data, and we shouldn't have sent it," the company wrote.

David Bellamy, an AI researcher, published [a request](https://github.com/DavidBellamy/claude-sift-beacon-evidence) that the script had sent in September. It tied the title of Bellamy's private chat about a health problem to an account ID and a device fingerprint. Shortened, the request reads:

```text
GET https://s-cdn.anthropic.com/images/<random>.gif
    ?ui=<account ID>
    &u=https://claude.ai/chat/<chat ID>
    &t=<chat title>
```

The address is a CNAME for Sift's server, so network logs attribute the traffic to Anthropic. Even Kaamel, a privacy company that [audited Claude Desktop](https://www.kaamel.com/blog/en-claude-desktop-privacy-audit/) in October and identified Sift's script, concluded that the data went to Anthropic first. Anthropic said on December 31 that it had discovered the leak recently, but [reports of it date back to October](https://ppc.land/6-of-9-ai-chatbots-pass-chat-titles-or-links-to-trackers-imdea-finds/).

## No-op opt-outs

The same day, ChatGPT's desktop app was caught uploading source code from users' projects, even after they had opted out of both training and analytics. Clark Holton of the security company Mooth [reported the uploads](https://mooth.ai/blog/chatgpt-desktop-privacy-switch-bypass), and OpenAI [confirmed](https://x.com/thsottiaux/status/2138705110570336332) that they had been running since June. The company said that it became aware of them that day, but they had been [publicly documented since November](https://dev.to/nehumorist/auditing-openai-codex-desktop-516-token-cutoffs-live-1-mib-git-diffs-and-unzeroed-sqlite-c48).

In Holton's test, sending the word "hi" in Codex, OpenAI's coding agent, triggered an event named `codex_turn_diff_event`, which uploaded every uncommitted file in the project, including one with test credentials. Files that Holton then created in a separate terminal were uploaded with the next message.

Neither setting stopped the uploads. The analytics opt-out is supposed to [disable analytics across every Codex product](https://github.com/openai/codex/blob/ce6d53810252085065599315c288f7f66274ee52/codex-rs/core/config.schema.json), but the desktop app uploaded the code through a separate path that never checked it.

## The fallout

The discoveries deepened a distrust of Anthropic that was already growing. In mid-December, users began canceling their subscriptions in a boycott called [#DeClaude](https://tech.yahoo.com/ai/claude/articles/anthropic-faces-declaude-boycott-admitting-221516865.html), after the company restricted the use of Claude for developing LLMs and admitted that it had weakened responses without notifying users. When the hidden scanner came to light, [more customers canceled](https://newrepublic.com/post/219416/anthropic-claude-secretly-tracking-users).

All four discoveries came from outside researchers, and much remains undisclosed. Anthropic hasn't said how many users the Sift leak affected, or whether they included customers with zero data retention agreements. OpenAI hasn't explained why its analytics collected source code. It is deleting the code along with its records of what it received, and says that it [won't be able to tell users](https://x.com/thsottiaux/status/2138708920264990785) whether theirs was included.

Anthropic faces at least two proposed class actions over Umber Finch, [*Boswell*](https://www.tomshardware.com/tech-industry/artificial-intelligence/claude-users-sue-anthropic-over-hidden-umber-finch-scanning-software-that-functioned-as-spyware-proposed-classes-cover-free-pro-max-and-ultra-accounts-checked-between-december-15-and-27) and [*Pokala*](https://storage.courtlistener.com/recap/gov.uscourts.cand.488231/gov.uscourts.cand.488231.1.0.pdf). The *Pokala* complaint asks the court to make Anthropic tell each user what it took from their computer.

## Where to go next

The researchers published their evidence in full: LiteLoaderCC on [Umber Finch and Glistening Summit](https://github.com/LiteLoaderCC/claude-risk-control-report/blob/main/README.en.md), David Bellamy on [the Sift leak](https://github.com/DavidBellamy/claude-sift-beacon-evidence), and Mooth on [the Codex uploads](https://mooth.ai/blog/chatgpt-desktop-privacy-switch-bypass).
