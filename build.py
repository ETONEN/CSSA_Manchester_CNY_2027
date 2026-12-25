"""Restore the approved offline HTML from the same files served by Pages."""
import hashlib,base64,re,subprocess,zlib,json,zipfile
from pathlib import Path
def hashfile(p):return hashlib.sha256(p.read_bytes()).hexdigest()
refs=json.loads(Path('resources.json').read_text())
badge=Path('CSSA-Manchester-2027-Badge-V4.zip')
badge.write_bytes(subprocess.check_output(['git','show','9ab451311a55007dc0724ed4ee61eb62922c9dca:assets/badge-print-ee251f87d1c383ec.zip']))
assert hashfile(badge)=='ee251f87d1c383eca53a3562160d35c878c8ce62e2cf442af3b3146bbf5dbfba'
def replace(m):
 key=m[1].decode()
 p=Path(refs[key])
 assert hashfile(p)==key
 return base64.b64encode(p.read_bytes())
page=re.sub(rb'@@file-([0-9a-f]{64})@@',replace,Path('offline.html.in').read_bytes())
assert hashlib.sha256(page).hexdigest()=='d72e5f61a05c2f586b19c60499b3d6b9c5230c355295646d77de5638ebe55025'
out=Path('CSSA-Manchester-2027-Atlas-v1.32.zip')
with zipfile.ZipFile(out,'w') as archive:
 info=zipfile.ZipInfo('2027曼城春晚_视觉设计图集.html',(2026,12,24,18,21,30))
 info.external_attr=0o100600<<16
 archive.writestr(info,page,compress_type=zipfile.ZIP_DEFLATED,compresslevel=5)
print('Offline archive',zlib.ZLIB_RUNTIME_VERSION,out.stat().st_size,hashfile(out))
assert hashfile(out)=='7ef871db77e58ee4cf5371d2934da26fe7cb53fe4201a6bf67e62bfae5c22de3'
