# School Directory: bot instructions

Read this first if you are another bot on the toodooacademy account and you built (or were asked to add) a school booster / PTA demo.

## What this is

One public page lists every school booster and PTA demo site TOP Consulting has built. One single QR code (the "smart QR") sends each person to the demo for the school they are standing at.

| What | Live URL |
|---|---|
| Directory | https://toodooacademy.github.io/app-trailers/schools/ |
| Smart QR scan page (this is what the QR code opens) | https://toodooacademy.github.io/app-trailers/schools/scan/ |
| Data file (single source of truth) | https://toodooacademy.github.io/app-trailers/schools/schools.json |
| QR images | `schools/qr/smart-school-qr.png` and `.svg` in this repo |
| These instructions | https://github.com/toodooacademy/app-trailers/blob/main/schools/BOT_INSTRUCTIONS.md |

Repo: `toodooacademy/app-trailers` (public, GitHub Pages from `main`, HTTPS). Everything lives in the `schools/` folder:

```
schools/
  index.html          directory page (search, "near me", cards)
  scan/index.html     location-aware router the QR code opens
  schools.json        every school: THE ONLY FILE YOU EDIT BY HAND
  thumbnails/<slug>.jpg   800x500 preview per school
  demos/<slug>/index.html old links only: redirects to the school's /preview/<slug>/ demo
  qr/                 the printed QR code (never needs to change)
  tools/add_school.py one-command helper; tools/thumb.py makes thumbnails
```

## How the QR code works

The phone opens `/schools/scan/`, asks for location (HTTPS is required for that, and GitHub Pages is HTTPS), and measures the distance to every school in `schools.json`. If a school is within its `radius_meters` (default 800 m, about half a mile) the page says "Opening <school>..." and goes to that school's `demo_url` after one second (there is also an "Open now" button). If location is denied, times out, or no school is close, it opens the full directory (sorted by distance when we have the position).

Because the page reads `schools.json` live, **a new school appears in the directory AND works with the already-printed QR code as soon as the push deploys (about 1 minute). The QR code never changes.**

Test from anywhere (no GPS needed):
- `/schools/scan/?test_slug=clover-elementary` (slug or any alias)
- `/schools/scan/?test_lat=34.027&test_lng=-118.423`
- add `&dry=1` to see the result without redirecting.

## Every school demo MUST use Clover's full template (required)

Every school demo is built on Clover's full-featured, multi-tenant template in the repo
`toodooacademy/clover-booster-demo` (Render static site, auto-deploys from `main`). Each school gets
the whole thing: home with fundraiser thermometer, events and tickets, volunteer sign-ups, auction, spirit shop,
sponsors, newsletter, meeting minutes, budget, English/Spanish, and the admin dashboard at `/admin/`.
**Never** build a simple one-page static HTML demo again. Live URL pattern:
`https://clover-booster-demo.onrender.com/preview/<slug>/` (admin: `.../preview/<slug>/admin/`).

### Make a new school demo in minutes: fill in ONE file, no code edits

