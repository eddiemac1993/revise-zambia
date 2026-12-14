"""Create the self-contained PythonAnywhere release from built assets."""
import argparse
from pathlib import Path
import hashlib
from build import PAGE, ASSETS, LINK, add_link
def main():
    p=argparse.ArgumentParser();p.add_argument('--source',type=Path,required=True)
    p.add_argument('--dist',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
    old=a.source.read_bytes()
    new=add_link(old)
    at=new.index(LINK)
    anchor=old[at-8:at+90]
    assert old.count(anchor)==1 and at>8
    bound=anchor[:8]+LINK+anchor[8:]
    assert old.replace(anchor,bound,1)==new
    files={'/'+x:(a.dist/x).read_bytes() for x in (PAGE,*ASSETS.values())}
    data={'GRADE_SHA':hashlib.sha256(old).hexdigest(),'LINK':LINK,'LINK_ANCHOR':anchor,
      'LINKED_ANCHOR':bound,'FILES':files}
    a.out.write_bytes(''.join(f'{k}={v!r}\n' for k,v in data.items()).encode() + Path(__file__).with_name('deploy.py').read_bytes())
if __name__=='__main__':main()
