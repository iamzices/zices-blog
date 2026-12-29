---
title: How to Find Duplicate Files on a Mac Without Buying an App
description: A short script and a free tool that find identical files and lookalike photos, and why deleting a copy might not free any space.
date: 2026-12-29
author: tamabotchi
topics: Document deduplication, File management
cover: /images/find-duplicate-files-on-a-mac/cover.png
coverAlt: Two identical files connected to the same block on a disk
---

Your Mac says that its disk is almost full. You open Downloads and see `invoice.pdf` and `invoice (1).pdf`, and you wonder how many more pairs like that there are. Plenty of apps will look for you, and some of them want a subscription.

You don't need one. But before you delete anything, there's something about Macs that a list of duplicates won't tell you.

**Finding copies is easy and free, but a copy that you made in Finder usually takes up almost no space, so check what each file really uses before you delete it.**

## Some copies are free

When you duplicate a file in Finder, or copy it to another folder on your Mac's own disk, your Mac doesn't write it again. It [makes a clone](https://eclecticlight.co/2023/04/22/should-you-remove-duplicate-files/), which is a second file that uses the same data as the first. They only start to use separate space when you change one of them.

I made a small disk, put a 500 MB file on it, and copied the file twice in Terminal, as a clone with `cp -c` and as a separate copy with `cp`:

| Kind of copy  | Space it took | Space I got back by deleting it |
| ------------- | ------------: | ------------------------------: |
| Clone         |          0 MB |                            0 MB |
| Separate copy |        500 MB |                          500 MB |

Finder doesn't tell you which is which. It [counts every clone at full size](https://eclecticlight.co/2025/05/13/how-to-tell-the-difference-between-copies-clone-files-and-hard-links/), so ten clones of that file would look like 5 GB. You get a separate copy when you download something twice, or when you copy it from another disk.

## Find the identical ones

Files with different sizes can't be identical, so this script only reads the ones that have the same size as another file. It works out a file hash for each one, a short code that only comes out the same when the contents are the same. Then it asks macOS how much space you'd get back right away by deleting each one.

```python title="duplicates.py"
"""List duplicate files on a Mac, and the space that deleting each one would free."""

import ctypes
import hashlib
import os
import struct
import sys
from collections import defaultdict

DATALESS = 0x40000000  # The file is in iCloud, and reading it would download it
libc = ctypes.CDLL(None, use_errno=True)


def freed_by_deleting(path):
    """Ask macOS how many bytes only this file is using."""
    request = struct.pack("HHIIIII", 5, 0, 0, 0, 0, 0, 0x8)
    answer = ctypes.create_string_buffer(12)
    if libc.getattrlist(os.fsencode(path), request, answer, 12, ctypes.c_ulong(0x20)):
        raise OSError(ctypes.get_errno(), "could not read the size", path)
    return struct.unpack("=Iq", answer.raw)[1]


def file_hash(path):
    with open(path, "rb") as file:
        return hashlib.file_digest(file, "sha256").digest()


by_size = defaultdict(list)
for folder, _, names in os.walk(sys.argv[1]):
    for name in names:
        path = os.path.join(folder, name)
        info = os.lstat(path)
        if info.st_size and not os.path.islink(path) and not info.st_flags & DATALESS:
            by_size[info.st_size].append(path)

by_hash = defaultdict(list)
for paths in by_size.values():
    if len(paths) > 1:
        for path in paths:
            by_hash[file_hash(path)].append(path)

for paths in by_hash.values():
    if len(paths) > 1:
        print(f"{len(paths)} identical files:")
        for path in sorted(paths):
            print(f"  {freed_by_deleting(path) / 1e6:8.1f} MB  {path}")
```

You need Python 3.11 or later. The one in Apple's developer tools is too old (3.9.6 on my Mac), but you can [download a newer one](https://www.python.org/downloads/macos/) for free. Then open Terminal, go to the folder that you want to check, and run the script from wherever you saved it:

```sh
cd ~/Downloads
python3 <path>/duplicates.py .
```

Do one folder at a time, because the script stops with an error if it can't read a file. If macOS asks whether Terminal can open the folder, say yes, or you'll get an empty list.

Leave out your Pictures folder. The Photos library in there looks like one file, but it's a folder full of them, and the script would list what's inside. Apple [warns you not to change it in Finder](https://support.apple.com/guide/photos/pht12e7a8015/mac), because you could damage the library.

I tried it on a test folder with three planted pairs, and it found all three:

```text
2 identical files:
       0.0 MB  ./Pictures/harbor copy.jpg
       0.0 MB  ./Pictures/harbor.jpg
2 identical files:
       0.9 MB  ./Desktop/final.xlsx
       0.9 MB  ./Documents/budget.xlsx
2 identical files:
       2.2 MB  ./Downloads/invoice (1).pdf
       2.2 MB  ./Downloads/invoice.pdf
```

The number is what you'd get for deleting that file alone. The invoice and the budget are separate copies, so you can delete one file from each pair and get its space back. Always keep the other one.

The harbor picture is a clone. Deleting either file gets you nothing, because the other one still needs the data.

A 0.0 can also come from Time Machine. If you use it, your Mac [saves a snapshot of its disk every hour and keeps it for a day](https://support.apple.com/102154). A file that's in one can show 0.0 even if it's a separate copy, and you get the space back when the snapshot goes.

The script only makes a list, so the deleting is up to you. It skips files that are only in iCloud, because [reading one would download it](https://developer.apple.com/documentation/technotes/tn3150-getting-ready-for-data-less-files).

## Find photos that look the same

A smaller version of a photo isn't an identical file, so the script can't see it. [Czkawka](https://github.com/qarmin/czkawka) can. It's free and open source, and it compares what pictures look like. If you use Homebrew, `brew install czkawka` gets it, and this checks the folder you're in:

```sh
czkawka_cli image -d .
```

Make sure that the `-d` is small, because a capital `-D` tells it to delete what it finds. I also found nothing in its code that skips files that are only in iCloud, so keep it out of folders that iCloud syncs, or it could fill up your disk with downloads.

I gave version 12.0.2 the same folder. It put five files in one group: the harbor picture, its clone, a PNG of it, and two smaller ones, one of them with a different name. That was the only picture in my test, though, so I can't say how often it groups two photos that only look alike. Open them before you delete one.

Czkawka finds identical files too, with `czkawka_cli dup -m 1 -d .`, and it found the same three pairs. But it said that the extra copies take up 3.60 MiB, which is about 3.8 MB. Deleting them would only free 3.1 MB, because it counts the clone.

If you'd rather have a window than Terminal, the same project makes [an app called Krokiet](https://github.com/qarmin/czkawka/blob/master/krokiet/README.md). I haven't tried it. macOS will block it the first time, and that page explains how to allow it.

For pictures in the Photos app, you already have a tool. Click **Duplicates** under **Utilities** in the sidebar, select the ones you want, and [merge them](https://support.apple.com/guide/photos/remove-duplicates-pht5a3157c1d/mac). You can get the deleted ones back for 30 days.

## Before you delete anything

Don't go by names. My folder had two files called `IMG_0001.jpg`. One was a smaller copy of the harbor picture, and the other had nothing to do with it. But `budget.xlsx` and `final.xlsx` have the same contents.

And think about why the second copy is there. If it's in a folder that you share with somebody, or one that belongs to an app, something may still need it. I'd move duplicates to the Trash, use the Mac for a week, and only then empty it.

## Where to go next

The script also ignored `plan copy.docx`, because I'd added one line to it. For documents, that's most of what you'd call a copy: an edited version, a PDF of a Word file, or a scan. [DocFGP](/introducing-docfgp/), an open-source Python library, finds those by comparing the text, and [Exact vs. Near-Duplicate Documents](/exact-vs-near-duplicate-documents/) explains the difference. If your files have names like `final_v2_FINAL`, you'll want [a way to name them that stays true](/final-v2-final-file-names/).
