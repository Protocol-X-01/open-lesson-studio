# Play Console upload guide — Open Lesson Studio v1.0.0

Everything below is prepared; the steps marked **you** need the developer account
(one-time $25 at play.google.com/console). New *personal* accounts must run a closed
test with ≥20 opted-in testers for ≥14 continuous days before production access.

## 1. Create the app (you)
- App name: `Open Lesson Studio`; default language: English (UK)
- App or game: **App**; Free or paid: **Free**
- Declarations: contains ads **No**; content rating questionnaire — see §4;
  target audience includes children (see §5); data safety — see §6.

## 2. Store listing (copy from `listing.md`)
- Short + full description, category Education, contact website + privacy URL.
- Graphics: `icon-512.png`, `feature-graphic-1024x500.png`,
  6 phone screenshots (1080×1920) and 2 tablet screenshots (1920×1200).

## 3. Release (you upload, or ask me to drive the Console in the browser)
- Track: **Internal testing** first, then closed test (20 testers / 14 days), then production.
- Upload the signed bundle:
  `~/OpenBot/Agents/agent-73d3104b-05d7-4431-ab3a-ba20bed1d666/open-lesson-studio-signing/open-lesson-studio-1.0.0-final.aab`
  (filename may be updated after the rebuild — check that folder for the newest `*-final.aab`).
- Enrol in **Play App Signing**: Google holds the app-signing key; the key in this
  repo's signing folder is the **upload key**. Keep it safe — losing it means a
  key-reset request to Play support.
- Direct-download APK for families who sideload: same folder,
  `open-lesson-studio-1.0.0-universal-final.apk` (also attached to the GitHub v1.0.0 release).
  Note: an install from Play and a sideloaded install use different signing keys
  (Play App Signing), so switching source requires a reinstall.

## 4. Content rating questionnaire (IARC)
Answer truthfully; for this app every violence / sexuality / language / controlled-substance
/ gambling / horror question is **No**. Category: **Education / reference**.
User-generated content: **No** (notebooks are local only, never shared).
Result should be PEGI 3 / Everyone.

## 5. Target audience & Families
- Target age groups: include **4–6, 7–9, 10–12, 13–15, 16–18** (content spans early years to adult).
- Because the app shows **no ads** and collects **no personal data**, it meets the
  Families policy self-certification; declare "not designed to appeal to children
  exclusively" only if you prefer — the honest declaration is that it *is* used by
  children with adults, with no data collection and no ads.
- No external links are required for any lesson; the only outbound links are the
  privacy policy and project page, aimed at parents.

## 6. Data safety form
- Data collected: **None**. Data shared: **None**.
- No account, no analytics, no ads SDKs, no crash reporting; all content bundled.
- Progress/notebooks: stored **on-device only**, user-clearable → "data not collected"
  (ephemeral/local processing, not transmitted).
- Speech recognition, where available, uses the **device's own speech service**;
  the app never records or uploads audio. This is disclosed in the privacy policy.
- Security practices: data encrypted in transit — n/a (no transmission); you may
  answer "no data collected" and skip.

## 7. Signing material (keep private, never commit)
Folder: `~/OpenBot/Agents/agent-73d3104b-05d7-4431-ab3a-ba20bed1d666/open-lesson-studio-signing/`
- `upload-keystore.jks` — RSA 2048 upload key, alias `upload`, validity 10000 days
- `keystore.properties` — store/key passwords (chmod 600). **Back this folder up off-machine.**
- Certificate SHA-256: `a6c633264b241b04ffc0a9859ee5b8a8626fee5fe20f7433b052147f3a3cb3c2`
- Future builds: set `OLS_KEYSTORE_PROPS=/path/to/keystore.properties` and Gradle
  signs release automatically (see `app/src-tauri/gen/android/app/build.gradle.kts`).

## 8. After approval
- Production rollout staged (e.g. 10% → 50% → 100%).
- Next content update (v1.1: Mandarin audio, US English option, post-16 sciences)
  ships as versionCode 1000001+ once its review board checks finish.

## 9. Build sizes and ABI policy (2026-12-08)
- Bundled voices: 774 MP3s (Kokoro, Maya), 57 MB, embedded in the app binary per ABI.
- Android builds target aarch64 + armeabi-v7a only: four ABIs with voices exceeded
  Play's 200 MB AAB limit (257 MB); two ABIs give a 129 MB AAB (~65 MB per-device download).
- Sideload: arm64 APK 68 MB (modern devices), universal APK 133 MB (adds 32-bit ARM).
  x86 Android devices use the live web classroom.
- Windows installer 64 MB, Linux AppImage 168 MB, offline zip 63 MB (all include voices).
- Upload key: alias `upload`, RSA 2048, SHA-256 a6c633264b241b04ffc0a9859ee5b8a8626fee5fe20f7433b052147f3a3cb3c2.
