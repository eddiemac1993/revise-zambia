"""Build the new page from the existing Form 1 shared header; no network required."""
import argparse, re
from pathlib import Path
ROOT = Path(__file__).resolve().parent
PAGE = 'form-1-intelligent-practice.html'
ASSETS = {key: 'learnova-maths1-'+key+'.js' for key in ('engine','pdf','app')}
LIVE_FORM = 'form-1-maths-practice.html'
LINK = b'<p class="rz-f1-intelligent"><a class="btn" href="/form-1-intelligent-practice.html">Intelligent Practice</a> <span>Fresh questions, hints and instant marking.</span></p>'
ANCHOR = b'<h1 id="library-title">Form 1 \xc2\xb7 Mathematics practice</h1>'
HOME_ANCHOR = b'href="/form-1-maths-practice.html"'
def add_link(html):
    if LINK in html:return html
    assert html.count(ANCHOR)==1, 'Form 1 page changed; check placement'
    # Keep the existing poster CTA intact; add the practice link below the poster.
    after=html.index(b'</div>',html.index(ANCHOR))
    match=re.search(rb'</svg>\s*</div>',html[after:])
    assert match and match.end()<30000, 'Form 1 hero has changed'
    i=after+match.end()
    return html[:i]+LINK+html[i:]
def build(source):
    def extract(pattern):
        m=re.search(pattern,source,re.S)
        if not m: raise ValueError('Shared Learnova markup changed: '+pattern)
        return m.group()
    nav_css=extract(r'<style id="rz-shared-nav-20261211">.*?</style>')
    icon_css=extract(r'<style id="rz-install-icon-style">.*?</style>')
    header=extract(r'<header class="top rz-site-header">.*?</header>')
    install=extract(r'<script>\s*\(\(\) => \{\s*const button=document\.getElementById\(\x27install-app\x27\).*?</script>')
    shell=(ROOT/'main.html').read_text()
    design=(ROOT/'style.css').read_text()
    scripts=''.join(f'<script src="{name}?v=1" defer></script>' for name in ASSETS.values())
    return ('<!doctype html><html lang="en"><head><meta charset="utf-8">'
      '<meta name="viewport" content="width=device-width, initial-scale=1">'
      '<meta name="theme-color" content="#173e34"><meta name="description" content="Form 1 Mathematics I practice with fresh questions, hints and instant feedback. No sign-up.">'
      '<title>Intelligent Practice · Form 1 Maths | Learnova Zambia</title>'
      '<link rel="icon" href="/revise-logo.svg" type="image/svg+xml"><link rel="manifest" href="/manifest.webmanifest">'
      '<style>'+design+'</style>'+nav_css+icon_css+'</head><body>'
      +header+shell+install+scripts+'<script src="/study-chat.js?v=rz-gce-nav-20261212d" defer></script></body></html>').encode()
def main():
    parser=argparse.ArgumentParser();parser.add_argument('--source',type=Path,required=True);parser.add_argument('--out',type=Path,required=True)
    a=parser.parse_args();a.out.mkdir(parents=True,exist_ok=True)
    source=a.source.read_bytes()
    (a.out/PAGE).write_bytes(build(source.decode()))
    (a.out/LIVE_FORM).write_bytes(add_link(source))
    for stem,name in ASSETS.items():
        (a.out/name).write_bytes((ROOT/(stem+'.js')).read_bytes())
if __name__=='__main__':main()
