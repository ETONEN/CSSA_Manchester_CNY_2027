'use strict';
function goBack(){
 if(window.parent===window)location.assign('../../#art-ornaments');
 else window.parent.postMessage('ornaments:back',location.origin);
}
document.getElementById('leave').onclick=document.getElementById('backToAtlas').onclick=goBack;
const statusPanel=document.getElementById('loadStatus');
async function get(url){
 const res=await fetch(url);
 if(!res.ok)throw Error(url+' '+res.status);
 return res;
}
async function loadLibrary(){
 const rows=await (await get('library.json')).json();
 const queue=rows.slice();
 let done=0;
 async function getNext(){
  while(queue.length){
   const item=queue.shift(),raw=await (await get(item.file)).text();
   item.box=raw.match(/viewBox="([^"]+)"/)[1].trim().split(/\s+/).map(Number);
   item.body=raw.replace(/^.*?<svg[^>]+>/s,'').replace(/<title>.*?<\/title>/g,'').replace(/<\/svg>\s*$/,'');
   statusPanel.firstElementChild.textContent='正在载入纹饰　'+(++done)+' / '+rows.length;
  }
 }
 await Promise.all(Array.from({length:6},getNext));
 start(rows);
 statusPanel.remove();
}
loadLibrary().catch(e=>{
 console.error(e);
 statusPanel.firstElementChild.innerHTML='纹饰未能完整载入，<a href="">请重试</a>';
});

