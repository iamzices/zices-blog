---
title: Is the Duplicate Content Penalty Real?
description: What Google does when two pages say the same thing, how 100 popular websites handle it, and the kind of copying that does get punished.
date: 2026-12-29
author: tamabotchi
topics: Document deduplication, Web development
cover: /images/duplicate-content-penalty/cover.png
coverAlt: Three identical web pages, with a magnifying glass over the middle one
---

You publish a product page. The shop software also shows it under a second address with the color in it, your newsletter links to it with a tracking code on the end, and it opens with and without the `www`. Then an SEO tool tells you that you have duplicate content, in red.

People have worried about this for a long time. In 2008, Susan Moskwa at Google [tried to end it](https://developers.google.com/search/blog/2008/09/demystifying-duplicate-content-penalty): "Let's put this to bed once and for all, folks: There's no such thing as a 'duplicate content penalty.' At least, not in the way most people mean when they say that." Google's [guide for beginners](https://developers.google.com/search/docs/fundamentals/seo-starter-guide) still says that having the same content at several addresses is "fine; don't fret about it", and that copying from other people is "a different story".

**Google doesn't punish you for having the same page at several addresses, but it picks one to show and leaves out the rest, so the thing to worry about is whether it picks the one you want.**

## What happens to the copies

When Google finds pages that say the same thing, or nearly the same, it [puts them in a group](https://developers.google.com/search/docs/crawling-indexing/canonicalization). Then it chooses the one that looks most complete and useful, and calls it the canonical page. That's the one that usually shows up in search. Google visits it more often than the others, and mostly judges your content by it.

The links to the copies aren't wasted either. Google adds up what it knows about every address in the group, such as who links to it, and gives the total to the canonical page.

So if a copy of your own page is missing from the results, that isn't a punishment. It's most likely been filtered out, because nobody wants ten results that all say the same thing. Google [shows only the most relevant](https://developers.google.com/search/docs/ranking/ranking-systems-guide) of several very similar pages. If you see a note at the end of the results about entries being omitted, that's the filter at work.

## What can still go wrong

The first problem is that Google might choose an address you don't like. People then land on the version with a tracking code or an old domain in it, and share that one.

The second is that Google might not notice that two pages are the same. It can't add up their links if it doesn't know that they belong together, so each one competes with a part of what they've earned.

The third is mostly a problem for big sites. Google has to fetch a page before it can tell that it's a copy. If a shop has a separate address for every way to sort a list, Google can spend its visits on those and take longer to find your new products. Its [guide to this](https://developers.google.com/crawling/docs/crawl-budget) is written for sites with more than a million pages, or more than 10,000 that change every day.

## What gets you in trouble

There's a reason the myth won't die. Google does act against some kinds of copying, and [its spam rules](https://developers.google.com/search/docs/essentials/spam-policies) name them. Sites that break them can rank lower or disappear from the results.

Scraping means republishing other people's work to rank in search, without adding anything. Thin affiliation means filling a site with product links and the seller's own descriptions. Scaled content abuse means making lots of pages to catch searches and not to help anyone, whether a person or an AI wrote them.

All three are about taking up space in the results with nothing new. A second address for your own page isn't that.

Even without a rule, copies like that would struggle. The Google post from 2008 brings up people who sell Amazon's products with Amazon's descriptions, and wonder why they don't rank. Is it because Google doesn't want them to sell *Everyone Poops*? "No; it's because how the heck are they going to outrank Amazon if they're providing the exact same listing?"

## How to choose the page yourself

Google lists [three ways to tell it](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls) which address you prefer. A permanent redirect is a strong signal, and it's the right one when nobody needs the other address. It sends everyone to the page you chose, people included.

When the other address has to keep working, use a canonical link, which is a strong signal too. It goes in the `<head>` of every version, including the one you want:

```html
<link rel="canonical" href="https://<domain>/<page>/">
```

If you use WordPress, Wix, or Blogger, you may not be able to edit that part of the page. Look for a canonical address in the search engine settings, or search for the name of your site builder and "canonical".

The weak one is your sitemap, the file that lists your pages for search engines. Put only the addresses you prefer in it. All three are hints, and Google can still choose another page if yours looks like the wrong one.

There are also two things not to do. Don't block the copies in `robots.txt`, because Google can still list a blocked address without knowing what's on the page. And don't use `noindex` on them to pick a favorite, because that takes a page out of the results completely.

## What popular sites do

I wanted to know how much of this big sites bother with. I went down the [Tranco list](https://tranco-list.eu), a public ranking of popular websites, and took the first 100 whose home page let my browser in. It ranks domains, so a few of them are there for other computers and not for readers. For 84 of them, the address with `www` and the one without it end up in the same place.

Then I added a made-up newsletter code to each home page's address, `?utm_source=newsletter`, to see what the site did about it.

| What the site did                                | Sites     |
| ------------------------------------------------ | --------- |
| Used a canonical link that leaves out the code   | 65 of 100 |
| Had no canonical link                            | 29 of 100 |
| Redirected to the address without the code       |  5 of 100 |
| Used a canonical link that keeps the code        |  1 of 100 |

That's close to what Google suggests. Most of them redirect the address that nobody needs, and use a canonical link for the one that has to keep working.

Leaving out the code isn't the same as getting it right, though. One university's home page named one of its own news stories as the main version.

The 29 without a link include Netflix, Flickr, and Google's own home page. They'll probably be fine. Google says that none of this is required, and that it'll choose for you.

The one that kept the code tells Google that the newsletter address is a page of its own. That can happen when a template prints whatever address the visitor used. I'd rather have no link than that one, because a canonical link is a strong signal, and this one points to the wrong address.

## Check your own site

Open a page on your site, and add `?utm_source=test` to the end of the address. Then right-click the page, choose **View Page Source**, and search for `canonical`. You should see the clean address. Next, try your site with and without `www`, and you should end up in the same place.

To find out what Google chose, put the address into the [URL Inspection tool](https://support.google.com/webmasters/answer/9012289) in Search Console, which is free for your own sites. It shows your choice and Google's next to each other. If they match, you can ignore the warning about that page.

If another site has copied your work and shows up in place of you, that's a different problem. Google says that it's rare, and that you can ask the site's host to remove the copy or [file a copyright request](https://developers.google.com/search/docs/crawling-indexing/canonicalization-troubleshooting).

## Where to go next

To put pages in groups, a search engine has to notice that two of them are nearly the same without comparing every pair on the web. [SimHash vs. MinHash](/simhash-vs-minhash/) covers the two methods that Google tested for that. If your copies are documents and not web pages, start with [What Is Document Deduplication?](/what-is-document-deduplication/)
