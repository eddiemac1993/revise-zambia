"""Deploy only the new Form 2 profile to the running Learnova WSGI app."""
import argparse, gzip, hashlib, os, runpy, stat, tempfile
from pathlib import Path
from wsgiref.util import setup_testing_defaults
WSGI=Path('/var/www/revisezambia_pythonanywhere_com_wsgi.py')
MARK=b'# Learnova Form 2 Intelligent Practice v1'
def page_bytes(value):return value if isinstance(value,bytes) else value.read_bytes()
def patch(value,pairs):
    for a,b in pairs:
        assert value.count(a)==1,a
        value=value.replace(a,b,1)
    return value
def req(app,path,method='GET'):
    env={};setup_testing_defaults(env)
    env.update(PATH_INFO=path,HTTP_HOST='revisezambia.pythonanywhere.com',REQUEST_METHOD=method,**{'wsgi.url_scheme':'https'})
    buffer=[]
    result=app(env,lambda s,h,*_:buffer.append((s,dict(h))))
    try:body=b''.join(result)
    finally:
        if hasattr(result,'close'):result.close()
    return *buffer[0],body
def main():
    p=argparse.ArgumentParser();p.add_argument('--publish',action='store_true');a=p.parse_args()
    raw=WSGI.read_bytes();assert MARK not in raw,'Already present; do not deploy again'
    before=runpy.run_path(str(WSGI))
    base=before['_ln_p2_routes']; page=base['/form-1-intelligent-practice.html'];app=base['/learnova-maths1-app.js'];grade=page_bytes(before['_PAGES'][P2_GRADE])
    for tag,content,sha in [('Form 1 practice',page,P2_FORM1_SHA),('Shared controller',app,P2_APP1_SHA),('Form 2 Maths',grade,P2_GRADE_SHA)]:
        assert hashlib.sha256(content).hexdigest()==sha, (tag,'baseline changed')
    assert not any(key in base for key in (P2_PAGE,P2_APP,P2_ENGINE))
    lines=[MARK,
       f'_ln_p2_routes[{P2_ENGINE!r}]={P2_PACK!r}'.encode(),
       f'_ln_p2_routes[{P2_PAGE!r}]=_ln_p2_routes["/form-1-intelligent-practice.html"]'.encode(),
       f'_ln_p2_routes[{P2_APP!r}]=_ln_p2_routes["/learnova-maths1-app.js"]'.encode(),
       f'_PAGES[{P2_GRADE!r}]=_ln_read(_PAGES[{P2_GRADE!r}]).replace({P2_GRADE_ANCHOR!r},{(P2_LINK+b" "+P2_GRADE_ANCHOR)!r},1)'.encode(),
    ]
    for route,pairs in [(P2_PAGE,HTML_PAIRS),(P2_APP,APP_PAIRS)]:
        for x,y in pairs:lines.append(f'_ln_p2_routes[{route!r}]=_ln_p2_routes[{route!r}].replace({x!r},{y!r},1)'.encode())
    data=raw+b'\n\n'+b'\n'.join(lines)+b'\n'
    assert len(data)-len(raw)<18000
    fd,fname=tempfile.mkstemp(prefix='.lnform2-stage-',suffix='.py',dir=WSGI.parent);stage=Path(fname)
    try:
        with os.fdopen(fd,'wb') as f:f.write(data)
        aft=runpy.run_path(str(stage))
        expected={P2_PAGE:patch(page,HTML_PAIRS),P2_APP:patch(app,APP_PAIRS),P2_ENGINE:P2_PACK,
          P2_GRADE:patch(grade,[(P2_GRADE_ANCHOR,P2_LINK+b' '+P2_GRADE_ANCHOR)])}
        for path,value in expected.items():
            status,headers,out=req(aft['application'],path)
            assert status=='200 OK' and out==value,path
            if path.endswith('.js'):assert 'javascript' in headers['Content-Type'],path
        for path in ('/','/manifest.webmanifest','/form-1-maths-practice.html','/form-1-intelligent-practice.html','/learnova-maths1-engine.js','/learnova-maths1-pdf.js','/learnova-maths1-app.js','/form-2-maths-ii-practice.html','/form-2-maths-straight-lines-notes.html','/form-2-maths-functions-notes.html','/form-2-maths-polygons-notes.html','/form-2-maths-simultaneous-equations-notes.html','/form-2-maths-distance-time-notes.html'):
            old=req(before['application'],path);new=req(aft['application'],path)
            assert old[0]==new[0]=='200 OK' and old[2]==new[2],path
        backup_size=0
        if a.publish:
            folder=Path.home()/'.revise-tutor';folder.mkdir(mode=0o700,exist_ok=True)
            fd,name=tempfile.mkstemp(prefix='wsgi.before-learnova-form2-',suffix='.py.gz',dir=folder)
            with os.fdopen(fd,'wb') as f:f.write(gzip.compress(raw,compresslevel=3))
            backup=Path(name);assert gzip.decompress(backup.read_bytes())==raw
            assert WSGI.read_bytes()==raw, 'Running baseline changed; did not replace'
            backup_size=backup.stat().st_size
            stage.chmod(stat.S_IMODE(WSGI.stat().st_mode));os.replace(stage,WSGI)
        print(('PUBLISHED' if a.publish else 'STAGED')+f': Form 2 practice and five note links verified; Form 1 and Maths II unchanged; runtime +{len(data)-len(raw)} bytes; backup {backup_size} bytes.')
    finally:stage.unlink(missing_ok=True)
if __name__=='__main__':main()
