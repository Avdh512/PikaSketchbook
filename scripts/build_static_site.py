"""Build the public, read-only static gallery in docs/ from the local archive."""

from __future__ import annotations

import hashlib
import html
import json
import os
import shutil
import sqlite3
from collections import Counter
from datetime import datetime

from PIL import Image, ImageOps

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BACKEND = os.path.join(ROOT, "app", "backend")
DB_PATH = os.path.join(BACKEND, "database.db")
PHOTOS = os.path.join(BACKEND, "photos")
ASSETS = os.path.join(ROOT, "scripts", "static_site", "assets")
DOCS = os.path.join(ROOT, "docs")
SITE_URL = os.environ.get("SITE_URL", "https://avdh512.github.io/PikaSketchbook/").rstrip("/") + "/"

ICON_PATHS = {
    "gallery": '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    "journal": '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
    "calendar": '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    "search": '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    "tag": '<path d="M12.6 2.6a2 2 0 0 0-1.4-.6H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.2 8.2a2 2 0 0 0 2.8 0l7.2-7.2a2 2 0 0 0 0-2.8z"/><circle cx="7" cy="7" r="1"/>',
    "album": '<path d="M4 4h6l2 3h8v13H4z"/><path d="M4 10h16"/>',
    "arrow": '<path d="M7 17 17 7"/><path d="M7 7h10v10"/>',
    "x": '<path d="M18 6 6 18M6 6l12 12"/>',
    "left": '<path d="m15 18-6-6 6-6"/>',
    "right": '<path d="m9 18 6-6-6-6"/>',
    "lock": '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    "image": '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
    "sparkles": '<path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M5 3v4M3 5h4M19 17v4M17 19h4"/>',
}


def icon(name: str, size: int = 18) -> str:
    return f'<svg class="icon" width="{size}" height="{size}" aria-hidden="true"><use href="#i-{name}"/></svg>'


def sprite() -> str:
    symbols = "".join(
        f'<symbol id="i-{name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
        f'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">{paths}</symbol>'
        for name, paths in ICON_PATHS.items()
    )
    return f'<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0;overflow:hidden">{symbols}</svg>'


def esc(value) -> str:
    return html.escape(str(value or ""), quote=True)


def load_photos():
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    rows = [dict(row) for row in connection.execute("SELECT * FROM photos ORDER BY photoDateTime DESC")]
    connection.close()

    seen = set()
    photos = []
    for row in rows:
        path = os.path.join(PHOTOS, row["fileName"])
        if not os.path.isfile(path):
            continue
        digest = hashlib.md5(open(path, "rb").read()).hexdigest()
        if digest in seen:
            continue
        seen.add(digest)
        row["tags_list"] = [tag.strip() for tag in (row.get("tags") or "").split(",") if tag.strip()]
        try:
            row["date_obj"] = datetime.fromisoformat(row["photoDateTime"].replace("Z", ""))
        except ValueError:
            row["date_obj"] = datetime.now()
        photos.append(row)
    photos.sort(key=lambda item: item["date_obj"], reverse=True)
    return photos


def format_date(value: datetime, long: bool = False) -> str:
    if long:
        return value.strftime("%A, %B %-d, %Y") if os.name != "nt" else value.strftime("%A, %B %d, %Y").replace(" 0", " ")
    return value.strftime("%b %-d, %Y") if os.name != "nt" else value.strftime("%b %d, %Y").replace(" 0", " ")


def format_time(value: datetime) -> str:
    return value.strftime("%I:%M %p").lstrip("0")


