---
title: Why an SVG Logo Shows the Wrong Font
description: Fix an SVG whose letters change on a website, and see which of five ways to save one logo held up in both Chrome and Safari.
date: 2026-12-29
author: tamabotchi
topics: Logos, SVG, Web development
cover: /images/svg-logo-wrong-font/cover.png
coverAlt: A bold script letter A turning into a thin letter A with serifs
---

You open `logo.svg` in your browser, and it's perfect. You add it to your website's header, and the same file shows up in what looks like Times.

![The name Quiet Harbor in a bold script font, and the same name in a plain serif font](/images/svg-logo-wrong-font/same-file-two-fonts.webp "One SVG file, opened in its own tab on the left and placed on a page as an image on the right.")

You didn't break anything. **An SVG with text in it stores the letters but not their shapes, and a browser that shows it as an image won't go and get the font.** For a logo, the fix is to [turn the letters into outlines](#outlines-are-best-for-a-logo), which don't need one.

## Look for a text tag

Open the SVG in a text editor. A logo that depends on a font looks something like this:

```svg title="logo.svg"
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 160">
  <text x="24" y="104" font-family="Pacifico" font-size="80">Quiet Harbor</text>
</svg>
```

It asks for Pacifico by name and says nothing about what Pacifico looks like. On the designer's computer, where the font is installed, it's right. Everywhere else, the browser uses a font it does have.

If all you find is `<path>` tags, the letters are already shapes, and the font isn't your problem.

## The fix that only seems to work

The obvious repair is to link to the font from inside the SVG, the way you would in a stylesheet:

```svg
<style>
  @font-face {
    font-family: Pacifico;
    src: url("/fonts/pacifico.woff2") format("woff2");
  }
</style>
```

That's the file in the picture above. In its own tab, the browser downloads the font and everything looks right. In an `<img>` tag, [an SVG can't load anything from outside itself](https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/SVG_as_an_image), which is a security rule. When I watched Chrome load the page, it never even asked for the font.

So opening a logo in a tab is the wrong way to check it. Look at it on the page where you'll use it.

## Five ways to save one logo

I saved the logo five ways and tried each one in three places. Pacifico isn't installed on my computer, so no file could come out right by luck. I used Chrome 116, which is a few years old, and the engine inside Safari 27.3, which is current. They agreed every time.

"Part of the font" means only the letters in the logo. The sizes are after gzip, because [a web server can compress an SVG](/svg-bigger-than-png/#the-size-that-matters-on-a-website) before sending it.

| Saved with              |    Size | In its own tab | In an `<img>` tag | Pasted into the HTML |
| ----------------------- | ------: | -------------- | ----------------- | -------------------- |
| The font's name         |  0.2 KB | Wrong          | Wrong             | Wrong                |
| A link to the font      |  0.2 KB | Right          | Wrong             | Right                |
| The whole font inside   | 33.9 KB | Right          | Right             | Right                |
| Part of the font inside |  5.7 KB | Right          | Right             | Right                |
| Outlines                |  4.3 KB | Right          | Right             | Right                |

A CSS background gave the same results as the `<img>` tag. An `<object>` tag gave the same results as a tab, because it loads the SVG as a page of its own.

There's one exception to the first row. An SVG pasted into the HTML can use any font in the page's own CSS, so on a page that included Pacifico, even the smallest file came out right. The same file still fails in an `<img>` tag, or on a site without the font.

## Outlines are best for a logo

Outlines are the letters redrawn as shapes. There's no font left to lose, and the file was the smallest of the three that worked everywhere.

In Figma, export the logo as an SVG and leave [**Outline text**](https://help.figma.com/hc/en-us/articles/13402894554519-Export-formats-and-settings) checked, which is the default. In Illustrator, select the text and choose [**Create Outlines** from the **Type** menu](https://helpx.adobe.com/illustrator/desktop/design-with-text/edit-format-text/convert-type-to-outlines-and-set-anti-aliasing.html). Work on a copy, because you can't retype the name afterward. If you'd rather use the command line, Inkscape has an [`--export-text-to-path` option](https://inkscape.org/doc/inkscape-man.html).

Then compare the outlines with the original, especially with a script font. I made mine with [opentype.js](https://github.com/opentypejs/opentype.js), and the *t* in Quiet and the last *r* in Harbor both came out with different tails.

Put the name in the `<img>` tag's `alt` attribute for people who use a screen reader. If you paste the SVG into the HTML, add `role="img"` and an `aria-label` with the name to the `<svg>` tag instead.

## A font is better for longer text

Outlines draw a letter again every time it appears. A font stores each letter once, however often you use it. I tried both with longer text, and these sizes are after gzip too:

| Text      | Characters | Outlines | Part of the font inside |
| --------- | ---------: | -------: | ----------------------: |
| Logo      |         12 |   4.3 KB |                  5.7 KB |
| Tagline   |         41 |  12.8 KB |                  7.5 KB |
| Paragraph |        155 |  43.7 KB |                 10.4 KB |

For a poster or a diagram full of labels, I'd keep the text and put part of the font inside the file. [fontTools](https://github.com/fonttools/fonttools) can cut a font down to the letters you need:

```sh
pip install "fonttools[woff]"
pyftsubset pacifico.woff2 --text="Quiet Harbor" --flavor=woff2 --output-file=letters.woff2
base64 < letters.woff2 | tr -d '\n'
```

The last command prints the font as one long line of text. Put the `<style>` block from earlier inside your SVG, then swap its `src` line for this one, with that text in place of `<font>`:

```svg
src: url("data:font/woff2;base64,<font>") format("woff2");
```

You can still edit the text, but only with the letters you kept. When I changed *Quiet* to *Quiz*, the *z* came out in another font. Check the font's license before you publish the file, because some don't allow embedding.

## Where to go next

If you're still choosing a logo, [EasyLogo saves the name as outlines](/introducing-easylogo/) from the start. If all you have is a PNG of it, [trace it into an SVG](/convert-png-jpg-webp-to-svg/), which gives you shapes too. And if the file comes out larger than you expected, read [Why Is an SVG Sometimes Bigger Than the PNG It Came From?](/svg-bigger-than-png/)
