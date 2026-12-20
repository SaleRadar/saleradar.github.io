#!/usr/bin/env python3
"""Generate static brand landing pages for Google SEO from data/deals.json.

Run after a deals import:  python3 tools/make_brand_pages.py
Writes brands/<slug>.html for top brands (>=3 current deals, max 12,
generic marketplaces excluded), brands/index.html, and refreshes the
brand entries in sitemap.xml. Pages list only deals present in the
data file at generation time — no invented prices or discounts.
"""
import collections
import html
import json
import pathlib
import re
import unicodedata

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://saleradar.github.io"
GENERIC = {"Amazon", "eBay", "MediaMarkt", "Saturn", "Currys", "Argos",
           "Fnac", "Darty", "Bol.com", "Coolblue", "IKEA", "Lidl", "Aldi"}
MIN_DEALS, MAX_BRANDS = 3, 12


def slugify(name):
    s = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def esc(s):
    return html.escape(str(s if s is not None else ""), quote=True)


def price(d):
    if d.get("price") is None:
        return ""
    sym = {"EUR": "€", "GBP": "£", "USD": "$", "PLN": "zł", "SEK": "kr"}
    cur = d.get("currency", "EUR")
    return f'{d["price"]:g} {sym.get(cur, cur)}'


def page(brand, deals, generated):
    slug = slugify(brand)
    title = f"{brand} deals & discounts in Europe — SaleRadar"
    desc = (f"Current {brand} offers found by SaleRadar across Europe: "
            f"{len(deals)} deals with real prices, updated hourly. "
            f"عروض {brand} في أوروبا · {brand}-erbjudanden i Europa.")
    items = []
    for d in deals:
        off = f' <strong>-{d["discount_pct"]}%</strong>' if d.get("discount_pct") else ""
        img = (f'<img src="{esc(d["image"])}" alt="" loading="lazy" width="120">'
               if d.get("image") else "")
        items.append(
            f'<li>{img}<div><a href="{esc(d["url"])}" rel="nofollow noopener" '
            f'target="_blank">{esc(d.get("title_en") or d["title"])}</a>'
            f'<br><span lang="ar" dir="rtl">{esc(d.get("title_ar") or "")}</span>'
            f'<br>{esc(price(d))}{off}</div></li>')
    ld = {"@context": "https://schema.org", "@type": "ItemList",
          "name": title, "numberOfItems": len(deals)}
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{SITE}/brands/{slug}.html">
<meta name="robots" content="index,follow">
<meta property="og:type" content="website">
<meta property="og:site_name" content="SaleRadar">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{SITE}/brands/{slug}.html">
<link rel="stylesheet" href="../assets/style.css">
<script type="application/ld+json">{json.dumps(ld)}</script>
<script data-goatcounter="https://saleradar.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>
</head>
<body>
<main class="page" style="max-width:760px;margin:0 auto;padding:24px 16px">
<p><a href="../">Sale<span style="color:#b8860b">Radar</span></a></p>
<h1>{esc(brand)} deals in Europe</h1>
<p lang="ar" dir="rtl">عروض وتخفيضات {esc(brand)} في أوروبا — أسعار حقيقية محدثة كل ساعة.</p>
<p lang="sv">{esc(brand)}-erbjudanden och rabatter i Europa — riktiga priser, uppdateras varje timme.</p>
<p>{len(deals)} current deals · updated {esc((generated or "")[:16].replace("T", " "))} UTC.
Prices may change at the store; buying happens at the original store.</p>
<p><a href="../?brand={esc(brand)}#/browse">See all {esc(brand)} deals on SaleRadar →</a></p>
<ul style="list-style:none;padding:0;display:grid;gap:14px">
{''.join(items)}
</ul>
<p><a href="./">All brands</a> · <a href="../">SaleRadar home</a> ·
<a href="https://t.me/SaleRadar_eu">Telegram</a></p>
</main>
</body>
</html>
"""


def index_page(brands):
    links = "".join(
        f'<li><a href="{slugify(b)}.html">{esc(b)} deals</a> ({n})</li>'
        for b, n in brands)
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Brand deals in Europe — SaleRadar</title>
<meta name="description" content="SaleRadar brand pages: current fashion, beauty and sports deals by brand across Europe. عروض الماركات في أوروبا.">
<link rel="canonical" href="{SITE}/brands/">
<meta name="robots" content="index,follow">
<link rel="stylesheet" href="../assets/style.css">
<script data-goatcounter="https://saleradar.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>
</head>
<body>
<main class="page" style="max-width:760px;margin:0 auto;padding:24px 16px">
<p><a href="../">SaleRadar</a></p>
<h1>Brand deals in Europe</h1>
<p lang="ar" dir="rtl">عروض الماركات في أوروبا</p>
<ul>{links}</ul>
</main>
</body>
</html>
"""


def main():
    data = json.loads((ROOT / "data/deals.json").read_text())
    deals = data["deals"]
    counts = collections.Counter(
        d["brand"] for d in deals
        if d.get("brand") and d["brand"] not in GENERIC)
    brands = [(b, n) for b, n in counts.most_common(MAX_BRANDS)
              if n >= MIN_DEALS]
    out = ROOT / "brands"
    out.mkdir(exist_ok=True)
    for old in out.glob("*.html"):
        old.unlink()
    for brand, _ in brands:
        own = sorted((d for d in deals if d.get("brand") == brand),
                     key=lambda d: -(d.get("discount_pct") or 0))
        (out / f"{slugify(brand)}.html").write_text(
            page(brand, own, data.get("generated_at")))
    (out / "index.html").write_text(index_page(brands))

    # Refresh sitemap: keep non-brand entries, rewrite brand entries.
    sm = ROOT / "sitemap.xml"
    text = sm.read_text()
    text = re.sub(r"\s*<url><loc>[^<]*/brands/[^<]*</loc>.*?</url>", "", text)
    entries = [f'  <url><loc>{SITE}/brands/</loc><changefreq>daily</changefreq>'
               f'<priority>0.7</priority></url>']
    entries += [f'  <url><loc>{SITE}/brands/{slugify(b)}.html</loc>'
                f'<changefreq>daily</changefreq><priority>0.7</priority></url>'
                for b, _ in brands]
    text = text.replace("</urlset>", "\n".join(entries) + "\n</urlset>")
    sm.write_text(text)
    print("brands:", brands)


if __name__ == "__main__":
    main()