def prepare_assets(photos):
    os.makedirs(os.path.join(DOCS, "photos"), exist_ok=True)
    os.makedirs(os.path.join(DOCS, "thumbs"), exist_ok=True)
    os.makedirs(os.path.join(DOCS, "assets"), exist_ok=True)

    shutil.copy2(os.path.join(ASSETS, "site.css"), os.path.join(DOCS, "assets", "site.css"))
    shutil.copy2(os.path.join(ASSETS, "site.js"), os.path.join(DOCS, "assets", "site.js"))
    shutil.copy2(os.path.join(ROOT, "app", "frontend", "public", "favicon.svg"), os.path.join(DOCS, "assets", "favicon.svg"))
    shutil.copy2(os.path.join(ROOT, "Screenshots", "react-gallery.jpg"), os.path.join(DOCS, "assets", "og-cover.jpg"))

    for photo in photos:
        source = os.path.join(PHOTOS, photo["fileName"])
        shutil.copy2(source, os.path.join(DOCS, "photos", photo["fileName"]))
        thumb_name = os.path.splitext(photo["fileName"])[0] + ".webp"
        thumb_path = os.path.join(DOCS, "thumbs", thumb_name)
        with Image.open(source) as image:
            image = ImageOps.exif_transpose(image)
            image.thumbnail((760, 760))
            if image.mode not in ("RGB", "RGBA"):
                image = image.convert("RGB")
            image.save(thumb_path, format="WEBP", quality=82, method=4)
        photo["thumb"] = thumb_name


def card_html(photo) -> str:
    tags = photo["tags_list"]
    return f"""
    <article class="card" data-search="{esc(' '.join([photo['title'], photo['description'], photo['album'], photo['tags'], photo['photoDateTime']]))}" data-tags="{esc(','.join(tags))}" data-album="{esc(photo['album'])}">
      <button class="card-image" type="button" data-lightbox
        data-src="photos/{esc(photo['fileName'])}"
        data-title="{esc(photo['title'])}"
        data-date="{esc(format_date(photo['date_obj']))}"
        data-location="{esc(photo['location'])}"
        data-album="{esc(photo['album'])}"
        data-desc="{esc(photo['description'])}"
        data-tags="{esc(','.join(tags))}"
        data-alt="{esc(photo['altText'] or photo['title'])}">
        <img src="thumbs/{esc(photo['thumb'])}" alt="{esc(photo['altText'] or photo['title'])}" loading="lazy" />
      </button>
      <div class="card-caption">
        <h3>{esc(photo['title'])}</h3>
        <p>{esc(format_date(photo['date_obj']))}{f" · {esc(photo['album'])}" if photo['album'] else ""}</p>
        {f'<div class="card-tags">{"".join(f"<span>{esc(tag)}</span>" for tag in tags[:4])}</div>' if tags else ''}
      </div>
    </article>"""


def entry_html(photo) -> str:
    tags = photo["tags_list"]
    return f"""
    <article class="entry" data-search="{esc(' '.join([photo['title'], photo['description'], photo['album'], photo['tags'], photo['photoDateTime']]))}" data-tags="{esc(','.join(tags))}" data-album="{esc(photo['album'])}">
      <button class="entry-image" type="button" data-lightbox
        data-src="photos/{esc(photo['fileName'])}"
        data-title="{esc(photo['title'])}"
        data-date="{esc(format_date(photo['date_obj']))}"
        data-location="{esc(photo['location'])}"
        data-album="{esc(photo['album'])}"
        data-desc="{esc(photo['description'])}"
        data-tags="{esc(','.join(tags))}"
        data-alt="{esc(photo['altText'] or photo['title'])}">
        <img src="thumbs/{esc(photo['thumb'])}" alt="{esc(photo['altText'] or photo['title'])}" loading="lazy" />
      </button>
      <div class="entry-copy">
        <time datetime="{esc(photo['photoDateTime'])}">{esc(format_time(photo['date_obj']))}</time>
        <h3>{esc(photo['title'])}</h3>
        {f'<p>{esc(photo["description"])}</p>' if photo['description'] else ''}
        <div class="entry-meta">
          {f'<span>{icon("album", 14)}{esc(photo["album"])}</span>' if photo['album'] else ''}
          {f'<span>{icon("tag", 14)}{esc(", ".join(tags[:4]))}</span>' if tags else ''}
        </div>
      </div>
    </article>"""


def journal_html(photos) -> str:
    groups = []
    current_key = None
    for photo in photos:
        key = photo["date_obj"].date()
        if key != current_key:
            groups.append((key, []))
            current_key = key
        groups[-1][1].append(photo)

    chunks = []
    for key, items in groups:
        chunks.append(
            f'<div class="date-rule">{esc(key.strftime("%A, %B %-d, %Y") if os.name != "nt" else key.strftime("%A, %B %d, %Y").replace(" 0", " "))}'
            f'<span>{len(items)} {"piece" if len(items) == 1 else "pieces"}</span></div>'
        )
        chunks.extend(entry_html(photo) for photo in items)
    return "".join(chunks)


