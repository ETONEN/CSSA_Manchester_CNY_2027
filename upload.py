"""Upload only the verified archives to the existing draft. Never replace assets."""
import json,os,urllib.request,hashlib
from pathlib import Path
repo='ETONEN/CSSA_Manchester_CNY_2027'
def call(url,blob=None):
 headers={'Authorization':'Bearer '+os.environ['GH_TOKEN'],'Accept':'application/vnd.github+json'}
 if blob is not None:headers['Content-Type']='application/zip'
 with urllib.request.urlopen(urllib.request.Request(url,data=blob,headers=headers),timeout=180) as r:return json.load(r)
releases=call('https://api.github.com/repos/'+repo+'/releases')
drafts=[d for d in releases if d['draft'] and d['name']=='2027 曼彻斯特春节元宵晚会 · 视觉设计图集 v1.32']
if len(drafts)!=1:raise RuntimeError('Expected exactly one atlas draft')
d=drafts[0]
for name in ['CSSA-Manchester-2027-Badge-V4.zip','CSSA-Manchester-2027-Atlas-v1.32.zip']:
 blob=Path(name).read_bytes()
 a=next((item for item in d['assets'] if item['name']==name),None)
 if not a:a=call('https://uploads.github.com/repos/'+repo+'/releases/'+str(d['id'])+'/assets?name='+name,blob)
 if a['size']!=len(blob) or a['state']!='uploaded' or a.get('digest')!='sha256:'+hashlib.sha256(blob).hexdigest():raise ValueError(name)
 print(name,a['size'],a['digest'])
