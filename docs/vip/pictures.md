# Pictures in pages

Put PNG, JPEG, WebP, GIF or SVG files in an `images` folder beside the page in
the content repo and link them relatively: `![what it shows](images/name.png)`.
They are served only to the signed-in owner, from `/api/vip/image`, which
serves nothing outside an `images` folder and nothing over 4 MB. Draw any
highlighting into the picture itself. Read aloud speaks the text in the
brackets.
