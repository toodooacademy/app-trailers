# Travel Eats — how to continue

This folder is the handoff for the Travel Eats app. It lives next to the website, not inside it.

**Do not delete `travel-eats-notes/` when you redeploy.** A web deploy replaces only `travel-eats/` with a fresh `dist/`. Leave this folder, and leave `church-demo/`, `rfid-demo/`, `showcase/`, `showcase-src/`, and `.github/` alone.

The step-by-step App Store list is [SUBMISSION-CHECKLIST.md](SUBMISSION-CHECKLIST.md). The same file in the source repo is `docs/app-store/SUBMISSION-CHECKLIST.md` on the branch named below.

## The app

Travel Eats is a map for food along a drive. The sample trip is Los Angeles to San Francisco on I-5.

Live site: https://toodooacademy.github.io/app-trailers/travel-eats/

Privacy: https://toodooacademy.github.io/app-trailers/travel-eats/privacy/

Support: https://toodooacademy.github.io/app-trailers/travel-eats/support/

Design rule: super clean and easy, with the map as the main feature. On a phone or a tablet in portrait, the route is one slim bar and the places sheet peeks at the bottom. On a wide landscape screen, everything sits in one left panel that can hide. Do not cover the route with extra cards.

There is no account. Trips stay on the device. The static site has no API keys.

## Where the source lives

The source is an unpublished Origin draft:

https://origin.cursor.com/git/ngon-kim/tmp-82ca67bd5f338b32

| Branch | What it is |
| --- | --- |
| `cursor/travel-eats-a20e` | The early unpublished line. It stops at the pin-status fix. Do not continue from this branch. |
| `cursor/map-first-layout-a20e` | The map-first layout, without the iOS project. |
| `cursor/ios-app-store-a20e` | **Continue from this branch.** It has the layout, the Capacitor iOS app, and `docs/app-store/`. |

GitHub Actions cannot run on Origin. The TestFlight workflow (`.github/workflows/ios-testflight.yml` in the source) runs only after that branch is on GitHub. Options:

1. Create a **private** GitHub repository and push `cursor/ios-app-store-a20e` to it. A reasonable name is `travel-eats`. Then add the four secrets in the checklist and run the workflow by hand.
2. Add that GitHub repository as a second remote and keep Origin as the draft. Do not force-push over history you do not own.
3. Skip Actions. On a Mac, open `ios/App/App.xcodeproj` and archive from Xcode. The checklist has those commands.

Do not put the Xcode project, the `.p8` key, or those secrets in `toodooacademy/app-trailers`. This repository is the public website. A redeploy here is a folder copy of the built site, not an iOS build.

## Redeploy the website

From a checkout of `cursor/ios-app-store-a20e`:

```bash
npm ci
npx vite build --base=/app-trailers/travel-eats/
```

Vite does not prefix `./favicon.svg` and the other icon links. After the build, in `dist/index.html`, change those `href="./…"` values to `/app-trailers/travel-eats/…` for `favicon.svg`, `favicon-32.png`, `apple-touch-icon.png`, and `manifest.webmanifest`.

Then, in a checkout of this repo (`toodooacademy/app-trailers`, branch `main`):

```bash
git pull --ff-only origin main
rm -rf travel-eats
mkdir travel-eats
cp -a /path/to/source/dist/. travel-eats/
```

Write a short `travel-eats/README.md` if you like. Then:

```bash
git add travel-eats
git commit
git push origin main
```

Check `git diff --cached --name-only` before you commit. Every path must start with `travel-eats/`. Do not stage `travel-eats-notes/` unless you meant to edit these notes. Do not stage any other top-level folder.

Wait until https://toodooacademy.github.io/app-trailers/travel-eats/ serves the new hashed JS file from `dist/index.html`. GitHub Pages lags the push by a minute or so.

`npm run build:ios` is a different build (`base` `./`) for the Capacitor app. Do not upload that `dist/` to this folder. The Pages site needs the `/app-trailers/travel-eats/` base.

## Place data

California food and rest stops ship as static gzipped JSON tiles in `public/places/` (and in `travel-eats/places/` on the site). Two extracts:

- Overture Maps Places, release `2026-11-18.0`, license CDLA-Permissive-2.0. Attribute Overture Maps Foundation. This theme is not OpenStreetMap and is not share-alike.
- Foursquare OS Places, release `2025-02-06`, from the public Source Cooperative files `5.parquet` and `6.parquet`, license Apache-2.0. `NOTICE.txt` and `LICENSE.txt` travel with the extract. The newer `2026-11-17` release is not anonymously downloadable.

Tiles are 0.5° cells. The manifest’s `west`, `south`, `cols`, and `rows` are what the app uses. Regeneration is `pip install duckdb` then `python3 scripts/extract_places.py` in the source repo. Details are in `scripts/README.md` there.

To cover another state: widen the latitude/longitude filter in `scripts/extract_places.py`, add the FSQ parquet files whose bounds cover those states, and raise `COLS` / `ROWS` (or move `WEST` / `SOUTH`) so the new cells have keys. Rebuild and deploy `public/places/` inside `travel-eats/`. A full US extract is a poor fit for this repo (GitHub’s 100 MB file cap). Past about 80 MB, host `places/` in its own Pages repo and point the app at that origin instead of `import.meta.env.BASE_URL + "places/"`.