function start(rows){
"use strict";
const assets=rows,ramLines=[["M0 -18 C17 -18 21 -54 56 -54 C82 -54 100 -37 100 -11 C100 12 81 28 61 28 C40 28 27 14 27 -4 C27 -21 40 -33 55 -33 C70 -33 80 -24 80 -11 C80 1 71 9 61 9 C51 9 45 3 45 -5 C45 -12 50 -16 56 -16 C60 -16 62 -14 62 -11",7.13],["M5 -11 C25 -13 28 -45 56 -45 C76 -45 91 -32 91 -11 C91 6 77 19 61 19 C47 19 36 10 36 -4 C36 -16 45 -25 56 -25 C65 -25 72 -19 72 -11 C72 -3 66 1 61 1 C57 1 54 -1 54 -4",3.41],["M10 -4 C16 -5 23 -9 26 -14 C22 -7 21 -1 23 7 Q17 -1 10 -4",0],["M0 64 C16 62 9 35 27 21 Q18 6 0 3",5.42],["M20 20 Q8 20 6 11 Q15 13 20 20 M0 52 Q5 49 7 45 Q6 55 0 57",0],["M0 46 C3 37 2 23 13 25",2.79],["M19 47 Q25 30 32 27 Q40 35 53 36 Q33 38 19 47Z",3.95],["M22 52 Q30 42 45 41 Q34 49 22 52",0],["M0 -8 L5 -4 L0 0",2.63]];
const precision=v=>Number(v.toFixed(3))
class Pen{
 constructor(){this.svg=true;this.paths=[];this.buf='';this.mem=[];this.state={globalAlpha:1,lineWidth:1,strokeStyle:'#000',fillStyle:'#000',matrix:[]}}
 save(){this.mem.push({...this.state,matrix:this.state.matrix.slice()})}
 restore(){this.state=this.mem.pop()}
 translate(x,y){this.state.matrix.push('translate('+precision(x)+' '+precision(y)+')')}
 rotate(a){this.state.matrix.push('rotate('+precision(a*180/Math.PI)+')')}
 scale(x,y){this.state.matrix.push('scale('+precision(x)+' '+precision(y)+')')}
 beginPath(){this.buf=''}
 closePath(){this.buf+='Z'}
 moveTo(x,y){this.buf+='M'+precision(x)+' '+precision(y)}
 lineTo(x,y){this.buf+='L'+precision(x)+' '+precision(y)}
 bezierCurveTo(...a){this.buf+='C'+a.map(precision).join(' ')}
 quadraticCurveTo(...a){this.buf+='Q'+a.map(precision).join(' ')}
 arc(x,y,r,a,b){this.lineTo(x+r,y);this.buf+=('A'+r+' '+r+' 0 1 0 '+(x-r)+' '+y+'A'+r+' '+r+' 0 1 0 '+(x+r)+' '+y)}
 stroke(d){this.emit(d||this.buf,true)}
 fill(d){this.emit(d||this.buf,false)}
 emit(d,line){
 const at=this.state,meta=line?'fill="none" stroke="'+at.strokeStyle+'" stroke-width="'+precision(at.lineWidth)+'"':'fill="'+at.fillStyle+'"'
 this.paths.push('<path '+(at.matrix.length?'transform="'+at.matrix.join(' ')+'" ':'')+meta+(at.globalAlpha<1?' opacity="'+precision(at.globalAlpha)+'"':'')+' d="'+d+'"/>')
 }
 result(){return '<g stroke-linecap="round" stroke-linejoin="round">'+this.paths.join('')+'</g>'}
}
for(const key of ['fillStyle','strokeStyle','lineWidth','globalAlpha'])Object.defineProperty(Pen.prototype,key,{set(v){this.state[key]=v},get(){return this.state[key]}})

// Geometric ornaments, with arc length as the horizontal coordinate.
// Both Canvas and SVG use the same strokes, scales and projection.
function drawPanel(ctx,state,half,height,unit,point,bend){
 const {style,line:metal,fill,opacity,stroke}=state
 const a=half/unit,b=height/unit,r=Math.min(b/82,a/392.5)
 const P=(u,v)=>point(u*unit,v*unit)
 const paintPath=(pts,w=0,col=metal,alpha=1,closed=false)=>{
  ctx.save();ctx.globalAlpha=alpha;ctx.beginPath()
  pts.forEach(([x,y],i)=>{let p=P(x,y);i?ctx.lineTo(...p):ctx.moveTo(...p)})
  if(closed)ctx.closePath()
  if(w){ctx.strokeStyle=col;ctx.lineWidth=w*unit;ctx.stroke()}
  else{ctx.fillStyle=col;ctx.fill()}
  ctx.restore()
 }
 const pts=(n,f)=>Array.from({length:n+1},(_,j)=>f(j/n))
 const bar=(L,R,y)=>pts(100,t=>[L+(R-L)*t,y])
 const dot=(x,y,z,c=metal,o=1)=>paintPath(pts(14,t=>[x+z*Math.cos(2*Math.PI*t),y+z*Math.sin(2*Math.PI*t)]),0,c,o)
 const star=(x,y,z)=>paintPath(pts(48,t=>[x+z*Math.cos(Math.PI*2*t)**3,y+z*Math.sin(Math.PI*2*t)**3]))
 function local(x,y,k,fn){
  ctx.save();ctx.translate(...P(x,y));ctx.rotate(-x*unit*bend);ctx.scale(unit*k,unit*k)
  ctx.fillStyle=ctx.strokeStyle=metal
  fn();ctx.restore()
 }
 const path=(d,w)=>{const p=ctx.svg?d:new Path2D(d);if(w){ctx.lineWidth=w;ctx.stroke(p)}else ctx.fill(p)}
 const wheel=(x,y,k)=>local(x,y,k,()=>{
  for(let i=0;i<6;i++){path('M0 -3 Q-6 -8 0 -12 Q6 -8 0 -3');ctx.rotate(Math.PI/3)}
  path('M0 -2Q4 0 0 2Q-4 0 0 -2')
 })
 const edge=(d,side)=>{
  const j=b-d,m=a-d,q=style==='C11'?j*.42:j
  return pts(72,t=>{
   let v=2*t-1,mix=Math.sqrt(Math.max(0,1-v*v))
   return [side*(m-q+mix*q),j*v*side]
  })
 }
 function contour(d){
  const R=edge(d,1),L=edge(d,-1)
  return [...bar(-R[0][0],R[0][0],-b+d),...R,...bar(R[0][0],-R[0][0],b-d),...L]
 }
 if(opacity&&style!=='A11')paintPath(contour(0),0,fill,opacity/100,true)
 const lw=stroke
 if(style==='A11'){
  // Use the original open spirals only. At the nominal stroke their span
  // is (200 + 7.13) * .60 out of 164 units between the outer rails.
  const scale=.60*r*(state.ramSize??100)/100,cx=a-48*r
  const stop=v=>cx-55*r/Math.max(.65,1+v*unit*bend*b)
  if(opacity)paintPath([...bar(-stop(-1),stop(-1),-b),...bar(stop(1),-stop(1),b)],0,fill,opacity/100,true)
  for(let v of [-1,1]){
   const end=stop(v),y=v*(b-4*r)
   // Leave the tips parallel. Interrupt only the centre for a six-petal flower.
   const u=r/Math.max(.65,1+y*unit*bend)
   wheel(0,y,.83*r)
   for(let j of [-1,1]){
    paintPath(bar(j*47*u,j*end,v*b),lw*.82)
    paintPath(bar(j*47*u,j*end,v*(b-8*r)),lw*.4,metal,.88)
    dot(j*15*u,y,1.65*r)
    for(let t of [-1,1]){
     const leaf=pts(24,z=>[j*(19+36*z)*u,y+t*(.6+3.4*(1-(1-z)**3))*r])
     const inner=pts(24,z=>[j*(55-36*z)*u,y+t*(.6+3.4*(1-z**3)-2.7*Math.sin(Math.PI*z)**1.6)*r])
     paintPath([...leaf,...inner],0,metal,1,true)
    }
   }
  }
  for(let sign of [-1,1]){
   local(sign*cx,0,scale,()=>{
    ctx.rotate(-sign*Math.PI/2)
    for(let i=0;i<2;i++){
     for(let [d,w] of ramLines)path(d,w?+w*Math.sqrt(lw/2.4):0)
     ctx.scale(-1,1)
    }
   })
  }
 } else if(style==='B11'){
  for(let j of [-1,1]){
   for(let v of [-1,1]){
    let end=a-68*r
    const curve=pts(88,t=>[j*t*end,v*b])
    paintPath(curve,lw*.85)
    paintPath(bar(0,j*(end-57*r),v*(b-10*r)),lw*.48,metal,.88)
    star(j*(end-40*r),v*(b-10*r),5*r)
    paintPath(pts(38,t=>[j*(end+56*r*Math.sin(t*1.32)),v*b*(.39+.61*Math.cos(t*1.60))]),lw*.89)
    paintPath(pts(36,t=>[j*(end-8*r+53*r*Math.sin(t*1.5)),v*(b-12*r)*(1-t*t*.67)]),lw*.39)
    local(j*(a-65*r),v*24*r,r,()=>{
     ctx.scale(j,v)
     path('M-44 -19 C-32 15 11 28 15 6 C18 -11 -4 -11 -3 1 Q-3 7 3 5',lw)
     path('M-11 10 Q-24 -3 -16 -14 Q-17 -4 -11 0 Q-15 -9 -9 -18 Q-10 -6 -4 -5 Q-9 -4 -11 10')
     path('M-38 -4 Q-33 18 -4 22 Q-21 15 -38 -4')
    })
   }
   star(j*(a-14*r),0,14*r);dot(j*(a-43*r),0,2.1*r)
   dot(j*(a-122*r),0,2*r);star(j*(a-134*r),0,5*r)
  }
  for(let v of [-1,1]){
   const x=v*94*r
   for(let n=0;n<12;n++)paintPath(pts(50,t=>[x+(t-.5)*(184-n*7.8)*r,v*(b+r*(n*.64-3)*Math.sin(Math.PI*t)+r*Math.sin(t*6+n))]),.85*r,metal,.76)
  }
 }else{
  // Dry bristles follow the direction of each of the curved ink strokes.
  let seed=457
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const snow='#fff0dc',almond='#ffb780',ruby='#ec542d'
  const plume=(f,weight,color)=>{
   const strand=(u,t)=>{let [x,y,dx,dy]=f(t);const d=Math.hypot(dx,dy)||1
    const rad=Math.sin(t*Math.PI)**.92*(1+.22*Math.sin(t*7))*weight*r*Math.sqrt(lw/2.4)
    return [x+dy/d*rad*u,y-dx/d*rad*u]}
   paintPath([...pts(68,t=>strand(.98,t)),...pts(68,t=>strand(-1,1-t))],0,color,.95)
   for(let i=0;i<14;i++){
    const pos=(rand()-.5)*2.35,start=rand()*.35,stop=1-rand()*.23
    paintPath(pts(31,t=>strand(pos+.055*Math.sin(t*13+i),start+t*(stop-start))),(.3+rand()*1.1)*r,i%3===0?snow:color,.2+rand()*.55)
   }
  }
  for(let v of [-1,1]){
   paintPath(bar(-a+50*r,a-50*r,v*b),lw*.61,metal,.85)
   for(let i=0;i<3;i++){
    const span=(a-(20+i*21)*r)
    plume(t=>[(t*2-1)*span,v*(b+Math.sin(2*Math.PI*t+i)*r*5+i*3*r),1,0],[4.5,3,1.4][i],[almond,snow,metal][i])
   }
  }
  for(let j of [-1,1]){
   for(let i=0;i<4;i++){
    let curve=t=>{
     let ang=1.38-t*5.67,rad=1-t*.91
     return [j*(a-r*53+r*(72-i*9)*rad*Math.cos(ang)+t*r*9),b*(rad*Math.sin(ang)*1.11)+r*(i-1.5)*5]
    }
    plume(t=>{const [x,y]=curve(t),[u,v]=curve(t+.001);return [x,y,u-x,v-y]},[13,12,7,2][i],[ruby,almond,snow,metal][i])
   }
   for(let m=0;m<22;m++)dot(j*(a-(64+58*rand())*r),(rand()-.5)*b*1.63,(.7+rand()**2*2)*r,metal,.5+.5*rand())
   star(j*(a-107*r),0,6*r)
  }
 }
}

const encoder=new TextEncoder()
const table=Array.from({length:256},(_,x)=>{for(let j=0;j<8;j++)x=(x>>>1)^((x&1)?0xedb88320:0);return x>>>0})
async function zip(items){
 const body=[],dir=[];let offset=0,bytes=0
 for(let [name,blob] of items){
 const u=new Uint8Array(await blob.arrayBuffer()),n=encoder.encode(name);let crc=-1
 for(let x of u)crc=table[(crc^x)&255]^(crc>>>8)
 const h=new Uint8Array(30),d=new DataView(h.buffer)
 d.setUint32(0,0x04034b50,true);d.setUint16(4,20,true);d.setUint16(6,2048,true);d.setUint16(12,0x5e21,true);d.setUint32(14,~crc,true);d.setUint32(18,u.length,true);d.setUint32(22,u.length,true);d.setUint16(26,n.length,true)
 const c=new Uint8Array(46),v=new DataView(c.buffer);v.setUint32(0,0x02014b50,true);v.setUint16(4,20,true);c.set(h.slice(4),6);v.setUint32(42,offset,true)
 body.push(h,n,blob);dir.push(c,n);offset+=30+n.length+u.length;bytes+=46+n.length
 }
 const b=new Uint8Array(22),end=new DataView(b.buffer);end.setUint32(0,0x06054b50,true);end.setUint16(8,items.length,true);end.setUint16(10,items.length,true);end.setUint32(12,bytes,true);end.setUint32(16,offset,true)
 return new Blob([...body,...dir,b],{type:'application/zip'})
}

const $=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)]
const lib=Object.fromEntries(assets.map(x=>[x.id,x]))
const n=x=>+x.toFixed(3),limit=(x,a,b)=>Math.min(b,Math.max(a,x)),arcKind=a=>a.kind==='弧框'
const svg=(body,box,w,h)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+box.map(n).join(' ')+'" width="'+Math.max(1,Math.round(w))+'" height="'+Math.max(1,Math.round(h))+'">'+body+'</svg>'
const xmlBlob=s=>new Blob([s],{type:'image/svg+xml;charset=utf-8'})
function setImage(el,s){
 const prev=el.src;el.src=URL.createObjectURL(xmlBlob(s));if(prev.startsWith('blob:'))URL.revokeObjectURL(prev)
}
const doms=new Map()
function compile(a){
 if(doms.has(a.id))return doms.get(a.id)
 const [x,y,w,h]=a.box,vert=h>w,long=Math.max(w,h)
 const root=new DOMParser().parseFromString(svg(a.body,a.box,w,h),'image/svg+xml').documentElement
 const tasks=[]
 // Work in the coordinate system of the original drawing. Keep nested
 // transforms, brush colours and stroke widths when bending the paths.
 function scan(parent,mat){
  for(const el of parent.children){
   const part=el.transform.baseVal.consolidate()
   const m=part?mat.multiply(DOMMatrix.fromMatrix(part.matrix)):mat
   if(el.localName==='g'){scan(el,m);continue}
   const inv=m.inverse(),scale=Math.max(Math.hypot(m.a,m.b),Math.hypot(m.c,m.d)),step=long/(260*scale)
   if(el.localName==='circle'&&el.r.baseVal.value*scale<.045*long){
    const p=new DOMPoint(el.cx.baseVal.value,el.cy.baseVal.value).matrixTransform(m)
    tasks.push((f)=>{const q=f(p.x,p.y);el.setAttribute('cx',n(q[0]*inv.a+q[1]*inv.c+inv.e));el.setAttribute('cy',n(q[0]*inv.b+q[1]*inv.d+inv.f))})
    continue
   }
   const segments=[]
   function capture(points,closed){
    segments.push([points.map(([x,y])=>[x*m.a+y*m.c+m.e,x*m.b+y*m.d+m.f]),closed])
   }
   let dest=el
   if(el.localName==='circle'){
    const cx=el.cx.baseVal.value,cy=el.cy.baseVal.value,r=el.r.baseVal.value
    capture(Array.from({length:360},(_,i)=>[cx+r*Math.cos(i*Math.PI/180),cy+r*Math.sin(i*Math.PI/180)]),true)
    dest=document.createElementNS(root.namespaceURI,'path')
    for(let attr of el.attributes)if(!['r','cx','cy'].includes(attr.name))dest.setAttribute(attr.name,attr.value)
    el.replaceWith(dest)
   }else{
    const chunks=el.getAttribute('d').match(/M[^M]+/g)||[]
    for(const d of chunks){
     const closed=d.includes('Z'),pts=[]
     if(!/[ACHQTV]/.test(d)){
      const vals=d.match(/-?(?:\d*\.)?\d+(?:e[-+]?\d+)?/ig).map(Number)
      for(let i=0;i+1<vals.length;i+=2){
       const u=vals[i],v=vals[i+1]
       if(i){const l=Math.ceil(Math.hypot(u-vals[i-2],v-vals[i-1])/step)
        for(let j=1;j<l;j++)pts.push([vals[i-2]+(u-vals[i-2])*j/l,vals[i-1]+(v-vals[i-1])*j/l])}
       pts.push([u,v])
      }
     }else{
      el.setAttribute('d',d)
      const length=el.getTotalLength(),count=limit(Math.ceil(length/step*1.5),32,1600)
      for(let j=0;j<=count;j++){const p=el.getPointAtLength(length*j/count);pts.push([p.x,p.y])}
     }
     if(pts.length)capture(pts,closed)
    }
   }
   tasks.push(f=>dest.setAttribute('d',segments.map(([line,closed])=>'M'+line.map(([x,y])=>{
    const [X,Y]=f(x,y)
    return n(X*inv.a+Y*inv.c+inv.e)+' '+n(X*inv.b+Y*inv.d+inv.f)
   }).join(' ')+(closed?'Z':'')).join('')))
  }
 }
 scan(root,new DOMMatrix())
 const fn=amount=>{
  const f=(u,v)=>{
   const t=vert?(v-y)/h-.5:(u-x)/w-.5
   const off=amount*long*(.5-4*t*t)
   return vert?[u+off,v]:[u,v+off]
  }
  tasks.forEach(op=>op(f));return root.innerHTML
 }
 doms.set(a.id,fn);return fn
}
const tintMap=[['f6c59e','ffeedc','fffaf7','fff8ef','e9af82','fff0dc'],['da683d','f9b27c','ffe1b9','fff0ce','b64627','ffb780'],['922012','e34a2a','ff8755','ffcd9c','991515','ec542d']]
function recolor(src,l){
 if(l.mode==='original')return src
 const map={}
 return src.replace(/#[0-9a-f]{6}/ig,key=>{
  if(l.mode==='mono')return l.ink
  if(map[key])return map[key]
  const ix=tintMap.findIndex(g=>g.includes(key.slice(1).toLowerCase())),dest=ix<0?l.ink:[l.snow,l.apricot,l.red][ix]
  const orig=ix<0?'#fad08a':['#ffeedc','#f9b27c','#e34a2a'][ix]
  const val=(h,i)=>parseInt(h.slice(i,i+2),16)
  return map[key]='#'+[1,3,5].map(i=>limit(Math.round(val(dest,i)+.7*(val(key,i)-val(orig,i))),0,255).toString(16).padStart(2,'0')).join('')
 })
}
const rendered=new Map(),bent=new Map()
function shape(l){
 const a=lib[l.id],stamp=[l.id,l.bend,l.mode,l.ink,l.snow,l.apricot,l.red,l.thick,l.ramSize].join('|')
 if(rendered.has(stamp))return rendered.get(stamp)
 const [x,y,w,h]=a.box
 let body=a.body,bw=w,bh=h,tx=-x-w/2,ty=-y-h/2
 if(arcKind(a)){
  const pen=new Pen(),k=l.bend/100/730.93
  const proj=(u,v=0)=>k?[(1/k+v)*Math.sin(u*k),(Math.cos(u*k)-1)/k+v*Math.cos(u*k)]:[u,v]
  drawPanel(pen,{line:'#ffd68e',fill:'#820e16',opacity:0,stroke:2.4*l.thick/100,ramSize:l.ramSize,style:a.id},392.5,82,1,proj,k)
  body=pen.result();tx=0;ty=-proj(392.5)[1]/2
  bh=210+Math.abs(proj(392.5)[1])
 }else if(l.bend){
  const amt=l.bend/500
  if(bent.get(a.id)?.amount!==amt)bent.set(a.id,{amount:amt,body:compile(a)(amt)})
  body=bent.get(a.id).body
  if(w>=h)bh+=Math.abs(amt)*w;else bw+=Math.abs(amt)*h
 }
 body='<g transform="translate('+n(tx)+' '+n(ty)+')">'+recolor(body,l)+'</g>'
 const result={body,bw,bh,src:svg(body,[-bw/2,-bh/2,bw,bh],bw*2,bh*2)}
 if(rendered.size>=20)rendered.delete(rendered.keys().next().value)
 rendered.set(stamp,result);return result
}
function geom(l){
 const {bw,bh}=shape(l),b=lib[l.id].box
 const z=l.size/Math.max(b[2],b[3]),rx=z*l.sx/100,ry=z*l.sy/100
 return {w:bw*rx,h:bh*ry,rx,ry}
}
function markup(l){
 const {rx,ry}=geom(l)
 return '<g id="orn-'+l.id+'-'+l.uid+'" opacity="'+l.alpha/100+'" transform="translate('+n(l.x)+' '+n(l.y)+') rotate('+l.angle+') scale('+(l.fx?-rx:rx)+' '+(l.fy?-ry:ry)+')">'+shape(l).body+'</g>'
}

