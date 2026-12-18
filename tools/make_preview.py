#!/usr/bin/env python3
"""Build preview.html: one self-contained file (inlined CSS/JS/deals)
for sharing a quick look at SaleRadar. Uses an in-memory store instead
of localStorage so it also renders inside chat widgets."""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent

html = (ROOT / "index.html").read_text(encoding="utf-8")
css = (ROOT / "assets/style.css").read_text(encoding="utf-8")
js = (ROOT / "assets/app.js").read_text(encoding="utf-8")
data = (ROOT / "data/deals.json").read_text(encoding="utf-8")

html = html.replace('<link rel="stylesheet" href="assets/style.css">',
                    "<style>\n" + css + "\n</style>")
js = js.replace("localStorage.getItem", "(window.__memStore||{}).__get")
js = js.replace("localStorage.setItem", "(window.__memStore=window.__memStore||{}).__set")
shim = ("<script>window.__memStore={_d:{},"
        "__get:function(k){return k in this._d?this._d[k]:null},"
        "__set:function(k,v){this._d[k]=v}};"
        "window.__DEALS__=" + data.replace("</", "<\\/") + ";</script>\n")
html = html.replace('<script src="assets/app.js"></script>',
                    shim + "<script>\n" + js + "\n</script>")
# Sibling pages do not exist inside the single-file preview.
for page in ["about.html", "privacy.html", "terms.html", "disclosure.html",
             "contact.html", "admin.html"]:
    html = html.replace(f'href="{page}"', 'href="#" title="Available on the published site"')
banner = ('<div style="background:#FFF3CD;color:#664D03;padding:10px 16px;'
          'text-align:center;font-family:system-ui;font-size:.9rem">'
          'Preview of SaleRadar with real deals — the published site '
          'updates itself every hour.</div>')
html = html.replace("<body>", "<body>" + banner, 1)

out = ROOT / "preview.html"
out.write_text(html, encoding="utf-8")
deals = len(json.loads(data)["deals"])
print(f"Wrote {out} ({out.stat().st_size} bytes, {deals} deals embedded)")
