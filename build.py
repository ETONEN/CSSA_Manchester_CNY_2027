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
assert hashlib.sha256(page).hexdigest()=='2d319d3546f3ec2cb4645830d49264cd9d5ec98b35adc36efc7dde1cdad47283'
out=Path('CSSA-Manchester-2027-Atlas-v1.32.1.zip')
with zipfile.ZipFile(out,'w') as archive:
 info=zipfile.ZipInfo('2027曼城春晚_视觉设计图集.html',(2026, 12, 25, 10, 26, 18))
 info.external_attr=0o100600<<16
 archive.writestr(info,page,compress_type=zipfile.ZIP_DEFLATED,compresslevel=5)
print('Offline archive',zlib.ZLIB_RUNTIME_VERSION,out.stat().st_size,hashfile(out))
assert hashfile(out)=='047af9d7f8160abd713bd78b536cf46fa65bf169ffb79c28cb8ce5714dd1b7f2'
