"""Build the release and GitHub static resources from the previous tested build."""
from pathlib import Path
from hashlib import sha256
here=Path(__file__).resolve().parent
root=here.parent
dist=root/'form2-dist'
output=here/'dist';output.mkdir(exist_ok=True)
names=['form-2-intelligent-practice.html','learnova-maths2-app.js','learnova-maths2-engine.js']
prior={n:(dist/n).read_bytes() for n in names}
NEW=(here/'engine.js').read_bytes()
OLD_NOTES=b"travel:'distance-time'"
NEW_NOTES=OLD_NOTES+b",velocity:'velocity-time',algebra:'algebra',finance:'compound-interest'"
assert prior[names[1]].count(OLD_NOTES)==1
code={'BASELINES':{'/'+k:sha256(v).hexdigest() for k,v in prior.items()},'NEW':NEW,'OLD_NOTES':OLD_NOTES,'NEW_NOTES':NEW_NOTES}
(root/'ln-form2-expand.py').write_bytes(''.join(f'{k}={v!r}\n' for k,v in code.items()).encode()+(here/'deploy.py').read_bytes())
(output/names[0]).write_bytes(prior[names[0]].replace(b'learnova-maths2-engine.js?v=1',b'learnova-maths2-engine.js?v=2').replace(b'learnova-maths2-app.js?v=1',b'learnova-maths2-app.js?v=2'))
(output/names[1]).write_bytes(prior[names[1]].replace(OLD_NOTES,NEW_NOTES))
(output/names[2]).write_bytes(NEW)