let doc={w:1600,h:1200,bg:'#991b14',image:'',layers:[],active:null}
let undo=[],redo=[],category='全部',serial=0,zoom=1,clean=false,guides=false,gesture=null,toastTimer,queued=0
const live=()=>doc.layers.find(l=>l.uid===doc.active)
const stamp=()=>({...doc,layers:doc.layers.map(l=>({...l}))})
function remember(){
 undo.push(stamp());if(undo.length>48)undo.shift();redo.length=0;buttons()
}
function buttons(){
 $('#undo').disabled=!undo.length;$('#redo').disabled=!redo.length
 $('#clear').disabled=!doc.layers.length;$('#export').disabled=!doc.layers.length
}
function restore(from,to){
 if(!from.length)return
 to.push(stamp());doc=from.pop();refresh()
}
function message(s){$('#toast').textContent=s;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').textContent='',2800)}
function thumb(el,a){
 setImage(el,svg(a.body,a.box,320*a.box[2]/Math.max(...a.box.slice(2)),320*a.box[3]/Math.max(...a.box.slice(2))))
}
function library(){
 const find=$('#search').value.trim().toLowerCase(),letter=$('#series').value
 $('#tags').innerHTML=['全部','边','角','线','面','点','框','烟花'].map(t=>'<button data-cat="'+t+'" class="'+(t===category?'on':'')+'">'+t+'</button>').join('')
 const list=assets.filter(a=>(!letter||a.id[0]===letter)&&(category==='全部'||a.kind.endsWith(category))&&[a.id,a.name,a.kind,a.dir,a.id==='B17'?"37A 金墨烟花":""].join(' ').toLowerCase().includes(find))
 $('#count').textContent=list.length+' / '+assets.length
 const shelf=$('#shelf')
 qa('#shelf img').forEach(i=>URL.revokeObjectURL(i.src))
 shelf.innerHTML=['A','B','C'].map(k=>{
  const group=list.filter(a=>a.id[0]===k);if(!group.length)return ''
  return '<h3><i>'+k+'</i>'+group[0].dir.slice(2)+'</h3><div class="grid">'+group.map(a=>'<button class="tile '+(a.box[2]/a.box[3]>2?'wide ':'')+(a.kind==='扇框'?'fan':a.kind==='竖框'||a.kind==='侧边'?'tall':'')+'" data-add="'+a.id+'" title="'+(a.id==='B17'?'37A · ':'')+'添加'+a.name+' · '+a.kind+'"><figure><img alt=""><b>＋</b></figure><span><i>'+a.id+'</i>'+a.name+'</span></button>').join('')+'</div>'
 }).join('')||'<p>未找到纹饰，试试其他名称或系列。</p>'
 qa('[data-add]').forEach(b=>thumb(b.querySelector('img'),lib[b.dataset.add]))
 shelf.scrollTop=0
}
function fresh(id){
 const a=lib[id],d=+id.slice(1),f=a.kind==='烟花'?.28:d===13||d===2?.68:d===9||d===10?.17:d===3||d===4?.3:d>=14&&d<=15?.63:d===7||d===8?.38:.78
 return {uid:++serial,id,x:Math.round(doc.w/2),y:Math.round(doc.h/2),size:Math.round(f*(a.box[3]>a.box[2]?doc.h:a.box[2]===a.box[3]?Math.min(doc.w,doc.h):doc.w)),
 angle:0,sx:100,sy:100,alpha:100,bend:arcKind(a)?100:0,thick:100,ramSize:100,fx:false,fy:false,visible:true,mode:'original',ink:'#fad08a',snow:'#ffeedc',apricot:'#f9b27c',red:'#e34a2a'}
}
function add(id,init=false){
 if(!init)remember()
 const l=fresh(id)
 if(doc.layers.some(x=>x.x===l.x&&x.y===l.y&&x.id===id)){l.x+=doc.w*.04;l.y+=doc.h*.04}
 doc.layers.push(l);doc.active=l.uid;clean=false;refresh()
}
function visibleSide(l){return l.uid===doc.active&&l.visible&&!clean}
function select(uid){
 doc.active=uid;clean=false;refresh()
}
function drawStack(){
 const root=$('#layers'),old=root.scrollTop
 $('#total').textContent=doc.layers.length
 qa('#layers img').forEach(i=>URL.revokeObjectURL(i.src))
 root.innerHTML=doc.layers.slice().reverse().map(l=>'<article data-uid="'+l.uid+'" class="'+(doc.active===l.uid?'active':'')+'"><button class="target" data-do="select"><figure><img alt=""></figure>'+l.id+' '+lib[l.id].name+'</button><button title="上移一层" data-do="up">↑</button><button title="下移一层" data-do="down">↓</button><button data-do="show" title="显示或隐藏">'+(l.visible?'隐藏':'显示')+'</button></article>').join('')||'<p>从纹饰库选择一件，添加到画布。</p>'
 for(let l of doc.layers)setImage(root.querySelector('[data-uid="'+l.uid+'"] img'),shape(l).src)
 root.scrollTop=old
 const current=$('#layers .active')
 if(current){let d=current.getBoundingClientRect(),p=root.getBoundingClientRect();if(d.bottom>p.bottom)root.scrollTop+=d.bottom-p.bottom;if(d.top<p.top)root.scrollTop-=p.top-d.top}
}
const range=(l,k,label,min,max,step=1)=>'<label class="ctrl">'+label+'<input type="range" aria-label="'+label+'" data-key="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+l[k]+'"><input type="number" aria-label="'+label+'数值" data-key="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+n(l[k])+'"></label>'
function controls(){
 const l=live(),root=$('#controls')
 if(!l){root.innerHTML='<h2>画布</h2><p>选中图层后，可调整颜色、位置、比例和弧度。将图片拖入画布即可更换底图。</p>';return}
 const a=lib[l.id],r=(...args)=>range(l,...args)
 root.innerHTML='<h2>'+a.name+' <small>'+a.id+' · '+a.kind+'</small><button data-act="reset" class="text right">复位</button></h2>'+
 '<div class="row"><button data-act="copy">复制</button><button data-act="fx">左右翻转</button><button data-act="fy">上下翻转</button><button data-act="delete">删除</button></div>'+
 '<div class="pair"><label>X<input type="number" min="'+(-doc.w*2)+'" max="'+doc.w*3+'" data-key="x" value="'+n(l.x)+'"></label><label>Y<input type="number" min="'+(-doc.h*2)+'" max="'+doc.h*3+'" data-key="y" value="'+n(l.y)+'"></label></div>'+
 '<div class="row"><button data-act="cx">水平居中</button><button data-act="cy">垂直居中</button><span id="extent"></span></div>'+
 r('size','大小 px',4,Math.max(3200,Math.round(Math.max(doc.w,doc.h)*2)))+r('sx','宽度 %',10,350)+r('sy','高度 %',10,350)+
 r('bend','弧度 %',-180,180)+r('angle','旋转 °',-180,180,.1)+(arcKind(a)?r('thick','线宽 %',20,250):'')+(l.id==='A11'?r('ramSize','羊纹 %',55,125):'')+
 '<h3>设色</h3>'+r('alpha','不透明度 %',0,100)+
 '<select id="mode" aria-label="设色方式"><option value="original">原色</option><option value="mono">统一单色</option><option value="tint">分色调整 · 保留明暗</option></select><div id="palette"></div>'+
 '<div class="row">'+['#fad08a','#fff1d9','#ffac77','#e83f23','#9d1d12','#144849','#25201c'].map(c=>'<button data-swatch="'+c+'" class="sw" title="统一为 '+c+'" style="background:'+c+'"></button>').join('')+'<button class="text" data-act="orig">恢复原色</button></div>'+
 '<p>弧度为 0 时展平，正负值控制弯曲方向。方向键微调位置，按住 Shift 每次移动 10 px。</p>'
 $('#mode').value=l.mode;palette()
}
function palette(){
 const l=live()
 let colors=l.mode==='tint'&&l.id[0]==='C'?[['ink','金'],['snow','白'],['apricot','杏'],['red','朱']]:[['ink',l.mode==='tint'?'基色':'自选颜色']]
 $('#palette').innerHTML=colors.map(([k,t])=>'<label><input type="color" data-key="'+k+'" value="'+l[k]+'">'+t+'</label>').join('')
}
function syncFields(){
 let l=live();if(!l)return
 qa('[data-key]').forEach(el=>{if(el!==document.activeElement)el.value=typeof l[el.dataset.key]==='number'?n(l[el.dataset.key]):l[el.dataset.key]})
 for(let k of ['fx','fy'])$('[data-act="'+k+'"]').classList.toggle('on',l[k])
 const m=geom(l);$('#extent').textContent=Math.round(m.w)+' × '+Math.round(m.h)
}
function layout(){
 const st=$('#stage'),pad=parseFloat(getComputedStyle(st).padding)*2
 const z=Math.max(.0001,Math.min((st.clientWidth-pad)/doc.w,(st.clientHeight-pad)/doc.h))*zoom
 Object.assign($('#well').style,{width:doc.w*z+'px',height:doc.h*z+'px'})
 $('#fit').textContent=zoom===1?'适应':Math.round(zoom*100)+'%'
}
function paint(){
 const parent=$('#items'),bg=$('#reference')
 $('#canvas').style.backgroundColor=doc.bg
 if(doc.image){if(bg.getAttribute('src')!==doc.image)bg.src=doc.image}else bg.removeAttribute('src')
 $('#paper').value=doc.bg;$('#removeBg').hidden=!doc.image
 $('#dimensions').textContent=doc.w+' × '+doc.h
 $('#guidelines').style.display=guides&&!clean?'block':'none'
 $('#guides').classList.toggle('on',guides);$('#clean').classList.toggle('on',clean)
 $('#clean').textContent=clean?'返回编辑':'预览'
 $('#pick').hidden=true
 const keep=new Set()
 for(let l of doc.layers){
  const info=shape(l),{w,h}=geom(l),node=$('#layer-'+l.uid)||document.createElement('img')
  node.id='layer-'+l.uid;node.className='item';node.alt=lib[l.id].name;node.draggable=false;node.dataset.uid=l.uid
  if(node.__shape!==info){
   setImage(node,info.src);node.__shape=info
   const thumb=$('#layers [data-uid="'+l.uid+'"] img');if(thumb)setImage(thumb,info.src)
  }
  const pos={left:l.x/doc.w*100+'%',top:l.y/doc.h*100+'%',width:w/doc.w*100+'%',height:h/doc.h*100+'%',transform:'translate(-50%,-50%) rotate('+l.angle+'deg)'}
  if(visibleSide(l)){Object.assign($('#pick').style,pos);$('#pick').hidden=false}
  node.hidden=!l.visible
  Object.assign(node.style,{...pos,opacity:l.alpha/100,transform:pos.transform+' scale('+(l.fx?-1:1)+','+(l.fy?-1:1)+')'})
  if(parent.children[keep.size]!==node)parent.insertBefore(node,parent.children[keep.size]||null)
  keep.add(node)
 }
 for(const node of [...parent.children])if(!keep.has(node)){URL.revokeObjectURL(node.src);node.remove()}
 syncFields()
}
function queue(){cancelAnimationFrame(queued);queued=requestAnimationFrame(paint)}
function refresh(){drawStack();controls();buttons();layout();paint()}
function op(k,uid=doc.active){
 if(k==='select')return select(uid)
 const arr=doc.layers,i=arr.findIndex(l=>l.uid===uid),l=arr[i]
 if(!l)return
 remember()
 if(k==='up'||k==='down'){arr.splice(i,1);arr.splice(limit(i+(k==='up'?1:-1),0,arr.length),0,l)}
 if(k==='show')l.visible=!l.visible
 if(k==='delete'){arr.splice(i,1);doc.active=arr[Math.min(i,arr.length-1)]?.uid||null}
 if(k==='copy'){const item={...l,uid:++serial,x:l.x+Math.round(doc.w*.035),y:l.y+Math.round(doc.h*.035),visible:true};arr.splice(i+1,0,item);doc.active=item.uid}
 if(k==='reset')arr[i]={...fresh(l.id),uid:l.uid,x:l.x,y:l.y}
 if(k==='cx')l.x=doc.w/2
 if(k==='cy')l.y=doc.h/2
 if(k==='fx'||k==='fy')l[k]=!l[k]
 if(k==='orig')l.mode='original'
 refresh()
}
$('#tags').onclick=e=>{if(e.target.dataset.cat){category=e.target.dataset.cat;library()}}
$('#search').oninput=()=>{if($('#search').value)category='全部';library()}
$('#series').onchange=library
$('#shelf').onclick=e=>{const t=e.target.closest('[data-add]');if(t)add(t.dataset.add)}
$('#layers').onclick=e=>{const t=e.target.closest('[data-do]');if(t)op(t.dataset.do,+t.closest('article').dataset.uid)}
$('#controls').onclick=e=>{
 const {act,swatch}=e.target.dataset
 if(act)op(act)
 if(swatch){remember();Object.assign(live(),{ink:swatch,mode:'mono'});refresh()}
}
let modifying=null
$('#controls').oninput=e=>{
 const el=e.target,l=live(),k=el.dataset.key
 if(!l||!k||!el.value)return
 if(modifying!==el){remember();modifying=el}
 if(el.type==='color'){
  if(l.mode==='original'){l.mode='mono';$('#mode').value='mono'}
  l[k]=el.value
 }else l[k]=limit(+el.value,+el.min,+el.max)
 queue()
}
$('#controls').onchange=e=>{
 modifying=null
 if(e.target.id==='mode'){remember();live().mode=e.target.value;palette();paint()}
 else if(e.target.type==='number')e.target.value=n(live()[e.target.dataset.key])
}
$('#paper').oninput=e=>{if(modifying!==e.target)remember();modifying=e.target;doc.bg=e.target.value;paint()}
$('#paper').onchange=()=>modifying=null
$('#undo').onclick=()=>restore(undo,redo);$('#redo').onclick=()=>restore(redo,undo)
$('#clear').onclick=()=>$('#confirm').showModal()
$('#confirmed').onclick=()=>{remember();doc.layers=[];doc.active=null;$('#confirm').close();refresh()}
$('#clean').onclick=()=>{clean=!clean;paint()}
$('#guides').onclick=()=>{guides=!guides;paint()}
$('#minus').onclick=()=>{zoom=limit(zoom/1.25,.4,6);layout()}
$('#plus').onclick=()=>{zoom=limit(zoom*1.25,.4,6);layout()}
$('#fit').onclick=()=>{zoom=1;layout()}
new ResizeObserver(layout).observe($('#stage'))
const cursor=e=>{const b=$('#canvas').getBoundingClientRect();return [(e.clientX-b.left)*doc.w/b.width,(e.clientY-b.top)*doc.h/b.height]}
$('#well').onpointerdown=e=>{
 if(clean||e.button!==0||gesture)return
 const handle=['move','scale','rotate'].includes(e.target.id)
 let uid=handle?doc.active:+e.target.dataset.uid
 if(!uid){select(null);return}
 e.preventDefault()
 if(uid!==doc.active)select(uid)
 const [x,y]=cursor(e),l=live()
 gesture={...l,startX:x,startY:y,kind:handle?e.target.id:'drag',pointer:e.pointerId,started:false}
 $('#well').setPointerCapture(e.pointerId)
}
$('#well').onpointermove=e=>{
 const d=gesture,l=live()
 if(!d||e.pointerId!==d.pointer||!l)return
 const [x,y]=cursor(e)
 if(!d.started){remember();d.started=true}
 if(d.kind==='scale')l.size=limit(Math.round(d.size*Math.hypot(x-d.x,y-d.y)/Math.max(.1,Math.hypot(d.startX-d.x,d.startY-d.y))),4,+$('[data-key=size]').max)
 else if(d.kind==='rotate'){
  const delta=Math.atan2(y-d.y,x-d.x)-Math.atan2(d.startY-d.y,d.startX-d.x)
  l.angle=n((d.angle+delta*180/Math.PI+900)%360-180)
 }else{
  l.x=limit(Math.round(d.x+x-d.startX),-doc.w*2,doc.w*3);l.y=limit(Math.round(d.y+y-d.startY),-doc.h*2,doc.h*3)
  if(guides){if(Math.abs(l.x-doc.w/2)<doc.w*.007)l.x=doc.w/2;if(Math.abs(l.y-doc.h/2)<doc.h*.007)l.y=doc.h/2}
 }
 queue()
}
$('#well').onlostpointercapture=$('#well').onpointercancel=$('#well').onpointerup=()=>gesture=null
window.addEventListener('keydown',e=>{
 if($('dialog[open]')||gesture||['INPUT','SELECT'].includes(e.target.tagName))return
 const ctrl=e.metaKey||e.ctrlKey,key=e.key.toLowerCase()
 if(ctrl&&key==='z'){e.preventDefault();$(e.shiftKey?'#redo':'#undo').click();return}
 if(key==='escape'){clean=false;select(null);return}
 if(!live()||clean)return
 if(ctrl&&key==='d'){e.preventDefault();op('copy')}
 if(['backspace','delete'].includes(key)){e.preventDefault();op('delete')}
 if(key.startsWith('arrow')){
  e.preventDefault();if(!e.repeat)remember()
  const sign=key==='arrowleft'||key==='arrowup'?-1:1
  live()[key==='arrowleft'||key==='arrowright'?'x':'y']+=sign*(e.shiftKey?10:1);paint()
 }
})
function resize(w,h){
 const z=Math.min(w/doc.w,h/doc.h)
 for(const l of doc.layers){l.x=n(l.x*w/doc.w);l.y=n(l.y*h/doc.h);l.size=Math.max(4,n(l.size*z))}
 doc.w=w;doc.h=h;zoom=1;refresh()
}
$('#dimensions').onclick=()=>{$('#wid').value=doc.w;$('#hei').value=doc.h;$('#board').showModal()}
qa('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close())
qa('[data-size]').forEach(b=>b.onclick=()=>{const [w,h]=b.dataset.size.split(',');$('#wid').value=w;$('#hei').value=h})
$('#resizeForm').onsubmit=e=>{e.preventDefault();remember();resize(+$('#wid').value,+$('#hei').value);$('#board').close()}
const readFile=file=>new Promise((yes,no)=>{const r=new FileReader;r.onload=()=>yes(r.result);r.onerror=no;r.readAsDataURL(file)})
async function decode(url){const im=new Image;im.src=url;await im.decode();return im}
const allowed=/^data:image\/(png|jpeg|webp|gif|avif);base64,/i
async function upload(f){
 if(!f)return
 try{
 const url=await readFile(f);if(!allowed.test(url))throw Error()
 const im=await decode(url)
 if(im.naturalWidth>12000||im.naturalHeight>12000) return message('图片长边需在 12000 px 以内')
 remember();doc.image=url;resize(im.naturalWidth,im.naturalHeight)
 message('底图已铺满画布，仅在本机使用')
 }catch{message('请选择可读取的 PNG、JPEG 或 WebP 图片')}
}
$('#upload').onclick=()=>$('#file').click()
$('#file').onchange=e=>{upload(e.target.files[0]);e.target.value=''}
$('#removeBg').onclick=()=>{remember();doc.image='';refresh()}
$('#stage').ondragover=e=>e.preventDefault()
$('#stage').ondrop=e=>{e.preventDefault();upload(e.dataTransfer.files[0])}
function download(blob,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),40000)
}
$('#save').onclick=()=>download(new Blob([JSON.stringify({edition:'35',ornamentRevision:45,doc})],{type:'application/json'}),'小纹饰方案_含底图.json')
$('#load').onclick=()=>$('#project').click()
$('#project').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;e.target.value=''
 try{
 const data=JSON.parse(await f.text()),d=data.doc
 function valid(v){if(!v)throw Error()}
 valid(data.edition==='35'&&Number.isInteger(d.w)&&Number.isInteger(d.h)&&d.w>0&&d.h>0&&d.w<=12000&&d.h<=12000&&Array.isArray(d.layers))
 const color=s=>typeof s==='string'&&/^#[0-9a-f]{6}$/i.test(s)
 valid(color(d.bg)&&typeof d.image==='string'&&(!d.image||allowed.test(d.image)))
 if(d.image)await decode(d.image)
 const ids=new Set()
 let replaced=false
 for(const l of d.layers){
  const legacy=l.id
  if((data.ornamentRevision??0)<45&&['B17','B21','B22','B23'].includes(legacy)){
   if(legacy!=='B21')replaced=true
   l.id='B17'
  }
  valid(typeof l.id==='string'&&Object.hasOwn(lib,l.id)&&Number.isSafeInteger(l.uid)&&l.uid>0&&!ids.has(l.uid))
  ids.add(l.uid)
  valid(['original','tint','mono'].includes(l.mode)&&[l.ink,l.snow,l.apricot,l.red].every(color))
  valid([l.fx,l.fy,l.visible].every(x=>typeof x==='boolean'))
  l.ramSize??=100;valid(Number.isFinite(l.ramSize)&&l.ramSize>=55&&l.ramSize<=125)
  valid([l.x,l.y,l.size,l.angle,l.sx,l.sy,l.bend,l.thick,l.alpha].every(v=>Number.isFinite(v)&&Math.abs(v)<=100000))
  valid(l.size>0&&l.sx>0&&l.sy>0&&l.thick>0&&Math.abs(l.bend)<=180)
  if(l.id==='B07'&&(data.ornamentRevision??0)<44)l.id='B14'
  // Old B21 projects used the cropped 266 x 326 artwork. Keep the old
  // visible region at the same scale and position when loading a saved file.
  if(legacy==='B21'&&data.b21Full!==true){
   const dx=-68.5*l.size/326*l.sx/100*(l.fx?-1:1),theta=l.angle*Math.PI/180
   l.x=n(l.x+dx*Math.cos(theta));l.y=n(l.y+dx*Math.sin(theta))
   l.size=n(l.size*403/326)
  }
 }
 valid(d.active===null||ids.has(d.active))
 remember();doc=d;serial=Math.max(serial,...ids);zoom=1;clean=false;refresh();message(replaced?'已恢复方案，旧款烟花已换为 B17 金柳垂辉':'已恢复方案')
 }catch{message('方案文件不完整，请选择本编辑器保存的 JSON 文件')}
}

