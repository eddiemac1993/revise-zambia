"""Stage or publish only the Learnova Form 1 Intelligent Practice addition."""
import argparse, gzip, hashlib, os, re, runpy, stat, tempfile
from pathlib import Path
from wsgiref.util import setup_testing_defaults
HOST = Path('/var/www/revisezambia_pythonanywhere_com_wsgi.py')
GRADE = '/form-1-maths-practice.html'
MARKER = b'# Learnova Phase 2 Form 1 Intelligent Practice v1'
HTML = '/form-1-intelligent-practice.html'
def read(app,path,method='GET'):
    environ={};setup_testing_defaults(environ)
    environ.update(PATH_INFO=path, REQUEST_METHOD=method, HTTP_HOST='revisezambia.pythonanywhere.com', **{'wsgi.url_scheme':'https'})
    meta=[]
    def send(status,headers,*args):meta.append((status,{k.lower():v for k,v in headers}))
    res=app(environ,send)
    try:body=b''.join(res)
    finally:
        if hasattr(res,'close'):res.close()
    return *meta[0],body
def main():
    arg=argparse.ArgumentParser();arg.add_argument('--publish',action='store_true');args=arg.parse_args()
    raw=HOST.read_bytes()
    assert MARKER not in raw, 'Already applied; do not redeploy'
    before=runpy.run_path(str(HOST))
    old=before['_PAGES'][GRADE]
    if not isinstance(old,bytes):old=old.read_bytes()
    assert hashlib.sha256(old).hexdigest()==GRADE_SHA, 'Live Form 1 page changed; rebuild the small link patch'
    assert all(k not in before['_PAGES'] for k in FILES), 'New route already in use'
    route_code=[
       MARKER,
       b'# These static documents are served directly; generation and marking run only in the browser.',
       (f'_ln_p2_routes={FILES!r}').encode(),
       (f'_PAGES[{GRADE!r}]=_ln_read(_PAGES[{GRADE!r}]).replace({LINK_ANCHOR!r},{LINKED_ANCHOR!r},1)').encode(),
       b'''
_ln_p2_previous=application
def application(environ,start_response):
    raw=_ln_p2_routes.get(environ.get('PATH_INFO',''))
    method=environ.get('REQUEST_METHOD','GET')
    if raw is None or method not in ('GET','HEAD'):
        return _ln_p2_previous(environ,start_response)
    content_type='text/html; charset=utf-8' if environ['PATH_INFO'].endswith('.html') else 'text/javascript; charset=utf-8'
    cache='no-cache' if environ['PATH_INFO'].endswith('.html') else 'public, max-age=86400'
    start_response('200 OK', [('Content-Type',content_type),('Content-Length',str(len(raw))),('X-Content-Type-Options','nosniff'),('Cache-Control',cache)])
    return [raw] if method=='GET' else []
''',
    ]
    new=raw+b'\n\n'+b'\n'.join(route_code)
    assert len(new)-len(raw)<100000, 'Phase 2 over storage target'
    fd,name=tempfile.mkstemp(prefix='.ln-phase2-',suffix='.py',dir=HOST.parent); candidate=Path(name)
    try:
        with os.fdopen(fd,'wb') as f:f.write(new)
        after=runpy.run_path(str(candidate))
        prev,aft=before['application'],after['application']
        for route,file in FILES.items():
            s,h,b=read(aft,route)
            assert s=='200 OK' and b==file and int(h['content-length'])==len(file),(route,s)
            assert (s,h,b'')==read(aft,route,'HEAD'),route
            expected='text/html' if route.endswith('.html') else 'text/javascript'
            assert h['content-type'].startswith(expected),route
        old_grade=read(prev,GRADE)[2]
        changed=read(aft,GRADE)[2]
        assert changed.replace(LINK,b'',1)==old_grade and changed.count(LINK)==1
        for route in ('/','/manifest.webmanifest','/study-chat.js','/paper-builder.html','/form-4-maths-mock-paper.pdf','/grade-6-mock.html','/retake.html'):
            first,second=read(prev,route),read(aft,route)
            assert first[0]==second[0]=='200 OK' and first[2]==second[2], route
        for route in ('/form-1-maths-numbers-notes.html','/form-1-maths-statistics-notes.html','/form-1-maths-pythagoras-notes.html'):
            assert read(aft, route)[0]=='200 OK', route
        if args.publish:
            folder=Path.home()/'.revise-tutor';folder.mkdir(mode=0o700,exist_ok=True)
            fd,nm=tempfile.mkstemp(prefix='wsgi.before-learnova-phase2-',suffix='.py.gz',dir=folder)
            with os.fdopen(fd,'wb') as f:f.write(gzip.compress(raw,compresslevel=3))
            assert gzip.decompress(Path(nm).read_bytes())==raw
            assert HOST.read_bytes()==raw, 'Site changed while staging; not replaced'
            candidate.chmod(stat.S_IMODE(HOST.stat().st_mode));os.replace(candidate,HOST)
        print(('PUBLISHED' if args.publish else 'STAGED')+': four live assets and Form 1 link verified, unrelated pages unchanged; '+str(len(new)-len(raw))+' additional runtime bytes.')
    finally:candidate.unlink(missing_ok=True)
if __name__=='__main__':main()
