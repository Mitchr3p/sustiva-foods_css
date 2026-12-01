# Sustiva Foods: site prototype (HTML, CSS, JS)

Static prototype of the Sustiva Foods website, a Lagos food staples business.
It is the design and behaviour source for a WordPress theme built on the
Pencil by Rino plugin. Open any file in `pages/` in a browser; nothing needs
building or installing.

## View it

**https://mitchr3p.github.io/sustiva-foods_css/** opens the prototype. The site
shown there is `staging/`, a copy of the current pages with plain names
(`index.html`, `shop.html`, `checkout.html` and so on). It is rebuilt from the
working files by `python scripts/build-staging.py`; never edit `staging/` by hand.

## Pages (`pages/`)

| Page | What it is |
|---|---|
| `index-v3.html` | Home (current). `index-v1` and `index-v2` are earlier drafts kept for reference |
| `shop-v1.html` | All products, with filter tabs |
| `product-v1.html` | Product page template (raw beans) |
| `discover-v1.html` | About, process timeline, sourcing, articles, FAQ |
| `articles-v1.html` | Articles and recipes, with category filters (replaced the community hub) |
| `article-v1.html` | One article (the WordPress single post template) |
| `contact-v1.html` | Say hi |
| `order-v1.html` | Checkout: continue here (details, bank transfer, "I have paid" form) or continue on WhatsApp (QR code and the order to copy) |
| `pay-v1.html` | Pay page for orders confirmed on WhatsApp, opened from a link such as `pay-v1.html?ref=SUS-1042&amount=18500` |

## Code

- `css/site-v3.css`: styles for every current page. `site.css` and `site-v2.css` belong to the earlier home drafts.
- `js/site.js`: nav, sliders, offer pop-up, product gallery, pay page.
- `js/order.js`: add to order, the order drawer and checkout. The order is kept in the browser (localStorage); no server is involved.
- `js/motion.js`: animations with GSAP and ScrollTrigger (`js/vendor/`, GSAP 3.13, free for commercial use under GreenSock's standard licence). Off when the visitor prefers reduced motion.
- Every page works without JavaScript: order buttons fall back to WhatsApp links, and the CSS shows the content in full.

## Placeholders

Prices are samples; delivery is paid on dispatch. The WhatsApp number (`2340000000000`), the
QR code (`images/whatsapp-qr.svg`) and the bank details are placeholders. Forms
do not send anything in this prototype.

## Images and fonts

Photographs in `images/stock/` are temporary stand-ins from Unsplash and
Wikimedia Commons, each credited with its licence in `images/stock/SOURCES.md`.
Fonts in `fonts/` are Figtree and Nunito (SIL Open Font License).
