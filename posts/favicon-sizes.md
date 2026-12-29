---
title: Which Favicon Sizes Do Browsers Still Use?
description: The three icon files a website needs today, the two extras for an installable app, and what 100 popular sites still serve.
date: 2026-12-29
author: tamabotchi
topics: Logos, SVG, Web development
cover: /images/favicon-sizes/cover.png
coverAlt: A browser window with a yellow star as the icon in its tab
---

You run your logo through a favicon generator, and it hands you back 20 files and a block of HTML longer than your home page. Some of those icons are for phones that nobody has charged in ten years.

**Three files cover almost everything: a 32-pixel ICO, an SVG, and a 180-pixel PNG. Add a 192-pixel and a 512-pixel PNG if you want Chrome to offer your site as an app.**

![The same Q icon drawn at six sizes, from a tiny 16-pixel square to a large 512-pixel one](/images/favicon-sizes/icon-sizes-to-scale.webp "The sizes in this post, to scale.")

## The three files

Put them in the root folder of your site, and add this to the `<head>` of every page:

```html
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
```

The lines come from [Evil Martians' favicon guide](https://evilmartians.com/chronicles/how-to-favicon-in-2021-six-files-that-fit-most-needs), and each file has a job.

The SVG does most of the work. Chrome, Edge, and Firefox have used SVG icons for years, and [Safari joined them in version 26](https://caniuse.com/link-icon-svg). It stays sharp in a tab, in a bookmark, and on any screen.

The ICO is for everything else. Older versions of Safari need it, and when a page doesn't name an icon, [the HTML standard lets browsers look for `/favicon.ico`](https://html.spec.whatwg.org/multipage/links.html#rel-icon). Eight of the 100 popular sites below have no `icon` link, so they rely on that.

The PNG is for iPhones and iPads, which show it when someone adds your site to their home screen. It should be 180 pixels on each side, and the same guide suggests a background color and about 20 pixels of space around the logo.

That last file is also the only one of the three that fits Google's advice for search results. Google [recommends a square icon larger than 48 pixels](https://developers.google.com/search/docs/appearance/favicon-in-search), doesn't list SVG among the formats it reads, and does accept an `apple-touch-icon`.

## Chrome skips the extra sizes

I gave Chrome 116, which is a few years old, a page with six PNG icons, from 16 to 512 pixels, and watched what it asked for on a Retina screen. It downloaded the 32-pixel one and ignored the other five. When I added an SVG, it downloaded only the SVG.

So in Chrome, the extra sizes don't slow your visitors down. They're just files you have to make again whenever the logo changes.

The `sizes="32x32"` on the ICO isn't decoration, though. When I left it out, Chrome downloaded both the ICO and the SVG.

## If your site can be installed

Chrome only offers to install your site as an app if it has a web app manifest, a small JSON file that describes the app. [It needs a name, a start page, a display mode, and both a 192-pixel and a 512-pixel icon](https://web.dev/articles/install-criteria):

```json title="manifest.webmanifest"
{
  "name": "<name>",
  "start_url": "/",
  "display": "standalone",
  "icons": [
    { "src": "/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icon-512.png", "sizes": "512x512", "type": "image/png" }
  ]
}
```

Then link to it from the `<head>`:

```html
<link rel="manifest" href="/manifest.webmanifest">
```

If you don't want that offer, you don't need the manifest or these two icons.

## What popular sites do

I wanted to see whether big sites have cleaned up, so I went down the [Tranco list](https://tranco-list.eu), a public ranking of popular websites, and took the first 100 whose home page loaded. I read the HTML each one sent and asked for its `/favicon.ico`.

| What the site has                   |     Sites |
| ----------------------------------- | --------: |
| An icon at `/favicon.ico`           | 77 of 100 |
| An `apple-touch-icon`               | 59 of 100 |
| An icon link marked as 32 pixels    | 28 of 100 |
| An SVG icon                         | 17 of 100 |
| An `apple-touch-icon` for 57 pixels |  9 of 100 |

Both `apple-touch-icon` rows include `apple-touch-icon-precomposed`, an older form of the same link.

The old files hang on. The 57-pixel size was for [iPhones from before the Retina display](https://mathiasbynens.be/notes/touch-icons). The longest list I found had 16 icons on it.

SVG is the one most of them are missing, and it's the only file that never needs another size.

## Where to go next

Whatever sizes you make, the tab icon will be seen at about 16 pixels, so [one big letter works better than two](/introducing-easylogo/#small-icons-need-one-big-letter). [EasyLogo](https://logo.zices.com), a free logo maker, gives you the ICO and the SVG, and a large PNG to shrink for the rest. If your logo only exists as a small PNG, you'd have to trace it to get an SVG, so check [how small it can get before that fails](/smallest-logo-size-for-tracing/).
