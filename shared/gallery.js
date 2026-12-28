'use strict';
async function readJSON(url){
 const response=await fetch(url);
 if(!response.ok)throw Error(url+' '+response.status);
 return response.json();
}
async function openAtlas(url){
 const data=await readJSON(url);
 const pages=await Promise.all(data.pages.map(page=>readJSON(page.src)));
 data.sections=pages.flatMap(p=>p.section?[p.section]:[]);
 data.poster=pages.find(p=>p.poster).poster;
 data.cover=pages.find(p=>p.cover).cover;
 render(data);
}
openAtlas(document.currentScript.dataset.catalogue).catch(e=>{
 console.error(e);
 document.getElementById('gallery').innerHTML='<div id="loading">'+(location.protocol==='file:'?'请通过本地服务器访问，或打开单文件离线图集。':'图集暂时无法加载。<a href="">重新载入</a>')+'</div>';
});

function render(data){

'use strict';
const $=selector=>document.querySelector(selector);

data.poster.number='';
const patterns=data.sections.find(s=>s.id==='patterns');
const lightLayer=patterns.items.find(item=>item.id==='lights');
patterns.items=patterns.items.filter(item=>item!==lightLayer);
const ground=data.sections.find(s=>s.id==='ground').items.find(a=>a.id==='backdrop');
ground.sectionTitle='海报背景';
const entries=[data.poster,data.cover,...data.sections.flatMap(s=>s.items)];
const all=entries.flatMap(a=>[a,...(a.series||[]).flatMap(set=>set.items)]);
const assets=[lightLayer,...all].flatMap(a=>[a,...(a.variants||[])]),byId=new Map(assets.map(a=>[a.id,a]));
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={edit:'M4 20l4.5-1 11-11a2.5 2.5 0 0 0-3.5-3.5l-11 11L4 20zm10-13 3.5 3.5M13 20h7',down:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',expand:'M14 4h6v6M4 14v6h6M20 4l-7 7M4 20l7-7',list:'M8 5h13M8 12h13M8 19h13M3 5h.4M3 12h.4M3 19h.4',right:'m9 5 7 7-7 7',left:'m15 5-7 7 7 7',close:'m5 5 14 14M19 5 5 19',up:'M12 21V3m-7 7 7-7 7 7'};
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';
const img=a=>'<img data-art="'+a.id+'" alt="'+esc(a.alt)+'">';
const links=a=>'<a class="download" data-save="'+a.id+'">'+icon('down')+'下载 '+a.format+'</a>'+(a.format==='SVG'?(a.pngUri?'<a class="download" data-save="'+a.id+'" data-format="PNG">'+icon('down')+'下载 PNG</a>':'<button class="download" data-png="'+a.id+'">'+icon('down')+'下载 PNG'+(a.pngScale?' · '+a.pngScale+'×':'')+'</button>'):'');
const dims=a=>a.width+' × '+a.height+' px';
const tones=[['red','朱红'],['ink','墨黑'],['ivory','纸白'],['grid','透明格']];
const palette=(p='red',name='')=>'<div class="tones" role="group" aria-label="'+esc(name)+'预览底色"><span>预览底色</span>'+tones.map(([k,t])=>'<button class="swatch" aria-label="'+t+'" title="'+t+'" data-paper="'+k+'" aria-pressed="'+(k===p)+'"></button>').join('')+'</div>';
const urls=new Map(),details=new Map();
for(const a of assets){
 urls.set(a.id,a.uri);
 if(a.pngUri)urls.set(a.id+'.png',a.pngUri);
 if(a.detailUri)details.set(a.id,a.detailUri);
}
const pinMotion=matchMedia('(any-hover:hover) and (prefers-reduced-motion:no-preference)');
function interactivePin(mount){
 const face=mount.querySelector('.pin');
 let x=0,y=0,lift=0,tx=0,ty=0,target=0,frame=0,last=0;
 function animate(now){
  frame=0;
  if(!mount.isConnected)return;
  if(!pinMotion.matches || mount.closest('.actual,dialog:not([open])')){
   x=y=lift=tx=ty=target=0;
   face.removeAttribute('style');
   return;
  }
  const dt=last?Math.min(50,now-last):16;
  const ease=1-Math.exp(-dt/(target?66:90));
  x+=(tx-x)*ease;y+=(ty-y)*ease;lift+=(target-lift)*ease;
  if(Math.max(Math.abs(x-tx),Math.abs(y-ty),Math.abs(lift-target))<.002){
   x=tx;y=ty;lift=target;last=0;
  }else{last=now;frame=requestAnimationFrame(animate)}
  face.style.setProperty('--x',x.toFixed(4));
  face.style.setProperty('--y',y.toFixed(4));
  face.style.setProperty('--lift',lift.toFixed(4));
 }
 function move(e){
  if(!pinMotion.matches||e.pointerType==='touch'||mount.closest('.actual'))return;
  // Measure the stationary mount so that tilting never shifts the hit target.
  const box=mount.getBoundingClientRect();
  const u=2*(e.clientX-box.left)/box.width-1,v=2*(e.clientY-box.top)/box.height-1;
  const length=Math.max(1,Math.hypot(u,v));
  tx=u/length;ty=v/length;target=1;
  if(!frame)frame=requestAnimationFrame(animate);
 }
 function reset(){
  tx=ty=target=0;
  if(!frame)frame=requestAnimationFrame(animate);
 }
 mount.onpointerenter=mount.onpointermove=move;
 mount.onpointerleave=mount.onpointercancel=mount.onpointerdown=reset;
}
function wire(el){
 el.querySelectorAll('.pinMount').forEach(interactivePin);
 el.querySelectorAll('[data-art]').forEach(im=>{
  const id=im.dataset.art,detail=details.has(id)&&im.closest('.detail,.entries');
  im.classList.toggle('texture',details.has(id));
  const renderPng=(id==='wechat-footer'||['lantern','lights'].includes(byId.get(id)?.kind))&&urls.has(id+'.png');
  const full=im.closest('#viewer');
  if(!full&&!im.closest('.front'))im.loading='lazy';
  im.decoding='async';
  im.src=(!full&&!detail&&byId.get(id)?.preview)||(detail?details:urls).get(renderPng?id+'.png':id);
 });
 el.querySelectorAll('[data-save]').forEach(link=>{
  const a=byId.get(link.dataset.save),png=link.dataset.format==='PNG';
  link.href=urls.get(a.id+(png?'.png':''));
  link.download=(a.filename||[a.name,a.variant||a.slogan].filter(Boolean).join('_'))+'.'+(png?'png':a.format.toLowerCase());
 });
}
async function savePng(btn){
 const a=byId.get(btn.dataset.png),old=btn.innerHTML;
 btn.disabled=true;btn.textContent='正在生成…';
 try{
  const image=new Image();image.src=urls.get(a.id);await image.decode();
  const c=document.createElement('canvas');c.width=a.width*(a.pngScale||1);c.height=a.height*(a.pngScale||1);
  c.getContext('2d').drawImage(image,0,0,c.width,c.height);
  const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));
  if(!blob)throw Error('PNG');
  const link=document.createElement('a');link.href=URL.createObjectURL(blob);
  link.download=(a.filename||[a.name,a.variant].filter(Boolean).join('_'))+'.png';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),10000);
  btn.innerHTML=old;
 }catch{btn.textContent='重试下载 PNG'}finally{btn.disabled=false}
}
function pattern(a){
 const pct=Math.round(100*a.opacity)+'%';
 return '<article class="pattern" id="art-'+a.id+'"><div><button class="art detail" data-paper="red" data-view="'+a.id+'" aria-label="查看'+esc(a.name)+'全图">'+img(a)+'<span class="artLabel">'+icon('expand')+'</span></button>'+
 '<div class="modes"><button data-mode="detail" aria-pressed="true">纹样特写</button><button data-mode="original" aria-pressed="false">实际暗纹 · '+pct+'</button></div></div>'+
 '<div><div class="label"><i>'+a.number+'</i>'+esc(a.category)+'</div><h3>'+esc(a.name)+'</h3><p class="story">'+esc(a.description)+'</p>'+
 '<p class="role">'+esc(a.color)+' · 不透明度 '+pct+'　｜　特写已加深，下载保留原色。</p>'+palette('red',a.name)+
 '<div class="meta"><span>'+dims(a)+'</span><div class="actions">'+links(a)+'</div></div></div></article>';
}
function card(a){
 return '<article class="card" id="art-'+a.id+'">'+
 '<button class="art" data-paper="red" data-view="'+a.id+'" aria-label="放大查看'+a.number+' '+esc(a.name)+'">'+img(a)+expansion+'</button>'+
 '<div class="label"><i>'+a.number+'</i>'+esc(a.category)+'</div>'+
 '<div class="cardTitle"><h3>'+esc(a.name)+'</h3>'+(a.slogan?'<p class="verse">'+esc(a.slogan)+'</p>':'')+'</div>'+
 '<p class="story">'+esc(a.description)+'</p><div class="meta"><span>'+dims(a)+'</span>'+links(a)+'</div></article>';
}
const chosen=new Map();
const groupOf=a=>all.find(row=>row.id===a.id||row.variants?.some(x=>x.id===a.id));
const current=a=>byId.get(chosen.get(a.id))||a;
const displayed=a=>[a.name,a.variant||a.slogan].filter(Boolean).join(' · ');
const control=(row,id)=>row.variants?'<div class="modes versionTabs">'+[row,...row.variants].map(v=>'<button data-version="'+v.id+'" aria-pressed="'+(v.id===id)+'">'+esc(v.variant)+'</button>').join('')+'</div>':'';
const expansion='<span class="artLabel">'+icon('expand')+'</span>';
function digitalCopy(row,v){
 return '<div class="copy"><div><h3>'+esc(row.name)+'<span lang="en">'+esc(row.english)+'</span></h3>'+
  '<p class="story">'+esc(row.description)+'</p></div>'+control(row,v.id)+
  '<div class="meta"><span>'+dims(v)+'</span><div class="actions">'+links(v)+'</div></div></div>';
}
function digitalChapter(s){
 return '<section class="collection" id="group-digital">'+s.items.map(a=>feature(a)).join('')+'</section>';
}

