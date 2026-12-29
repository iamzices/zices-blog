---
title: Why Every Company Has a File Called final_v2_FINAL
description: Where names like that come from, why version history didn't get rid of them, and a way to name files that stays true.
date: 2026-12-29
author: tamabotchi
topics: Document deduplication, File management
cover: /images/final-v2-final-file-names/cover.png
coverAlt: Three copies of the same page, each with its own finish flag
---

At 11:31 on the night of July 30, 2009, a consultant emailed a payment schedule to a solicitor who was putting together a 15-year recycling contract for Milton Keynes Council. The solicitor had asked for the final version, and [the consultant said this was it](https://caselaw.nationalarchives.gov.uk/ewhc/tcc/2017/239). It went into the contract, and both sides signed.

It was the blank form the council had sent out for bidders to fill in. Where the yearly payment should have been, it still said "[to be inserted in final tender]". The real one promised the council £500,000 a year, rising with inflation. The two sides ended up in the High Court over the inflation part, and it took until 2017 for a judge to put the right schedule back.

**"Final" only tells you what somebody believed when they said it, and a file name keeps saying it after they turn out to be wrong.**

## Even the published ones aren't sure

You'd think the names would be settled by the time a document goes public. So I searched [Canada's open data catalog](https://open.canada.ca/data/en/dataset) for file names that contain "final", and found 704. In 19, it's there twice or right next to a version number such as v2. These are real:

```text
rapport-final-consultations-lov68juin2017-en-final-final-v2qc-1.pdf
01_canada_crc_5-6_report_-_final_final-combined-updated-final.pdf
fbcl_ar2026_en_v5_final_web.pdf
fbcl_ar2026_fr_v4_final_web.pdf
```

The first, with three finals, is a report on [what Canadians think about their official languages](https://open.canada.ca/data/en/dataset/374c5f4e-952e-40ea-8f4e-a7a69aea2675). The second, with three more, is [Canada's report to the United Nations on children's rights](https://open.canada.ca/data/en/dataset/50a1f207-ef60-4f9a-9d97-9b2bfa45a17a). The last two are the same [annual report from a company that runs bridges](https://open.canada.ca/data/en/dataset/ab3ffa01-ee10-4a0c-8eaa-7b9607c3c918). It was final at version 5 in English and at version 4 in French.

I don't know what happened between one "final" and the next. If you've ever written a report with other people, you can probably guess.

## The history stays behind

Word, Google Docs, and SharePoint can all keep the history of a document. But the history stays where the document lives. When you attach a file to an email, the other person gets one version and its name. Unless you've left tracked changes in it, nothing shows what came before, and nothing will tell them when there's a newer one.

So people put the history in the name. You send `report_final.docx`, then you spot a mistake. You can't rename the copy that's already in someone's inbox, and sending a second `report_final.docx` would be worse. It becomes `report_final_v2.docx`. Then the boss has one more change, and somebody reaches for the caps lock key.

Every step of that is sensible. Researchers at Microsoft who [interviewed office workers](https://doi.org/10.1145/1978942.1979334) found that people make copies [to keep something safe, to use it on another device, or to share it with someone](https://researchonline.rca.ac.uk/3055/1/paper118.pdf). Those are all good reasons, and each one leaves another file behind.

## Better software didn't fix it

The obvious answer is a system that keeps every version under one name. A consultant named Simon Kravis had [a rare chance to check](https://idm.net.au/node/11378). He looked at two big software projects from the same years, with the same folder structure. One kept its documents in an ordinary shared folder. The other used SharePoint, which can store the versions for you.

| Project       | Files with no exact duplicate | Files with no near-duplicate |
| ------------- | ----------------------------: | ---------------------------: |
| Shared folder |                           85% |                          40% |
| SharePoint    |                           80% |                          38% |

The exact level depends on how you measure similarity, but he measured both projects the same way. In the shared folder, many of the names he looked at had a version number, "final" or "draft", and the author's initials. In SharePoint, version history was there, and most people ignored it.

SharePoint was new to most of that team, and reportedly unpopular because it was slower than a shared folder, so this isn't a fair test of version history. But it shows the first catch, which is that people have to use it. The second is that it only covers one copy, and a single attachment starts another.

## Name files after something that happened

"Final" goes wrong because it describes the future. "Sent", "approved", and "signed" describe the past, and nothing that happens tomorrow can make them untrue. So I'd name files like this:

```text
2026-12-29_lease_sent-to-tenant.docx
2027-01-08_lease_signed.pdf
```

With the date first, and the year at the front of the date, the files sort themselves into order. It's also safer than the date your computer shows. Download last year's draft this morning, and that copy will usually say it's from today.

Until something like that happens, keep one working copy with a plain name, such as `lease.docx`.

Then make fewer copies to name. If the other person can open a link, send that instead of an attachment. Once something is signed, keep the signed file in one place that everybody knows about.

## If you already have the pile

You can't sort out an old folder by its names, because the names are the problem. The text is better evidence. With [DocFGP](/introducing-docfgp/), you can find the files that share most of their wording, whatever they're called. A person still has to pick the real final, but only from a handful of files.

And before you sign anything, open the file itself. [Compare it with the version you agreed to](/compare-two-contract-versions/), and search it for square brackets, because that's where the unfinished parts usually are. It would have worked in Milton Keynes. The judge blamed "sloppy work", and suggested that contracts like this are now so complicated that "nobody (not even the consultants) bothers to check the actual documentation being signed".

## Where to go next

If you want to clean up a whole company's worth of these, start with [Document Deduplication: Why It Matters and How to Do It](/document-deduplication-why-it-matters/). To see why two versions of a file can look unrelated to a computer, read [Why Near-Duplicate Documents Are Hard to Detect](/why-near-duplicate-documents-are-hard-to-detect/).
