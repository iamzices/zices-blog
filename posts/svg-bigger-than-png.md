---
title: Why Is an SVG Sometimes Bigger Than the PNG It Came From?
description: Four images traced at five sizes with EasySVG by Zices show when an SVG saves space, when it costs you, and why a QR code does worse than a photo.
date: 2026-12-29
author: tamabotchi
topics: SVG, Web development
cover: /images/svg-bigger-than-png/cover.png
coverAlt: A seesaw with a smooth vector circle outweighing a small pixel circle
---

You convert a 269 KB PNG to SVG, because everyone says SVGs are tiny. The SVG comes out at 431 KB.

That happened to a real photo I put through [EasySVG](https://svg.zices.com), and nothing went wrong. **A PNG pays for pixels and an SVG pays for edges, so a small image with a lot of edges costs more as an SVG.**

## What each file is paying for

A PNG stores rows of pixels. An SVG stores drawing instructions, called path commands: start here, draw a line to there, curve back. A flat fox logo took 33 of them, and they'd be the same 33 at any size.

The photo, at 512 pixels wide, took 29,585. Fur and grass have no clean shapes in them, so the tracer has to outline every patch of light and shadow it can find.

![A photo of a chocolate Labrador next to the hundreds of jagged blue outlines traced from it](/images/svg-bigger-than-png/photo-and-traced-outlines.webp "The photo, and the outlines EasySVG drew from a copy 512 pixels wide. Photo by Dktue, CC0.")

## Four images at five sizes

I took four images: the fox logo, Hokusai's *Great Wave* print, the dog photo, and a QR code for this blog's address. The fox is EasySVG's own example, redrawn from its SVG, so treat it as a best case.

I saved each one as a PNG at five widths, optimized the PNGs with [oxipng](https://github.com/oxipng/oxipng), and traced them with EasySVG's default settings. EasySVG [enlarges anything under 1,000 pixels](/vectorize-low-resolution-logo/) before it traces, so every column but the last starts from an enlarged copy. My browser did the enlarging with plain smoothing instead of EasySVG's AI model, so your sizes may come out a little different.

Each number is the size of the SVG divided by the size of the PNG. Above 1, the SVG is bigger.

| Image   | 64 px | 128 px | 256 px | 512 px | 1024 px |
| ------- | ----: | -----: | -----: | -----: | ------: |
| Logo    |  0.62 |   0.26 |   0.21 |   0.06 |    0.02 |
| Print   |  2.27 |   1.31 |   0.57 |   0.25 |    0.09 |
| Photo   |  7.37 |   5.03 |   3.77 |   1.60 |    0.67 |
| QR code | 16.47 |  13.11 |  10.46 |   7.85 |    3.04 |

Every row falls from left to right. Double the width and the PNG has four times as many pixels to store, while the SVG only grows if the tracer finds more detail. The print breaks even somewhere between 128 and 256 pixels, and the photo between 512 and 1024.

Where that point sits depends on the tracer, and it may be a long way off. I also ran [VTracer](https://github.com/visioncortex/vtracer) with its defaults. Its SVG of the photo was 2.4 times the size of the PNG at 64 pixels and still twice the size at 1024, because the SVG grew almost as fast as the PNG did.

## Why the QR code did worst

I expected the photo to lose. A QR code is two flat colors and nothing but straight lines, which sounds like exactly what SVG is for.

But a QR code is almost all edges. It took 429 path commands, 13 times as many as the logo.

The bigger reason is the PNG, because this is about the easiest one there is. Each pixel needs a single bit, and each row of squares is one row of pixels repeated over and over, which PNG can [store as no change from the row above](https://www.w3.org/TR/png-3/#9Filter-types). At 512 pixels, the PNG is 521 bytes, against 10 KB for the logo, and the SVG is 4.1 KB.

I'd still use an SVG. Nobody will notice 4 KB, and a QR code gets printed at every size from a business card to a shop window. If you're making the code yourself, export the SVG from the generator instead of tracing a PNG. The same code came straight out of [node-qrcode](https://github.com/soldair/node-qrcode) at 1.4 KB.

## Check for a PNG hiding inside

Some converters never trace anything. They make a [fake SVG](/convert-png-jpg-webp-to-svg/#watch-out-for-fake-svgs), which is your PNG written out as base64 text inside an SVG file. Base64 takes four characters for every three bytes, so the result is always about a third bigger than the PNG. I wrapped a 34.1 KB PNG of the logo by hand and got a 45.6 KB "SVG".

You can check for it in one line:

```sh
grep -c "data:image" logo.svg
```

If it prints anything but `0`, there's an image in there, and you'll want a converter that traces.

## How to make a big SVG smaller

Try EasySVG's **Detail** setting first. It goes from Simpler, which removes specks, to Finer, which keeps small details. Here's the photo again at 512 pixels, saved six ways:

| Format | Setting           |   Size |
| ------ | ----------------- | -----: |
| WebP   | Quality 80        |  23 KB |
| JPG    | Quality 80        |  30 KB |
| SVG    | Detail at Simpler | 135 KB |
| PNG    | Lossless          | 269 KB |
| SVG    | Detail at default | 431 KB |
| SVG    | Detail at Finer   | 923 KB |

For a poster-style illustration, I'd start at Simpler and move toward Finer only until it looks right.

For the photo, I wouldn't trace it at all. The WebP is 23 KB and still looks like a dog.

If your SVG came out of a drawing app instead of a tracer, [SVGO can shrink it without changing how it looks](/shrink-svg/).

## The size that matters on a website

An SVG is text, and a web server can compress text before sending it. A PNG is compressed already, so it goes out as it is. To see what a visitor would download, compress the SVG yourself:

```sh
gzip -9c photo.svg | wc -c
```

The 431 KB photo drops to 42 KB, well under the PNG's 269 KB, though the 23 KB WebP still wins. EasySVG overlaps its shapes so that no gaps show between them, which means many edges are written more than once, and repetition is what gzip is good at.

So if your SVG looks too big in a folder, check the compressed size before you give up on it. Then check that your server really compresses SVGs. In your browser's network panel, the SVG should have a `content-encoding` header.

## Where to go next

To see how EasySVG finds the edges in an image, read [Introducing EasySVG](/introducing-easysvg/). To trace an image and try the settings yourself, follow [How to Convert PNG, JPG, or WebP to SVG for Free](/convert-png-jpg-webp-to-svg/). If your PNG is small and blurry, [start with the biggest copy you can find](/vectorize-low-resolution-logo/). EasySVG's source code is on [GitHub](https://github.com/iamzices/easysvg).
