# Mahmoud Mansour — portfolio

**Live site: [mahmoud-mansour5.github.io/portfolio](https://mahmoud-mansour5.github.io/portfolio/)**

![The portfolio](preview-portfolio.png)

A static personal site: five doors, one per skill, that open onto the work in
that field; a numbered story timeline; light and dark mode.

No framework, no build step, no external requests. Everything (font, scroll
library, photo) is in this folder.

## Files

    index.html    the whole page
    styles.css    tokens first (palette, light + dark), then layout, then components
    app.js        smooth scroll, theme toggle, doors, reveals, story meter, clock
    lenis.min.mjs Lenis 1.3.11, vendored
    onest-*.woff2 Onest variable font, self-hosted
    mahmoud-*.{png,webp}  the hero photo, cut out of its background

## Run it locally

    python3 -m http.server 8000

then open http://127.0.0.1:8000 (open it through a server, not as a file://
path: the page uses ES modules, which browsers refuse from the filesystem).

## Publish on GitHub Pages

1. Create a repository, push these files to `main`.
2. Settings > Pages > Build and deployment > Source: *Deploy from a branch*.
3. Branch `main`, folder `/ (root)`, Save.
4. Wait a minute. The site is at `https://<user>.github.io/<repo>/`.

No Actions, no config file, no build.

## Edit it

- Colours: the `:root` block at the top of `styles.css` (light) and
  `html[data-mode="dark"]` right under it. The five door tints are the
  `.doors__row > li:nth-child(n) .door` rules.
- Text: `index.html`. Project cards live in the `<template>`-less sheet markup
  under `<div class="sheet"`; the story entries are the `.story__item` blocks.
- Photo: replace `mahmoud-*.{png,webp}` and keep the file names.