If the bundled tiles return places, the app still asks OpenStreetMap in the background. If they return nothing (the route is outside California), it waits on OpenStreetMap. The browser-safe Overpass mirrors are `maps.mail.ru`, then `overpass-api.de`. Keyword search, including the word “food”, matches the food categories in `src/providers/keywords.ts`.

## Ratings proxy (off)

Google Places and the paid Foursquare Places API are optional and **off**. Nothing on the live site calls them. The Netlify function is `netlify/functions/enrich.mts` in the source repo (`POST /api/enrich`, `GET /api/enrich-photo`). It has not been deployed. Do not put keys in the static build.

Environment variable names only:

- `GOOGLE_PLACES_API_KEY` and `FSQ_PLACES_API_KEY` on the Netlify function
- `ENRICH_ALLOWED_ORIGINS` if you need an origin besides GitHub Pages and localhost
- `VITE_ENRICH_PROXY_URL` at **build** time, set to the public function URL such as `https://YOUR-SITE.netlify.app/api/enrich`

There is no ratings field in the menu. Leave `VITE_ENRICH_PROXY_URL` unset and the app never calls the proxy. Setup, origin lock, and the in-memory-only cache are in `docs/enrichment-proxy.md`.

Cost, as checked 10 December 2026 (read the provider pages again before enabling):

- Google Text Search Enterprise (the field mask includes rating, hours, and price): 1,000 free per month, then $35 per 1,000. A photo is a second call, Place Details Photos: 1,000 free, then $7 per 1,000. Do not cache Google content. Place IDs may be stored. Coordinates may be stored for 30 days.
- Foursquare: the June 2026 note says 500 free Pro calls, then $15 per 1,000. Premium fields (rating, hours, price, photos) are not confirmed as part of that free tier. Confirm the price in the Foursquare console first.
- The function also stops itself, per warm process, at 800 Google searches, 800 Google photos, and 400 Foursquare searches, and at 20 calls a minute from one IP. Set a billing budget and a hard quota anyway. A budget email does not always stop charges.

## App Store

Not submitted. No App Store Connect record has been created. No Apple Developer enrollment was done from here.

Done on `cursor/ios-app-store-a20e`:

| Piece | Path in the source repo |
| --- | --- |
| iOS project (Capacitor, iOS 16, iPhone and iPad, all orientations) | `ios/` |
| Bundle id `com.toodooacademy.traveleats`, display name Travel Eats | `capacitor.config.ts` |
| Privacy manifest and location purpose string | `ios/App/App/PrivacyInfo.xcprivacy`, `ios/App/App/Info.plist` |
| Icon set and green launch screen | `ios/App/App/Assets.xcassets` |
| Listing copy, privacy answers, age rating, review notes, export compliance, tile decision, preview script | `docs/app-store/` |
| Screenshots, 5 at 1320×2868 and 5 at 2064×2752 | `docs/app-store/screenshots/` |
| TestFlight workflow (does not submit for review) | `.github/workflows/ios-testflight.yml`, `ios/App/fastlane/Fastfile` |
| This checklist, also copied here | [SUBMISSION-CHECKLIST.md](SUBMISSION-CHECKLIST.md) |

What is left, and who does it:

1. **Ngon** enrolls in the Apple Developer Program and copies the Team ID.
2. **Ngon** creates the App Store Connect app record (name Travel Eats, bundle id `com.toodooacademy.traveleats`, SKU `travel-eats`).
3. **Ngon** creates an App Store Connect API key and, on the **private source GitHub repo** (not this Pages repo), sets secrets `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8` (base64 of the `.p8`, one line), and `APPLE_TEAM_ID`.
4. **Ngon or an agent** runs the iOS TestFlight workflow, or archives from Xcode on a Mac.
5. **Ngon** installs the TestFlight build and walks the review notes.
6. **Ngon** fills the listing from `docs/app-store/` (metadata, screenshots, privacy, age rating, review notes). Price is Free.
7. **Ngon** submits for review. The workflow does not do this.

Confirm the public support address on the support page works, or replace it in `public/support/index.html` and `public/privacy/index.html` and redeploy `travel-eats/` only, before submission.

## Known limits

- The basemap is OpenFreeMap’s Bright style (`https://tiles.openfreemap.org/styles/bright`). It allows a shipped app with no API key. The public OpenStreetMap raster servers do not: they forbid offline use and can block a popular app. OpenFreeMap has no SLA. If you outgrow it, self-host and change `MAP_STYLE` in `src/components/MapView.tsx`. Keep the attribution on the map.
- Place tiles are California only. Outside California the app uses OpenStreetMap and says so.
- Driving routes use the public OSRM demo server. That is not an SLA either.
- The map picture is not bundled. California places and the app shell are. On a weak signal the list still opens. A new route needs a network.
- Yelp is not integrated. Keyword search matches the open place data only.
- The ratings proxy is off, and its Netlify function is not deployed.
- The first Xcode archive’s privacy report may name an extra required-reason API. Add it to `PrivacyInfo.xcprivacy` before submission.
- The optional Bars filter is why the age-rating notes say Infrequent/Mild for alcohol references. Removing that filter is the way to a lower rating.
