---
title: "Introducing EasyLogo: A Free Logo Maker That Starts With a Name"
description: EasyLogo by Zices turns a name into a matching wordmark and icon in the browser, and two tests show which icons and colors are easiest to read.
date: 2026-12-29
author: tamabotchi
topics: Logos, SVG
cover: /images/introducing-easylogo/cover.png
coverAlt: The letter A on three icon tiles in different shapes and colors
---

You've finally named the project. Now the website header wants a logo, the browser tab wants a tiny one, and the app store wants a square one. You were hoping to spend the afternoon on the project.

**[EasyLogo](https://logo.zices.com) is a free logo maker that turns a name into a matching wordmark and icon while you type.** It runs in your browser, with no account and no watermark, and the logos are yours to use commercially.

## One name, two logos

A wordmark is the whole name in a chosen font. It suits wide spaces, like a website header. An icon is one or two initials on a tile, for the places where a whole name would be unreadable.

EasyLogo makes both from the same font and color, so changing either one updates the pair. The same goes for the extras: a gradient, a 3D shadow like the one on Nightowl Radio, or a sticker outline.

![Wordmarks and matching icons for Quiet Harbor in navy, Nightowl Radio in coral, and Pebble & Co in green](/images/introducing-easylogo/three-names-three-logos.webp "Three made-up names, each with its own font, color, and tile shape.")

To make your own, [open EasyLogo](https://logo.zices.com) and type a name. Then pick a font, a color, and a tile, and download each logo as an SVG, PNG, or JPG. The icon also comes as an ICO file for browser tabs.

There are 13 fonts, and 18 preset colors if you don't have a hex code in mind. I'd start with the font. The three logos above would still look like different businesses in the same color.

## Small icons need one big letter

A browser tab shows your icon at about 16 pixels. I drew the Quiet Harbor icon at that size four ways and enlarged the results:

![Four navy icons at 16 pixels: a crowded QH, a small Q that looks like a lowercase a, a larger Q, and a large script Q with a clear tail](/images/introducing-easylogo/icons-at-16-pixels.webp "Fredoka with two letters, with one, and with one at size XL, then Pacifico with one at size XL.")

Two letters fill the tile and leave no room to grow. One letter at the default size could pass for a lowercase *a*. Set **Size** to XL, and it's a Q again.

So for a favicon, the small picture in a browser tab, I'd use one letter at XL. The script Q is the clearest of the four, because its tail survives, so check your own letter at this size before you settle on a font.

The ICO file has 16, 32, and 48 pixel versions inside, so the browser can choose the one it needs. It's one of [three icon files a website needs](/favicon-sizes/). If an app store asks for a square, choose the square tile. The PNG is 1024 pixels on each side.

## Colors that stay readable

Pick navy, and EasyLogo doesn't put a navy letter on a navy tile. It mixes a pale tint for the letter, or a dark shade if your color is light. That's the solid style, and inverse swaps the two. The white and black styles keep your color for the letter, unless it's nearly as light or dark as the tile.

I wanted to know how well that works, so I measured the contrast between the letter and the tile for all 18 preset colors in all four tile styles. Accessibility guidelines ask for [at least 3:1 for icons](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html), on a scale from 1:1 for two identical colors to 21:1 for black on white. They make an exception for logos, but it's still a good test of whether people can see yours.

| Tile style | Colors below 3:1 | Lowest contrast |
| ---------- | ---------------: | --------------: |
| Solid      |          0 of 18 |           3.2:1 |
| Inverse    |          0 of 18 |           3.2:1 |
| White      |          7 of 18 |           1.6:1 |
| Black      |          1 of 18 |           2.6:1 |

With a flat color, solid and inverse are safe with every preset. White is where you can go wrong, because a pastel letter on a white tile nearly vanishes. The seven to avoid there are pink, coral, peach, sky, lavender, mustard, and sage. The swatches aren't labeled, but that's the order they appear in. On black, it's only plum.

If your site has a dark theme, [the logo can change color along with it](/svg-logo-dark-mode/).

## The SVG doesn't need the font

An SVG stays sharp at any size, so it's the file to keep. But if it stores the name as text, [any computer without the font will swap in another one](/svg-logo-wrong-font/). EasyLogo saves the letters as outlines, so their shapes don't depend on the font.

The trade-off is that you can't retype the name in the file. If it changes, go back to EasyLogo, which remembers your last settings in your browser.

## What it leaves to you

EasyLogo only does letters. It won't draw you an owl for Nightowl Radio, and someone else could pick the same font and color. If your brand has to be unmistakable, that's a job for a designer.

It also only knows Western European letters. *Café Noël* and *Ångström* came out fine, but *Łódź* lost two letters, and *Москва*, *Αθήνα*, and *東京* didn't work in any of the 13 fonts. EasyLogo lists the letters it had to leave out, so check for that message before you download.

## Where to go next

For each step and every file format, follow [How to Make a Logo From a Name for Free](/make-a-logo-from-your-name/). If you already have a logo and it's stuck as a PNG, [EasySVG can redraw it](/introducing-easysvg/). EasyLogo's source code is on [GitHub](https://github.com/iamzices/easylogo).
