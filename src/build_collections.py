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
  <div class="chapter-caption"><img src="assets/logo.png" alt="Shiwani Sadies" width="32" height="32"></div>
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
  <link rel="stylesheet" href="../../src/chapters.css?v=contacts-2"><link rel="stylesheet" href="../../src/archive.css">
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
      <div class="room-foot"><a href="#collection-notes">Collection notes <span aria-hidden="true">↓</span></a><img class="room-credit-logo" src="../../assets/logo.png" alt="Shiwani Sadies" width="32" height="32"></div>
    </header>
    <section class="room-notes" id="collection-notes" aria-labelledby="notes-heading">
      <div><p class="room-label">Collection notes</p><h2 id="notes-heading">{escape(item["motif"])}</h2><p class="room-note">{escape(item["note"])}</p></div>
      <figure class="room-plate">
        <img src="{art}" alt="" loading="lazy" decoding="async">
        <figcaption data-credit>Illustrative textile study</figcaption>
      </figure>
    </section>
    <section class="archive" id="gallery" data-archive hidden aria-labelledby="archive-title">
      <h2 id="archive-title">From the collection</h2>
      <div class="archive-corridor"><div class="archive-images"></div></div>
    </section>
  </main>
  <footer class="room-contact" id="contact">
    <div><p class="room-label">Contact</p>
      <p class="contact-message">For weddings, festivals and special occasions, choose Shiwani Sadies.</p>
      <div class="contact-links">
        <a href="tel:+9779857070144"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.6 3.5 9 7.8 7.3 9.5c1.3 2.7 3.4 4.8 6.2 6.2l1.7-1.7 4.3 2.4-.7 3c-.2.8-.9 1.3-1.7 1.2C10.1 19.5 4.5 13.9 3.4 6.9c-.1-.8.4-1.5 1.2-1.7z"/></svg>Call +977 9857070144</a>
        <a href="https://wa.me/9779857070144"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11.5a8 8 0 0 1-11.8 7L4 20l1.5-4.2A8 8 0 1 1 20 11.5Z"/><path d="M9 8c.4 2.8 2.2 4.6 5 5.8l1.3-1.2 1.7.9c-.5 2.3-2.4 2.6-4.7 1.3-2.7-1.5-4.4-3.4-4.8-5.6C7.3 8.4 8 8 9 8Z"/></svg>WhatsApp +977 9857070144</a>
        <a href="https://www.tiktok.com/@shiwanisadies"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3v10.3a3.8 3.8 0 1 1-3.2-3.8v3a1 1 0 1 0 .4.8V3z"/><path d="M14 3c.4 2.7 2 4.3 5 4.5v3c-2-.1-3.7-.8-5-2"/></svg>TikTok @shiwanisadies</a>
        <a href="https://www.facebook.com/sitakarkithapa.shiwani"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 21v-8h3l.5-3H14V8c0-1.1.5-1.8 2-1.8h1.7V3.3c-.5-.1-1.3-.3-2.4-.3-2.8 0-4.6 1.7-4.6 4.8V10H8v3h2.7v8Z"/></svg>Facebook</a>
        <a href="https://maps.app.goo.gl/2LLpAvEHcgU4pxyC6"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 10c0 5-7 11-7 11s-7-6-7-11a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>Amarpath, Butwal-04, Nepal</a>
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
