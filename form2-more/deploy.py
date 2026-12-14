"""Stage/publish the update and keep a verified reversible backup of affected bytes only."""
import argparse, base64, gzip, hashlib, json, os, runpy, stat, tempfile
from pathlib import Path
from wsgiref.util import setup_testing_defaults
WSGI=Path('/var/www/revisezambia_pythonanywhere_com_wsgi.py')
P='/form-2-intelligent-practice.html'; A='/learnova-maths2-app.js'; E='/learnova-maths2-engine.js'
CPU_NOTE='Application only serves static resources; marking is local.'
def digest(b):return hashlib.sha256(b).hexdigest()
def swap(data,pairs):
    for x,y in pairs:
        assert data.count(x)==1,(x[:130],data.count(x))
        data=data.replace(x,y,1)
    return data
def do_req(app,path):
    env={};setup_testing_defaults(env);env.update(PATH_INFO=path,HTTP_HOST='revisezambia.pythonanywhere.com',**{'wsgi.url_scheme':'https'})
    resp=[];r=app(env,lambda s,h,*_:resp.append(s))
    try:ret=b''.join(r)
    finally:
        if hasattr(r,'close'):r.close()
    assert resp[0]=='200 OK',(path,resp)
    return ret
def save_stage(raw):
    fd,fname=tempfile.mkstemp(prefix='.ln-form2-more-',suffix='.py',dir=WSGI.parent)
    with os.fdopen(fd,'wb') as f:f.write(raw)
    return Path(fname)
def decode_backup(data):
    b=json.loads(gzip.decompress(data))
    return b,[(base64.b64decode(a),base64.b64decode(z)) for a,z in b['patch']]
def main():
    p=argparse.ArgumentParser();m=p.add_mutually_exclusive_group();m.add_argument('--publish',action='store_true');m.add_argument('--rollback',type=Path);o=p.parse_args()
    raw=WSGI.read_bytes()
    if o.rollback:
        b,pairs=decode_backup(o.rollback.read_bytes())
        assert digest(raw)==b['after'],'Another change is present; not rolled back'
        restore=swap(raw,[(y,x) for x,y in pairs])
        assert digest(restore)==b['before']
        staged=save_stage(restore)
        try:
            assert WSGI.read_bytes()==raw
            staged.chmod(stat.S_IMODE(WSGI.stat().st_mode));os.replace(staged,WSGI)
        finally:staged.unlink(missing_ok=True)
        print('Restored previous version; reload the Learnova web app.')
        return
    before=runpy.run_path(str(WSGI));routes=before['_ln_p2_routes']
    assert all(digest(routes[k])==h for k,h in BASELINES.items()),'Published Form 2 resources differ from the release baseline'
    expected={P:swap(routes[P],[(b'learnova-maths2-engine.js?v=1',b'learnova-maths2-engine.js?v=2'),(b'learnova-maths2-app.js?v=1',b'learnova-maths2-app.js?v=2')]),A:swap(routes[A],[(OLD_NOTES,NEW_NOTES)]),E:NEW}
    pairs=[
      (f'_ln_p2_routes[{E!r}]={routes[E]!r}'.encode(),f'_ln_p2_routes[{E!r}]={NEW!r}'.encode()),
      (b'learnova-maths2-engine.js?v=1',b'learnova-maths2-engine.js?v=2'),
      (b'learnova-maths2-app.js?v=1',b'learnova-maths2-app.js?v=2'),
      (repr(OLD_NOTES)[2:-1].encode(),repr(NEW_NOTES)[2:-1].encode()),
    ]
    data=swap(raw,pairs)
    assert len(data)-len(raw)<10000
    staged=save_stage(data)
    try:
        after=runpy.run_path(str(staged))
        app=after['application']
        for k,v in expected.items():assert do_req(app,k)==v,k
        for route in ['/','/form-1-intelligent-practice.html','/form-2-maths-practice.html','/learnova-maths1-pdf.js','/form-2-maths-ii-practice.html']:
            assert do_req(app,route)==do_req(before['application'],route),route
        for route in ('algebra','compound-interest','velocity-time'):do_req(app,'/form-2-maths-'+route+'-notes.html')
        size=0
        if o.publish:
            folder=Path.home()/'.revise-tutor';folder.mkdir(mode=0o700,exist_ok=True)
            # Save the old bytes and baseline hash, not another copy of previously backed-up lessons.
            serial={'before':digest(raw),'after':digest(data),'patch':[[base64.b64encode(a).decode(),base64.b64encode(y).decode()] for a,y in pairs]}
            blob=gzip.compress(json.dumps(serial).encode(),compresslevel=6)
            m,back=decode_backup(blob)
            assert digest(swap(data,[(y,x) for x,y in back]))==m['before']
            fd,_=tempfile.mkstemp(prefix='learnova-form2-expansion-rollback-',suffix='.json.gz',dir=folder)
            with os.fdopen(fd,'wb') as file:file.write(blob)
            size=len(blob)
            assert WSGI.read_bytes()==raw
            staged.chmod(stat.S_IMODE(WSGI.stat().st_mode));os.replace(staged,WSGI)
        print(('PUBLISHED' if o.publish else 'STAGED')+f': eight Form 2 topics; +{len(data)-len(raw)} runtime bytes; {size} rollback bytes. Form 1 unchanged.')
    finally:staged.unlink(missing_ok=True)
if __name__=='__main__':main()
