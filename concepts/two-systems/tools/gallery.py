"""Assemble the gallery folder: copy each concept page in with a prev/next bar, and copy the fonts.

usage: python3 concepts/two-systems/tools/gallery.py
The gallery index page itself is authored by hand at concepts/two-systems/gallery/index.html.
"""
import pathlib, re, shutil

H = pathlib.Path('/home/user/helioflux-website/concepts/two-systems')
G = H / 'gallery'

# ranked order; the gallery index lists them in the same order
ORDER = [
    ('the-handoff', 'The handoff'),
    ('fifteen-minutes', 'Fifteen minutes'),
    ('pattern-emerges', 'The pattern emerges'),
    ('the-count', 'The count'),
    ('two-lenses', 'Two lenses'),
    ('not-brightness', 'Not brightness'),
]

LINK = 'color:#8fd0e6;text-decoration:none;padding:8px 0;min-height:44px;display:inline-flex;align-items:center'


def nav(i, name, present):
    n = len(present)
    prev_slug = present[(i - 1) % n][0]
    next_slug = present[(i + 1) % n][0]
    return f'''
<div aria-hidden="true" style="height:calc(66px + env(safe-area-inset-bottom,0px))"></div>
<nav aria-label="Concept options" style="position:fixed;left:0;right:0;bottom:0;z-index:60;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px max(16px,env(safe-area-inset-right,0px)) calc(8px + env(safe-area-inset-bottom,0px)) max(16px,env(safe-area-inset-left,0px));background:rgba(8,36,50,.92);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border-top:1px solid rgba(255,255,255,.14);font:500 13px/1.2 'DM Sans',system-ui,sans-serif;color:rgba(255,255,255,.88)">
  <a href="index.html" style="{LINK}">All options</a>
  <span style="opacity:.72;letter-spacing:.02em;text-align:center;min-width:0">{i + 1} of {n} <span style="opacity:.5">/</span> {name}</span>
  <span style="display:inline-flex;gap:18px"><a href="{prev_slug}.html" style="{LINK}">Prev</a><a href="{next_slug}.html" style="{LINK}">Next</a></span>
</nav>
'''


def main():
    (G / 'fonts').mkdir(parents=True, exist_ok=True)
    for f in ('PlusJakartaSans-Variable.ttf', 'DMSans-Variable.ttf'):
        shutil.copyfile(H / 'fonts' / f, G / 'fonts' / f)
    present = [(s, n) for s, n in ORDER if (H / f'{s}.html').exists()]
    for i, (slug, name) in enumerate(present):
        html = (H / f'{slug}.html').read_text(encoding='utf-8')
        html = html.replace('href="science.html#our-approach"', 'href="https://helioflux.co/science.html#our-approach" target="_blank" rel="noopener"')
        assert html.count('</body>') == 1, slug
        html = html.replace('</body>', nav(i, name, present) + '</body>')
        (G / f'{slug}.html').write_text(html, encoding='utf-8')
        dashes = len(re.findall('[—–]', html))
        print(slug, 'ok', 'dashes:', dashes)
    missing = [s for s, _ in ORDER if (s, _) not in present]
    if missing:
        print('missing:', ', '.join(missing))


if __name__ == '__main__':
    main()
