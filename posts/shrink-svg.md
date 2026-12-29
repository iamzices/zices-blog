---
title: How to Shrink an SVG Without Changing How It Looks
description: Tests on 200 real icons show what SVGO's defaults save, when fewer decimals bend an icon, and what breaks its colors and dark mode.
date: 2026-12-29
author: tamabotchi
topics: SVG, Web development
cover: /images/shrink-svg/cover.png
coverAlt: A long page with a star and lines of code next to a short page with the same star
---

I opened an 11 KB icon of a record button in a text editor. It said the designer's Inkscape window was 1326 pixels wide and sat 686 pixels from the left edge of their screen. None of that helps anyone draw a red circle.

[SVGO](https://github.com/svg/svgo) strips that kind of thing out, and the icon came out at half the size. **On its default settings, SVGO didn't change how any of 200 icons looked, and the ways it can still ruin an SVG are easy to avoid.**

## Run the defaults first

To optimize an SVG without a terminal, use [SVGOMG](https://svgomg.net), which runs SVGO in your browser. With [Node.js](https://nodejs.org) installed, this shrinks one file:

```sh
npx svgo logo.svg -o logo.min.svg
```

And this shrinks every SVG in a folder into a new one, so you keep the originals. Add `-r` if some are in subfolders:

```sh
npx svgo -f icons -o icons-min
```

To see how far you can push it, I took 100 icons that [elementary](https://github.com/elementary/icons) drew in Inkscape and 100 logos from [Devicon](https://github.com/devicons/devicon). I left out files under 3 KB or over 300 KB, and any with text, scripts, or embedded images.

I shrank each one with SVGO 4.1.0 at several settings, drew it 512 pixels wide, and compared it with the original. I counted it as changed if the color of more than 0.1% of its pixels moved by over 25 on the 0 to 255 scale.

| Setting    | Size left, elementary | Size left, Devicon | Icons that changed |
| ---------- | --------------------: | -----------------: | -----------------: |
| 3 decimals |                   41% |                96% |           0 of 200 |
| 2 decimals |                   36% |                72% |          11 of 200 |
| 1 decimal  |                   30% |                47% |         165 of 200 |
| 0 decimals |                   28% |                19% |         196 of 200 |

Three decimals is the default, and it didn't change a single icon. The sizes are for the median icon in each set. Devicon's logos barely shrank because they'd been cleaned up already.

I'd leave out `--multipass`, which runs SVGO over its own output again. It saved less than 1% more, and two of the 200 icons came out with the wrong colors.

## When you can use fewer decimals

Two decimals made the Devicon logos a lot smaller and changed only two of them. Whether you can do the same depends mostly on your SVG's grid, which is the last two numbers in its `viewBox`, or its `width` and `height` if it has no `viewBox`.

Decimals are rounded on that grid. In an icon with `viewBox="0 0 24 24"`, one decimal means every point has to land on one of 240 positions across. In a drawing that's 2400 units wide, it's one of 24,000.

![The same letter Q four times, smooth in the first two, slightly bumpy in the third, and badly bent in the fourth](/images/shrink-svg/letter-at-four-precisions.webp "One letter on a 24-unit grid, saved with 3, 2, 1, and 0 decimals.")

To check, I took 100 logos from [Simple Icons](https://simpleicons.org), which have a lot of fine curves, and put the same shapes on three grids. This is how many changed:

| Decimals | 24 units wide | 240 units wide | 2400 units wide |
| -------: | ------------: | -------------: | --------------: |
|        3 |      2 of 100 |       0 of 100 |        0 of 100 |
|        2 |     80 of 100 |       2 of 100 |        1 of 100 |
|        1 |     99 of 100 |      80 of 100 |        2 of 100 |
|        0 |     99 of 100 |      99 of 100 |       46 of 100 |

Changed doesn't always mean ruined. At two decimals on the 24-unit grid, only 4 of the 100 logos had more than 1% of their pixels change.

Each time the grid got ten times bigger, I could drop one decimal. So I'd keep three for icons drawn on a small grid, try two at around 200 units, and try one at around 2000. The `-p` option sets it:

```sh
npx svgo -p 2 logo.svg -o logo.min.svg
```

Then compare the two files at the largest size you'll use. A bent curve is hard to see on an icon and obvious on a banner.

## Shrunk SVGs can take each other's colors

SVGO also shortens the names inside a file. In the record button, a gradient called `linearGradient3990` became `a`, and in the next file SVGO starts again from `a`.

That's fine while each SVG has its own `<img>` tag. Paste them into the HTML, though, and they all share one list of names. Ask for gradient `a`, and you may get another icon's.

![Four stars in orange, yellow, green, and blue, and below them the same four stars all in orange](/images/shrink-svg/gradients-taken-over.webp "Four shrunk stars in Chrome, as separate images on top and pasted into one page below.")

I pasted 24 shrunk icons with gradients into one page. Eighteen of them changed color or lost parts, both in Chrome 116, which is a few years old, and in the engine inside Safari 27.3. Safari's engine drew the four stars above correctly, though, so a quick test in one browser can miss this.

The fix is to have SVGO put the file name in front of every name. Save this in the folder you run the command from, and SVGO will pick it up:

```js title="svgo.config.mjs"
export default {
  plugins: ['preset-default', 'prefixIds'],
}
```

I shrank the same 24 icons that way and pasted them in again, and none of them changed. The file name goes on classes too, so a `logo` class in `logo.svg` becomes `logo_svg__logo`, and your page's CSS has to match. Two files with the same name still clash, even if they come from different folders.

## The defaults can delete dark mode

Some logos [change color in dark mode](/svg-logo-dark-mode/) with a rule inside the file. If only one shape uses a class, SVGO writes the light color onto that shape and removes the class. The dark rule has nothing left to color, so SVGO removes that too.

None of the 200 icons had a rule like that. When I shrank a navy logo that did, it stayed navy in dark mode in both browsers. Turning off `inlineStyles` brought the pale version back:

```js title="svgo.config.mjs"
export default {
  plugins: [
    {
      name: 'preset-default',
      params: { overrides: { inlineStyles: false } },
    },
    'prefixIds',
  ],
}
```

This is the config I'd use for anything you paste into a page, because it covers both problems.

## Compression doesn't replace this

A web server can [compress an SVG before sending it](/svg-bigger-than-png/#the-size-that-matters-on-a-website), and you might expect that to hide the waste. It doesn't. With both files gzipped, the median elementary icon was still 44% of its original size.

## Where to go next

If your SVG is huge because it was traced from a photo, it'll still be huge after SVGO, so [try a simpler trace](/svg-bigger-than-png/#how-to-make-a-big-svg-smaller) instead. If you're shrinking a logo to use as a browser tab icon, find out [which favicon sizes browsers still use](/favicon-sizes/). And if the file came from somebody you don't know, [check it for scripts](/can-an-svg-contain-a-virus/) before you use it, because SVGO keeps them by default.