function about(row,v){
 if(row.kind==='digital')return digitalCopy(row,v);
 return '<div class="copy"><div><div class="label"><i>'+row.number+'</i>'+esc(row.category)+'</div><h3>'+esc(row.name)+'</h3><p class="story">'+esc(row.description)+'</p>'+(row.typesetting?'<details class="typeNote"><summary>字体与排版</summary><p>'+esc(row.typesetting)+'</p></details>':'')+'</div>'+
 control(row,v.id)+(['ring','lights','lantern'].includes(row.kind)?palette('red',row.name):'')+
 '<div class="meta"><span>'+dims(v)+'</span><div class="actions">'+links(v)+'</div></div></div>';
}
function feature(row,tone='red'){
 if(row.detailOpacity)return pattern(row);
 const v=current(row);
 if(row.kind==='backdrop')return backdrop(row,'');
 const content='<button class="art" data-paper="'+tone+'" data-view="'+v.id+'" aria-label="放大查看'+esc(displayed(v))+'">'+img(v)+expansion+'</button>';
 return '<article class="feature '+row.kind+'" id="art-'+row.id+'">'+content+about(row,v)+'</article>';
}
const scenes=[
 {id:'base',label:'朱红暖阳',ids:['backdrop']},
 {id:'paper',label:'叠加福羊卷角纹',ids:['backdrop','fuyang']},
 {id:'lights',label:'叠加暗纹与万家灯火',ids:['backdrop','fuyang','lights']}
];
function layers(mode){
 return scenes.find(s=>s.id===mode).ids.map(id=>img(byId.get(id))).join('');
}
function overlayLink(mode){
 if(mode==='lights')return '<span class="sceneDownloads"><a class="download" data-save="lights">'+icon('down')+'下载透明灯景 SVG</a><a class="download" data-save="lights" data-format="PNG">'+icon('down')+'下载透明灯景 PNG</a></span>';
 if(mode==='paper')return '<button class="download" data-png="fuyang">'+icon('down')+'下载透明暗纹 PNG</button>';
 return '';
}
function backdrop(a,note){
 document.documentElement.style.setProperty('--sheet-ratio',a.width+'/'+a.height);
 const figures=scenes.map(({id,label})=>'<figure><button data-view="'+a.id+'" data-scene="'+id+'" class="sheet art" aria-label="放大查看'+label+'">'+layers(id)+expansion+'</button><figcaption>'+label+(id==='base'?links(a):overlayLink(id))+'</figcaption></figure>');
 const heading='<div class="sectHead"><div><h2><span class="label"><i>'+a.number+'</i>'+esc(a.category)+'</span>'+esc(a.sectionTitle||a.name)+'</h2><p class="intro">'+esc(a.description)+esc(note)+'</p></div></div>';
 const footer='<div class="copy"><div class="meta"><span>'+dims(a)+'</span></div></div>';
 return '<article class="feature backdrop" id="art-'+a.id+'">'+heading+'<div class="sheetSet">'+figures.join('')+'</div>'+footer+'</article>';
}
function ornament(a){
 const style=a.category==='横框'?'wide flat':a.category==='扇框'?'wide fan':a.category==='竖框'?'tall solo':a.category==='弧框'?'wide curved':['横边','长线','短线'].includes(a.category)?'wide':a.category==='侧边'?'tall':'';
 const files=['SVG','PNG'].map(ext=>'<a data-save="'+a.id+'" data-format="'+ext+'" aria-label="下载 '+esc(a.number+' '+a.name)+' '+ext+'" title="下载 '+ext+'">'+ext+'</a>').join('');
 return '<figure class="orn '+style+'" id="art-'+a.id+'">'+
   '<button class="art" data-paper="red" data-view="'+a.id+'" aria-label="放大查看'+esc(a.alt)+'">'+img(a)+'</button>'+
   '<figcaption><i>'+esc(a.number)+'</i>'+esc(a.name)+'<span class="ornLinks">'+files+'</span></figcaption></figure>';
}
function ornamentSet(series){
 const rank={'横边':0,'长线':1,'短线':2,'弧框':2.5,'侧边':3,'角':4,'面':5,'点':6};
 const frames=series.items.filter(o=>o.category.endsWith('框'));
 const fireworks=series.items.filter(o=>o.category==='烟花');
 const parts=series.items.filter(o=>!o.category.endsWith('框')&&o.category!=='烟花').sort((a,b)=>rank[a.category]-rank[b.category]);
 return '<section class="ornSet" id="series-'+esc(series.code)+'"><header><h3><i>'+esc(series.code)+'</i>'+esc(series.name)+'</h3>'+palette('red',series.name+'小纹饰')+'</header><div class="ornGrid">'+parts.map(ornament).join('')+'</div><div class="ornGrid frameGrid">'+frames.map(ornament).join('')+'</div><div class="ornGrid fireGrid">'+fireworks.map(ornament).join('')+'</div></section>';
}
function ornaments(s){
 const a=s.items[0];
 return '<section class="collection" id="art-'+a.id+'"><div class="ornHead"><div><div class="label"><i>'+a.number+'</i>'+esc(a.category)+'</div><h2>'+esc(a.name)+'</h2><p class="intro">'+esc(s.note)+'</p></div>'+
   '<div class="actions"><button class="action" type="button" id="openStudio" aria-haspopup="dialog" aria-controls="studio">'+icon('edit')+'打开编辑器</button><button class="action overview" data-view="'+a.id+'">'+icon('expand')+'查看总览</button><a class="download" id="ornamentZip">'+icon('down')+'下载小纹饰集 ZIP</a></div></div>'+
   '<nav class="ornNav" aria-label="跳转至纹饰系列">'+a.series.map(v=>'<a href="#series-'+esc(v.code)+'">'+esc(v.code+' '+v.name)+'</a>').join('')+'</nav>'+
   '<div class="ornSets">'+a.series.map(ornamentSet).join('')+'</div></section>';
}
const badgeSurface=a=>'<span class="pinMount" style="--original:'+a.width+'px"><span class="pin">'+img(a)+'<span class="pinGloss"></span></span></span>';
function badgeChapter(s){
 const figures=s.items.map(a=>'<figure id="art-'+a.id+'">'+
  '<button class="art" data-view="'+a.id+'" data-paper="ivory" aria-label="放大查看'+esc(a.name)+'徽章">'+badgeSurface(a)+expansion+'</button>'+
  '<figcaption><h3>'+esc(a.name)+'</h3><a class="download" data-save="'+a.id+'" aria-label="下载'+esc(a.name)+'徽章透明圆面 PNG">'+icon('down')+'下载 PNG</a></figcaption></figure>').join('');
 return '<section class="collection" id="group-'+s.id+'" aria-labelledby="badge-title">'+
  '<div class="badgeHead"><div><h2 id="badge-title">'+esc(s.title)+'<span lang="en">Badge</span></h2>'+
  '<p class="intro">'+esc(s.note)+'</p></div>'+
  '<div class="badgePacks"><button type="button" id="badgeAssets" class="action" title="特制环与题字、羊图、背景、暗纹、万家灯火、遮罩及辅助线">'+icon('down')+'下载素材包 ZIP</button>'+
  '<button type="button" id="badgeZip" class="action">'+icon('down')+'下载印刷包 ZIP</button></div></div>'+
  '<div class="badgeGrid">'+figures+'</div></section>';
}
function passChapter(s){
 const cards=s.items.map(a=>`<figure id="art-${a.id}">
  <button class="art" data-paper="ivory" data-view="${a.id}" aria-label="放大查看工作证${a.face}">${img(a)}${expansion}</button>
  <figcaption><h3>${a.face}</h3><a class="download" data-save="${a.id}" aria-label="下载工作证${a.face}透明 PNG">${icon('down')}下载 PNG</a></figcaption>
 </figure>`).join('');
 return `<section class="collection staffPass" id="passes" aria-labelledby="pass-title">
  <div class="passIntro"><h2 id="pass-title">${esc(s.title)}<span lang="en">Staff Pass</span></h2>
  <p class="intro">${esc(s.note)}</p></div>
  <div class="passFaces">${cards}</div>
  <div class="passInfo"><blockquote>今夜的灯火，也有你的一盏。<span lang="en">Thank you for lighting up the night.</span></blockquote>
  <div class="badgePacks"><button type="button" id="passAssets" class="action">${icon('down')}下载素材包 ZIP</button>
  <button type="button" id="passPrint" class="action">${icon('down')}下载印刷包 ZIP</button></div>
  <div role="status" class="passStatus"></div></div></section>`;
}
function passEntry(a){
 if(a.id!=='pass-front')return '';
 return '<li><a href="#passes"><i>票证</i><span class="passThumb" aria-hidden="true">'+img(a)+img(byId.get('pass-back'))+'</span><div><strong>工作证 Staff Pass</strong><small>正反面 · 素材包 · 印刷包</small></div>'+icon('right')+'</a></li>';
}
function wirePassPacks(){
 const status=$('.passStatus'),packs=data.sections.find(s=>s.id==='passes').packs;
 for(const [key,pack] of Object.entries(packs)){
  const button=$('#'+key);
  button.onclick=async()=>{
   const label=button.innerHTML;
   button.disabled=true;status.textContent='';
   try{
    const parts=[];
    if(pack.parts){
     for(const [i,url] of pack.parts.entries()){
      button.textContent='正在下载 '+(i+1)+' / '+pack.parts.length;
      const response=await fetch(url);
      if(!response.ok)throw Error(response.status);
      parts.push(await response.blob());
     }
    }else{
     const chunks=document.querySelectorAll('[data-pass-pack="'+key+'"]');
     for(const [i,node] of chunks.entries()){
      if(i%4===0){
       button.textContent='正在准备 '+Math.round(100*i/chunks.length)+'%';
       await new Promise(resolve=>setTimeout(resolve,0));
      }
      parts.push(decodeBytes(node.textContent));
     }
    }
    const blob=new Blob(parts,{type:'application/zip'});
    if(blob.size!==pack.size)throw Error('文件不完整');
    const link=document.createElement('a');
    link.href=URL.createObjectURL(blob);link.download=pack.filename;link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),60000);
   }catch(error){status.textContent='下载未完成，请重试。';console.error(error)}
   finally{button.innerHTML=label;button.disabled=false}
  };
 }
}

