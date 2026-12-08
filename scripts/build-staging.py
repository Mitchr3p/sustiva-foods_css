"""Build staging/: a browsable copy of the current pages for GitHub Pages.

Run from the repository root:   python scripts/build-staging.py
Then commit and push. The site shows at
https://mitchr3p.github.io/sustiva-foods_css/ (the root redirects to staging/).

The working files in pages/, css/, js/ and images/ stay the source. staging/
is rebuilt from them every time, so never edit staging/ by hand.
"""
import pathlib, re, shutil

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "staging"

# working file -> staging name. Older drafts (index-v1, index-v2) are left out.
PAGES = {
    "index-v3.html": "index.html",
    "shop-v1.html": "shop.html",
    "product-v1.html": "product.html",
    "discover-v1.html": "discover.html",
    "contact-v1.html": "contact.html",
    "order-v1.html": "checkout.html",
    "pay-v1.html": "pay.html",
    "articles-v1.html": "articles.html",
    "article-v1.html": "article.html",
    "privacy-v1.html": "privacy.html",
    "terms-v1.html": "terms.html",
}
ASSETS = ["css/site-v3.css", "js/site.js", "js/order.js", "js/motion.js", "js/vendor",
          "fonts", "images"]

if OUT.exists():
    shutil.rmtree(OUT)
OUT.mkdir()

for a in ASSETS:
    src = ROOT / a
    dst = OUT / a
    dst.parent.mkdir(parents=True, exist_ok=True)
    if src.is_dir():
        shutil.copytree(src, dst)
    else:
        shutil.copy2(src, dst)

# pages live one level up in staging, so ../css becomes css, and so on
order_js = OUT / "js/order.js"
order_js.write_text(order_js.read_text(encoding="utf-8").replace("'../images/stock/'", "'images/stock/'"),
                    encoding="utf-8")

link = re.compile(r'(href|src|srcset|content)="([^"]*)"')
def fix(m):
    attr, url = m.group(1), m.group(2)
    url = url.replace("../", "")
    for old, new in PAGES.items():
        url = re.sub(r'(^|/)' + re.escape(old) + r'(?=$|[#?])', r'\g<1>' + new, url)
    return f'{attr}="{url}"'

for old, new in PAGES.items():
    t = (ROOT / "pages" / old).read_text(encoding="utf-8")
    t = link.sub(fix, t)
    t = t.replace("url('../images/", "url('images/")
    if '<meta name="robots"' not in t:      # a prototype with placeholders: keep it out of search
        t = t.replace('<meta name="viewport"', '<meta name="robots" content="noindex">\n<meta name="viewport"', 1)
    (OUT / new).write_text(t, encoding="utf-8")

print("staging built:", len(PAGES), "pages")