def build():
    photos = load_photos()
    prepare_assets(photos)
    tag_counts = Counter(tag for photo in photos for tag in photo["tags_list"])
    albums = sorted({photo["album"] for photo in photos if photo["album"]})
    years = sorted({photo["date_obj"].year for photo in photos})
    top_tags = [tag for tag, _ in tag_counts.most_common(14)]

    gallery = "".join(card_html(photo) for photo in photos)
    journal = journal_html(photos)
    tag_chips = "".join(
        f'<button class="chip" type="button" data-tag="{esc(tag)}">#{esc(tag)}</button>'
        for tag in top_tags
    )
    album_options = "".join(f'<option value="{esc(album)}">{esc(album)}</option>' for album in albums)

    json_ld = {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "name": "PikaSketchbook — public gallery",
        "description": "A public, read-only gallery of drawings and stories from PikaSketchbook.",
        "url": SITE_URL,
        "mainEntity": {
            "@type": "ItemList",
            "numberOfItems": len(photos),
            "itemListElement": [
                {
                    "@type": "ListItem",
                    "position": index + 1,
                    "item": {
                        "@type": "ImageObject",
                        "name": photo["title"],
                        "description": photo["description"] or photo["altText"] or None,
                        "contentUrl": f"{SITE_URL}photos/{photo['fileName']}",
                        "thumbnailUrl": f"{SITE_URL}thumbs/{photo['thumb']}",
                    },
                }
                for index, photo in enumerate(photos[:24])
            ],
        },
    }

    page = f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="theme-color" content="#f5f1e8" />
  <title>PikaSketchbook — Drawings, stories, and days</title>
  <meta name="description" content="A public, read-only gallery of drawings and stories from PikaSketchbook." />
  <meta name="robots" content="index, follow" />
  <link rel="icon" href="assets/favicon.svg" type="image/svg+xml" />
  <link rel="canonical" href="{esc(SITE_URL)}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="PikaSketchbook" />
  <meta property="og:title" content="PikaSketchbook — Drawings, stories, and days" />
  <meta property="og:description" content="A public, read-only gallery of drawings and stories from PikaSketchbook." />
  <meta property="og:url" content="{esc(SITE_URL)}" />
  <meta property="og:image" content="{esc(SITE_URL)}assets/og-cover.jpg" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="PikaSketchbook — Drawings, stories, and days" />
  <meta name="twitter:description" content="A public, read-only gallery of drawings and stories from PikaSketchbook." />
  <meta name="twitter:image" content="{esc(SITE_URL)}assets/og-cover.jpg" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="assets/site.css" />
  <script type="application/ld+json">{json.dumps(json_ld)}</script>