function chapter(s){
 if(s.layout==='passes')return passChapter(s);
 if(s.layout==='digital')return digitalChapter(s);
 if(s.layout==='badges')return badgeChapter(s);
 if(s.layout==='ground')return '<section class="collection" id="group-'+s.id+'"><div class="groundList">'+s.items.map(a=>backdrop(a,s.note)).join('')+'</div></section>';
 if(s.layout==='ornaments')return ornaments(s);
 const layout=s.layout||'';
 const grid=layout?layout+'List':'grid';
 const pick=['ground','pattern'].includes(layout)?'':palette('red',s.title);
 return '<section class="collection" id="group-'+s.id+'"><div class="sectHead"><div><h2>'+esc(s.title)+'</h2><p class="intro">'+esc(s.note)+'</p></div>'+pick+'</div><div class="'+grid+'">'+s.items.map(a=>layout?feature(a):card(a)).join('')+'</div></section>';
}
function selectVersion(id){
 const v=byId.get(id),row=groupOf(v),old=$('#art-'+row.id);
 chosen.set(row.id,id);
 old.outerHTML=feature(row,old.querySelector('.art').dataset.paper);
 const next=$('#art-'+row.id);wire(next);
 if(row.kind==='lantern')setTone(next,next.querySelector('.art').dataset.paper);
 if(viewer.open)show(all.indexOf(row));
 const tab=(viewer.open?viewer:next).querySelector('[data-version="'+id+'"]');
 if(tab)tab.focus({preventScroll:true});
}

