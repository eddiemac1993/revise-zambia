"""Extend the existing Learnova practice UI without changing the Form 1 release."""
import argparse
from pathlib import Path
ROOT = Path(__file__).resolve().parent
GRADE = '/form-2-maths-practice.html'
PAGE = '/form-2-intelligent-practice.html'
ENGINE = '/learnova-maths2-engine.js'
APP = '/learnova-maths2-app.js'
ANCHOR = b' <a class="f2-btn" href="/form-2-maths-cartesian-plane-notes.html">Start first lesson'
# Match the stable lesson link; add the new link after the hero copy, before lessons.
LINK = b'<a class="f2-btn" href="/form-2-intelligent-practice.html" style="margin-right:.5rem;margin-bottom:.35rem">Intelligent Practice</a>'
GRADE_ANCHOR = b'<a class="f2-btn" href="/form-2-maths-cartesian-plane-notes.html">Start first lesson'
def replace_pairs(old,pairs):
    for old_s,new_s in pairs:
        assert old.count(old_s)==1, old_s
        old=old.replace(old_s,new_s,1)
    return old
HTML_PAIRS = [
    (b'<meta name="description" content="Form 1 Mathematics I practice',b'<meta name="description" content="Form 2 Mathematics I practice'),
    (b'Intelligent Practice \xc2\xb7 Form 1 Maths',b'Intelligent Practice \xc2\xb7 Form 2 Maths'),
    (b'href="form-1-maths-practice.html">\xe2\x86\x90 Form 1 Maths',b'href="form-2-maths-practice.html">\xe2\x86\x90 Form 2 Maths'),
    (b'FORM 1 \xc2\xb7 MATHEMATICS I',b'FORM 2 \xc2\xb7 MATHEMATICS I'),
    (b'Pick a topic, try a fresh set and see how to work out each answer.',b'Get instant marks and worked solutions for fresh Form 2 questions.'),
    (b'MATHEMATICS-O-LEVEL-FORMS-1-4.pdf#page=16',b'MATHEMATICS-O-LEVEL-FORMS-1-4.pdf#page=23'),
    (b'<script src="learnova-maths1-app.js?v=1" defer></script>',b'<script src="learnova-maths2-engine.js?v=1" defer></script><script src="learnova-maths2-app.js?v=1" defer></script>'),
]
APP_PAIRS = [
    (b'const E = globalThis.LNEngine,',b'const E = globalThis.LNForm2,'),
    (b'learnova.maths1.progress.v1',b'learnova.maths2.progress.v1'),
    (b'LN-F1-',b'LN-F2-'),
    (b'Form 1 Mathematics I | ',b'Form 2 Mathematics I | '),
    (b"const slug={fractions:'numbers',percentages:'numbers',approximation:'approximation'}[id]||id;",b"const slug={coordinate:'straight-lines',functions:'functions',polygons:'polygons',equations:'simultaneous-equations',travel:'distance-time'}[id];"),
    (b"'form-1-maths-'+slug",b"'form-2-maths-'+slug"),
]
def main():
    p=argparse.ArgumentParser();p.add_argument('--form1-dist',type=Path,required=True);p.add_argument('--form2-base',type=Path,required=True)
    p.add_argument('--dist',type=Path,required=True);p.add_argument('--release',type=Path,required=True);a=p.parse_args()
    import hashlib
    root=a.form1_dist
    form1=(root/'form-1-intelligent-practice.html').read_bytes()
    app1=(root/'learnova-maths1-app.js').read_bytes()
    grade=a.form2_base.read_bytes()
    data={
      'P2_FORM1_SHA':hashlib.sha256(form1).hexdigest(),'P2_APP1_SHA':hashlib.sha256(app1).hexdigest(),'P2_GRADE_SHA':hashlib.sha256(grade).hexdigest(),
      'HTML_PAIRS':HTML_PAIRS,'APP_PAIRS':APP_PAIRS,'P2_PACK':(ROOT/'engine.js').read_bytes(),
      'P2_PAGE':PAGE,'P2_ENGINE':ENGINE,'P2_APP':APP,'P2_GRADE':GRADE,'P2_LINK':LINK,'P2_GRADE_ANCHOR':GRADE_ANCHOR,
    }
    a.dist.mkdir(parents=True,exist_ok=True)
    expected={PAGE:replace_pairs(form1,HTML_PAIRS),ENGINE:data['P2_PACK'],APP:replace_pairs(app1,APP_PAIRS),GRADE:replace_pairs(grade,[(GRADE_ANCHOR,LINK+b' '+GRADE_ANCHOR)])}
    for k,v in expected.items():(a.dist/k[1:]).write_bytes(v)
    a.release.write_bytes(''.join(f'{k}={v!r}\n' for k,v in data.items()).encode()+(ROOT/'deploy.py').read_bytes())
if __name__=='__main__':main()