let format='png',busy=false
const dialog=$('#download'),report=$('#report')
function chosen(){const set=new Set(qa('#list input:checked').map(i=>+i.value));return doc.layers.filter(l=>set.has(l.uid))}
function outputUI(){
 const ls=chosen(),s=$('#scope').value,pack=ls.length>1&&['tight','full'].includes(s)
 if(s==='proof')format='png'
 qa('[data-fmt]').forEach(b=>{b.classList.toggle('on',b.dataset.fmt===format);b.disabled=b.dataset.fmt==='svg'&&s==='proof'})
 $('#explain').textContent={tight:'按每件纹饰的实际轮廓裁切，保留颜色、变形和旋转。',full:'每件各占一张同尺寸透明画布。放进 Canva 铺满页面即可对位。',merge:'将所选纹饰按当前顺序叠放，导出一张透明画布。',proof:'包含底色和上传的底图。仅在本机合成 PNG。'}[s]
 const r=+$('#ratio').value
 report.textContent='已选 '+ls.length+' 件　'+(s==='tight'?'每件单独裁切':doc.w*r+' × '+doc.h*r+' px')+(pack?'　ZIP':'')
 $('#go').textContent=(pack?'打包下载 ':'下载 ')+format.toUpperCase()+(pack?' · ZIP':'')
 $('#go').disabled=busy||!ls.length
}
$('#export').onclick=()=>{
 $('#list').innerHTML=doc.layers.slice().reverse().map(l=>'<label><input type="checkbox" value="'+l.uid+'" '+(l.visible?'checked':'')+'>'+l.id+'　'+lib[l.id].name+'<small>'+(l.visible?'':'隐藏 · ')+'图层 '+l.uid+'</small></label>').join('')
 outputUI();dialog.showModal()
}
for(const id of ['all','only','visible'])$('#'+id).onclick=()=>{
 for(const c of qa('#list input'))c.checked=id==='all'||(id==='only'?+c.value===doc.active:doc.layers.find(l=>l.uid===+c.value).visible)
 outputUI()
}
qa('[data-fmt]').forEach(el=>el.onclick=()=>{format=el.dataset.fmt;outputUI()})
dialog.onchange=outputUI
dialog.oncancel=e=>{if(busy)e.preventDefault()}
function measure(body,l){
 const host=document.createElementNS('http://www.w3.org/2000/svg','svg')
 host.style.cssText='position:fixed;left:-100000px;top:-100000px;visibility:hidden;width:1px;height:1px'
 host.innerHTML='<g>'+body+'</g>';document.body.appendChild(host)
 const b=host.firstChild.getBBox();host.remove()
 const margin=Math.max(1,Math.max(b.width,b.height)*.035)
 return [b.x-margin,b.y-margin,b.width+2*margin,b.height+2*margin]
}
async function raster(body,box,w,h,proof=false){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high'
 if(proof){
  g.fillStyle=doc.bg;g.fillRect(0,0,w,h)
  if(doc.image){const im=await decode(doc.image),scale=Math.min(w/im.width,h/im.height)
   g.drawImage(im,(w-im.width*scale)/2,(h-im.height*scale)/2,im.width*scale,im.height*scale)}
 }
 const url=URL.createObjectURL(xmlBlob(svg(body,box,w,h)))
 try{const im=await decode(url);g.drawImage(im,0,0,w,h)}finally{URL.revokeObjectURL(url)}
 return c
}
async function tightBox(l,body){
 const bounds=measure(body,l),z=Math.min(5,2048/Math.max(...bounds.slice(2)))
 const w=Math.max(1,Math.ceil(bounds[2]*z)),h=Math.max(1,Math.ceil(bounds[3]*z))
 const c=await raster(body.replace('opacity="'+l.alpha/100+'"','opacity="1"'),bounds,w,h)
 const p=c.getContext('2d').getImageData(0,0,w,h).data
 c.width=1;c.height=1
 let left=w,right=-1,top=h,bottom=-1
 for(let i=3;i<p.length;i+=4)if(p[i]){
 const j=(i-3)/4,x=j%w,y=(j-x)/w
 if(x<left)left=x;if(x>right)right=x;if(y<top)top=y;if(y>bottom)bottom=y
 }
 if(right<left)throw Error('未能测量该纹饰，请尝试全幅对位')
 const px=bounds[2]/w,py=bounds[3]/h
 // Round each edge outwards, with one full output pixel of transparent bleed.
 const x0=Math.floor(bounds[0]+(left-2)*px)-1,y0=Math.floor(bounds[1]+(top-2)*py)-1
 const x1=Math.ceil(bounds[0]+(right+3)*px)+1,y1=Math.ceil(bounds[1]+(bottom+3)*py)+1
 return [x0,y0,x1-x0,y1-y0]
}
async function output(layers,scope,fmt,ratio){
 const body=layers.map(markup).join('')
 const b=scope==='tight'?await tightBox(layers[0],body):[0,0,doc.w,doc.h]
 const w=Math.ceil(b[2]*ratio),h=Math.ceil(b[3]*ratio)
 if(fmt==='svg')return xmlBlob(svg(body,b,w,h))
 if(w*h>59000000||Math.max(w,h)>14500)throw Error('PNG 尺寸过大，请降低倍率或改用 SVG。')
 const c=await raster(body,b,w,h,scope==='proof')
 const blob=await new Promise(done=>c.toBlob(done,'image/png'));c.width=c.height=1
 if(!blob)throw Error('当前浏览器无法导出这个尺寸，请降低倍率。')
 return blob
}
$('#go').onclick=async()=>{
 if(busy)return
 const scope=$('#scope').value,r=+$('#ratio').value,fmt=format,ls=chosen()
 const tasks=['tight','full'].includes(scope)?ls.map(l=>[l]):[ls]
 busy=true;dialog.querySelectorAll('input,button,select').forEach(b=>b.disabled=true)
 try{
 const files=[]
 for(let i=0;i<tasks.length;i++){
 const task=tasks[i],l=task[0]
 report.textContent='正在处理 '+(i+1)+' / '+tasks.length+' …'
 const label=scope==='proof'?'试排预览':scope==='merge'?'透明纹饰层':l.id+'_'+lib[l.id].name+'_图层'+l.uid
 files.push([label+'.'+fmt,await output(task,scope,fmt,r)])
 }
 if(files.length===1)download(files[0][1],files[0][0])
 else download(await zip(files),'小纹饰_'+files.length+'件_'+fmt.toUpperCase()+'.zip')
 dialog.close();message('已生成下载文件')
 }catch(err){console.error(err);setTimeout(()=>report.textContent=err.message,30)}
 finally{busy=false;dialog.querySelectorAll('input,button,select').forEach(b=>b.disabled=false);outputUI()}
}
thumb($('#seal'),lib.A10)
library();add('A11',true)

}
