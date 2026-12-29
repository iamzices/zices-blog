---
title: DocFGP Now Supports Scanned Documents in 100+ Languages
description: DocFGP by Zices can now read and compare scans in more than 100 languages, and all it takes is one install and one setting.
date: 2026-11-12
updated: 2026-12-28
author: tamabotchi
topics: Document deduplication, OCR
cover: /images/docfgp-scanned-documents-100-languages/cover.png
coverAlt: A scanned page with characters from four scripts
---

Finding duplicates of a scan starts with OCR (optical character recognition), and OCR only works if it knows the language.

**[DocFGP](/introducing-docfgp/) can now read and compare scanned documents in more than 100 languages.** You install a language pack, tell DocFGP which language to expect, and everything else works as before.

## Install the language pack

The standard install already covers English and 55 other languages written in the Latin alphabet. For the rest, add the `languages` extra. I've included `office` here too, which handles Word and PowerPoint files:

```sh
pip install "docfgp[office,languages]"
```

## Set the language

Set `ocr_language` to the language of your scans. This example compares a Simplified Chinese contract with a scan of it:

```python
from docfgp import FingerprintConfig, Fingerprinter

fingerprinter = Fingerprinter(FingerprintConfig(ocr_language="chi_sim"))
contract = fingerprinter.fingerprint("contract.zh.docx")
scan = fingerprinter.fingerprint("contract-scan.zh.jpg")


def coverage(a, b):
    """Return the share of a's text that also appears in b."""
    b_counts = dict(b.shingle_counts)
    shared = sum(min(count, b_counts.get(value, 0)) for value, count in a.shingle_counts)
    return shared / max(a.shingle_total, 1)


print(scan.quality.status)  # text_and_visual
print(coverage(scan, contract))  # 1.0
```

A status of `text_and_visual` means OCR could read the scan's text. Coverage is the share of that text that also appears in the Word file, so this is a match.

The command line takes the language too:

```sh
docfgp --ocr-language chi_sim contract-scan.zh.jpg
```

## Find your language code

These are the codes for common languages, and the [DocFGP Languages](https://github.com/docfgp/docfgp-languages#usage) page has every one in the language pack:

| Language              | Code      |
| --------------------- | --------- |
| Chinese (Simplified)  | `chi_sim` |
| Chinese (Traditional) | `chi_tra` |
| Japanese              | `jpn`     |
| Korean                | `kor`     |
| Arabic                | `ara`     |
| Russian               | `rus`     |
| Ukrainian             | `ukr`     |
| Hindi                 | `hin`     |
| Thai                  | `tha`     |
| Hebrew                | `heb`     |
| Greek                 | `ell`     |
| Persian               | `fas`     |
| French                | `fra`     |
| German                | `deu`     |
| Spanish               | `spa`     |

If your scans mix languages, join the codes with `+`, as in `chi_sim+eng`. For vertical Chinese, Japanese, or Korean text, add `_vert` to the code, as in `jpn_vert`.

## Don't skip the setting

DocFGP uses English OCR unless you tell it otherwise, and English OCR can't read other scripts. A Chinese scan ends up with no text to compare. A Russian scan is worse, because it ends up with the wrong text. Either way, it won't match its original.

So if a scan you expected to match doesn't, the language is the first thing I'd check.

## Where to go next

To clean up a folder that mixes scans with other files, read [How to Deduplicate Documents Across Formats](/deduplicate-documents-across-formats/). It also shows how much scan quality matters.