const {poster,cover}=data;
const [rightVerse,leftVerse]=data.theme.split('，');
function couplet(text){
 const trim='<img data-art="orn-b02" alt="">';
 return '<div class="couplet" aria-hidden="true">'+trim+'<b>'+esc(text)+'</b>'+trim+'</div>';
}
$('#gallery').innerHTML=`
<div class="front" id="top"><img class="frontGrain" data-art="fuyang" alt="" aria-hidden="true"><div class="wrap">
<header class="mast">
 <div class="brand"><span class="year">${esc(data.year)}</span>${esc(data.title)}</div>
 <div class="event"><img data-art="event" width="${byId.get('event').width}" height="${byId.get('event').height}" alt="${esc(data.event)} · ${esc(data.english)}" fetchpriority="high"></div>
 <button class="index" aria-haspopup="dialog">${icon('list')}图集目录</button>
</header>
</div>
<figure class="frontPlate" id="art-${poster.id}">
 <div class="mounted">
  <img class="mountRing" data-art="yangyang" alt="" aria-hidden="true">
  ${couplet(leftVerse)}
  <button class="posterArt" data-view="${poster.id}" aria-label="查看完整主视觉海报" title="查看完整主视觉海报"><img data-art="${poster.id}" width="${poster.width}" height="${poster.height}" alt="${esc(poster.alt)}" fetchpriority="high"></button>
  ${couplet(rightVerse)}
 </div>
 <figcaption><span>${esc(poster.caption)}</span><a class="download" data-save="${poster.id}" aria-label="下载主视觉海报原图 PNG">${icon('down')}下载原图 PNG</a></figcaption>
</figure>
</div>
<div class="cover"><div class="wrap">
<section class="hero" id="art-${cover.id}">
 <div class="lead">
  <div class="label"><i>${cover.number}</i>${esc(cover.category)}</div>
  <div class="title"><h1>${esc(cover.name)}</h1><span class="seal">${esc(data.cycle)}</span></div>
  <div class="theme">${esc(data.theme)}</div><p class="description">${esc(cover.description)}</p>
  <div class="actions"><button class="action" data-view="${cover.id}">${icon('expand')}查看大图</button>${links(cover)}</div>
 </div>
 <div class="coverPreview">
  <button class="coverArt" data-paper="red" aria-label="放大查看${esc(cover.name)}" data-view="${cover.id}">${img(cover)}</button>
  ${palette('red',cover.name)}
 </div>
</section></div></div>
<div class="wrap">
${data.sections.map(chapter).join('')}
<footer class="foot"><span>${esc(data.year)} · ${esc(data.event)}　${esc(data.title)}　V${esc(data.version)}</span><a class="inline offline" id="offline" hidden>下载离线图集 ZIP</a><a class="inline" href="#top">回到顶部 ${icon('up')}</a></footer>
</div>`;
const dir=$('#directory'),viewer=$('#viewer');
const button=(k,text)=>'<button class="icon" data-cmd="'+k+'" title="'+text+'" aria-label="'+text+'">'+icon(k)+'</button>';
const badges=data.sections.find(s=>s.layout==='badges');
function directoryItem(a){
 if(a.kind==='pass')return passEntry(a);
 if(a.kind==='badge'){
  if(a!==badges.items[0])return '';
  return '<li><a href="#group-badges"><i>周边</i><span class="badgeThumb" aria-hidden="true">'+badges.items.map(img).join('')+'</span><div><strong>'+esc(badges.title)+' Badge</strong><small>四款圆面 · 素材包 · 印刷包</small></div>'+icon('right')+'</a></li>';
 }
 return '<li><a href="#art-'+a.id+'"><i>'+a.number+'</i>'+img(a)+'<div><strong>'+esc(a.sectionTitle||a.name)+'</strong><small>'+esc(a.slogan||a.category)+'</small></div>'+icon('right')+'</a></li>';
}
dir.innerHTML='<div class="viewerTop"><h2>图集目录</h2>'+button('close','关闭目录')+'</div><ul class="entries">'+entries.map(directoryItem).join('')+'</ul>';
wire($('#gallery'));wire(dir);wirePassPacks();
function saveBadgePack(pack){
 const link=document.createElement('a');
 link.href=pack.local;link.download=pack.filename;link.click();
}
$('#badgeZip').onclick=()=>saveBadgePack(data.downloads.badges);
$('#badgeAssets').onclick=()=>saveBadgePack(data.downloads.badgeAssets);
const studio=$('#studio'),frame=studio.querySelector('iframe');
$('#openStudio').onclick=()=>{
 if(!frame.hasAttribute('src'))frame.src=data.editors.ornaments;
 studio.showModal();
 frame.focus();
};
window.addEventListener('message',e=>{
 if(e.origin===location.origin&&e.source===frame.contentWindow&&e.data==='ornaments:back'&&studio.open)studio.close();
});
studio.onclose=()=>$('#openStudio').focus({preventScroll:true});
function setTone(scope,tone){
 scope.querySelectorAll('.swatch').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.paper===tone)));
 scope.querySelectorAll('.art,.coverArt,#stage').forEach(box=>box.dataset.paper=tone)
}
// 普通作品与主页分组共享底色，徽章只在连续查看大图时沿用选色。
function toneScope(el){
 return el.closest('.hero,.pattern,.ring,.lantern,.lights,.ornSet,.collection');
}
let active=0;
function show(index,mode='base'){
 active=(index+all.length)%all.length;
 const row=all[active],a=current(row);
 const isBadge=row.kind==='badge';
 const back=isBadge ? (viewer.open && viewer.querySelector('.badgeStage')?.dataset.paper)||'ivory'
   : row.kind==='poster'?'ink':row.kind==='overview'?'ivory':$('#art-'+row.id).querySelector('.art,.coverArt').dataset.paper||'red';
 const composite=mode!=='base';
 const paper=['backdrop','overview','poster'].includes(row.kind)||['wechat-header','wechat-footer'].includes(a.id);
 const title=mode==='lights'?a.name+' · 福羊卷角纹 · 万家灯火':mode==='paper'?a.name+'与福羊卷角纹':row.kind==='overview'?'小纹饰集 · 总览':row.variants?row.name:displayed(a);
 const header='<div class="viewerTop"><div class="inline">'+button('left','上一件')+button('right','下一件')+'</div><h2 id="viewname" aria-live="polite">'+(row.number?row.number+'　':'')+esc(title)+'</h2>'+button('close','关闭大图')+'</div>';
 const controls=control(row,a.id).replace('versionTabs','versionTabs previewTools');
 const image=composite?'<div class="sheet">'+layers(mode)+'</div>':isBadge?badgeSurface(a):img(a);
 const stageHtml='<div id="stage" class="'+(composite?'composite':isBadge?'badgeStage':'')+'" data-paper="'+back+'">'+image+'</div>';
 const tools=composite?'<span class="hint">组合预览 · 可在图集内分别下载原件</span><button class="inline" data-cmd="source">查看'+esc(a.name)+'</button>'+overlayLink(mode):(paper?'':palette(back,row.name))+'<span class="meta">'+dims(a)+'　'+a.format+'　/　'+esc(a.revision)+'</span><button class="inline" id="zoom">'+icon('expand')+'原始大小</button>'+links(a);
 viewer.innerHTML=header+controls+stageHtml+'<div class="tools">'+tools+'</div>';
 wire(viewer);
 const zoom=$('#zoom'),stage=$('#stage');
 if(zoom){
  zoom.onclick=()=>{
   const big=stage.classList.toggle('actual');
   zoom.innerHTML=icon('expand')+(big?'适应窗口':'原始大小');
   stage.scrollLeft=(stage.scrollWidth-stage.clientWidth)/2;stage.scrollTop=(stage.scrollHeight-stage.clientHeight)/2;
  };
  stage.querySelector(isBadge?'.pinMount':'img').onclick=zoom.onclick;
 }
 if(!viewer.open)viewer.showModal();
 viewer.querySelector('[data-cmd="close"]').focus({preventScroll:true});
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(e.target===viewer||e.target===dir){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()}
 if(!b)return;
 if(b.dataset.png)savePng(b);
 if(b.dataset.version){selectVersion(b.dataset.version);return}
 if(b.dataset.cmd==='source')show(active);
 if(b.dataset.mode){
  const scope=b.closest('.pattern'),tile=scope.querySelector('.art'),detail=b.dataset.mode==='detail';
  tile.classList.toggle('detail',detail);
  tile.querySelector('img').src=(detail?details:urls).get(tile.dataset.view);
  scope.querySelectorAll('[data-mode]').forEach(control=>control.setAttribute('aria-pressed',control===b));
 }
 if(b.dataset.view){show(all.indexOf(groupOf(byId.get(b.dataset.view))),b.dataset.scene||'base')}
 if(b.classList.contains('swatch')){
   const inViewer=viewer.contains(b);
   if(inViewer){
     setTone(viewer,b.dataset.paper);
     if(['badge','pass'].includes(all[active].kind))return;
   }
   setTone(toneScope(inViewer?$('#art-'+all[active].id):b),b.dataset.paper);
 }
 if(b.dataset.cmd==='close')b.closest('dialog').close();
 if(b.dataset.cmd==='right')show(active+1);
 if(b.dataset.cmd==='left')show(active-1);
});
viewer.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();show(active+(e.key==='ArrowRight'?1:-1))}};

