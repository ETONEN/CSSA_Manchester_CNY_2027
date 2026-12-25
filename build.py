"""Build the approved single-file edition and ZIPs from the published images."""
import hashlib,base64,re,subprocess,json,zipfile
from pathlib import Path
def sha(b):return hashlib.sha256(b).hexdigest()
meta=json.loads(Path('release.json').read_text())
refs=json.loads(Path('resources.json').read_text())
downloads=meta['files']
badge=Path('CSSA-Manchester-2027-Badge-V4.zip')
badge.write_bytes(subprocess.check_output(['git','show','9ab451311a55007dc0724ed4ee61eb62922c9dca:assets/badge-print-ee251f87d1c383ec.zip']))
def replace(m):
    key=m[1].decode()
    data=Path(refs[key]).read_bytes()
    assert sha(data)==key
    return base64.b64encode(data)
page=re.sub(rb'@@file-([0-9a-f]{64})@@',replace,Path('offline.html.in').read_bytes())
assert sha(page)==meta['sourceHash']
with zipfile.ZipFile(downloads['offline']['name'],'w') as z:
    entry=zipfile.ZipInfo('2027曼城春晚_视觉设计图集.html',(2026,12,25,12,26,0))
    entry.external_attr=0o100644<<16
    z.writestr(entry,page,compress_type=zipfile.ZIP_DEFLATED,compresslevel=5)
def between(a,b):
    start=page.index(a)+len(a)
    return page[start:page.index(b,start)]
spec=json.loads(between(b'const archive=',b';\nconst zipLink='))
overview=json.loads(Path('pages/ornaments/chapter.json').read_text())['section']['items'][0]
files={overview['id']:overview['uri']}
for series in overview['series']:
    for item in series['items']:
        files[item['id']]=item['uri']
        files[item['id']+'.png']=item['pngUri']
with Path(downloads['ornaments']['name']).open('wb') as out:
    for head,key in spec['parts']:
        out.write(base64.b64decode(head))
        out.write(Path(files[key]).read_bytes())
    out.write(base64.b64decode(spec['tail']))
for info in downloads.values():
    digest=sha(Path(info['name']).read_bytes())
    print(info['name'],digest,flush=True)
    assert digest==info['sha256']
assert sha(badge.read_bytes())=='ee251f87d1c383eca53a3562160d35c878c8ce62e2cf442af3b3146bbf5dbfba'