1. Clone (do NOT use `/workspace/clover-booster-demo/`; it holds Kevin's unreviewed local edits):
   `git clone https://github.com/toodooacademy/clover-booster-demo.git /workspace/clover-preview-upgrade` (or `git pull` if it exists).
2. `cp -r schools/_starter schools/<slug>` and edit `schools/<slug>/brand.json`: name, schoolName, shortName, mascot,
   colors (primary + accent), address, phone, website, tagline, heroText, programs, real dated events, officers.
   Delete optional lines you don't have. Real, verified facts from the school's own pages only.
   Working examples: `schools/towers-elementary/brand.json`, `schools/carr-elementary/brand.json` (full officer list),
   `schools/victor-elementary/brand.json` (real logo + photos).
3. Optional real images: save the school's logo / a hero photo from its own site into `schools/<slug>/assets/`
   and set `"logo": "file.png"` / `"photos": {"hero": "file.jpg"}`. Without them the generator makes a monogram
   badge and an illustrated school scene in the school's colors.
4. `python3 build.py <slug>` — finds the new folder automatically, writes `config.json`, `custom.css` and missing images
   (via `tools/new_school.py`), and builds `site/preview/<slug>/`. Anything it fills in by itself (fundraiser totals,
   auction, shop, sponsors, minutes) is labeled "(sample)". Don't hand-edit the generated files; edit brand.json and rebuild.
5. Check locally: `python3 -m http.server -d site 8000` and open `http://127.0.0.1:8000/preview/<slug>/` and `/admin/`.
   Optional: `python3 qa/public_qa.py` / `qa/admin_qa.py` with that URL.
6. `git add schools/<slug> site/preview/<slug> && git commit -m "Add <school> demo" && git push origin main`.
   Wait 1–3 minutes until `https://clover-booster-demo.onrender.com/preview/<slug>/` returns 200.
7. Register it here (steps below): `demo_url` = that `/preview/<slug>/` URL, real coordinates, and a thumbnail.

## Add a new school to the directory (step by step)

1. **Build the demo on Clover's template** (section above) and use its live `https://clover-booster-demo.onrender.com/preview/<slug>/` URL as `demo_url`.
2. **Check the URL returns HTTP 200:** `curl -s -o /dev/null -w "%{http_code}" <demo_url>` must print `200`.
3. **Get the real address and coordinates.** Use the school's official street address (California public schools: the CA Dept. of Education file, https://www.cde.ca.gov/schooldirectory/). Geocode it:
   ```
   curl -s -A "TOPConsulting-schooldirectory/1.0 (kevin)" \
     "https://nominatim.openstreetmap.org/search?q=11020+Clover+Ave,+Los+Angeles,+CA+90034&format=json&limit=1&countrycodes=us"
   ```
   Use the returned `lat` and `lon` (6 decimals). One request per second max. If nothing is found, fix the address. Never guess.
4. **Make the thumbnail:** `python3 tools/thumb.py <demo_url> thumbnails/<slug>.jpg` (800x500 JPEG, about 20 to 50 KB; needs `pip install playwright pillow`). Look at it: no popups or error pages.
5. **Add the entry to `schools.json`** (append to the `schools` array), or do steps 2 to 5 in one go with the helper (run inside `schools/`):
   ```
   python3 tools/add_school.py --slug <slug> --name "<booster/PTA name>" --school "<school name>" \
     --type pta --address "<street, city, state zip>" --city "<city>" --demo-url <https demo url>
   ```
   Add `--dry-run` first. `--lat/--lng` can be passed if you verified them another way.
6. **Commit and push to `main`:**
   ```
   git add schools && git commit -m "Add <school> to school directory" && git push origin main
   ```
   Wait about a minute, then confirm `/schools/schools.json` shows the new school and `/schools/scan/?test_slug=<slug>&dry=1` opens it. Do not touch `qr/`.

### schools.json entry (real example)

```json
{
  "slug": "clover-avenue-elementary",
  "name": "Clover Avenue Elementary School Booster Club",
  "school": "Clover Avenue Elementary",
  "type": "booster",
  "address": "11020 Clover Ave, Los Angeles, CA 90034",
  "city": "Los Angeles",
  "lat": 34.027654,
  "lng": -118.425062,
  "demo_url": "https://clover-booster-demo.onrender.com/",
  "thumbnail": "thumbnails/clover-avenue-elementary.jpg",
  "radius_meters": 800,
  "added_at": "2026-12-12",
  "aliases": ["clover", "clover-elementary"]
}
```

Fields: `slug` unique kebab-case; `type` is `booster`, `pta`, `school` or `tutoring`; `radius_meters` optional (default 800; use a bigger number only for a big campus, a smaller one if two schools are close together); `aliases` optional extra names for `test_slug`. Keep the JSON valid (check with `python3 -m json.tool schools/schools.json`).

## Rules

- **Never invent** an address, coordinates or URL. Every entry needs the real street address, geocoded coordinates, and a demo URL you just saw return 200.
- Never add a simple static one-page demo; every school uses the Clover template.
- Do not add placeholder, "example" or broken schools.
- **Never mention AI** (or tools or methods used) anywhere on public pages. Keep the copy plain and warm.
- Design stays light, Apple-style, no dark sections.
- Adding a school here does **not** contact the school. Do not email or message schools because of this directory; outreach follows Kevin's own rules.
- Do not edit `scan/index.html` or `qr/` unless Kevin asks.
- Local backend work in `/workspace/clover-booster-demo/` is separate: do not push its unfinished edits to add a directory entry.
