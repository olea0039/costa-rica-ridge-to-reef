# Ridge to Reef

A visual Costa Rica trip planner for a five-night journey from Rincón de la Vieja to the Guanacaste coast, built as a static site for GitHub Pages.

## Trip snapshot

- Dates modeled: February 24 to March 1, 2027
- Route: Liberia airport → Rincón de la Vieja → Guanacaste coast → Liberia airport
- Structure: two inland nights and three coastal nights
- Price research refreshed: December 4, 2026

Nothing shown is booked or held. Airfare and hotel prices are time-stamped planning evidence and must be reconfirmed at checkout.

## Local preview

```bash
python3 -m http.server 4173
```

Then open `http://127.0.0.1:4173/`.

## Browser QA

The QA script uses the locally installed Playwright Core and Chromium runtime. It checks desktop, tablet, 390 px and 320 px layouts, assets, anchors, interactions, reduced motion, overflow and console errors.

```bash
node qa.js
```

Set `BASE_URL` to test a deployed build:

```bash
BASE_URL=https://olea0039.github.io/costa-rica-ridge-to-reef/ node qa.js
```

## Rights and sourcing

Destination photography is sourced from Wikimedia Commons under the licenses credited in the page and in `THIRD_PARTY_ASSETS.md`. Fonts are self-hosted open-source families. Hotel photography is intentionally excluded so the page does not imply that destination photos depict specific properties.
