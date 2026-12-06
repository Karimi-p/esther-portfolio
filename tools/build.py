"""Builds index.html from tools/page.html, filling in the responsive photo markup.

Run: python3 tools/build.py
Photo sizes come from tools/media.json (written when the photos are processed).
"""
import json, html, re, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
meta = json.loads((ROOT / 'tools/media.json').read_text())


def img(slug, alt, sizes, eager=False, cls=''):
    m = meta[slug]
    widths = m['sizes']
    srcset = ', '.join(f'/assets/img/{slug}-{w}.webp {w}w' for w in widths)
    mid = 1080 if 1080 in widths else widths[-1]
    w = 1600 if 1600 in widths else widths[-1]
    h = round(w * m['h'] / m['w'])
    load = 'fetchpriority="high"' if eager else 'loading="lazy"'
    c = f' class="{cls}"' if cls else ''
    return (f'<img{c} src="/assets/img/{slug}-{mid}.webp" srcset="{srcset}" sizes="{sizes}" '
            f'width="{w}" height="{h}" alt="{html.escape(alt, quote=True)}" {load} decoding="async">')


src = (ROOT / 'tools/page.html').read_text()
out = re.sub(r'\{\{img (\S+) "([^"]*)" "([^"]*)"( eager)?\}\}',
             lambda m: img(m.group(1), m.group(2), m.group(3), bool(m.group(4))), src)
(ROOT / 'index.html').write_text(out)
print('index.html written,', len(out), 'bytes')
