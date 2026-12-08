#!/usr/bin/env python3
"""Prepare the Android app: copy the shared UI into app assets and make launcher icons.

Then build:  cd android && gradle assembleRelease
(see README for signing).
"""
import pathlib, shutil
from PIL import Image

here = pathlib.Path(__file__).parent
www = here / "android/app/src/main/assets/www"
shutil.rmtree(www, ignore_errors=True)
(www / "ui").mkdir(parents=True)

html = (here / "ui/index.html").read_text(encoding="utf-8")
html = (html.replace("<!--PWA-->", '<meta name="theme-color" content="#080E0E">')
            .replace("{{LOGO}}", "ui/logo.png")
            .replace("{{SORA400}}", "ui/sora-latin-400-normal.woff2")
            .replace("{{SORA600}}", "ui/sora-latin-600-normal.woff2")
            .replace("{{SORA800}}", "ui/sora-latin-800-normal.woff2"))
(www / "index.html").write_text(html, encoding="utf-8")
for f in ["logo.png", "sora-latin-400-normal.woff2", "sora-latin-600-normal.woff2", "sora-latin-800-normal.woff2"]:
    shutil.copy(here / "ui" / f, www / "ui" / f)

# launcher icons: adaptive foreground (logo in the safe zone on JEG black) + legacy square
res = here / "android/app/src/main/res"
logo = Image.open(here / "ui/logo.png").convert("RGBA")
legacy_src = Image.open(here / "../assets/icons/icon-512.png").convert("RGBA")
for name, scale in {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}.items():
    d = res / f"mipmap-{name}"; d.mkdir(parents=True, exist_ok=True)
    fg_size = int(108 * scale)
    fg = Image.new("RGBA", (fg_size, fg_size), (0, 0, 0, 0))
    w = int(fg_size * 0.58); h = int(logo.height * w / logo.width)
    fg.alpha_composite(logo.resize((w, h), Image.LANCZOS), ((fg_size - w) // 2, (fg_size - h) // 2))
    fg.save(d / "ic_launcher_foreground.png")
    s = int(48 * scale)
    legacy_src.resize((s, s), Image.LANCZOS).save(d / "ic_launcher.png")
print("android assets + icons ready")
