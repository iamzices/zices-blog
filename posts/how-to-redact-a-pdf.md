---
title: How to Redact a PDF So the Text Is Really Gone
description: Seven ways of blacking out a name, tested on one letter, show which ones delete it, where copies stay behind, and what the black box gives away.
date: 2026-12-29
author: tamabotchi
topics: Document deduplication
cover: /images/how-to-redact-a-pdf/cover.png
coverAlt: A page with a black strip lifted off a line of text, next to an eye
---

In January 2021, the European Commission published its vaccine contract with AstraZeneca, with the sensitive parts blacked out. Nobody had checked the bookmarks panel, though. [Some of the hidden terms were sitting there](https://www.theregister.com/2021/01/29/eu_commission_vaccine_contract_redaction_fail/) in plain text, including how much of the upfront costs the EU would pay, and when.

This wasn't the famous mistake, where [the text under the box can be copied and pasted](/why-pdf-text-extraction-is-hard/). The page itself was fine. The words were somewhere else in the file.

**A PDF can hold the same words in several places, so redacting one means deleting the text from all of them, then searching the finished file to make sure.**

## Seven ways to black out a name

I made a one-page letter that mentions somebody called Harrington. The name is in a sentence on the page, in a bookmark, and in the title that shows up in the file's properties. Then I tried to get rid of it in seven ways, and searched each result.

| What I did                             | On the page | In the bookmark | In the title |
| -------------------------------------- | ----------- | --------------- | ------------ |
| Drew a black box over it               | Still there | Still there     | Still there  |
| Used a black highlighter               | Still there | Still there     | Still there  |
| Drew a box, then printed to a new PDF  | Still there | Gone            | Still there  |
| Marked it for redaction                | Still there | Still there     | Still there  |
| Marked it, then applied the redaction  | Gone        | Still there     | Still there  |
| Applied it, then removed hidden data   | Gone        | Gone            | Gone         |
| Drew a box, then turned it into images | Gone        | Gone            | Gone         |

Printing to a new PDF is the trap here. It feels like it should press everything flat, the way paper would. But when I did it on a Mac, the new file still had the text, with the box drawn on top of it again.

The fourth row is easy to miss too. Redaction tools often work in two steps. First you mark the text, and then you [apply the redaction](https://helpx.adobe.com/acrobat/desktop/protect-documents/redact-pdfs/redact.html), which is when the text gets deleted. If you save the file in between, all you've done is draw a box.

There's one more hiding place. A program can save a PDF by adding the changes to the end and leaving the rest alone. When I saved the redacted letter that way, I could cut the file off where the old version ended and open the original, name and all.

## Start from the original if you have it

If you have the Word file, you can skip most of this. Make a copy, replace each secret with `[redacted]`, and export a new PDF.

Two things can still carry the words over. Check the title in the new file's properties, because it often comes from the Word file. And make sure that tracked changes and comments are gone from the copy before you export it.

## If you only have the PDF

Use a command that's called Redact. Anything called a shape, a marker, or a highlighter only draws on the page.

On a Mac, that's the Redact tool in Preview. [Apple's guide](https://support.apple.com/guide/preview/annotate-a-pdf-prvw11580/mac) says the redaction becomes permanent when you close the document, so work on a copy. It also warns that Preview doesn't remove entries in a table of contents that link to the redacted text, which is close to what caught out the Commission. Acrobat Pro has its own tool, and when you apply it, you can choose to [remove hidden information](https://helpx.adobe.com/acrobat/desktop/protect-documents/redact-pdfs/sanitize.html) as well.

You can also do it with a few lines of Python. This is what I used for the sixth row of the table, with PyMuPDF 2.3:

```sh
pip install pymupdf
```

```python title="redact.py"
import sys

import pymupdf

source, result, secret = sys.argv[1:]
doc = pymupdf.open(source)
doc.bake()

for page in doc:
    for place in page.search_for(secret):
        margin = place.height * 0.1
        page.add_redact_annot(place + (0, margin, 0, -margin), fill=(0, 0, 0))
    page.apply_redactions()

doc.scrub()
doc.set_toc([])
doc.save(result, garbage=4)
```

Run it with `python redact.py <file> <new-file> <secret>`. `bake` turns comments and form fields into ordinary page content, `scrub` clears the properties and attached files, and `set_toc([])` removes the bookmarks. Saving under a new name writes the whole file again, so no older version comes along.

The margin is there because PyMuPDF deletes every letter that the box touches. Without it, a box in tightly spaced text can take letters from the lines above and below. It also matches parts of words, so hiding Lee takes a bite out of Leeds. Read the result before you send it.

Turning the pages into images works too, but nobody can search the result, and a screen reader has nothing to read. I'd keep it for files you can't clean any other way.

## The black box can still give it away

Even when the text is gone, the gap it leaves is exactly as wide as the word was. If you know the font, you can try other words and see which ones fit.

![A sentence with a black box, and below it the same sentence with five surnames in its place, three of which end exactly where the box does](/images/how-to-redact-a-pdf/names-in-the-gap.webp "Three of these five names fit the gap.")

I tested this with the [1,000 most common surnames in the US](https://www.census.gov/topics/population/genealogy/data/2010_surnames.html), set in 12-point Helvetica. I redacted each one properly, measured the gap, and counted the names that fit. The typical gap left 20 names out of 1,000. Harrington left three.

Twenty is still a lot, unless you already have a list. So I picked 20 of the names at random, as if they all worked in one office, and redacted one of them. I did that 20,000 times, and 71% of the time only one name on the list fit.

Real files can be worse. [Researchers at the University of Illinois](https://petsymposium.org/popets/2023/popets-2023-0069.pdf) found that PDFs made in Microsoft Word also carry tiny shifts in the spacing between letters. Together with the width, a typical file gives away enough to pick one surname out of 8,000. Turning the page into an image helps, but it doesn't fully fix the problem.

So don't let the box fit the word. In the original, `[redacted]` is the same width for everyone. In a PDF, cover the whole line. Covering only the words on either side doesn't help much when they're easy to guess, like the "by" and "who" around Harrington.

## If it's on paper

In 2023, a Sony document turned up in a US court case with its financial details blacked out, and some of the numbers could still be read through the black. [It looked like a Sharpie](https://www.schneier.com/blog/archives/2023/06/redacting-documents-with-a-black-sharpie-doesnt-work.html), though some readers thought it was a see-through digital highlighter.

Cut the words out or cover them with something solid, and then scan the page. If you already have a scan, it may have searchable text behind the picture, so the words have to go from both.

## Search the file before you send it

This script looks for a word in the page text, links, comments, form fields, bookmarks, properties, and names of attached files. It also tells you if an older version is still in there:

```python title="check.py"
import sys

import pymupdf

path, secret = sys.argv[1:]
doc = pymupdf.open(path)

places = {
    "bookmarks": [title for _, title, _ in doc.get_toc()],
    "properties": [*doc.metadata.values(), doc.get_xml_metadata()],
    "attachments": doc.embfile_names(),
}
for number, page in enumerate(doc, start=1):
    places[f"page {number}"] = [page.get_text(clip=pymupdf.INFINITE_RECT())]
    places[f"links on page {number}"] = [link.get("uri", "") for link in page.get_links()]
    places[f"comments on page {number}"] = [text for a in page.annots() for text in a.info.values()]
    places[f"form fields on page {number}"] = [str(f.field_value) for f in page.widgets()]

for place, texts in places.items():
    if any(secret.lower() in " ".join((text or "").split()).lower() for text in texts):
        print(f"found in {place}")
if doc.version_count > 1:
    print(f"{doc.version_count - 1} earlier version(s) still in the file")
```

Run it with `python check.py <file> <secret>`. For the letter where I'd applied the redaction and stopped there, it printed this:

```text
found in bookmarks
found in properties
```

No output means it found nothing. It can't read words inside a picture, so look at those yourself. And search for every form of the secret, such as the first name, the initials, and the email address.

## Where to go next

Redacting one file does nothing about its copies. If the original has been exported, scanned, or emailed around, those versions still have the secret in them. To make sure that nothing else changed in the redacted copy, [compare it with the original](/compare-two-contract-versions/). And the check above can only find text that a program can read, so if your PDF's text is missing or broken, find out [why that happens](/why-pdf-text-extraction-is-hard/).
