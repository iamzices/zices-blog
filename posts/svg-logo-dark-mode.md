---
title: How to Make an SVG Logo Work in Dark Mode
description: Two ways to make one SVG change color with the page, tested in Chrome and Safari, and five colors that never need to change.
date: 2026-12-29
author: tamabotchi
topics: Logos, SVG, Web development
cover: /images/svg-logo-dark-mode/cover.png
coverAlt: A card that is half white and half black, with a letter A that is black on one half and yellow on the other
---

Your navy logo looks great on a white header. Then someone visits at night, the page goes dark, and the logo all but disappears.

![A navy logo that vanishes on black, the same logo turning pale blue on black, and an orange-brown logo that shows up on both](/images/svg-logo-dark-mode/one-logo-two-backgrounds.webp "Navy everywhere, then navy that turns pale on a dark page, then one color for both.")

In that top row, the contrast drops from 10.6:1 on white to 1.8:1 on near-black, and 1:1 would be invisible. **One SVG can hold both sets of colors, but first you have to know what turns your page dark: the visitor's system, or a switch on your site.**

## If your site follows the system

Put the rule inside the SVG. Give each shape a class, and list its two colors in a `<style>` tag:

```svg title="logo.svg"
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 160">
  <style>
    .ink { fill: #2c3e63; }
    @media (prefers-color-scheme: dark) {
      .ink { fill: #c9d3fb; }
    }
  </style>
  <path class="ink" d="<shape>"/>
</svg>
```

Then use the file in an `<img>` tag like any other logo. I tried it in Chrome 116, which is a few years old, and in the engine inside Safari 27.3, which is current. It changed color in both, and it also worked as a CSS background. If you shrink the file with SVGO, change one setting first, because [its defaults can delete the dark rule](/shrink-svg/#the-defaults-can-delete-dark-mode).

Safari only got this working reliably [in version 27](https://developer.apple.com/documentation/safari-release-notes/safari-27-release-notes), which came out in September 2026. Anyone on an earlier version may still see the navy logo on your dark page. To cover them, make two files, one in each color, and let the page choose:

```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="logo-dark.svg">
  <img src="logo.svg" alt="Quiet Harbor" width="160">
</picture>
```

Only do either of these if your page really goes dark. The rule checks the visitor's system, not your background. When I put the logo on a plain white page and set the system to dark, it turned pale blue on white, at 1.5:1. That's worse than navy on near-black.

## If your site has its own switch

A theme switch usually sets a class or an attribute on the page, and a logo in an `<img>` tag can't see it. If the visitor's system is light and they switch your site to dark, the logo stays navy.

You may read that setting `color-scheme` in the page's CSS fixes this, because an SVG image is supposed to [follow the page's color scheme](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-color-scheme). It did in Chrome. In Safari 27.3, the logo kept following the system. WebKit, the engine inside Safari, [got a fix in December 2026](https://bugs.webkit.org/show_bug.cgi?id=283489), so a later version should behave like Chrome.

What works in both is pasting the SVG into the HTML and using `currentColor`, which takes the text color from your CSS:

```html
<style>
  .logo { width: 160px; color: #2c3e63; }
  [data-theme="dark"] .logo { color: #c9d3fb; }
</style>

<svg class="logo" viewBox="0 0 640 160" role="img" aria-label="Quiet Harbor">
  <path fill="currentColor" d="<shape>"/>
</svg>
```

Change `[data-theme="dark"]` to whatever your switch sets. If your site also follows the system, set the logo's pale color everywhere your CSS sets the dark background, so the two always change together. I tested every combination of a light or dark system with a light or dark site, and the logo matched the site each time.

If your logo has more than one color, give each shape a class instead of `currentColor`, and set its `fill` in the same two rules.

This is how each way did, with `color-scheme` set on the page:

| Way of adding the logo           | Follows the system           | Follows a switch              |
| -------------------------------- | ---------------------------- | ----------------------------- |
| `<img>` tag, rule inside the SVG | Yes                          | In Chrome, not in Safari 27.3 |
| `<picture>` tag, two files       | Yes                          | No                            |
| Pasted into the HTML             | Yes, with a rule in your CSS | Yes, with a rule in your CSS  |

## If the page isn't yours

An email signature or a partner's website can be light or dark, and you don't get to add a rule. There, the logo needs one color that works on both.

I measured the 18 preset colors in [EasyLogo](https://logo.zices.com), a free logo maker, on white and on `#121212`, a common dark background. Accessibility guidelines ask for [at least 3:1 for icons](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html), and five colors passed on both:

| Color      | Hex code  | On white | On near-black |
| ---------- | --------- | -------: | ------------: |
| Teal       | `#3f8a8c` |    4.0:1 |         4.7:1 |
| Slate      | `#5b7290` |    4.9:1 |         3.8:1 |
| Terracotta | `#c2704f` |    3.7:1 |         5.1:1 |
| Rose       | `#c97b84` |    3.2:1 |         5.9:1 |
| Forest     | `#3d6b55` |    6.1:1 |         3.1:1 |

They're all middle tones. Pastels disappear on white, and deep colors disappear on near-black. Keep them for logos, though. Small text needs [at least 4.5:1](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), and the best any color can do on both of those backgrounds is 4.3:1.

If your brand color isn't a middle tone, put the logo on a tile. A pale letter on a navy tile brings its own background with it, so you can read it anywhere, even where the tile fades into a dark page.

## Where to go next

If you don't have a logo yet, [EasyLogo makes the letters and the tile](/introducing-easylogo/) from a name and a color. If the letters change shape when you put the logo on a page, read [Why an SVG Logo Shows the Wrong Font](/svg-logo-wrong-font/).
