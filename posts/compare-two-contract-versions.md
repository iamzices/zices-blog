---
title: How to Find What Changed Between Two Versions of a Contract
description: Compare a returned contract with your own copy, whether it's a Word file, a PDF, or a scan, and check for the edits a word comparison misses.
date: 2026-12-29
author: tamabotchi
topics: File management, OCR, PDF
cover: /images/compare-two-contract-versions/cover.png
coverAlt: Two contracts side by side, with one line highlighted in the second
---

You send someone a contract, and it comes back as a PDF with a note that says "just a few small tweaks." Nothing is marked. They've also exported it in a different font, so every line breaks in a new place, and holding the two side by side gets you nowhere.

**Compare the words first, because one changed word can flip a clause and leave the page looking the same.**

## Five small edits

To see what catches them, I took [Common Paper's mutual NDA](https://github.com/CommonPaper/Mutual-NDA), a 1,000-word template that's free to use and change under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), and played the other side. I made five edits, then exported it in a new font and paper size:

| Section | Original                                       | Returned copy                    |
| ------- | ---------------------------------------------- | -------------------------------- |
| 2(b)    | prior written approval                         | prior approval                   |
| 2(c)    | but no less than a reasonable standard of care | (deleted)                        |
| 4       | at the Disclosing Party's expense              | at the Receiving Party's expense |
| 5       | will survive                                   | will not survive                 |
| 9       | exclusive jurisdiction                         | non-exclusive jurisdiction       |

The fourth one is a single three-letter word. With it, the duty to keep secrets no longer outlives the agreement.

Then I compared the two PDFs in four ways:

| Way of comparing | What it said                    |
| ---------------- | ------------------------------- |
| File hash        | The files are different         |
| Resemblance      | 94% of the wording is the same  |
| Line by line     | 55 of 75 lines have changed     |
| Word by word     | 5 words or phrases have changed |

A file hash changes every time someone exports a file, so it says nothing about the words. Resemblance is the similarity score from [DocFGP](/introducing-docfgp/), which is built to find copies, and it's right that these are the same contract. It just can't tell you that the other 6% is where the trouble is. The line comparison was thrown off by the new line breaks.

Only the word comparison gave me something I could act on.

## If both files are Word documents

Word can do this for you. On the **Review** tab, choose **Compare**. Then pick **Compare two versions of a document** [on Windows](https://support.microsoft.com/en-us/office/compare-document-differences-using-the-legal-blackline-option-dbfc7351-4022-43a2-a0c4-54d1898702a0), or **Compare Documents** [on a Mac](https://support.microsoft.com/en-us/office/compare-and-merge-two-versions-of-a-document-f5059749-a797-4db7-a8fb-b3b27eb8b87e), and select the two files. You get a new document with the differences marked, and your original stays as it was.

If they sent you a PDF, it's worth asking for the Word file first.

## If one of them is a PDF

If you don't use Python, [Draftable](https://www.draftable.com/compare) compares PDFs and Word files on its website for free. That means uploading your contract, and [anyone with the link can see the comparison](https://www.draftable.com/privacy), so check that you're allowed to share it.

To keep the contract on your own computer, use this script. It pulls the words out of two PDFs and prints only what differs. If your version is a Word file, save it as a PDF first. You'll need Python and one package:

```sh
pip install pypdfium2
```

```python title="compare.py"
import difflib
import re
import sys

import pypdfium2 as pdfium

STRAIGHT = str.maketrans("“”‘’", "\"\"''")
# Matches the hyphen in words split across two lines
SPLIT = re.compile(r"[\x02\u00ad\u2010\ufffe]\s*|-\s*\n\s*")


def words(path):
    with pdfium.PdfDocument(path) as pdf:
        pages = [page.get_textpage().get_text_bounded() for page in pdf]
    for number, text in enumerate(pages, 1):
        if not text.strip():
            print(f"{path}: page {number} has no text to compare")
    return SPLIT.sub("", "\n".join(pages)).translate(STRAIGHT).split()


old, new = words(sys.argv[1]), words(sys.argv[2])
matcher = difflib.SequenceMatcher(None, old, new, autojunk=False)
for kind, a, b, c, d in matcher.get_opcodes():
    if kind != "equal":
        print("After:", *old[max(a - 5, 0) : a])
        print("  Old:", *old[a:b])
        print("  New:", *new[c:d])
```

Give it your version first, then theirs:

```sh
python compare.py ours.pdf theirs.pdf
```

For the fourth edit, it printed this:

```text
After: relating to Confidential Information will
  Old:
  New: not
```

It found all five edits and nothing else. On a copy I'd exported again without editing, it printed nothing. If your PDFs have page numbers or footers, those show up as changes too. If it says a page has no text, that page is a picture, and nothing on it was compared.

## If it came back as a scan

A scan is a picture, so there are no words to compare until OCR reads them. [OCRmyPDF](https://github.com/ocrmypdf/OCRmyPDF) is a free tool that adds the text to a scanned PDF, using the Tesseract OCR engine. Run it on the scan, then compare the PDF it makes.

I tried Tesseract on simulated scans of the edited contract. At 200 dpi, the comparison found all five edits, plus one stray quotation mark that OCR had made up. On a blurry, crooked scan at 120 dpi, OCR read only 152 of the 1,027 words. If you see whole sections marked as missing, ask for a better scan.

## What a word comparison can't see

I drew a line through a phrase in my own copy and ran the script again. It printed nothing.

![A paragraph of the contract with the words "at the Disclosing Party's expense," struck out](/images/compare-two-contract-versions/struck-out-phrase.webp "The phrase is crossed out, but its words are still in the file.")

A PDF stores the words and the line separately, and the script only reads the words. It also misses anything filled into a form field, typed as a comment, written by hand, or pasted in as a picture. So once you've checked the words, flip through the pages and look for all of those.

Then do it all once more with the final copy, right before you sign. That's the version that counts, and in 2009 a council [signed the wrong one](/final-v2-final-file-names/).

## Where to go next

If you have a folder full of copies and don't know which ones differ, [compare their text hashes first](/docfgp-vs-file-hashes/). To see how resemblance is worked out, read [How Near-Duplicate Document Detection Works](/how-near-duplicate-document-detection-works/).
