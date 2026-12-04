# Shiwani Sadies

A static boutique showroom. Run `python3 -m http.server 3000 --bind 127.0.0.1` from the checkout and visit port 3000. The committed HTML runs directly on a static host. Deploy the HTML, CSS, JS, collections/, src/ and display assets with their relative paths intact. The collection routes resolve through directory index files.

## Collections and photographs

Edit src/collection-data.json and run `python3 src/build_collections.py` to regenerate the homepage collection list and standalone pages. Review the resulting diff. Collection slugs are public URLs.

Select authorized photographs or stills from original video. Keep a master outside the public site. Export a proportion-preserving WebP (for example, 1600px long edge) and thumbnail (for example, 640px). Check colour and embroidery against the source. Store the two exports under assets/catalogue/. Add a record to its manifest.json with the following structure, using the owner's approved title, accurate alternative text and actual pixel dimensions.

```json
{
  "originalFilename": "<original filename>",
  "sourcePostUrl": null,
  "category": "boutique-sarees",
  "title": "<approved title>",
  "width": 1200,
  "height": 1600,
  "thumbnailPath": "<thumbnail filename>",
  "optimizedPath": "<full image filename>",
  "alt": "<description of the visible garment>",
  "approvalStatus": "pending"
}
```

Use a slug from src/collection-data.json. Use the original post URL when available. Set approvalStatus to approved once the owner approves display of the image, including identifiable people. The first approved image for a category illustrates its service entry. All approved images appear in the archive and their collection gallery. The archive link appears when the manifest has approved work. Keyboard, touch and reduced-motion visitors can use the conventional gallery.

The cursor and boutique sculpture use an original decorative texture in assets/artwork/. The reference boards guide these interactions. The project brief, reference observations and phase checklist live in DESIGN_BRIEF.md, REFERENCES.md and PLANS.md.
