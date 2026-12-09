# JEG Price Check

Windows desktop app that gives **rough second-hand price estimates** for car parts in the South African market (ZAR), styled in JEG Auto's branding.

![Preview](preview.png)

## Download & run

Grab `JEG-Price-Check.exe` and double-click it. No install needed.

- Windows 10/11 (64-bit). Uses the Microsoft Edge WebView2 runtime, which ships with Windows. If it's missing, the app tells you where to get it.
- Windows SmartScreen may warn that the app is unsigned. Click **More info → Run anyway**.
- Settings, the quote sheet and recent lookups are saved to `%APPDATA%\JEG Price Check\state.json`.

## iPhone / Android (web app)

The same app runs as an installable web app from GitHub Pages:
**https://necero71.github.io/JEG-AUTO/price-check/**

- **iPhone:** open the link in **Safari** → Share button → **Add to Home Screen**. It opens full-screen like a normal app and works offline after the first visit.
- **Android:** open in Chrome → ⋮ → **Install app**.
- On phones, **Send to WhatsApp** opens the share sheet so you can send the quote straight to a chat.
- Data stays on the phone (browser storage). The AI option works here too with your own API key.

After changing `ui/index.html`, run `python3 build-web.py` to regenerate `index.html`, `manifest.webmanifest` and `sw.js`, then rebuild the exe.

## Android app (APK)

`JEG-Price-Check.apk` is a signed Android app (Android 7.0+). It runs the same UI offline, and **Send to WhatsApp** opens Android's share menu.

**Install:** copy the APK to the phone and tap it. When asked, allow **Install unknown apps** for the app you opened it from (Chrome, Files or WhatsApp). Play Protect may warn that the app is from an unknown developer: tap **More details → Install anyway**.

**Build:**
```bash
python3 build-android.py                   # copies ui/ into app assets + makes launcher icons
cd android && echo "sdk.dir=$ANDROID_HOME" > local.properties
JEG_KEYSTORE=/path/jeg-release.jks JEG_KEYSTORE_PASS=... gradle assembleRelease
# → android/app/build/outputs/apk/release/app-release.apk
```
The signing key (`jeg-release.jks`) is **not** in the repo. Keep it safe: every future update has to be signed with the same key, or phones will make you uninstall the old version first.

## How it works

1. **Search a part**, e.g. `Hilux 2016 alternator`. Make and year are picked out of the search text automatically.
2. Set **make**, **year**, **body type** and **condition**.
3. The price ticket shows:
   - **Market range**: typical second-hand price (low to high)
   - **Trade buy-in**: the most to pay a supplier (default 60% of market middle)
   - **Suggested sell**: market middle
4. **Add to quote**, edit qty and price, then **Copy for WhatsApp**.

### Engine codes & fitment

Search an engine code (`1KD`, `2KD`, `1GD`, `2GD`, `1GR`, `2TR`, `1TR`, `2ZR`, `1ZR`, `WL`, `WE`, `P5AT`, `P4AT`, `YD25`, `D4CB`, `4JJ1`, `4JA1`, `N47`, `OM651`, `OM642`, `BUB`, `CAX`, `CBZ`, `Z14XEP`). The app jumps to the right engine and lists every vehicle that takes it. Tap one to fill in make, model, year and body type. Codes work alongside parts too, e.g. `1KD turbo`.

With no code, the **Model** box lists the selected make's models. Unknown codes can be looked up with the AI option. Fitment data lives in the `FIT` object in `ui/index.html`, and the model lists are in `MODELS`.

### Estimate model

`base range × make class × body type × condition × vehicle age × market adjust`

| Factor | Values |
|---|---|
| Make class | Budget ×0.8 · Standard ×1.0 · Premium ×1.6 · Performance ×2.3 |
| Body | Hatch/sedan ×1.0 · SUV ×1.2 · Bakkie ×1.15 · Van/LCV ×1.1 |
| Condition | Excellent ×1.15 · Good ×1.0 · Fair ×0.78 · Needs work ×0.45 |
| Vehicle age | ≤3 yrs ×1.35 · 4–6 ×1.15 · 7–10 ×1.0 · 11–15 ×0.85 · 16+ ×0.7 |
| Market adjust | −40% to +60% (Settings) |

### The parts list (800+ parts)

Every part lives in **`parts.csv`**: one row per part with `name, category, low, high, aliases`. It covers complete engines and gearboxes down to the small stuff (fuse box covers, engine covers, clips, trims, caps, badges, dropside latches), across 16 categories, with extra bakkie and 4x4 parts.

- `low` / `high`: rough used price in rand for a standard vehicle in good condition, 7–10 years old. The app then adjusts for make, body type (bakkie ×1.15), condition and age.
- `aliases`: other words people use for the part, so search finds it (e.g. `fuse lid relay box cover`).

**Add or change a part:** open `parts.csv` in Excel or Google Sheets, edit, save as CSV, then run:

```bash
python3 build-parts.py   # writes the price book into ui/index.html
python3 build-web.py     # rebuilds the phone/web version
```

Then rebuild the exe (below) and the APK.

**Not in the list?** Search still never comes up empty: the app offers **Other – small / medium / large part**, prices it by size, and keeps the name you typed on the ticket and the quote.

### AI second opinion (optional)

Paste an Anthropic API key in **Settings** to get a second estimate for any lookup. The key is stored only on that PC. Without a key the app runs fully offline.

## Build from source

Needs Go 1.24+. Cross-compiles from Linux, macOS or Windows:

```bash
go install github.com/tc-hib/go-winres@latest
go-winres make --in winres/winres.json --arch amd64     # icon + manifest + version info
GOOS=windows GOARCH=amd64 go build -trimpath -ldflags "-H windowsgui -s -w" -o JEG-Price-Check.exe .
```

Stack: Go + [go-webview2](https://github.com/jchv/go-webview2). The UI is a single HTML file embedded in the exe, with the Sora font and JEG logo inlined.

---
Built by Mavro Kinetic for JEG Auto.
