# Prototype card images and sponsor entries

## Change a car card image

The card automatically becomes a photo carousel when that project/year has
multiple URLs in its `images` list. Use the on-card arrows or swipe across the
photo. Reorder the list in `projects.json` to choose which photo appears first.

The first URL in `images` is shown first. Visitors can swipe through the list
or use the on-card controls to browse the remaining images. Reorder `images`
in `projects.json` to change the sequence. If `images` is empty, the optional
single `image` field is used as a fallback.

```json
"2026": {
  "title": "RZ-XX6-C",
  "cardImagePosition": "50% 38%",
  "images": [
    "https://assets.ashwaracing.org/images/prototypes/RZ-XX6-C/1.jpg"
  ],
  "sponsors": []
}
```

`cardImagePosition` is optional. Use it to tune the crop for every image in
the card, for example `center`, `50% 38%`, or `left center`. The default is
`center`.

## Add an optional card video

Add a `video` URL to the same project/year object. The card keeps its image as
the poster and shows a **Load video** control. The clip buffers on request; once
the browser can start it, the control changes to **Play video** and native
playback controls appear.

```json
"video": "https://assets.ashwaracing.org/videos/RZ-XX6-C.mp4"
```

Use an MP4 video URL served by the site or an HTTPS media host. Leave `video`
out for projects that only have a still image.

## Add sponsors

Add sponsors inside the matching prototype's year object in `projects.json`.
Each prototype/year owns a separate `sponsors` array. Give each sponsor a
`tier` to group it under a tier heading on that prototype's card. Tier names
are up to you and appear in the order they first occur in the array. Sponsors
without a tier are shown under `Partners`.

```json
"2026": {
  "images": ["/images/prototypes/RZ-XX6-C/1.jpg"],
  "changes": ["RZ-XX6-C — 19th combustion prototype"],
  "desc": "Prototype details...",
  "sponsors": [
    {
      "tier": "Title Partner",
      "name": "Example Engineering",
      "logo": "/assets/images/sponsors/example.svg",
      "url": "https://example.com"
    },
    {
      "tier": "Technical Partners",
      "name": "Example Components",
      "logo": "/assets/images/sponsors/components.svg"
    }
  ]
}
```

`name` is required. `logo` and `url` are optional. For logos in the shared R2
sponsor bucket, use the filename from `assets/data/sponsors.json` (for example
`infineon.svg`); the prototype page builds the same optimized R2 URL as the
main sponsors page. A full HTTPS URL or a site-relative path also works.
