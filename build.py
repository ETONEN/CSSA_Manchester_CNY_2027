"""Rebuild the offline atlas from the tagged website and verify all downloads."""
import hashlib,base64,re,json,zipfile,shutil
from pathlib import Path
def sha(data):return hashlib.sha256(data).hexdigest()
meta=json.loads(Path('release.json').read_text())
refs=json.loads(Path('resources.json').read_text())
downloads=meta['files']
packs=json.loads(Path('catalogue.json').read_text())['downloads']
for key in ('passAssets','passPrint','badgeAssets','badges'):
    pack=packs[key]
    with Path(pack['name']).open('wb') as dest:
        for part in (pack['parts'] if 'parts' in pack else [pack['local']]):
            with Path(part).open('rb') as f:shutil.copyfileobj(f,dest)
    assert sha(Path(pack['name']).read_bytes())==pack['sha256']
def replace(m):
    key=m[1].decode()
    path,offset,length=refs[key]
    with Path(path).open('rb') as f:
        f.seek(offset)
        data=f.read(length)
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
