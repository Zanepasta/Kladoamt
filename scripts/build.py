#!/usr/bin/env python3
"""
Build script for rendering static HTML files and copying to dist.
"""

from jinja2 import Environment, FileSystemLoader, select_autoescape
import json
import shutil
from pathlib import Path

# Paths
BASE = Path(__file__).resolve().parent.parent
TEMPLATES = BASE / "templates"
OUT = BASE / "dist"
DATA = BASE / "static" / "data" / "elections.json"
STATIC = BASE / "static"
IMG = BASE / "img"

# Setup Jinja2 environment
env = Environment(
    loader=FileSystemLoader(str(TEMPLATES)),
    autoescape=select_autoescape(["html", "xml"])
)

# Clean and create output directory
if OUT.exists():
    shutil.rmtree(OUT)
OUT.mkdir(parents=True, exist_ok=True)

print("Building Static-Web-Wahlorientierung...")

# Load election data
print("Loading election data...")
with open(DATA, "r", encoding="utf-8") as f:
    data = json.load(f)

questions = data.get("questions", [])
parties = data.get("parties", [])

# Render wahlcheck.html with embedded data
print("Rendering wahlcheck.html...")
election_template = env.get_template("wahlcheck.html")
election_html = election_template.render(data=data)
(OUT / "wahlcheck.html").write_text(election_html, encoding="utf-8")

# Render vergleich.html with embedded data
print("Rendering vergleich.html...")
comparison_template = env.get_template("vergleich.html")
comparison_html = comparison_template.render(data=data)
(OUT / "vergleich.html").write_text(comparison_html, encoding="utf-8")

# Render index.html
print("Rendering index.html...")
index_template = env.get_template("index.html")
index_html = index_template.render()
(OUT / "index.html").write_text(index_html, encoding="utf-8")

# Render party profile pages
print("Rendering party profiles...")
party_template = env.get_template("partei.html")
for p in parties:
    html = party_template.render(party=p, questions=questions)
    out_file = OUT / f"partei-{p['uid']}.html"
    out_file.write_text(html, encoding="utf-8")
    print(f"   ✓ partei-{p['uid']}.html")

# Render party index/overview
print("Rendering party overview...")
overview_template = env.get_template("partei-übersicht.html")
overview_html = overview_template.render(parties=parties)
(OUT / "partei-übersicht.html").write_text(overview_html, encoding="utf-8")

# Render impressum
print("Rendering impressum.html...")
impressum_template = env.get_template("impressum.html")
impressum_html = impressum_template.render()
(OUT / "impressum.html").write_text(impressum_html, encoding="utf-8")

# Render datenschutz
print("Rendering datenschutz.html...")
datenschutz_template = env.get_template("datenschutz.html")
datenschutz_html = datenschutz_template.render()
(OUT / "datenschutz.html").write_text(datenschutz_html, encoding="utf-8")

# Render berechnung
print("Rendering berechnung.html...")
berechnung_template = env.get_template("berechnung.html")
berechnung_html = berechnung_template.render()
(OUT / "berechnung.html").write_text(berechnung_html, encoding="utf-8")

# Copy static assets
print("Copying static assets...")
if STATIC.exists():
    shutil.copytree(STATIC, OUT / "static", dirs_exist_ok=True)
    print("   ✓ static/")

# Copy img folder
if IMG.exists():
    shutil.copytree(IMG, OUT / "img", dirs_exist_ok=True)
    print("   ✓ img/")

print("\nBuild complete! Output in: dist/")
print("Test locally: python -m http.server 8000 -d dist")