</head>
<body id="top">
  {sprite()}
  <header class="site-header">
    <a class="brand" href="#top"><span class="brand-mark">P</span><span>PikaSketchbook</span></a>
    <nav class="site-nav" aria-label="Primary">
      <a href="#gallery">{icon("gallery", 15)}Gallery</a>
      <a href="#journal">{icon("journal", 15)}Journal</a>
      <a href="#about">{icon("lock", 15)}About</a>
    </nav>
    <label class="header-search" aria-label="Search the gallery">
      {icon("search", 16)}
      <input id="search" type="search" placeholder="Search drawings, tags, albums…" autocomplete="off" />
    </label>
  </header>

  <main class="wrap">
    <section class="hero">
      <div>
        <h1>Drawings, stories, and the days they belong to.</h1>
        <p>A public reading room for a private sketchbook. Browse the archive by image, story, tag, or album; the working notebook stays with its owner.</p>
      </div>
      <div class="hero-meta">
        <strong>{len(photos)}</strong>
        <span>drawings in the archive</span>
        <span>{years[0]}–{years[-1]} · {len(albums)} albums · {len(tag_counts)} tags</span>
      </div>
    </section>

    <div class="toolbar">
      <select id="albumFilter" aria-label="Filter by album">
        <option value="">All albums</option>
        {album_options}
      </select>
      {tag_chips}
      <button class="chip clear" id="clearFilters" type="button" hidden>Clear filters</button>
      <span class="spacer"></span>
      <span class="count" id="galleryCount">{len(photos)} pieces</span>
    </div>

    <section class="section" id="gallery">
      <div class="section-head">
        <h2>Gallery</h2>
        <span>Every piece, newest first</span>
      </div>
      <div class="gallery" id="galleryGrid">{gallery}</div>
      <p class="empty" id="emptyState" hidden>No pieces match those filters.</p>
    </section>

    <section class="section" id="journal">
      <div class="section-head">
        <h2>Journal</h2>
        <span>The story behind the line</span>
      </div>
      <div class="journal">{journal}</div>
    </section>

    <section class="section" id="about">
      <div class="about-grid">
        <div>
          <h2>A quiet archive with an open door.</h2>
          <p>PikaSketchbook keeps drawings, dates, places, tags, albums, and the notes around them in one place. The owner uses the private studio to upload, edit, and organize; this page is the public reading room generated from the same archive.</p>
          <p>The full app runs on Flask and SQLite, with optional local AI naming through Ollama. This static gallery is a read-only export: no accounts, no tracking, no write access.</p>
          <a class="button" href="https://github.com/Avdh512/PikaSketchbook">{icon("arrow", 15)}View the source</a>
        </div>
        <dl class="facts">
          <div><dt>Pieces</dt><dd>{len(photos)}</dd></div>
          <div><dt>Years</dt><dd>{years[0]}–{years[-1]}</dd></div>
          <div><dt>Albums</dt><dd>{len(albums)}</dd></div>
          <div><dt>Tags</dt><dd>{len(tag_counts)}</dd></div>
          <div><dt>Reading</dt><dd>Public, no account</dd></div>
          <div><dt>Editing</dt><dd>Owner only</dd></div>
        </dl>
      </div>
    </section>

    <footer class="site-footer">
      <span>PikaSketchbook · a private sketchbook with a public reading room</span>
      <a href="#top">{icon("arrow", 14)}Back to top</a>
    </footer>
  </main>

  <div class="lightbox" id="lightbox" aria-hidden="true" role="dialog" aria-label="Artwork viewer">
    <button class="lightbox-close" type="button" aria-label="Close">{icon("x", 20)}</button>
    <button class="lightbox-nav lightbox-prev" type="button" aria-label="Previous">{icon("left", 22)}</button>
    <button class="lightbox-nav lightbox-next" type="button" aria-label="Next">{icon("right", 22)}</button>
    <figure class="lightbox-figure"><img id="lightboxImage" src="" alt="" /></figure>
    <aside class="lightbox-panel">
      <div class="lightbox-top"><span id="lightboxCount">0 / 0</span></div>
      <h3 id="lightboxTitle"></h3>
      <div class="lightbox-meta" id="lightboxMeta"></div>
      <p class="lightbox-desc" id="lightboxDesc"></p>
      <div class="lightbox-tags" id="lightboxTags"></div>
    </aside>
  </div>

  <script src="assets/site.js"></script>
</body>
</html>"""

    with open(os.path.join(DOCS, "index.html"), "w", encoding="utf-8") as handle:
        handle.write(page)

    with open(os.path.join(DOCS, ".nojekyll"), "w", encoding="utf-8") as handle:
        handle.write("")

    with open(os.path.join(DOCS, "robots.txt"), "w", encoding="utf-8") as handle:
        handle.write("User-agent: *\nAllow: /\n")
        handle.write(f"Sitemap: {SITE_URL}sitemap.xml\n")

    with open(os.path.join(DOCS, "sitemap.xml"), "w", encoding="utf-8") as handle:
        handle.write('<?xml version="1.0" encoding="UTF-8"?>')
        handle.write('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')
        handle.write(f"<url><loc>{SITE_URL}</loc><lastmod>{datetime.now().date().isoformat()}</lastmod></url>")
        handle.write("</urlset>")

    print(f"Built {len(photos)} photos into {DOCS}")


if __name__ == "__main__":
    build()
