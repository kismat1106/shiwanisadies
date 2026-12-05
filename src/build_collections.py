"""Generate direct static collection routes and the homepage's scroll sequence."""
import argparse
from html import escape
import json
from pathlib import Path

root = Path(__file__).resolve().parent.parent
collections = json.loads((root / "src/collection-data.json").read_text())
total = len(collections)


def title_lines(item):
    return " ".join(f'<span>{escape(line)}</span>' for line in item["lines"])


def style(item):
    return f'--chapter-tone:{item["tone"]};--chapter-paper:{item["paper"]};--chapter-ink:{item["ink"]};--image-focus:{item["focus"]}'


def chapter(item, index):
    slug = item["slug"]
    href = f'collections/{slug}/'
    title = escape(item["title"])
    return f'''<article class="chapter" id="chapter-{slug}" data-category="{slug}" data-movement="{item["movement"]}" style="{style(item)}" aria-label="{title}">
  <div class="chapter-art"><img src="assets/artwork/{slug}.webp" alt="{escape(item["artDescription"])}" loading="lazy" decoding="async"></div>
  <div class="chapter-info">
    <p class="chapter-kicker">Collection {index+1:02d} <span>/ {total:02d}</span></p>
    <h3 class="chapter-title"><a href="{href}" aria-label="{title}">{title_lines(item)}</a></h3>
    <a class="chapter-enter" href="{href}" aria-label="Explore {title}">Explore collection <span aria-hidden="true" class="diagonal"></span></a>
  </div>
  <p class="chapter-caption" data-credit>Exhibition artwork</p>
</article>'''


def write_homepage():
    content = "\n".join(chapter(item, i) for i, item in enumerate(collections))
    new = f'''<div class="chapter-sequence" data-chapters style="--chapter-count:{total}">
  <h2 class="chapter-sr" id="collection-title">The collections</h2>
  <div class="chapter-stage">
{content}
    <nav class="chapter-navigation" aria-label="Move between collections" hidden>
      <button type="button" data-back aria-label="Previous collection">←</button>
      <button type="button" data-forward aria-label="Next collection">→</button>
    </nav>
  </div>
</div>'''
    path = root / "index.html"
    begin, end = "<!-- collection index -->", "<!-- /collection index -->"
    before, content = path.read_text().split(begin)
    _, after = content.split(end)
    path.write_text(before + begin + "\n" + new + "\n" + end + after)


def detail_page(item, index):
    slug, title = item["slug"], escape(item["title"])
    following = collections[(index+1) % total]
    href = f'../../#chapter-{slug}'
    art = f'../../assets/artwork/{slug}.webp'
    sculpture = ''
    return f'''<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="{item["tone"]}">
  <link rel="icon" href="../../assets/logo.png"><title>{title} · Shiwani Sadies</title>
  <meta name="description" content="Explore the {title.lower()} collection at Shiwani Sadies and contact the boutique.">
  <meta property="og:image" content="https://kismat1106.github.io/shiwanisadies/assets/logo.png">
  <link rel="stylesheet" href="../../src/chapters.css"><link rel="stylesheet" href="../../src/archive.css">
  <script type="module" src="../../src/showroom.js"></script>
</head>
<body class="collection-page" data-page-category="{slug}" data-movement="{item["movement"]}" style="{style(item)}">
  <a class="room-skip" href="#collection-notes">Skip to collection notes</a>
  <main>
    <header class="room-opening" data-detail>
      <div class="room-visual"><img class="room-image" src="{art}" fetchpriority="high" alt="{escape(item["artDescription"])}">{sculpture}</div>
      <nav class="room-nav" aria-label="Exhibition navigation">
        <a class="room-brand" href="../../">Shiwani Sadies</a>
        <a href="{href}">Collections</a>
        <a href="#contact">Contact</a>
      </nav>
      <div class="room-heading">
        <p class="room-index">Collection {index+1:02d} <span>/ {total:02d}</span></p>
        <h1 class="chapter-title" aria-label="{title}">{title_lines(item)}</h1>
      </div>
      <div class="room-foot"><a href="#collection-notes">Collection notes <span aria-hidden="true">↓</span></a><span data-credit>Exhibition artwork</span></div>
    </header>
    <section class="room-notes" id="collection-notes" aria-labelledby="notes-heading">
      <div><p class="room-label">Collection notes</p><h2 id="notes-heading">{escape(item["motif"])}</h2><p class="room-note">{escape(item["note"])}</p></div>
      <figure class="room-plate">
        <img src="{art}" alt="" loading="lazy" decoding="async">
        <figcaption data-credit>Exhibition artwork · detail</figcaption>
      </figure>
    </section>
    <section class="archive" id="gallery" data-archive hidden aria-labelledby="archive-title">
      <h2 id="archive-title">From the collection</h2>
      <div class="archive-corridor"><div class="archive-images"></div></div>
    </section>
  </main>
  <footer class="room-contact" id="contact">
    <div><p class="room-label">Contact</p>
      <p>For weddings, festivals and special occasions.</p>
      <div class="contact-links">
        <a href="tel:+9779857070144">Call +977 9857070144</a>
        <a href="https://wa.me/9779857070144">WhatsApp +977 9857070144</a>
        <a href="https://www.tiktok.com/@shiwanisadies">TikTok @shiwanisadies</a>
        <a href="https://www.facebook.com/sitakarkithapa.shiwani">Facebook</a>
        <a href="https://maps.app.goo.gl/2LLpAvEHcgU4pxyC6">Amarpath, Butwal-04, Nepal</a>
      </div>
    </div>
    <div><p class="room-label">Next collection</p><a href="../{following["slug"]}/">{escape(following["title"])} <span aria-hidden="true">→</span></a></div>
  </footer>
</body>
</html>
'''


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--pages-only", action="store_true")
    mode.add_argument("--homepage-only", action="store_true")
    args = parser.parse_args()
    if not args.homepage_only:
        for i, item in enumerate(collections):
            directory = root / "collections" / item["slug"]
            directory.mkdir(parents=True, exist_ok=True)
            (directory / "index.html").write_text(detail_page(item, i))
    if not args.pages_only:
        write_homepage()
    urls = [""] + ["collections/" + item["slug"] + "/" for item in collections]
    entries = "\n".join(f'  <url><loc>https://kismat1106.github.io/shiwanisadies/{path}</loc></url>' for path in urls)
    (root / "sitemap.xml").write_text(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{entries}\n</urlset>\n')