;(()=>{
const atlasURL='https://etonen.github.io/CSSA_Manchester_CNY_2027/';
$('#ornamentZip').href=data.downloads.ornaments.url;

const ticketTitle='纪念门票';
const groups=[
 ['top','海报','Poster',[['art-poster','主视觉海报']]],
 ['volume-sheep','三羊画卷','The Three Rams',[['art-sanyang','三羊开泰图'],['group-family','三羊小像']]],
 ['volume-items','晚会物料','Event Collection',[['group-badges','纪念徽章'],['passes','工作证'],['tickets',ticketTitle],['displays','易拉宝']]],
 ['volume-digital','数字宣传','Digital Media',[['art-wechat-header','公众号头图'],['art-wechat-footer','公众号尾图']]],
 ['volume-design','视觉素材','Visual Identity',[['group-patterns','装饰纹样'],['group-identity','标识与会名'],['group-lettering','主题题字'],['group-years','双弧纪年'],['group-ground',byId.get('backdrop').sectionTitle]]],
 ['volume-work','纹饰工坊','Ornament Studio',[['art-ornaments','小纹饰集'],['series-A','福羊卷角纹'],['series-B','洋洋映日环'],['series-C','三羊彩墨']]]
];
const shareIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V2m-5 5 5-5 5 5M6 10H4v11h16V10h-2"/></svg>';
const nav=document.createElement('header');
nav.className='ribbon';
nav.innerHTML='<div class="wrap"><a class="insignia" href="#top" aria-label="回到图集顶部"><img src="'+urls.get('seal')+'" alt=""><img src="'+urls.get('event')+'" alt="曼彻斯特春节元宵晚会"></a><div class="atlasTitle"><b>2027</b><span>视觉设计图集</span></div></div><div class="thread"></div>';
const indexButton=$('.index');
indexButton.setAttribute('aria-label','图集目录');
indexButton.lastChild.replaceWith(Object.assign(document.createElement('span'),{textContent:'图集'}),'目录');
nav.firstChild.prepend(indexButton);
$('.front>.wrap').remove();
$('#gallery').prepend(nav);
$('.index').onclick=()=>dir.showModal();
// 两盏灯保留各自的原件、预览底色及下载控件。
const lampPair=document.createElement('div');
lampPair.className='lampPair';
const lamps=document.querySelectorAll('.patternList .lantern');
lamps[0].before(lampPair);
lampPair.append(...lamps);
const pattern=$('.patternList .pattern');
const patternModes=pattern.querySelector('.modes');
const patternOptions=document.createElement('div');
patternOptions.className='patternOptions';
const patternTones=pattern.querySelector('.tones');
patternTones.before(patternOptions);
patternOptions.append(patternModes,patternTones);
const anchors=groups.map(([id,name,en,subs],idx)=>{
 if(!idx)return $('#top');
 const node=document.createElement('div');
 node.id=id;node.className='volume';
 node.innerHTML='<div class="volHeading"><h2>'+name+'</h2><em>'+en+'</em></div><div class="volLinks">'+subs.map(([target,label])=>'<a href="#'+target+'">'+esc(label)+'</a>').join('')+'</div>';
 if(idx===1){
   node.classList.add('onRed');
   $('.cover>.wrap').prepend(node);
 }else $(id==='volume-digital'?'#group-digital':'#'+subs[0][0]).before(node);
 return node;
});
$('.frontPlate figcaption span').textContent='主视觉海报';
const planned=document.createElement('section');
planned.id='inProgress';
planned.innerHTML='<div class="draftLabel">后续物料　·　布局预演</div>';
const future=[
 ['tickets',ticketTitle,'票证','一套双面',['正面','背面','双面对照'],['座位号批量编辑器','赞助商 Logo 编辑器']],
 ['displays','易拉宝','现场','两款 · 单面',['签到处','奖品简述'],[]]
];
function diagram(i,j){
 if(j===2)return diagram(i,0)+diagram(i,1);
 if(!i)return '<div class="voucher">'+(j?'赞助区':ticketTitle)+'<small>'+(j?'背面':'A01')+'</small></div>';
 return '<div class="banner">'+(j?'奖品简述':'签到处')+'</div>';
}
future.forEach(([id,title,category,note,tabs,tools],i)=>{
 const article=document.createElement('article');article.id=id;
 article.innerHTML='<div class="diagram" aria-live="polite"></div><div><div class="draftMeta">'+category+'　/　'+note+'</div><h3>'+title+'</h3><div class="faces">'+tabs.map(s=>'<button>'+s+'</button>').join('')+'</div><div class="draftTools">'+tools.map((s,k)=>'<button>'+s+' ＋</button>').join('')+'</div><p hidden></p></div>';
 const faceButtons=article.querySelectorAll('.faces button');
 faceButtons.forEach((b,k)=>b.onclick=()=>{
  article.firstChild.innerHTML=diagram(i,k);
  faceButtons.forEach(t=>t.setAttribute('aria-pressed',t===b));
 });
 faceButtons[0].click();
 article.querySelectorAll('.draftTools button').forEach((b,k)=>b.onclick=()=>{
  const summary=article.querySelector('p'),close=summary.dataset.panel===String(k)&&!summary.hidden;
  summary.hidden=close;summary.dataset.panel=k;
  summary.textContent=['规划流程　导入座位表 → 检查重号与空号 → 抽看样票 → 批量导出。','规划流程　导入标识 → 排列与缩放 → 预览赞助区 → 保存票面版本。'][k];
  article.querySelectorAll('.draftTools button').forEach((el,t)=>el.textContent=tools[t]+(!close&&k===t?' −':' ＋'));
 });
 planned.append(article);
});
$('#passes').after(planned);
const menu=$('#directory .entries');
const existing=Array.from(menu.children);
const sectionFor=item=>{
 const anchor=item.querySelector('a').hash.slice(1);
 if(anchor==='art-poster')return 'top';
 if(anchor==='art-sanyang'||document.getElementById(anchor)?.closest('#group-family'))return 'volume-sheep';
 if(anchor==='group-badges'||anchor==='passes')return 'volume-items';
 if(document.getElementById(anchor)?.closest('#group-digital'))return 'volume-digital';
 return anchor==='art-ornaments'?'volume-work':'volume-design';
};
function addLink(id,title,tag){
 const li=document.createElement('li');
 li.innerHTML='<a href="#'+id+'" class="subnav"><span>'+title+'</span><small>'+tag+'</small>'+icon('right')+'</a>';
 return li;
}
menu.replaceChildren();
groups.forEach(([id,title,en,subs])=>{
 const label=document.createElement('li');label.className='menuHeading';
 label.innerHTML='<a href="#'+id+'">'+title+'</a>';menu.append(label);
 const groupEls=existing.filter(item=>sectionFor(item)===id);
 menu.append(...groupEls);
 if(id==='volume-items')subs.slice(2).forEach(([dest,text])=>menu.append(addLink(dest,text,'布局预演')));
 if(id==='volume-work')subs.slice(1).forEach(([dest,text])=>menu.append(addLink(dest,text,'系列 '+dest.at(-1))));
});
const support=document.createElement('section');
support.id='support';
support.className='volume support';
support.setAttribute('aria-labelledby','support-title');
support.innerHTML=`<div class="volHeading"><h2 id="support-title">支持与维护</h2><em lang="en">Support &amp; Maintenance</em></div>
<address><span>恩赫</span><a href="mailto:etonenhe@outlook.com"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="4.5" width="20" height="15" rx="2"/><path d="m3 6 9 7 9-7"/></svg>etonenhe@outlook.com</a></address>`;
$('.foot').before(support);
const supportLink=document.createElement('li');
supportLink.className='menuHeading';
supportLink.innerHTML='<a href="#support">支持与维护</a>';
menu.append(supportLink);
anchors.push(support);
const entryTool=document.createElement('button');
entryTool.className='menuTool';entryTool.innerHTML=icon('edit')+' 打开小纹饰编辑器';
entryTool.onclick=()=>{dir.close();$('#openStudio').click()};
dir.querySelector('.viewerTop').after(entryTool);
dir.querySelectorAll('a').forEach(a=>a.onclick=()=>dir.close());
const pins=document.createElement('aside');pins.id='pins';
pins.innerHTML='<button id="shareAtlas" aria-label="分享图集" aria-haspopup="dialog">'+shareIcon+'<span>分享图集</span></button><a href="#top" aria-label="回到顶部">'+icon('up')+'<span>回到顶部</span></a>';
document.body.append(pins);
const chapterLinks=menu.querySelectorAll('.menuHeading a');
let scheduled=false;
function track(){
 scheduled=false;
 const y=nav.offsetHeight+Math.min(160,innerHeight*.25);
 let currentIndex=0;
 anchors.forEach((el,i)=>{if(el.getBoundingClientRect().top<=y)currentIndex=i});
 if(Math.ceil(scrollY+innerHeight)>=document.documentElement.scrollHeight-1)currentIndex=anchors.length-1;
 chapterLinks.forEach((tab,i)=>{if(i===currentIndex)tab.setAttribute('aria-current','location');else tab.removeAttribute('aria-current')});
 nav.lastChild.style.transform='scaleX('+Math.min(1,Math.max(0,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)))+')';
}
function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(track)}}
addEventListener('scroll',schedule,{passive:true});
addEventListener('resize',schedule);
new ResizeObserver(()=>{document.documentElement.style.setProperty('--navHeight',nav.offsetHeight+'px');schedule()}).observe(nav);
track();
function jumpTo(el,instant=false){
 if(el.matches('.lampPair .lantern')&&getComputedStyle(el).display==='contents')el=lampPair;
 const pos=el.id==='top'?0:Math.max(0,el.getBoundingClientRect().top+scrollY-nav.offsetHeight-12);
 scrollTo({top:pos,behavior:instant||matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}
document.addEventListener('click',e=>{
 const target=e.target.closest('a[href^="#"]');
 if(!target||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 const hash=target.getAttribute('href'),el=document.getElementById(hash.slice(1));
 if(!el)return;
 e.preventDefault();
 if(location.hash!==hash)history.pushState(null,'',hash);
 jumpTo(el);
});
function restore(){const el=document.getElementById(location.hash.slice(1));if(el)jumpTo(el,true)}
addEventListener('hashchange',restore);
if(location.hash)requestAnimationFrame(restore);
// 以固定版式生成一次，样稿优先展示已嵌入的同一张 PNG。
async function makeTicket(){
 const art=await Promise.all(['poster','seal'].map(async key=>{
  const pic=new Image();pic.src=urls.get(key);await pic.decode();return pic;
 }));
 await document.fonts.ready;
 const qr=["111111101010000100101010001111111", "100000100110111011100110101000001", "101110101111101110101101001011101", "101110100101101010101100101011101", "101110100011001110111001001011101", "100000101001011011101110101000001", "111111101010101010101010101111111", "000000000001101000000000000000000", "101000110001110110011010100100101", "000011001111100010011001101001001", "000010100110011101110011101001101", "000101011001101100101001110111001", "100101101101011111111010001100000", "111011011000011011101110111100011", "100000110100111011101001100110001", "110000000101100110111001111101000", "100011110000100000000000101101010", "110001011011110011011001101001001", "110110111100000100011111011101101", "111011001111000101000001101011010", "110101100110001101001010101000011", "011011001100100001000010110100101", "111010101010011100010001001001101", "000001011010001000111011010001001", "110110100011011100101001111111011", "000000001110001010011000100010001", "111111101010010101111010101011101", "100000100011111100101001100011010", "101110100110000111111011111110000", "101110100010100011110110010111011", "101110101100100010010110100110111", "100000100111010110111010011111000", "111111101111010011010000100110001"];
 const canvas=document.createElement('canvas'),w=1200,h=Math.round(w*art[0].naturalHeight/art[0].naturalWidth),H=h+450;
 canvas.width=w;canvas.height=H;
 const c=canvas.getContext('2d');
 c.beginPath();c.roundRect(0,0,w,H,40);c.moveTo(42,h);c.arc(0,h,42,0,Math.PI*2);c.moveTo(w+42,h);c.arc(w,h,42,0,Math.PI*2);c.clip('evenodd');
 c.fillStyle='#fff3db';c.fillRect(0,0,w,H);c.drawImage(art[0],0,0,w,h);
 c.translate(0,h);
 c.strokeStyle='#c5944e';c.lineWidth=3;c.setLineDash([13,12]);c.beginPath();c.moveTo(56,22);c.lineTo(1144,22);c.stroke();c.setLineDash([]);
 const mid=(H-h+22)/2;
 c.drawImage(art[1],80,mid-121,144,144);
 function text(t,x,y,font,color,right){
  c.fillStyle=color;c.font=font;
  const widths=Array.from(t,ch=>c.measureText(ch).width);
  const space=(right-x-widths.reduce((a,b)=>a+b,0))/(widths.length-1);
  Array.from(t).forEach((ch,i)=>{c.fillText(ch,x,y);x+=widths[i]+space});
 }
 text('视觉设计图集',260,mid-56,'700 76px "Songti SC", "STSong", serif','#851416',762);
 text('VISUAL DESIGN ATLAS',263,mid+3,'600 30px Baskerville,serif','#9d4728',759);
 c.lineWidth=2;c.beginPath();c.moveTo(84,mid+40);c.lineTo(760,mid+40);c.stroke();
 text('2027',82,mid+112,'italic 52px Baskerville,serif','#9c3320',199);
 text('曼彻斯特春节元宵晚会',238,mid+110,'600 38px "Songti SC", "STSong", serif','#7b2117',761);
 // 码外保留票面原色，四周至少留出四个模块的净空。
 const unit=Math.floor(231/qr.length),size=unit*qr.length,left=w-100-size,top=Math.round(mid-size/2);
 c.fillStyle='#461510';
 qr.forEach((line,y)=>[...line].forEach((m,x)=>{if(m==='1')c.fillRect(left+x*unit,top+y*unit,unit,unit)}));
 return canvas.toDataURL('image/png');
}
const panel=document.createElement('dialog');panel.id='shareSheet';
panel.setAttribute('aria-label','分享图集');
panel.innerHTML='<div class="ticketTop"><h2>分享图集</h2><button aria-label="关闭分享">'+icon('close')+'</button></div><img id="ticketArt" alt="曼彻斯特春节元宵晚会视觉设计图集分享票，含图集二维码"><div class="ticketHint" role="status">长按图片保存，也可直接下载</div><div class="ticketActions"><button id="copyURL">复制链接</button><a id="saveTicket" download="2027曼城春晚_图集分享票.png">'+icon('down')+'保存图片</a></div>';
document.body.append(panel);
const pic=$('#ticketArt'),save=$('#saveTicket'),hint=$('.ticketHint');
const prerendered='assets/previews/share-ticket-2532241e3de6e217.png';
let card;
$('#shareAtlas').onclick=async()=>{
 hint.textContent='长按图片保存，也可直接下载';
 if(!pic.hasAttribute('src')){
  try{card??=prerendered||makeTicket();save.href=pic.src=await card;await pic.decode()}
  catch(e){hint.textContent=atlasURL;save.hidden=true;console.error(e)}
 }
 if(!panel.open)panel.showModal();
};
$('.ticketTop button').onclick=()=>panel.close();
panel.onclick=e=>{
 if(e.target!==panel)return;
 const box=panel.getBoundingClientRect();
 if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)panel.close();
};
$('#copyURL').onclick=async()=>{
 try{await navigator.clipboard.writeText(atlasURL);hint.textContent='已复制图集链接'}
 catch{const field=document.createElement('input');field.value=atlasURL;field.readOnly=true;hint.replaceChildren(field);field.select();if(document.execCommand('copy'))hint.textContent='已复制图集链接'}
};

})();

const offline=$('#offline');
if(data.downloads.offline){offline.href=data.downloads.offline.url;offline.hidden=false}
else offline.remove();
const anchor=location.hash.slice(1);
if(anchor)requestAnimationFrame(()=>document.getElementById(anchor)?.scrollIntoView({behavior:'instant'}));
}
