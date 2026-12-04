"""Rebuild the static collection index and pages after editing collection-data.json."""
import json
from html import escape
from pathlib import Path

root = Path(__file__).resolve().parent.parent
collections = json.loads((root / "src/collection-data.json").read_text())
links = []
for item in collections:
    slug, title = item["slug"], escape(item["title"])
    link = f'collections/{slug}/'
    links.append(f'<li data-category="{slug}" style="--tone:{item["tone"]}"><a href="{link}">{title}</a></li>')
    sculpture = '<span class="study-credit" hidden>Decorative fabric study</span><canvas class="collection-sculpture" aria-hidden="true"></canvas>' if slug == 'boutique-sarees' else ''
    page = f'''<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{title} · Shiwani Sadies</title>
  <meta name="description" content="Explore {title.lower()} at Shiwani Sadies and enquire with the boutique.">
  <meta property="og:image" content="../../assets/logo.png">
  <link rel="stylesheet" href="../../styles.css">
  <link rel="stylesheet" href="../../src/foundation.css">
  <link rel="stylesheet" href="../../src/collections.css">
  <script type="module" src="../../src/showroom.js"></script>
</head>
<body data-page-category="{slug}" style="--tone:{item["tone"]}">
  <main>
    <header class="collection-opening">
      <nav class="showroom-nav" aria-label="Main navigation">
        <a href="../../#collection">All collections</a>
        <a href="#contact">Contact</a>
      </nav>
{sculpture}
      <h1>{title}</h1>
    </header>
    <section class="archive" data-archive hidden aria-labelledby="archive-title">
      <h2 id="archive-title">From the collection</h2>
      <div class="archive-corridor"><div class="archive-images"></div></div>
    </section>
  </main>
  <footer id="contact" class="showroom-contact" tabindex="-1">
    <h2>Enquire about {title.lower()}</h2>
    <a href="https://www.tiktok.com/@shiwanisadies">Shiwani Sadies on TikTok</a>
  </footer>
</body>
</html>
'''
    directory = root / link
    directory.mkdir(parents=True, exist_ok=True)
    (directory / "index.html").write_text(page)

path = root / 'index.html'
text = path.read_text()
begin = '<!-- collection index -->'
end = '<!-- /collection index -->'
before, body = text.split(begin)
_, after = body.split(end)
path.write_text(before + begin + '\n' + '\n'.join(links) + '\n' + end + after)
