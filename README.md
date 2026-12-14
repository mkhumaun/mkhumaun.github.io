# mkhumaun.github.io

Personal research website of Humaun Kabir. Static HTML, no build step: GitHub Pages serves the files as they are.

- `assets/styles.css`: the whole design (light and dark themes, print styles for the CV)
- `assets/site.js`: theme switch, mobile menu, publication filters and year chart, copy buttons, and the sliding-contact model on the home page
- `assets/fonts/`: Archivo and Source Serif 4 (SIL Open Font License), self-hosted
- `assets/og-card.png`: the preview image shown when the site is shared on LinkedIn, Slack, etc.
- `sitemap.xml`: update the `lastmod` dates when you change pages

To add a publication, copy an `<article class="publication">` block in `publications.html` and edit it; the year chart and counts update by themselves.
