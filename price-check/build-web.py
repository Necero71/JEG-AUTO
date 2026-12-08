#!/usr/bin/env python3
"""Build the installable web app (iPhone / Android / any browser) from ui/index.html.

Outputs, next to this script: index.html, manifest.webmanifest, sw.js.
The Windows .exe embeds the same ui/index.html, so both stay in sync.
Run:  python3 build-web.py
"""
import hashlib
import json
import pathlib

here = pathlib.Path(__file__).parent
src = (here / "ui" / "index.html").read_text(encoding="utf-8")

ICON_DIR = "../assets/icons"  # JEG app icons from the main site
FILES = ["ui/logo.png", "ui/sora-latin-400-normal.woff2",
         "ui/sora-latin-600-normal.woff2", "ui/sora-latin-800-normal.woff2"]

head = f"""<link rel="manifest" href="manifest.webmanifest">
<meta name="theme-color" content="#080E0E">
<link rel="apple-touch-icon" href="{ICON_DIR}/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="JEG Prices">
<link rel="preload" href="ui/sora-latin-800-normal.woff2" as="font" type="font/woff2" crossorigin>
<script>if("serviceWorker" in navigator)addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{{}}));</script>"""

html = (src.replace("<!--PWA-->", head)
           .replace("{{LOGO}}", "ui/logo.png")
           .replace("{{SORA400}}", "ui/sora-latin-400-normal.woff2")
           .replace("{{SORA600}}", "ui/sora-latin-600-normal.woff2")
           .replace("{{SORA800}}", "ui/sora-latin-800-normal.woff2"))
(here / "index.html").write_text(html, encoding="utf-8")

manifest = {
    "name": "JEG Auto Price Check",
    "short_name": "JEG Prices",
    "description": "Rough second-hand prices for car parts and engines, South African market.",
    "start_url": "./index.html",
    "scope": "./",
    "display": "standalone",
    "orientation": "portrait",
    "background_color": "#080E0E",
    "theme_color": "#080E0E",
    "icons": [
        {"src": f"{ICON_DIR}/icon-192.png", "sizes": "192x192", "type": "image/png"},
        {"src": f"{ICON_DIR}/icon-512.png", "sizes": "512x512", "type": "image/png"},
        {"src": f"{ICON_DIR}/maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
    ],
}
(here / "manifest.webmanifest").write_text(json.dumps(manifest, indent=2), encoding="utf-8")

# cache version changes whenever the app changes, so phones pick up updates
version = hashlib.sha1(html.encode()).hexdigest()[:10]
shell = ["./", "index.html", "manifest.webmanifest", *FILES,
         f"{ICON_DIR}/icon-192.png", f"{ICON_DIR}/apple-touch-icon.png"]
sw = f"""/* JEG Price Check service worker: works offline, updates on next open */
const VERSION = 'jeg-price-{version}';
const SHELL = {json.dumps(shell)};
self.addEventListener('install', e => {{
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
}});
self.addEventListener('activate', e => {{
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('jeg-price-') && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
}});
self.addEventListener('fetch', e => {{
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // network first for the page itself (fresh prices), cache first for fonts/images
  if (e.request.mode === 'navigate') {{
    e.respondWith(fetch(e.request).then(r => {{ const c = r.clone(); caches.open(VERSION).then(x => x.put(e.request, c)); return r; }})
      .catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
    return;
  }}
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
}});
"""
(here / "sw.js").write_text(sw, encoding="utf-8")
print(f"built index.html, manifest.webmanifest, sw.js ({version})")
