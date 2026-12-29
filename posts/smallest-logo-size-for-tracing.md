---
title: How Small Can a Logo Get Before Tracing Fails?
description: Tests with EasySVG by Zices show how many pixels a line, a gap, or a dot needs to survive tracing, and how 100 brand icons held up.
date: 2026-12-29
author: tamabotchi
topics: Logos, SVG
cover: /images/smallest-logo-size-for-tracing/cover.png
coverAlt: A large star, a smaller star, and a tiny star made of a few square pixels
---

The designer has moved on, the original file is gone, and the only copy of the logo is a 64-pixel thumbnail. You need an SVG by Friday.

The 64 alone doesn't tell you whether that will work. **What counts is how many pixels your logo's smallest detail gets: about 2.5 for a line and 3.5 for a dot, and more if it has a color of its own.**

## One logo at four sizes

I drew a small lighthouse with a red lamp, saved it at four sizes, and traced each one with [EasySVG](https://svg.zices.com). All the tests in this post use its plain enlarging, which is what you get in a browser without WebGPU. In a browser that has it, an AI model sharpens a small image first, so your results may differ.

![Four pixelated lighthouses above their traced versions, from a broken one on the left to a clean one on the right](/images/smallest-logo-size-for-tracing/lighthouse-at-four-sizes.webp "The PNGs on top and the traced SVGs below, from copies 32, 48, 64, and 128 pixels wide.")

At 128 pixels, everything is there. At 64, some straight edges lean, but nobody would mistake it for another logo. At 48, the lamp is gone and the two waves have grown together. At 32, it isn't a lighthouse anymore.

The lamp is the part to look at. You can still see it in the 48-pixel PNG, and EasySVG threw it away.

## How many pixels a detail needs

To find the limits, I traced simple 64-pixel images with a thin detail in them and made the detail a little wider each time. A detail can land neatly on the pixel grid or fall between two pixels, so I tried each width in eight positions. This is the smallest width that survived all eight:

| Detail                           | Width it needs |
| -------------------------------- | -------------: |
| A gap between two shapes         |     1.0 pixels |
| A slot cut into one shape        |     2.0 pixels |
| A line in a color used elsewhere |     2.5 pixels |
| A dot in a color used elsewhere  |     3.5 pixels |
| A line in a color of its own     |     4.0 pixels |
| A dot in a color of its own      |     5.0 pixels |

The last two rows are for a red detail beside a black block, and none of the lines touch anything. A line that joins a bigger shape at both ends survived from 1.25 pixels.

A detail in a color of its own needs more because of how EasySVG picks colors. It takes them from the flat areas of an image and skips the blended pixels along the edges. A tiny dot is nearly all edge, so its color never makes the list.

That leads to an odd failure. Between 3 and 4.5 pixels, my red dot often survived as a shape and came out black, because black was the closest color left. If a small accent changes color in your SVG, that's why.

To check your own logo, zoom in until you can count the pixels across its thinnest line, narrowest gap, and smallest dot, and compare them with the table. The lamp takes up about a fourteenth of the picture's width, so it needs a picture about 71 pixels wide. At 64 pixels it was 4.5 pixels across, and it got lucky.

## Big images lose dots too

EasySVG also removes specks, and it decides what a speck is by comparing it with the whole picture. A dot has to be about 1.6% as wide as a square picture, or it's gone. That doesn't matter at 64 pixels, but at 1024 a dot needs to be 17 pixels wide.

So if the dot on an *i* disappears from a large, sharp logo, the image isn't the problem. Move **Detail** to Finer. That kept a 10-pixel dot in the same picture.

## What happens to real logos

Real logos have more than one detail to lose, so I took 100 brand icons from [Simple Icons](https://simpleicons.org), drew each one in black on white at sizes from 16 to 1024 pixels, and traced them. They're all one color, so this doesn't test small accents.

An icon passed if it still had the same number of shapes and holes as the original, not counting specks. The last column is the share of the picture's pixels that came out wrong for the median icon.

| Size of the PNG | Icons that passed | Pixels that are wrong |
| --------------- | ----------------: | --------------------: |
| 16 pixels       |         18 of 100 |                 10.1% |
| 32 pixels       |         50 of 100 |                  3.5% |
| 64 pixels       |         73 of 100 |                  1.4% |
| 128 pixels      |         83 of 100 |                  0.7% |
| 256 pixels      |         91 of 100 |                  0.3% |
| 1024 pixels     |         94 of 100 |                  0.1% |

At 16 pixels, the size of a small browser tab icon, most logos are hopeless. A 64-pixel thumbnail is a better bet than I expected. I'd look for at least 128 pixels, and 256 if the logo has thin lines or a small accent color.

## What helps when it's too small

A bigger copy helps most, so [look for one first](/vectorize-low-resolution-logo/#step-1-find-the-biggest-copy-you-have).

Enlarging the one you have isn't worth it. I blew the 64-pixel icons up to 1024 pixels before tracing them, and 75 passed instead of 73. The outlines got a little closer, with 1.0% of the pixels wrong instead of 1.4%. But EasySVG took the blended edges for colors, so a typical black icon came out in nine colors instead of two, and the SVG was about 100 times bigger.

Setting **Colours** to the exact number, counting the white background, helped a little. My red dot then came through at 4 pixels instead of 5.

If only a detail is missing, it's quicker to put it back by hand. An SVG is text, and a dot is one line of it. This brought the lamp back in the 48-pixel lighthouse, just before the closing `</svg>`:

```svg
<circle cx="24" cy="9.75" r="1.7" fill="#e5532c"/>
```

The numbers use the same units as the pixels in the PNG, so you can read the position straight from an image editor.

## Where to go next

To trace the copy you end up with, follow [How to Turn a Blurry, Low-Resolution Logo Into a Sharp SVG](/vectorize-low-resolution-logo/). If the logo is mostly a name, it may be faster to [set it again in EasyLogo](/introducing-easylogo/). EasySVG's source code is on [GitHub](https://github.com/iamzices/easysvg).
