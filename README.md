# JEG Auto — test app

Phase 1 test build of the JEG Auto customer app: an installable PWA where customers find an engine, gearbox or part and send a quote request to the right branch on WhatsApp.

Plain HTML/CSS/JS, no build step. Built by Mavro Kinetic.

## What's in it

- **Find parts**: search by engine code, part name or make, with category and make filters
- **Quote**: carries the picked listing over, adds the vehicle, picks the branch, then opens WhatsApp with the message already written
- **Not listed yet**: an empty search turns into a quote request
- **Branches**: Boksburg and George, Engine & Gearbox and New & Used Parts, with WhatsApp and call buttons
- **Installable**: works offline for the app shell, with an "Install app" button on Android/desktop Chrome

## Editing stock

Listings live in `data/stock.json`. Each item:

```json
{ "id": "1kd", "name": "Toyota 3.0 D4D", "code": "1KD", "make": "Toyota",
  "category": "Engines", "price": 63000, "branch": "Boksburg" }
```

- `category`: Engines, Gearboxes, Used parts, New parts, Strip vehicles, Earth moving
- `price`: rand, or `null` for POA
- `branch`: Boksburg or George

## Run locally

```bash
python3 -m http.server 8080
# open http://localhost:8080
```

## Deploy

Settings → Pages → Deploy from branch → `main` / root. After changing `css/` or `js/`, bump `VERSION` in `sw.js` so installed copies update.
