# Images

## Purpose

Editors upload photos straight from a phone, up to 20 MB each. Visitors get small copies in a modern
format. The paper of the design is prepared in advance and does not go this way.

## Photos

`/img/<file>?w=<width>` ([route.ts](../src/app/img/[file]/route.ts)) takes the original from R2, makes it
smaller with the [Images binding](https://developers.cloudflare.com/images/optimization/binding/) and
keeps the result in the [Cache API](https://developers.cloudflare.com/workers/runtime-apis/cache/). The
address is built only by `photoUrl` from [photo.ts](../src/lib/photo.ts). On a page a photo is shown by
[Photo](../src/components/site/Photo.tsx): `next/image` with our loader, cropped around the focal point.

- **AVIF, WebP or JPEG,** whichever the browser names in `Accept`. Messengers name none and get JPEG.
- **A photo is never enlarged.**
- **When Images fails,** for example because the monthly limit is used up, the visitor is sent to the original.

A photo that stands on a page or in a draft cannot be deleted. The message lists the places:
[photo-usage.ts](../src/collections/photo-usage.ts) finds them by the fields of the config, also inside
the [stories of events](event-pages.md), so a new photo field needs nothing extra.

### Invariants

1. The widths are a fixed list. Cloudflare [charges for every
   size](https://developers.cloudflare.com/images/pricing/) of every photo once a month, and the address
   is open to anyone.
2. Only the root of the bucket is served, and only photos lie there. Documents have a prefix.
3. The cache key is the content of the photo. A name can be used again after a deletion, and a deleted
   photo must not be served from the cache: every request asks R2 whether the file is still there. A
   browser may keep its own copy for one more day.

### Decisions and alternatives

- **Not `/_next/image`.** OpenNext reads originals from static assets, and uploaded files are in R2.
- **Not Workers Cache.** It would also keep HTML and hide a new version of a page.

## Paper

The pictures in [src/assets/paper/](../src/assets/paper/) are generated outside the repository from scans
of recycled paper: [Paper002](https://ambientcg.com/view?id=Paper002) and
[Paper006](https://ambientcg.com/view?id=Paper006) by ambientCG, CC0.

- **Backgrounds** are seamless tiles, the mixin `paper` in [\_mixins.scss](../src/styles/_mixins.scss). There are two,
  a light and a dark one. Other colors are the same paper: the browser subtracts a color from it with
  `background-blend-mode: difference`, and the grain stays exactly the same. A page loads one picture instead of three or four.
- **The grain is there from the first frame.** Styles come before pictures, so the page used to be plain for the first
  100–200 ms, and for a frame or two even from the cache, while a big tile is decoded. Now a seamless piece of the same
  tile, 96 px wide, is a part of the styles ([\_grain.scss](../src/styles/_grain.scss)) and lies under every tile. It
  weighs 2.5 KB, and more would delay the first frame on a slow network. A smaller copy of the whole tile does not
  work: the grain disappears in it.
- **Phones get a smaller piece** of the tile with the same number of pixels per centimeter, not a compressed one: the
  grain is so faint that a stronger compression erases it.
- **The paper of the footer** waits until the reader comes near (`content-visibility`).
- **Torn sheets** are [TornSheet](../src/components/site/TornSheet.tsx) with the data from
  the lists of the [home page](../src/components/home/sheets.ts), the
  [inner pages](../src/components/page/sheets.ts) and the [footer](../src/components/site/footer-sheets.ts). Phones have their own, steeper tear. All sizes are in
  the width of the screen, so the composition is the same everywhere. Every direction has paper of its own color:
  [materials.ts](../src/components/method/materials.ts).
- **The shape of a sheet is in the styles, too**: `tears.module.scss` next to every list of
  sheets has the torn lines as a `clip-path` and the color to subtract from the grain. The background of a section ends with a straight line, and only
  the sheet covers it. A picture is never there in the first frame: even from the cache it still has to be decoded,
  so the straight line used to flash on every other page. A preload does not help against that, a shape in the styles
  does. The picture adds the fibres and the shadow. The shape lies up to three pixels inside the paper, so it does not
  look out.
- **The sheets of the prices** are cut by a mask, and without it there is no paper at all. Their outline is in the
  styles for the same reason: [\_outlines.scss](../src/components/prices/_outlines.scss).
- **Torn photos** are cut in the browser by [TornPhoto](../src/components/site/TornPhoto.tsx). A mask gives the
  shape, and a frame over the photo has the fibrous rim and the shadow, so any uploaded photo gets a torn edge.
- **WebP and not AVIF:** Chrome shifts the colors of AVIF slightly, and the edge of a sheet becomes
  visible on the background of the same color.

### How to change a color of paper

The torn sheets are pictures of the same colors, and a difference of two levels already shows as a seam. Subtract the
new color from the average color of the tile, not from the token of the page: WebP shifts it a little.

### How to change a torn sheet

The files `tears.module.scss` and `_outlines.scss` are traced from the transparency of the pictures. After a change of a
picture trace it again, or the test of the shape fails.

## How it is tested

[images.spec.ts](../tests/e2e/images.spec.ts) asks the built Worker for sizes, formats, deleted and
replaced photos, documents and made-up addresses. [content.test.ts](../tests/int/content.test.ts) covers
the refusal to delete a photo in use. [paper.spec.ts](../tests/e2e/paper.spec.ts) checks that a page
loads one background, that paper has its grain and color before the pictures come, and that every torn sheet has its
shape before the picture and exactly under it.

Last reviewed: 2026-12-31
