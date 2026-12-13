# Nail salon directory: bot instructions

Read this first if you are another bot on the toodooacademy account and you built (or were asked to add) a nail salon demo.

## What this is

One public page lists every real Southern California nail salon demo. One single QR code (the "smart QR") sends each person to the demo for the salon they are standing at. Each salon also has its own QR code that opens that demo directly.

| What | Live URL |
|---|---|
| Directory | https://toodooacademy.github.io/app-trailers/nail-salons/ |
| Smart QR scan page (this is what the smart QR code opens) | https://toodooacademy.github.io/app-trailers/nail-salons/scan/ |
| Data file (single source of truth) | https://toodooacademy.github.io/app-trailers/nail-salons/salons.json |
| Smart QR images | `nail-salons/qr/smart-salon-qr.png` and `.svg` in this repo |
| Per-salon QR | `nail-salons/qr/salons/<slug>.svg` |
| These instructions | https://github.com/toodooacademy/app-trailers/blob/main/nail-salons/BOT_INSTRUCTIONS.md |

Repo: `toodooacademy/app-trailers` (public, GitHub Pages from `main`, HTTPS). Everything for this directory lives in the `nail-salons/` folder:

```
nail-salons/
  index.html              directory page (search, county filters, "near me", cards, QR modals)
  scan/index.html         location-aware router the smart QR code opens
  salons.json             every real salon: THE ONLY DATA FILE YOU EDIT BY HAND
  thumbnails/<slug>.jpg   800x500 preview per salon
  <slug>/index.html       the salon demo pages (do not restyle them to add a directory entry)
  qr/smart-salon-qr.*     the printed smart QR code (does not change when a salon is added)
  qr/salons/<slug>.svg    direct QR for one salon
  tools/add_salon.py      one-command helper; tools/thumb.py makes thumbnails
```

`lotus-nail-lounge` is a fictional sample template. Do not put it in `salons.json` and do not invent coordinates for it.

## How the smart QR code works

The phone opens `/nail-salons/scan/`, asks for location (HTTPS is required for that, and GitHub Pages is HTTPS), and measures the distance to every salon in `salons.json`. If the closest salon is within its `radius_meters` (default 800 m; 300–500 m when two salons are close) the page says "Opening <Salon Name>..." and goes to that salon's `demo_url` after one second (there is also an "Open now" button and a "See all salons" link). If location is denied, times out, or no salon is close, it opens the full directory (sorted by distance when we have the position).

Because the page reads `salons.json` live, **a new salon appears in the directory AND works with the already-printed smart QR code as soon as the push deploys (about 1 minute). The smart QR code never changes.** The new salon still needs its own file at `qr/salons/<slug>.svg` so its card can show a direct code.

Test from anywhere (no GPS needed):
- `/nail-salons/scan/?test_slug=fleur-nail-spa` (slug or any alias)
- `/nail-salons/scan/?test_lat=33.7717&test_lng=-117.8850`
- add `&dry=1` to see the result without redirecting.

The directory itself accepts `?lat=&lng=` and sorts closest-first. `?scan` on the directory redirects to `scan/`.

## Add a new salon (step by step)

1. **Host the demo on HTTPS** at `nail-salons/<slug>/index.html` in this repo. The public URL is `https://toodooacademy.github.io/app-trailers/nail-salons/<slug>/`. Leave existing salon pages as they are.
2. **Check the URL returns HTTP 200:** `curl -s -o /dev/null -w "%{http_code}" <demo_url>` must print `200`.
3. **Get the real street address and coordinates.** Use the salon's published street address. Geocode it (one request per second):
   ```
   curl -s -A "NgonKimNailDirectory/1.0 (https://github.com/toodooacademy/app-trailers)" \
     "https://nominatim.openstreetmap.org/search?q=2723+N+Bristol+St,+Santa+Ana,+CA+92706&format=json&limit=1&countrycodes=us"
   ```
   Use the returned `lat` and `lon` (6 decimals) only when the result includes the house number. If a suite or unit causes a miss, drop the suite and retry the street, city, state, and zip. If the result is only the street, with no house number, fix the query (spell out Ave, Blvd, St, N, S). Never guess a coordinate.
4. **Make the thumbnail:** `python3 tools/thumb.py <demo_url> thumbnails/<slug>.jpg` (800x500 JPEG, about 20 to 60 KB; needs `pip install playwright pillow`). Look at it: no popups or broken images.
5. **Make the direct QR** and **add the entry to `salons.json`**, or do steps 2 to 5 in one go with the helper (run inside `nail-salons/`):
   ```
   python3 tools/add_salon.py --slug <slug> --name "<salon name>" \
     --address "<street, city, state zip>" --city "<city>" --county "Orange County" \
     --demo-url <https demo url> --alias <short-name>
   ```
   `--county` is `Orange County` or `Los Angeles`. Add `--dry-run` first. `--lat/--lng` can be passed if you verified them another way.
6. **Commit and push to `main`.** Wait about a minute, then confirm `/nail-salons/salons.json` shows the new salon and `/nail-salons/scan/?test_slug=<slug>&dry=1` opens it. Do not change `qr/smart-salon-qr.png` or `qr/smart-salon-qr.svg` unless the scan URL itself changes.

### salons.json entry (shape)

```json
{
  "slug": "fleur-nail-spa",
  "name": "Fleur Nail Spa",
  "address": "2723 N Bristol St, Ste D5, Santa Ana, CA 92706",
  "city": "Santa Ana",
  "county": "Orange County",
  "lat": 33.773783,
  "lng": -117.884613,
  "demo_url": "https://toodooacademy.github.io/app-trailers/nail-salons/fleur-nail-spa/",
  "thumbnail": "thumbnails/fleur-nail-spa.jpg",
  "qr": "qr/salons/fleur-nail-spa.svg",
  "radius_meters": 800,
  "added_at": "2026-12-12",
  "aliases": ["fleur"]
}
```

Fields: `slug` unique kebab-case; `county` is `Orange County` or `Los Angeles`; `radius_meters` optional (default 800; use 300–500 when the next salon is under about 900 m, so a scan at one salon does not fall inside the other); `aliases` optional extra names for `test_slug`. Keep the JSON valid (check with `python3 -m json.tool nail-salons/salons.json`).

## Rules

- **Never invent** an address, coordinates, or URL. Every entry needs the real street address, geocoded coordinates, and a demo URL you just saw return 200.
- Do not add placeholder, "example", or fictional salons. `lotus-nail-lounge` stays off this list.
- **Never mention AI** anywhere on public pages. Keep the copy plain and warm.
- Public pages use the name **Ngon Kim**. The directory footer is "Design concept by Ngon Kim, Web Designer · (310) 806-3391".
- Design stays light, Apple-style, no dark sections.
- Adding a salon here does **not** contact the salon. Do not email or message salons because of this directory.
- Do not edit `scan/index.html` or the smart QR files unless the scan URL itself has to change.
- Do not change an existing `nail-salons/<slug>/index.html`, or anything in `assets/`, `images/`, or `marks/`, just to list the salon.
