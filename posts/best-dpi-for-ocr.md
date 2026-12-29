---
title: What DPI Is Good Enough for OCR?
description: Two OCR engines read 180 simulated scans at ten resolutions, and the height of the letters in pixels predicted the result better than the DPI did.
date: 2026-12-29
author: tamabotchi
topics: OCR
cover: /images/best-dpi-for-ocr/cover.png
coverAlt: A page next to a magnifying glass that shows a letter made of pixels
---

You're about to scan a filing cabinet, and the software wants a number. Everybody says 300 DPI (dots per inch, or pixels for every inch of paper). Your scanner goes up to 600, which sounds twice as good, and 150 would be done in time for lunch.

**For OCR (optical character recognition), 300 DPI is enough for nearly any printed page, and 200 is enough for normal-sized text.** What matters is how many pixels tall the letters are, and about 12 is where the trouble stops.

## Where reading breaks down

I took pages from a Sherlock Holmes book, set them in Times and Helvetica at three sizes, and turned them into simulated scans at ten resolutions. Each one got a slight tilt, soft edges, and some noise. Then two OCR engines read all 180 of them: [Tesseract](https://github.com/tesseract-ocr/tesseract) 5.5.4, which is free and widely used, and the one built into macOS.

This is what Tesseract did:

![Two charts. On the left, three curves for three text sizes reach 100% at different resolutions. On the right, the same results fall on a single curve that levels off at about 12 pixels](/images/best-dpi-for-ocr/dpi-and-letter-height.webp "The share of words that Tesseract read correctly, against DPI and against the height of a capital letter.")

On the left, each text size has its own curve. At 75 DPI, Tesseract read 95% of the words in 12-point text and 16% of them in 8-point text. No single DPI is good or bad until you know how big the print is.

On the right are the same scans, but this time I worked out how tall a capital letter is in pixels. The three curves turn into one. Below 6 pixels, Tesseract gets a quarter of the words at best. At 12, it gets about 99% of them, and more pixels don't help after that.

The macOS engine did better on tiny letters and leveled off sooner, at about 9 pixels. At 600 DPI, neither one gained more than half a point over 200, and a 600 DPI scan has nine times as many pixels.

## A rule you can do in your head

Divide 1,500 by the size of the smallest text you care about. That's the DPI you need:

| Smallest text | DPI |
| ------------: | --: |
|     12 points | 125 |
|     10 points | 150 |
|      8 points | 190 |
|      6 points | 250 |
|      5 points | 300 |

That makes a capital about 14 pixels tall, which leaves a little room to spare. I got the rule from the first test, so I checked it on six sizes I hadn't used, from 5 to 14 points. Both engines read between 97% and 100% of the words every time. With half the DPI, Tesseract dropped to between 70% and 81%.

That fits the usual advice. Tesseract's guide says that it [works best at 300 DPI or more](https://tesseract-ocr.github.io/tessdoc/ImproveQuality.html), and 300 is what you need for 5-point print, which is smaller than most footnotes. So it works for nearly everything without anyone having to check. If you don't know what's in the filing cabinet, use 300.

A photo from a phone doesn't have a real DPI, so go by the letters. Zoom in and see how many pixels tall a capital is. If a letter-size page fills a 12-megapixel photo, you're at about 360 DPI. If the page is only a third as tall as the photo, you're at 120.

## Numbers fail in a worse way

When a word is misread, you usually notice, or you can guess what it was. A wrong number can look just like a right one. So I made pages of nothing but account numbers, amounts, and dates.

With 8-point text at 100 DPI, Tesseract got 24% of them wrong, compared with 13% of the words in ordinary text. Tesseract misread 86 numbers in that run. Some were obvious garbage, but 34 still looked like real numbers. These are four of the mistakes:

| On the page | What Tesseract read |
| ----------- | ------------------- |
| 03/12/2022  | 09/12/2022          |
| 373145      | 973145              |
| 5673.29     | $673.29             |
| 6828.71     | 682871              |

At 150 DPI and up, it read every number correctly at both sizes I tried, 8 and 10 points. If you're scanning invoices or bank statements, this is the reason not to go low.

The macOS engine had a different problem. At 200 DPI, it skipped 29 of the 352 numbers in 8-point text, and it still skipped some at 600. So count the rows, whatever DPI you use.

## What more DPI can't fix

Next I made the scans worse on purpose. This is 10-point text, and the number is the share of words that Tesseract read correctly:

| Scan                  | 100 DPI | 300 DPI | 600 DPI |
| --------------------- | ------: | ------: | ------: |
| Clean                 |     97% |     99% |     99% |
| Faint                 |     81% |     96% |     93% |
| Black and white       |     67% |     96% |     96% |
| Slightly out of focus |     77% |     86% |     55% |

Tesseract did worse on the blurry scan at 600 DPI, although the macOS engine read 99% of it. Tesseract has trouble with letters that are both large and soft, and shrinking that scan to half its size brought it back to 91%. If a page comes out soft, clean the glass or hold the phone still, because more DPI won't help.

Black and white means that every pixel is either black or white, with no grays between them. Many scanners offer it because the files are small, but the grays along the edge of a letter tell the software where the edge is. Scan in grayscale.

## If you're stuck with a low-resolution scan

Make it bigger. That can't add detail, but Tesseract was built for letters of a certain size, and enlarging the image gets them there. Tripling a 75 DPI scan took Tesseract from 80% to 98% of the words in 10-point text, and from 16% to 90% in 8-point text.

Most image editors can do it. In Python, it takes one line with Pillow, which you can install with `pip install pillow`:

```python
from PIL import Image

scan = Image.open("<file>").convert("L")
scan.resize((scan.width * 3, scan.height * 3), Image.Resampling.BICUBIC).save("bigger.png")
```

It has limits. At 60 DPI, enlarging 8-point text only got it to 66%.

## Before you throw away the paper

OCR isn't the only reason to scan. If the scan will replace the paper, scan for people too, because the software you'll use in ten years may read things that today's can't. The US government requires [at least 300 pixels per inch](https://www.law.cornell.edu/cfr/text/36/1236.50) when its agencies digitize modern paper records that they have to keep forever.

My scans were simulated, in English, and in two clear fonts. Handwriting, worn type, and other languages will do worse, so try ten of your own pages before you do a thousand.

## Where to go next

Even a good scan has a few mistakes, so it never matches the original word for word. That matters if you want to [match scans with the files they came from](/deduplicate-documents-across-formats/). If your pages are already in a PDF, find out [which ones have bad text](/why-pdf-text-extraction-is-hard/) before you scan anything again.
