<!-- Public copy so this Pages repo can be read without the unpublished Origin draft. Edit the source on branch cursor/ios-app-store-a20e at docs/app-store/SUBMISSION-CHECKLIST.md, then update this file. The handoff is README.md in this folder. -->

# Submission checklist

Everything in the repo is ready to build. Nothing has been submitted, and no App Store Connect record has been created. Do these steps in order. Values to paste are in the tables.

The source of this project is an Origin draft (`ngon-kim/tmp-82ca67bd5f338b32` on this machine). GitHub Actions does not run there. The Pages repo `toodooacademy/app-trailers` is only the public website. Do not put the Xcode project or this workflow’s secrets in that repo.

## 1. Apple Developer Program

Enroll the account that will own the app at https://developer.apple.com/programs/. Approval is Apple’s step, not something this repo can do.

You need the Team ID (10 characters). That becomes the `APPLE_TEAM_ID` secret.

## 2. Put the source on GitHub

Create a private GitHub repository yourself when you are ready. Push this branch to it. A reasonable name is `travel-eats`. Do not use `toodooacademy/app-trailers`.

The workflow file is `.github/workflows/ios-testflight.yml`. It runs only on GitHub, and only when you start it by hand (`workflow_dispatch`).

## 3. Create the App Store Connect app

https://appstoreconnect.apple.com → Apps → New App.

| Field | Paste |
| --- | --- |
| Platforms | iOS |
| Name | Travel Eats |
| Primary language | English (U.S.) |
| Bundle ID | Register `com.toodooacademy.traveleats` if it is not in the list, then select it |
| SKU | travel-eats |
| User access | Full access |

To change the bundle ID later, edit `appId` in `capacitor.config.ts` and `PRODUCT_BUNDLE_IDENTIFIER` in `ios/App/App.xcodeproj/project.pbxproj`, then run `npm run build:ios`.

## 4. Create an App Store Connect API key

Users and Access → Integrations → App Store Connect API → Team Keys → Generate.

Role: App Manager is enough to upload a build. Admin also works.

Download the `.p8` once. Base64 it with no line breaks:

```bash
base64 -i AuthKey_XXXXXXXXXX.p8 | tr -d '\n'
```

Add these GitHub Actions secrets on the source repo (Settings → Secrets and variables → Actions):

| Secret | Value |
| --- | --- |
| `ASC_KEY_ID` | The key id, 10 characters |
| `ASC_ISSUER_ID` | The issuer id at the top of the keys page |
| `ASC_KEY_P8` | The one-line base64 of the `.p8` |
| `APPLE_TEAM_ID` | The 10-character Team ID |

Do not commit the `.p8`.

## 5. Confirm the support inbox

The support and privacy pages use `support@toodooacademy.com`. Before you submit, confirm that mailbox, or replace the address in:

- `public/support/index.html`
- `public/privacy/index.html`

Then redeploy the website (the `travel-eats/` folder only) and check both URLs load.

## 6. Build and upload

On GitHub, open Actions → iOS TestFlight → Run workflow.

The job installs Node 24, runs `npm run build:ios`, then `bundle exec fastlane ios beta` from `ios/App`. Fastlane signs with automatic signing, exports an App Store build, and uploads it to TestFlight. It does not submit for review.

The App Store Connect record from step 3 must exist first, with the same bundle ID, or the upload is rejected.

### Without GitHub

On a Mac, from this repo:

```bash
npm ci
npm run build:ios
cd ios/App
bundle install
open App.xcodeproj
```

In Xcode, select the App target → Signing & Capabilities → Team, Automatically manage signing. Product → Archive, then Distribute App → App Store Connect → Upload. Same result as the workflow. Export compliance is already `ITSAppUsesNonExemptEncryption = false`.

Minimum iOS is 16. The target is iPhone and iPad, all orientations.

## 7. TestFlight

Wait until the build finishes processing. Answer the export question with the answers in `export-compliance.md` if Apple still asks. Install the build from TestFlight and walk the review notes in `review-notes.md`.

Missing compliance, a crash, or a privacy-report API that is not in `PrivacyInfo.xcprivacy` gets fixed here, then you upload a new build. The current build number is `CURRENT_PROJECT_VERSION` in the Xcode project (starts at 1). Increase it for every upload.

## 8. Fill in the listing

From `metadata.md`:

- Name, subtitle, promotional text, description, keywords, what’s new
- Categories: Food & Drink, then Travel
- Price: Free
- Copyright: `2026 Toodoo Academy` (change if the legal name differs)
- Marketing URL: https://toodooacademy.github.io/app-trailers/travel-eats/
- Support URL: https://toodooacademy.github.io/app-trailers/travel-eats/support/
- Privacy Policy URL: https://toodooacademy.github.io/app-trailers/travel-eats/privacy/

Screenshots are in `docs/app-store/screenshots/`. Upload 5 iPhone 6.9" images (1320×2868) and 5 iPad 13" images (2064×2752), in the numbered order. The optional preview script is `app-preview-script.md`. Do not upload a video until you have recorded the real app.

App Privacy: use `privacy-nutrition.md`. Age rating: use `age-rating.md`. Review notes: paste `review-notes.md`.

App icon and launch screen are already in `ios/App/App/Assets.xcassets`.

## 9. Submit

Only after TestFlight looks right, the support mailbox works, and the privacy report from the archive matches `PrivacyInfo.xcprivacy`.

In App Store Connect, add the TestFlight build to the version and submit for review. This repository’s workflow will not do that step.
