
const SVC='02a6c0d0-0451-4000-b000-fb3210111989', CHR='02a6c0d1-0451-4000-b000-fb3210111989';
const KEY='planownik.v1',KEY2='planownik.v2';
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fm=(v,d=2)=>(Math.round(v*10**d)/10**d).toFixed(d).replace('.',',');
const pn=s=>{const v=parseFloat(String(s).replace(',','.').replace(/[^\d.\-]/g,''));return isFinite(v)?v:NaN};
const L=i=>i<26?String.fromCharCode(65+i):'Z'+(i-25);
const uid=()=>Math.random().toString(36).slice(2,9);
const rect=(a,b)=>[{l:a,a:90},{l:b,a:90},{l:a,a:90},{l:b,a:90}];
const isRect=r=>r.walls.length===4&&r.walls.every(w=>Math.abs(w.a-90)<0.01);
const linked=r=>isRect(r)&&(r.link!==undefined?r.link:Math.abs(r.walls[0].l-r.walls[2].l)<0.005&&Math.abs(r.walls[1].l-r.walls[3].l)<0.005);
function setLen(r,i,v){const lk=linked(r);r.walls[i].l=v;if(lk){r.walls[(i+2)%4].l=v;r.link=true}}
const nextWall=(r,i)=>linked(r)?[1,0,3,2][i]:(i+1)%r.walls.length;
const r3=v=>Math.round(v*1000)/1000;
const isOut=r=>r.kind==='out';
const inRooms=p=>p.rooms.filter(r=>!isOut(r));

function sample(){return{id:uid(),name:'Przykładowe mieszkanie',h:2.6,wt:0.12,rooms:[
 {id:uid(),name:'Salon',x:0,y:0,rot:0,walls:rect(5.2,4.1),open:[{w:0,t:'win',o:1.6,wd:1.8,ht:1.5},{w:2,t:'door',o:0.4,wd:0.9,ht:2.0}]},
 {id:uid(),name:'Sypialnia',x:5.32,y:0,rot:0,walls:rect(3.6,3.4),open:[{w:0,t:'win',o:0.9,wd:1.4,ht:1.5},{w:3,t:'door',o:0.3,wd:0.8,ht:2.0}]},
 {id:uid(),name:'Kuchnia',x:0,y:4.22,rot:0,walls:rect(2.8,2.6),open:[{w:2,t:'win',o:0.8,wd:1.2,ht:1.4}]},
 {id:uid(),name:'Łazienka',x:2.92,y:4.22,rot:0,walls:rect(2.4,1.8),open:[{w:0,t:'door',o:1.3,wd:0.8,ht:2.0}]}
],sel:null,sample:true}}
// projekt: wysokość wspólna (p.h), grubość ścian działowych w metrach (p.wt); pokój może mieć własne r.h
function normProj(p){if(!p.id)p.id=uid();if(!Array.isArray(p.rooms))p.rooms=[];
  if(p.h===undefined){const c={};p.rooms.forEach(r=>{if(r.h>0)c[r.h]=(c[r.h]||0)+1});const top=Object.keys(c).sort((x,y)=>c[y]-c[x])[0];p.h=top?+top:2.6;p.rooms.forEach(r=>{if(r.h!==undefined&&Math.abs(r.h-p.h)<0.0005)delete r.h})}
  if(p.wt===undefined)p.wt=0.12;if(!p.sel&&p.rooms[0])p.sel=p.rooms[0].id;return p}
function normStore(d){if(d&&Array.isArray(d.projects)){d.projects.forEach(normProj);if(!d.deleted||Array.isArray(d.deleted))d.deleted={};return d}
  if(d&&Array.isArray(d.rooms)){const p=normProj(d);return{v:2,ts:p.ts||0,cur:p.id,projects:[p]}}return null}
let S=null;try{S=normStore(JSON.parse(localStorage.getItem(KEY2)))}catch(e){}
if(!S){try{S=normStore(JSON.parse(localStorage.getItem(KEY)))}catch(e){}}
if(!S){const p=sample();S={v:2,ts:0,cur:p.id,projects:[p]}}
// jednorazowo: przenieś projekty z wersji testowej (nowsze wersje projektów wygrywają)
try{if(!localStorage.getItem('planownik.testMerged')){const T=normStore(JSON.parse(localStorage.getItem('planownik.v2-test')||'null'));
  if(T){let n=0;for(const p of T.projects){if(p.sample)continue;const i=S.projects.findIndex(x=>x.id===p.id);if(i<0){S.projects.push(p);n++}else if((p.ts||0)>(S.projects[i].ts||0)){S.projects[i]=p;n++}}
    if(n){S.projects=S.projects.filter(p=>!p.sample||S.projects.every(q=>q.sample));S.ts=Date.now();try{localStorage.setItem(KEY2,JSON.stringify(S))}catch(e){}}}
  localStorage.setItem('planownik.testMerged','1')}}catch(e){}
let P=S.projects.find(p=>p.id===S.cur)||S.projects[0];
let view=S.projects.length>1?'home':'proj';
let mode='flat', selWall=0, undo=[], redo=[];
const V={s:80,cx:0,cy:0};
const cv=$('#cv');
const Hh=r=>r.h!==undefined?r.h:P.h;

const cur=()=>P.rooms.find(r=>r.id===P.sel)||null;
function persist(ns){try{localStorage.setItem(KEY2,JSON.stringify(S))}catch(e){}queueFile();if(!ns)queueSync()}
function save(){P.ts=S.ts=Date.now();persist()}
function mark(){undo.push(JSON.stringify(P));if(undo.length>150)undo.shift();redo=[];if(P.sample){P.sample=false}}
function setP(np){const i=S.projects.findIndex(x=>x.id===P.id);if(i>=0)S.projects[i]=np;else S.projects.push(np);P=np}
function restore(s){setP(JSON.parse(s));save();clampWall();all()}
function clampWall(){const r=cur();if(!r||selWall>=r.walls.length)selWall=0}
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2200)}

// ---------- geometria ----------
function geo(r){
  let x=0,y=0,h=0;const pts=[[0,0]],hd=[];
  for(const w of r.walls){hd.push(h);const a=h*Math.PI/180;x+=w.l*Math.cos(a);y+=w.l*Math.sin(a);pts.push([x,y]);h+=180-w.a}
  const n=r.walls.length,gap=n?Math.hypot(pts[n][0],pts[n][1]):0;
  let a2=0,cx=0,cy=0;
  for(let i=0;i<=n;i++){const p=pts[i],q=pts[(i+1)%(n+1)],c=p[0]*q[1]-q[0]*p[1];a2+=c;cx+=(p[0]+q[0])*c;cy+=(p[1]+q[1])*c}
  const area=Math.abs(a2)/2;
  const cen=Math.abs(a2)>1e-9?[cx/(3*a2),cy/(3*a2)]:[pts.reduce((s,p)=>s+p[0],0)/pts.length,pts.reduce((s,p)=>s+p[1],0)/pts.length];
  return{pts,hd,gap,area,sgn:a2<0?-1:1,cen};
}
function tf(r,local){if(local)return p=>p;const t=r.rot*Math.PI/180,c=Math.cos(t),s=Math.sin(t);return p=>[p[0]*c-p[1]*s+r.x,p[0]*s+p[1]*c+r.y]}
function wverts(r){const g=geo(r),f=tf(r);return g.pts.slice(0,r.walls.length).map(f)}
function stats(r){const g=geo(r),per=r.walls.reduce((s,w)=>s+w.l,0)+(g.gap>0.005?g.gap:0),op=r.open.reduce((s,o)=>s+o.wd*o.ht,0);
  return{area:g.area,per,wallA:Math.max(0,per*Hh(r)-op),vol:g.area*Hh(r),gap:g.gap}}
const nAng=a=>{a=((a+180)%360+360)%360-180;return a};

// ---------- rysowanie SVG ----------
function roomSVG(r,o,local){
  const g=geo(r),f=tf(r,local),n=r.walls.length,P2=g.pts.map(f),fs=o.fpx/o.px,fsS=fs*0.9;
  const sel=r.id===o.sel, room=o.mode==='room', hl=room||sel, lk=linked(r), pc=i=>lk&&hl&&!o.print?' p'+(i%2):'';
  let s=`<g class="rm${sel&&!room?' sel':''}${isOut(r)?' out':''}" ${room?'':`data-room="${r.id}"`}>`;
  s+=`<polygon class="fl" points="${P2.map(p=>p.join(',')).join(' ')}"/>`;
  if(!o.thumb)for(const fu of r.furn||[])s+=furnSVG(fu,r,local,o);
  const dash=isOut(r)?` stroke-dasharray="${8/o.px} ${5/o.px}" style="vector-effect:none;stroke-width:${2.5/o.px}"`:'';
  for(let i=0;i<n;i++){const p=P2[i],q=P2[i+1];
    s+=`<line${dash} class="w${pc(i)}${hl&&i===o.selWall?' on':''}" x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"/>`;
    if(hl&&!o.print) s+=`<line class="hit" data-wall="${i}" x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"/>`}
  if(g.gap>0.005){const p=P2[n],q=P2[0];s+=`<line class="gapl" stroke-dasharray="${6/o.px} ${4/o.px}" x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"/>`}
  let oh='';
  r.open.forEach((op,j)=>{if(op.w>=n)return;const p=P2[op.w],q=P2[op.w+1],L0=r.walls[op.w].l||1;
    const ux=(q[0]-p[0])/L0,uy=(q[1]-p[1])/L0,a=[p[0]+ux*op.o,p[1]+uy*op.o],b=[p[0]+ux*(op.o+op.wd),p[1]+uy*(op.o+op.wd)];
    const nx=-uy*g.sgn,ny=ux*g.sgn; // do środka
    s+=`<line class="og" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`;
    if(op.t==='win'){const d=0.05;s+=`<line class="wi" x1="${a[0]+nx*d}" y1="${a[1]+ny*d}" x2="${b[0]+nx*d}" y2="${b[1]+ny*d}"/><line class="wi" x1="${a[0]-nx*d}" y1="${a[1]-ny*d}" x2="${b[0]-nx*d}" y2="${b[1]-ny*d}"/>`}
    else{const rgt=g.sgn>0?b:a,lft=g.sgn>0?a:b,H=op.hg==='R'?rgt:lft,Ee=op.hg==='R'?lft:rgt,k=op.out?-1:1,
      lf=[H[0]+nx*op.wd*k,H[1]+ny*op.wd*k],lx=lf[0]-H[0],ly=lf[1]-H[1],ex=Ee[0]-H[0],ey=Ee[1]-H[1],cr=lx*ey-ly*ex;
      const dp=`M${H[0]} ${H[1]}L${lf[0]} ${lf[1]}A${op.wd} ${op.wd} 0 0 ${cr>0?1:0} ${Ee[0]} ${Ee[1]}`;
      s+=`<path class="dr" d="${dp}"/>`;if(hl&&!o.print)oh+=`<path class="dhit" data-op="${j}" d="${dp}Z"/>`}
    if(hl&&!o.print)oh+=`<line class="ohit" data-op="${j}" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`});
  const xs=P2.map(p=>p[0]),ys=P2.map(p=>p[1]),bw=Math.max(...xs)-Math.min(...xs),bh=Math.max(...ys)-Math.min(...ys);
  const at=`${fm(g.area)} m²`,tw=Math.max(r.name.length*0.62*1.15,at.length*0.55*0.95)*fs,vert=tw>bw*0.85&&bh>bw,tight=!room&&vert&&bw*o.px<o.fpx*4.8;
  if(!o.thumb)for(let i=0;i<n;i++){const p=P2[i],q=P2[i+1],dx=q[0]-p[0],dy=q[1]-p[1],len=Math.hypot(dx,dy);if(len<1e-6)continue;
    let ang=Math.atan2(dy,dx)*180/Math.PI;if(ang>90)ang-=180;if(ang<=-90)ang+=180;
    const ox=dy/len*g.sgn,oy=-dx/len*g.sgn,off=room?fs*1.1:-fsS*1.1,tt=tight&&Math.abs(dy)>Math.abs(dx)?0.28:0.5,m=[p[0]+dx*tt+ox*off,p[1]+dy*tt+oy*off];
    const t=`${L(i)}  ${fm(r.walls[i].l)}`;
    s+=`<text class="dim${pc(i)}${hl&&i===o.selWall?' on':''}" font-size="${room?fs:fsS}" x="${m[0]}" y="${m[1]}" text-anchor="middle" dominant-baseline="middle" transform="rotate(${ang} ${m[0]} ${m[1]})">${t}</text>`}
  s+=oh;if(o.thumb)return s+'</g>';
  const c=f(g.cen),k=Math.min(1,bw*0.85/tw);
  if(vert){const t1=(r.name.length*0.62*1.15+at.length*0.55*0.95+1)*fs,k1=Math.min(1,bh*(tight?0.5:0.85)/t1);
    s+=`<text class="nm" font-size="${fs*1.15*k1}" x="${c[0]}" y="${c[1]}" text-anchor="middle" dominant-baseline="middle" transform="rotate(-90 ${c[0]} ${c[1]})">${esc(r.name)}<tspan class="ar" font-size="${fs*0.95*k1}" dx="${fs*0.6*k1}">${at}</tspan></text>`}
  else{s+=`<text class="nm" font-size="${fs*1.15*k}" x="${c[0]}" y="${c[1]-fs*0.2*k}" text-anchor="middle">${esc(r.name)}</text>`;
    s+=`<text class="ar" font-size="${fs*0.95*k}" x="${c[0]}" y="${c[1]+fs*1.05*k}" text-anchor="middle">${at}</text>`}
  return s+'</g>';
}
// powierzchnia po obrysie: pokoje + ściany działowe między nimi (domknięcie morfologiczne na siatce 1 cm)
const GC={};
function gross(p){const rs=inRooms(p),net=rs.reduce((s,r)=>s+geo(r).area,0),t=p.wt||0;if(!(t>0)||rs.length<2)return net;
  const key=t+'|'+JSON.stringify(rs.map(r=>[r.x,r.y,r.rot,r.walls]));if(GC[p.id]&&GC[p.id].k===key)return GC[p.id].v;
  const list=rs.map(r=>({r})),b=bounds(list),pad=t+0.05;let res=0.01,W,H;
  for(;;){W=Math.ceil((b[2]-b[0]+2*pad)/res);H=Math.ceil((b[3]-b[1]+2*pad)/res);if(W*H<=6e6)break;res*=1.5}
  const mk=(stroke)=>{const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.setTransform(1/res,0,0,1/res,-(b[0]-pad)/res,-(b[1]-pad)/res);
    x.lineJoin='miter';x.miterLimit=10;x.lineWidth=t;x.fillStyle=x.strokeStyle='#000';
    for(const{r}of list){const pts=wverts(r);x.beginPath();pts.forEach((q,i)=>i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]));x.closePath();x.fill();if(stroke)x.stroke()}
    const d=x.getImageData(0,0,W,H).data,m=new Uint8Array(W*H);for(let i=0;i<m.length;i++)m[i]=d[i*4+3]>127?1:0;return m};
  const M=mk(true),Rm=mk(false),k=Math.round(t/2/res);
  const erode=(m,n,len,stride,step)=>{const o=new Uint8Array(m.length),L=new Int32Array(len);
    for(let a=0;a<n;a++){const base=a*stride;let c=0;for(let i=0;i<len;i++){const j=base+i*step;c=m[j]?c+1:0;L[i]=c}
      c=0;for(let i=len-1;i>=0;i--){const j=base+i*step;c=m[j]?c+1:0;o[j]=L[i]>k&&c>k?1:0}}return o};
  const E1=erode(M,H,W,W,1),E2=erode(E1,W,H,1,W);let wall=0;for(let i=0;i<E2.length;i++)if(E2[i]&&!Rm[i])wall++;
  const v=net+wall*res*res;GC[p.id]={k:key,v};return v}

// ---------- meble ----------
const CAT=[
 {g:'Sypialnia',k:'bed90',n:'Łóżko 90×200',w:.9,d:2.05,t:'bed'},
 {g:'Sypialnia',k:'bed120',n:'Łóżko 120×200',w:1.2,d:2.05,t:'bed'},
 {g:'Sypialnia',k:'bed140',n:'Łóżko 140×200',w:1.4,d:2.05,t:'bed'},
 {g:'Sypialnia',k:'bed160',n:'Łóżko 160×200',w:1.6,d:2.05,t:'bed'},
 {g:'Szafy PAX',k:'pax50-58',n:'PAX 50, głęb. 58',w:.5,d:.58,t:'pax'},
 {g:'Szafy PAX',k:'pax75-58',n:'PAX 75, głęb. 58',w:.75,d:.58,t:'pax'},
 {g:'Szafy PAX',k:'pax100-58',n:'PAX 100, głęb. 58',w:1,d:.58,t:'pax'},
 {g:'Szafy PAX',k:'pax50-35',n:'PAX 50, głęb. 35',w:.5,d:.35,t:'pax'},
 {g:'Szafy PAX',k:'pax75-35',n:'PAX 75, głęb. 35',w:.75,d:.35,t:'pax'},
 {g:'Szafy PAX',k:'pax100-35',n:'PAX 100, głęb. 35',w:1,d:.35,t:'pax'},
 {g:'Salon',k:'sofa',n:'Sofa',w:2.1,d:.9,t:'sofa'},
 {g:'Salon',k:'sofaL',n:'Narożnik z szezlongiem',w:2.6,d:1.6,t:'sofaL'},
 {g:'Salon',k:'arm',n:'Fotel',w:.8,d:.8,t:'arm'},
 {g:'Salon',k:'ctsq',n:'Stolik kawowy kwadratowy',w:.7,d:.7,t:'tsq'},
 {g:'Salon',k:'ctr',n:'Stolik kawowy okrągły',w:.7,d:.7,t:'tround'},
 {g:'Jadalnia',k:'dsq',n:'Stół kwadratowy z 4 krzesłami',w:1.4,d:1.4,t:'dsq',tw:.8},
 {g:'Jadalnia',k:'dround',n:'Stół okrągły z 4 krzesłami',w:1.6,d:1.6,t:'dround',tw:1},
 {g:'Biuro',k:'desk',n:'Biurko z krzesłem',w:1.2,d:1.05,t:'desk'},
 {g:'Kuchnia METOD (dolne)',k:'m20',n:'Szafka METOD 20',w:.2,d:.6,t:'cab'},
 {g:'Kuchnia METOD (dolne)',k:'m30',n:'Szafka METOD 30',w:.3,d:.6,t:'cab'},
 {g:'Kuchnia METOD (dolne)',k:'m40',n:'Szafka METOD 40',w:.4,d:.6,t:'cab'},
 {g:'Kuchnia METOD (dolne)',k:'m60',n:'Szafka METOD 60',w:.6,d:.6,t:'cab'},
 {g:'Kuchnia METOD (dolne)',k:'m80',n:'Szafka METOD 80',w:.8,d:.6,t:'cab'},
 {g:'Kuchnia METOD (dolne)',k:'mcor',n:'Szafka narożna METOD 128×60',w:1.28,d:.6,t:'cabcor'},
 {g:'Kuchnia METOD (dolne)',k:'top',n:'Blat 186×63,5',w:1.86,d:.635,t:'top'},
 {g:'Kuchnia METOD (dolne)',k:'sink',n:'Zlew w szafce 80',w:.8,d:.6,t:'sink'},
 {g:'Kuchnia METOD (dolne)',k:'hob',n:'Płyta grzewcza w szafce 60',w:.6,d:.6,t:'hob'},
 {g:'Kuchnia METOD (dolne)',k:'dw',n:'Zmywarka w zabudowie 60',w:.6,d:.6,t:'dw'},
 {g:'Kuchnia METOD (dolne)',k:'dw45',n:'Zmywarka w zabudowie 45',w:.45,d:.6,t:'dw'},
 {g:'Kuchnia METOD (dolne)',k:'wmb',n:'Pralka w zabudowie 60',w:.6,d:.6,t:'wmb'},
 {g:'AGD',k:'wm',n:'Pralka wolnostojąca',w:.6,d:.6,t:'wm'},
 {g:'AGD',k:'dwf',n:'Zmywarka wolnostojąca 60',w:.6,d:.6,t:'dwf'},
 {g:'AGD',k:'dwf45',n:'Zmywarka wolnostojąca 45',w:.45,d:.6,t:'dwf'},
 {g:'AGD',k:'fridge',n:'Lodówka',w:.6,d:.65,t:'fridge'},
 {g:'Sypialnia',k:'bed130',n:'Łóżko 130×200',w:1.3,d:2.05,t:'bed',hide:true}];
const CATG=[...new Set(CAT.filter(c=>!c.hide).map(c=>c.g))];
const catOf=f=>CAT.find(c=>c.k===f.k)||{n:'Mebel',t:'box'};
let selFu=null;
const rq=a=>((Math.round(a)%360)+360)%360;
function fuBox(f){const q=rq(f.rot||0),sw=q===90||q===270,w=sw?f.d:f.w,d=sw?f.w:f.d;return{x0:f.x-w/2,x1:f.x+w/2,y0:f.y-d/2,y1:f.y+d/2,ax:q%90===0}}
function furnSVG(f,r,local,o){const c=catOf(f),T=tf(r,local),p=T([f.x,f.y]),ang=(local?0:r.rot)+(f.rot||0),w=f.w,d=f.d,x0=-w/2,y0=-d/2,x1=w/2,y1=d/2;
  const Rc=(x,y,ww,hh,cl='fb',rx=0)=>`<rect class="${cl}" x="${x}" y="${y}" width="${Math.max(ww,0.001)}" height="${Math.max(hh,0.001)}"${rx?` rx="${rx}"`:''}/>`;
  const Ci=(cx,cy,rr,cl='fb')=>`<circle class="${cl}" cx="${cx}" cy="${cy}" r="${rr}"/>`,Ln=(a,b,c2,d2)=>`<line class="fd" x1="${a}" y1="${b}" x2="${c2}" y2="${d2}"/>`;
  const Tx=(t,sz,yy=0)=>`<text class="ftx" x="0" y="${yy}" font-size="${sz}" text-anchor="middle" dominant-baseline="middle">${t}</text>`;
  const chair=(cx,cy,a)=>`<g transform="translate(${cx} ${cy}) rotate(${a})">${Rc(-.22,-.22,.44,.44,'fb',.05)}${Ln(-.2,-.17,.2,-.17)}</g>`;
  let g='';
  switch(c.t){
   case'bed':{g=Rc(x0,y0,w,d);const pw=w>=1.2?w/2-.09:w-.16;if(w>=1.2){g+=Rc(x0+.06,y0+.08,pw,.34,'fd2',.06)+Rc(.03,y0+.08,pw,.34,'fd2',.06)}else g+=Rc(x0+.08,y0+.08,pw,.34,'fd2',.06);g+=Ln(x0,y0+.55,x1,y0+.55)+Ln(x1-.35,y0+.55,x1,y0+.9);break}
   case'pax':g=Rc(x0,y0,w,d)+Ln(x0,y0,x1,y1)+Ln(x0,y1-.03,x1,y1-.03)+(w>.6?Ln(0,y1-.03,0,y1):'');break;
   case'sofa':g=Rc(x0,y0,w,d,'fb',.06)+Rc(x0,y0,w,.22,'fd2')+Rc(x0,y0,.18,d,'fd2')+Rc(x1-.18,y0,.18,d,'fd2');for(let i=1;i<3;i++)g+=Ln(x0+.18+(w-.36)*i/3,y0+.22,x0+.18+(w-.36)*i/3,y1);break;
   case'sofaL':{const cw=.9;g=(f.side==='L'?'<g transform="scale(-1 1)">':'<g>')+`<path class="fb" d="M${x0} ${y0}H${x1}V${y1}H${x1-cw}V${y0+.9}H${x0}Z"/>`+Rc(x0,y0,w,.22,'fd2')+Rc(x0,y0,.18,.9,'fd2')+Rc(x1-.18,y0,.18,d,'fd2')+Ln(x1-cw,y0+.9,x1-.18,y0+.9)+Ln(x0+.18+(w-cw-.18)/2,y0+.22,x0+.18+(w-cw-.18)/2,y0+.9)+'</g>';break}
   case'arm':g=Rc(x0,y0,w,d,'fb',.06)+Rc(x0,y0,w,.2,'fd2')+Rc(x0,y0,.15,d,'fd2')+Rc(x1-.15,y0,.15,d,'fd2');break;
   case'tsq':g=Rc(x0,y0,w,d,'fb',.02);break;
   case'tround':g=Ci(0,0,Math.min(w,d)/2);break;
   case'dsq':case'dround':{const tw=c.tw||.8,hh=tw/2+.07;g=chair(0,-hh,0)+chair(hh,0,90)+chair(0,hh,180)+chair(-hh,0,270)+(c.t==='dsq'?Rc(-tw/2,-tw/2,tw,tw,'fb',.02):Ci(0,0,tw/2));g=`<g transform="scale(${w/(tw+.6)} ${d/(tw+.6)})">${g}</g>`+Rc(x0,y0,w,d,'fghost');break}
   case'desk':g=chair(0,y0+.75,180)+Rc(x0,y0,w,.6,'fb',.02);break;
   case'cab':g=Rc(x0,y0,w,d)+Ln(x0,y1-.03,x1,y1-.03)+(w>=.3?Tx(Math.round(w*100),Math.min(.14,w*.45)):'');break;
   case'cabcor':g=Rc(x0,y0,w,d)+Ln(x0,y1-.03,x1,y1-.03)+`<path class="fd" d="M${x0+.6} ${y0}V${y1}M${x0} ${y0}L${x0+.6} ${y1}"/>`+Tx('128',.14,0);break;
   case'top':g=Rc(x0,y0,w,d,'ftop');break;
   case'sink':g=Rc(x0,y0,w,d)+Rc(x0+.08,y0+.12,w-.16,d-.2,'fd2',.06)+Ci(0,y0+.12+(d-.2)/2,.03,'fd')+Ci(0,y0+.06,.025,'fd');break;
   case'hob':{g=Rc(x0,y0,w,d);const ox=w/4,oy=d/4;g+=Ci(-ox,-oy,.09,'fd')+Ci(ox,-oy,.07,'fd')+Ci(-ox,oy,.07,'fd')+Ci(ox,oy,.09,'fd');break}
   case'dw':g=Rc(x0,y0,w,d)+Ln(x0,y1-.03,x1,y1-.03)+Tx('ZM',.14);break;
   case'wmb':g=Rc(x0,y0,w,d)+Ln(x0,y1-.03,x1,y1-.03)+Ci(0,.02,.2,'fd')+Tx('PR',.12,.02);break;
   case'wm':g=Rc(x0,y0,w,d)+Rc(x0,y0,w,.1,'fd2')+Ci(0,.05,.21,'fd');break;
   case'dwf':g=Rc(x0,y0,w,d)+Rc(x0,y0,w,.08,'fd2')+Tx('ZM',.13,.03);break;
   case'fridge':g=Rc(x0,y0,w,d)+Ln(x0,y1-.05,x1,y1-.05)+Tx('LOD',.13);break;
   default:g=Rc(x0,y0,w,d)}
  const sel=!o.print&&f.id===selFu;
  return`<g class="fu${sel?' fsel':''}" transform="translate(${p[0]} ${p[1]}) rotate(${ang})">${g}${o.print?'':`<rect class="fhit" data-fu="${f.id}" data-fr="${r.id}" x="${x0}" y="${y0}" width="${w}" height="${d}"/>`}</g>`}
function findFu(id){for(const r of P.rooms)for(const f of r.furn||[])if(f.id===id)return{r,f};return null}
function snapFu(r,f){const thr=SNAP/V.s,b=fuBox(f);if(!b.ax){f.x=Math.round(f.x*100)/100;f.y=Math.round(f.y*100)/100;clampFu(r,f);return}
  const g=geo(r),n=r.walls.length,bx={v:null,e:thr},by={v:null,e:thr},tryX=(dlt)=>{if(Math.abs(dlt)<bx.e){bx.e=Math.abs(dlt);bx.v=dlt}},tryY=(dlt)=>{if(Math.abs(dlt)<by.e){by.e=Math.abs(dlt);by.v=dlt}};
  const ov=(a0,a1,b0,b1)=>Math.min(a1,b1)-Math.max(a0,b0)>-thr;
  for(let i=0;i<n;i++){const p=g.pts[i],q=g.pts[i+1];
    if(Math.abs(p[0]-q[0])<1e-6&&ov(b.y0,b.y1,Math.min(p[1],q[1]),Math.max(p[1],q[1]))){tryX(p[0]-b.x0);tryX(p[0]-b.x1)}
    if(Math.abs(p[1]-q[1])<1e-6&&ov(b.x0,b.x1,Math.min(p[0],q[0]),Math.max(p[0],q[0]))){tryY(p[1]-b.y0);tryY(p[1]-b.y1)}}
  for(const o of r.furn||[]){if(o===f)continue;const c=fuBox(o);if(!c.ax)continue;
    if(ov(b.y0,b.y1,c.y0,c.y1)){tryX(c.x1-b.x0);tryX(c.x0-b.x1);tryX(c.x0-b.x0);tryX(c.x1-b.x1)}
    if(ov(b.x0,b.x1,c.x0,c.x1)){tryY(c.y1-b.y0);tryY(c.y0-b.y1);tryY(c.y0-b.y0);tryY(c.y1-b.y1)}}
  f.x=bx.v!==null?Math.round((f.x+bx.v)*1000)/1000:Math.round(f.x*100)/100;f.y=by.v!==null?Math.round((f.y+by.v)*1000)/1000:Math.round(f.y*100)/100;clampFu(r,f)}
function clampFu(r,f){const g=geo(r),xs=g.pts.map(p=>p[0]),ys=g.pts.map(p=>p[1]),b=fuBox(f),mx=Math.min(...xs),Mx=Math.max(...xs),my=Math.min(...ys),My=Math.max(...ys);
  if(b.x1-b.x0<=Mx-mx){if(b.x0<mx)f.x+=mx-b.x0;else if(b.x1>Mx)f.x-=b.x1-Mx}if(b.y1-b.y0<=My-my){if(b.y0<my)f.y+=my-b.y0;else if(b.y1>My)f.y-=b.y1-My}f.x=r3(f.x);f.y=r3(f.y)}
function futb(){const t=$('#futb'),h=selFu&&findFu(selFu);t.hidden=!h||view!=='proj';if(t.hidden)return;
  $('#futbN').textContent=catOf(h.f).n;$('#futbDel').hidden=mode!=='room';
  for(const[id,k]of[['#futbW','w'],['#futbD','d']]){const i=$(id);if(document.activeElement!==i)i.value=Math.round(h.f[k]*100)}
  const sl=catOf(h.f).t==='sofaL';$('#futbSide').hidden=!sl;if(sl)$('#futbSide').textContent='Szezlong: '+(h.f.side==='L'?'L':'P')}
// zmiana głębokości nie odsuwa mebla od ściany (tył zostaje na miejscu)
function setFuSize(f,k,v){if(k==='d'){const dd=(v-f.d)/2,a=(f.rot||0)*Math.PI/180;f.x=r3(f.x-dd*Math.sin(a));f.y=r3(f.y+dd*Math.cos(a))}f[k]=v}
// kopia mebla przyklejona bokiem (kolejna szafa lub szafka w rzędzie, tyłem do tej samej ściany)
function dupFu(r,f){const c={...f,id:uid()},along=[f.w,0],a=(f.rot||0)*Math.PI/180,v=[along[0]*Math.cos(a)-along[1]*Math.sin(a),along[0]*Math.sin(a)+along[1]*Math.cos(a)];
  const g=geo(r),xs=g.pts.map(p=>p[0]),ys=g.pts.map(p=>p[1]),inside=b=>b.x0>=Math.min(...xs)-1e-6&&b.x1<=Math.max(...xs)+1e-6&&b.y0>=Math.min(...ys)-1e-6&&b.y1<=Math.max(...ys)+1e-6;
  const free=b=>!(r.furn||[]).some(o=>{const q=fuBox(o);return Math.min(b.x1,q.x1)-Math.max(b.x0,q.x0)>0.01&&Math.min(b.y1,q.y1)-Math.max(b.y0,q.y0)>0.01});
  let ok=false;for(const sg of[1,-1]){c.x=r3(f.x+v[0]*sg);c.y=r3(f.y+v[1]*sg);const b=fuBox(c);if(inside(b)&&free(b)){ok=true;break}}
  if(!ok){c.x=r3(f.x+v[0]);c.y=r3(f.y+v[1])}r.furn.push(c);return c}
function bands(list,wt){if(!(wt>0))return'';return list.filter(({r})=>!isOut(r)).map(({r,local})=>{const g=geo(r),f=tf(r,local);return`<polygon class="wb" stroke-width="${wt}" points="${g.pts.map(f).map(p=>p.join(',')).join(' ')}"/>`}).join('')}
function listFor(m){return m==='flat'?P.rooms.map(r=>({r})):(cur()?[{r:cur(),local:true}]:[])}
function bounds(list){let a=[1e9,1e9,-1e9,-1e9];for(const{r,local}of list){const g=geo(r),f=tf(r,local);for(const p of g.pts.map(f)){a[0]=Math.min(a[0],p[0]);a[1]=Math.min(a[1],p[1]);a[2]=Math.max(a[2],p[0]);a[3]=Math.max(a[3],p[1])}}return a[0]>a[2]?null:a}
function occl(){const sh=document.querySelector('#side.open,#ed.open');if(!sh||!MOB.matches)return 0;const a=cv.getBoundingClientRect(),c=sh.getBoundingClientRect();return Math.max(0,Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top))}
function fit(){const W=cv.clientWidth||800,H0=cv.clientHeight||600,oc=occl(),H=Math.max(120,H0-oc),b=bounds(listFor(mode));
  if(!b){V.s=80;V.cx=0;V.cy=0;return}
  const bw=Math.max(b[2]-b[0],0.5),bh=Math.max(b[3]-b[1],0.5),pad=mode==='room'?(MOB.matches?44:60):(MOB.matches?16:30);
  V.s=Math.min((W-2*pad)/bw,(H-2*pad)/bh);V.cx=(b[0]+b[2])/2;V.cy=(b[1]+b[3])/2+(H0-H)/2/V.s}
function draw(){
  const W=cv.clientWidth||800,H=cv.clientHeight||600,vb=[V.cx-W/2/V.s,V.cy-H/2/V.s,W/V.s,H/V.s];
  cv.setAttribute('viewBox',vb.join(' '));
  let st=V.s<12?5:V.s<40?1:0.5,gr='';
  for(let x=Math.floor(vb[0]/st)*st;x<vb[0]+vb[2];x+=st)gr+=`<line class="gl" x1="${x}" y1="${vb[1]}" x2="${x}" y2="${vb[1]+vb[3]}"/>`;
  for(let y=Math.floor(vb[1]/st)*st;y<vb[1]+vb[3];y+=st)gr+=`<line class="gl" x1="${vb[0]}" y1="${y}" x2="${vb[0]+vb[2]}" y2="${y}"/>`;
  const o={px:V.s,fpx:13,mode,sel:P.sel,selWall};
  const ls=listFor(mode);cv.innerHTML=gr+bands(ls,P.wt)+ls.map(({r,local})=>roomSVG(r,o,local)).join('')+(SK.on?skSVG():'');
}

// ---------- panele ----------
function side(){
  $('#pname').value=P.name;
  if(document.activeElement!==$('#pH'))$('#pH').value=fm(P.h);if(document.activeElement!==$('#pT'))$('#pT').value=fm(P.wt*100,1).replace(/,0$/,'');
  $('#rlist').innerHTML=P.rooms.map(r=>`<button data-id="${r.id}" class="${r.id===P.sel?'on':''}"><span>${esc(r.name)}${isOut(r)?' <small>(na zewnątrz)</small>':''}</span><small>${fm(geo(r).area)} m²</small></button>`).join('')||'<span class="mut">Brak pomieszczeń.</span>';
  const t=inRooms(P).reduce((s,r)=>s+geo(r).area,0),ot=P.rooms.filter(isOut).reduce((s,r)=>s+geo(r).area,0);
  $('#totA').textContent=fm(t)+' m²';
  const gr=gross(P);$('#totG').innerHTML=(P.wt>0&&inRooms(P).length>1?`<span class="mut">Ze ścianami wewnętrznymi (po obrysie)</span><b style="font-size:22px">${fm(gr)} m²</b><span class="mut" style="font-size:13px">ściany działowe: ${fm(gr-t)} m²</span>`:'')+
    (ot>0?`<div style="margin-top:8px"><span class="mut">Razem z balkonem / ogrodem</span><b style="font-size:22px">${fm(gr+ot)} m²</b><span class="mut" style="font-size:13px">balkony, tarasy, ogrody: ${fm(ot)} m²</span></div>`:'');
  const nIR=inRooms(P).length;$('#totN').textContent=nIR+' '+plural(nIR);
  $('#sample').hidden=!P.sample;
  document.querySelectorAll('[data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===mode));
  $('#hint').textContent=mode==='flat'?'Kliknij pokój, potem jego ścianę, żeby ją zaznaczyć. Ciągnij środek pokoju, żeby go przesunąć (przyciąga się do ścian i narożników), a ścianę, żeby zmienić wymiar. Dwuklik otwiera pokój.':'Kliknij ścianę, żeby ją zaznaczyć (na czerwono), pomiar z dalmierza trafi właśnie do niej. Pociągnij ścianę, żeby zmienić wymiar, a drzwi lub okno, żeby je przesunąć.';
}
function ed(){
  const r=cur(),e=$('#edc');
  if(!r){e.innerHTML=`<p class="mut">${P.rooms.length?'Kliknij pomieszczenie na planie albo na liście, żeby je edytować.':'Dodaj pomieszczenie, żeby zacząć.'}</p>`;return}
  const st=stats(r),n=r.walls.length;
  e.innerHTML=`
  <div class="row"><input id="rName" value="${esc(r.name)}" aria-label="Nazwa pomieszczenia"><button id="bDup">Duplikuj</button><button id="bDel" class="danger">Usuń</button></div>
  <div><h3>Ściany <span class="mut">kąt = kąt wewnętrzny między ścianą a następną</span></h3>
  ${isRect(r)?`<div class="row" style="margin:6px 0"><span style="font-size:13px;flex:1">${linked(r)?'Przeciwległe ściany połączone: A = C, B = D':'Ściany rozłączone, każdą wpisujesz osobno'}</span><button id="bLink" class="link">${linked(r)?'Rozłącz':'Połącz A = C, B = D'}</button></div>`:''}
  <table><thead><tr><th>Ściana</th><th>Długość [m]</th><th>Kąt [°]</th><th></th></tr></thead><tbody>
  ${r.walls.map((w,i)=>`<tr class="${i===selWall?'on':''}" data-i="${i}"><td><span class="lt${linked(r)?' p'+(i%2):''}">${L(i)}</span></td><td><input class="num wl" data-i="${i}" value="${fm(w.l,3)}" inputmode="decimal" aria-label="Długość ściany ${L(i)}"></td><td><input class="num wa" data-i="${i}" value="${fm(w.a,1)}" inputmode="decimal" aria-label="Kąt po ścianie ${L(i)}"></td><td><button class="x" data-dw="${i}" title="Usuń ścianę" ${n<=3?'disabled':''}>×</button></td></tr>`).join('')}
  </tbody></table>
  <div class="row" style="margin-top:6px"><button id="bWall">+ Ściana</button><button data-tpl="rect">Prostokąt</button><button data-tpl="L">Kształt L</button></div></div>
  <label class="fld">Rodzaj <select id="rKind"><option value="room" ${!isOut(r)?'selected':''}>Pomieszczenie</option><option value="out" ${isOut(r)?'selected':''}>Balkon, taras lub ogród</option></select></label>
  <div class="stats">${(isOut(r)?[['Powierzchnia',fm(st.area)+' m²'],['Obwód',fm(st.per)+' m']]:[['Podłoga',fm(st.area)+' m²'],['Obwód',fm(st.per)+' m'],['Ściany netto',fm(st.wallA)+' m²'],['Kubatura',fm(st.vol)+' m³']]).map(([a,b])=>`<div><small>${a}</small><b>${b}</b></div>`).join('')}</div>
  ${st.gap>0.005?`<div class="warn"><span>Obrys nie domyka się o <b>${fm(st.gap*100,1)} cm</b> (czerwona przerywana linia). Sprawdź pomiary lub kąty.</span><button id="bClose">Domknij, zachowując kąty</button><span class="mut" style="font-size:12px">Zmieni długość zaznaczonej ściany (jeśli biegnie w kierunku przerwy) albo ostatniej ściany w tym kierunku.</span></div>`:''}
  <div class="row"${isOut(r)?' hidden':''}><label class="fld">Wysokość pomieszczenia <input id="rH" class="num" value="${fm(Hh(r))}" inputmode="decimal"> m</label>${r.h!==undefined?`<button id="bHr" class="link">Jak w projekcie (${fm(P.h)} m)</button>`:'<span class="mut" style="font-size:13px">z ustawień projektu</span>'}</div>
  <div><h3>Drzwi i okna <span class="mut">odległość liczona od początku ściany</span></h3>
  ${r.open.length?`<table class="op"><thead><tr><th>Ściana</th><th>Typ</th><th>Od [m]</th><th>Szer.</th><th>Wys.</th><th></th></tr></thead><tbody>
  ${r.open.map((o,j)=>`<tr><td><select data-oj="${j}" data-k="w">${r.walls.map((_,i)=>`<option value="${i}" ${i===o.w?'selected':''}>${L(i)}</option>`).join('')}</select></td>
  <td><select data-oj="${j}" data-k="t"><option value="door" ${o.t==='door'?'selected':''}>Drzwi</option><option value="win" ${o.t==='win'?'selected':''}>Okno</option></select></td>
  <td><input data-oj="${j}" data-k="o" value="${fm(o.o)}" inputmode="decimal"></td><td><input data-oj="${j}" data-k="wd" value="${fm(o.wd)}" inputmode="decimal"></td><td><input data-oj="${j}" data-k="ht" value="${fm(o.ht)}" inputmode="decimal"></td>
  <td><button class="x" data-do="${j}" title="Usuń">×</button></td></tr>${o.t==='door'?`<tr class="sub"><td></td><td colspan="5"><div class="row"><select data-oj="${j}" data-k="hg" aria-label="Zawias"><option value="L" ${o.hg!=='R'?'selected':''}>Zawias z lewej</option><option value="R" ${o.hg==='R'?'selected':''}>Zawias z prawej</option></select><select data-oj="${j}" data-k="out" aria-label="Kierunek"><option value="0" ${!o.out?'selected':''}>Do środka</option><option value="1" ${o.out?'selected':''}>Na zewnątrz</option></select></div></td></tr>`:''}`).join('')}</tbody></table>
  <p class="mut" style="font-size:12px;margin:4px 0 0">Drzwi i okna możesz przesuwać myszką na planie. Lewa i prawa strona: patrząc z wnętrza pokoju na ścianę.</p>`:'<p class="mut" style="margin:4px 0">Brak.</p>'}
  <div class="row" style="margin-top:6px"><button id="bDoor">+ Drzwi</button><button id="bWin">+ Okno</button></div></div>
  <div><h3>Meble <span class="mut">przesuwasz je na planie, obracasz przyciskiem</span></h3>
  <div class="row" style="margin:6px 0"><select id="fuSel" style="flex:1">${CATG.map(g=>`<optgroup label="${g}">${CAT.filter(c=>c.g===g&&!c.hide).map(c=>`<option value="${c.k}">${c.n}</option>`).join('')}</optgroup>`).join('')}</select><button id="bFuAdd">+ Dodaj</button></div>
  ${(r.furn||[]).length?`<table class="fut"><thead><tr><th>Mebel</th><th>Szer. [cm]</th><th>Gł. [cm]</th><th></th><th></th></tr></thead><tbody>${r.furn.map(f=>`<tr data-fid="${f.id}" class="${f.id===selFu?'on':''}"><td style="font-size:13px">${esc(catOf(f).n)}${catOf(f).t==='sofaL'?` <select data-fside="${f.id}" style="padding:2px 4px;min-height:28px"><option value="R" ${f.side!=='L'?'selected':''}>szezlong P</option><option value="L" ${f.side==='L'?'selected':''}>szezlong L</option></select>`:''}</td><td><input class="num" data-fk="w" data-fid="${f.id}" value="${Math.round(f.w*100)}" inputmode="numeric"></td><td><input class="num" data-fk="d" data-fid="${f.id}" value="${Math.round(f.d*100)}" inputmode="numeric"></td><td><button class="x" data-frot="${f.id}" title="Obróć o 90°">⟳</button></td><td><button class="x" data-fdel="${f.id}" title="Usuń">×</button></td></tr>`).join('')}</tbody></table>`:'<p class="mut" style="margin:4px 0">Brak mebli.</p>'}</div>
  <div><h3>Ułożenie na planie mieszkania</h3><div class="row" style="margin-top:6px"><button id="bRotL">Obróć w lewo</button><button id="bRotR">Obróć w prawo</button></div></div>`;
}
function all(){if(view==='home'){futb();return home()}clampWall();side();ed();draw();futb()}
// ---------- strona główna: lista projektów ----------
function thumb(p){const list=p.rooms.map(r=>({r}));if(!list.length)return'<svg></svg>';const b=bounds(list),bw=b[2]-b[0],bh=b[3]-b[1],pad=Math.max(bw,bh)*0.08+0.3,vb=[b[0]-pad,b[1]-pad,bw+2*pad,bh+2*pad];
  const keep=P;P=p;const out=`<svg viewBox="${vb.join(' ')}" preserveAspectRatio="xMidYMid meet">${bands(list,p.wt)}${list.map(({r})=>roomSVG(r,{px:300/vb[2],fpx:10,mode:'flat',sel:null,selWall:-1,print:true,thumb:true},false)).join('')}</svg>`;P=keep;return out}
function home(){const pl=[...S.projects].sort((a,b)=>(b.ts||0)-(a.ts||0));
  $('#plist').innerHTML=pl.map(p=>{const a=p.rooms.reduce((s,r)=>s+geo(r).area,0),d=p.ts?new Date(p.ts).toLocaleString('pl-PL',{day:'numeric',month:'numeric',year:'numeric',hour:'2-digit',minute:'2-digit'}):'';
    return`<div class="pc${p.id===P?.id?' cur':''}"><a class="th" data-open="${p.id}" title="Otwórz">${thumb(p)}</a><div class="bd"><h3>${esc(p.name)}</h3>
    <div class="mt">${p.rooms.length} ${plural(p.rooms.length)} · ${fm(a)} m² · wys. ${fm(p.h)} m</div>${d?`<div class="mt">Zmieniono ${d}</div>`:''}${p.sample?'<div class="mt">Przykład</div>':''}</div>
    <div class="bt2"><button class="open" data-open="${p.id}">Otwórz</button><button data-dup="${p.id}">Duplikuj</button><button data-delp="${p.id}" class="danger">Usuń</button></div></div>`}).join('')+
    `<button class="pc new" id="pNew">+ Nowy projekt</button>`}
function plural(n){return n===1?'pomieszczenie':n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?'pomieszczenia':'pomieszczeń'}
function go(v,id){if(id){const p=S.projects.find(x=>x.id===id);if(p&&p!==P){P=p;undo=[];redo=[];selWall=0;mode='flat'}}
  view=v;if(P){S.cur=P.id}persist(true);if(typeof sheet==='function')sheet('');document.body.classList.toggle('home',v==='home');$('#home').hidden=v!=='home';document.querySelector('main').hidden=v==='home';
  if(v==='home')home();else{all();requestAnimationFrame(()=>{fit();draw()})}}
$('#home').addEventListener('click',e=>{const t=e.target.closest('[data-open],[data-dup],[data-delp],#pNew');if(!t)return;
  if(t.id==='pNew')return newProj();
  if(t.dataset.open)return go('proj',t.dataset.open);
  if(t.dataset.dup){const p=S.projects.find(x=>x.id===t.dataset.dup),c=JSON.parse(JSON.stringify(p));c.id=uid();c.name=p.name+' (kopia)';c.sample=false;c.ts=Date.now();S.projects.push(c);S.ts=Date.now();persist();home();return}
  if(t.dataset.delp){const p=S.projects.find(x=>x.id===t.dataset.delp);if(!confirm(`Usunąć projekt „${p.name}” razem z całym planem? Tego nie da się cofnąć.`))return;
    S.projects=S.projects.filter(x=>x!==p);if(!p.sample){S.deleted=S.deleted||{};S.deleted[p.id]=Date.now()}if(!S.projects.length){const n=sample();S.projects.push(n)}if(P===p){P=S.projects[0];undo=[];redo=[]}S.ts=Date.now();persist();home()}});
function newProj(){$('#npN').value='Nowe mieszkanie';$('#npH').value=fm(P?.h||2.6);$('#npT').value=fm((P?.wt??0.12)*100,1).replace(/,0$/,'');$('#dNP').showModal();setTimeout(()=>$('#npN').select(),0)}
$('#npC').onclick=()=>$('#dNP').close();
$('#npGo').onclick=()=>{const h=pn($('#npH').value),t=pn($('#npT').value);const p={id:uid(),name:$('#npN').value.trim()||'Nowe mieszkanie',h:h>0?h:2.6,wt:t>=0?t/100:0.12,rooms:[],sel:null,ts:Date.now()};
  S.projects.push(p);S.ts=Date.now();$('#dNP').close();go('proj',p.id);toast('Utworzono projekt. Dodaj pierwsze pomieszczenie.')};
$('#bHome').onclick=()=>go('home');
function setMode(m,doFit=true){mode=m;side();if(doFit)fit();draw()}

// ---------- zdarzenia: lista, zakładki ----------
$('#rlist').addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(!b)return;if(P.sel!==b.dataset.id){P.sel=b.dataset.id;selWall=0;save()}all();
  if(MOB.matches){sheet('');setMode('room');return}if(e.detail>=2)setMode('room');else if(mode==='room'){fit();draw()}});
// ---------- telefon: panele wysuwane od dołu ----------
const MOB=matchMedia('(max-width:820px)');
function sheet(n){const was=document.querySelector('#side.open,#ed.open')?.id||'';if(was!==n)setTimeout(()=>{fit();draw()},260);$('#side').classList.toggle('open',n==='side');$('#ed').classList.toggle('open',n==='ed');document.querySelectorAll('#mnav [data-sh]').forEach(b=>b.classList.toggle('on',b.dataset.sh===n))}
$('#mnav').addEventListener('click',e=>{const b=e.target.closest('[data-sh]');if(!b)return;const n=b.dataset.sh;sheet(b.classList.contains('on')&&n?'':n)});
$('#bBt2').onclick=()=>{sheet('');serConnect()};
$('#bBt3').onclick=()=>serConnect();
$('#bPrint2').onclick=()=>{$('.menu').open=false;$('#bPrint').click()};
document.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>setMode(b.dataset.v));
$('#bFit').onclick=()=>{fit();draw()};
$('#pname').onchange=e=>{mark();P.name=e.target.value.trim()||'Mieszkanie';save()};
$('#pH').onchange=e=>{const v=pn(e.target.value);if(!(v>0))return side();mark();P.h=v;save();all()};
$('#pT').onchange=e=>{const v=pn(e.target.value);if(!(v>=0&&v<100))return side();mark();P.wt=v/100;save();all()};
$('#bAddOut').onclick=()=>addRoom(true);
$('#bAdd').onclick=()=>addRoom(false);
function addRoom(out){mark();const b=bounds(listFor('flat'));const r={id:uid(),name:out?'Balkon':'Pokój '+(P.rooms.length+1),x:b?b[2]+0.5:0,y:b?b[1]:0,rot:0,walls:out?rect(3,1.5):rect(4,3),link:true,open:[]};if(out)r.kind='out';
  P.rooms.push(r);P.sel=r.id;selWall=0;save();all();setMode('room');if(MOB.matches)sheet('ed');setTimeout(()=>{const i=document.querySelector('.wl');i&&i.select()},MOB.matches?250:0)};
$('#bUndo').onclick=()=>{if(!undo.length)return toast('Nic do cofnięcia');redo.push(JSON.stringify(P));restore(undo.pop())};
$('#bRedo').onclick=()=>{if(!redo.length)return;undo.push(JSON.stringify(P));restore(redo.pop())};

// ---------- edytor ----------
const E=$('#ed');
E.addEventListener('change',e=>{const r=cur();if(!r)return;const t=e.target,v=pn(t.value);
  if(t.id==='rKind'){mark();if(t.value==='out')r.kind='out';else delete r.kind;save();all();return}
  if(t.id==='rName'){mark();r.name=t.value.trim()||'Pokój';save();side();draw();return}
  if(t.id==='rH'){if(!(v>0))return all();mark();if(Math.abs(v-P.h)<0.0005)delete r.h;else r.h=v}
  else if(t.classList.contains('wl')){if(!(v>0))return all();mark();setLen(r,+t.dataset.i,v)}
  else if(t.classList.contains('wa')){if(!(v>0&&v<360))return all();mark();r.walls[+t.dataset.i].a=v}
  else if(t.dataset.fside){const f=(r.furn||[]).find(x=>x.id===t.dataset.fside);if(!f)return;mark();f.side=t.value}
  else if(t.dataset.fk){const f=(r.furn||[]).find(x=>x.id===t.dataset.fid);if(!f||!(v>=5&&v<=1000))return all();mark();setFuSize(f,t.dataset.fk,v/100);clampFu(r,f)}
  else if(t.dataset.oj){const o=r.open[+t.dataset.oj],k=t.dataset.k;mark();if(k==='t')o.t=t.value;else if(k==='w')o.w=+t.value;else if(k==='hg')o.hg=t.value;else if(k==='out')o.out=t.value==='1';else{if(!(v>=0))return all();o[k]=v}}
  else return;
  save();all();
});
E.addEventListener('keydown',e=>{const t=e.target;if(e.key!=='Enter'||!t.classList.contains('wl'))return;e.preventDefault();
  const i=+t.dataset.i;t.dispatchEvent(new Event('change',{bubbles:true}));const r=cur();if(!r)return;selWall=nextWall(r,i);all();
  const n=E.querySelector(`.wl[data-i="${selWall}"]`);n&&n.select()});
E.addEventListener('focusin',e=>{const t=e.target;if(!t.dataset||t.dataset.i===undefined)return;const i=+t.dataset.i;if(i===selWall)return;pickWall(i,false)});
function pickWall(i,focus){selWall=i;E.querySelectorAll('tr[data-i]').forEach(tr=>tr.classList.toggle('on',+tr.dataset.i===i));draw();if(focus){const n=E.querySelector(`.wl[data-i="${i}"]`);n&&n.select()}}
E.addEventListener('click',e=>{const r=cur();if(!r)return;const tr=e.target.closest('tr[data-i]');if(tr&&!e.target.closest('button,input,select')){pickWall(+tr.dataset.i,true);return}
  const ftr=e.target.closest('tr[data-fid]');if(ftr&&!e.target.closest('button,input,select')){selFu=ftr.dataset.fid;all();return}
  const b=e.target.closest('button');if(!b)return;const id=b.id;
  if(id==='bDel'){if(!confirm(`Usunąć „${r.name}”?`))return;mark();P.rooms=P.rooms.filter(x=>x!==r);P.sel=P.rooms[0]?.id||null;selWall=0;save();if(mode==='room'&&!cur())mode='flat';all();fit();draw();return}
  mark();
  if(id==='bDup'){const c=JSON.parse(JSON.stringify(r));c.id=uid();c.name=r.name+' (kopia)';const b2=bounds(listFor('flat'));c.x=b2[2]+0.5;c.y=b2[1];P.rooms.push(c);P.sel=c.id}
  else if(id==='bWall'){r.walls.splice(selWall+1,0,{l:1,a:90});r.open.forEach(o=>{if(o.w>selWall)o.w++});selWall++}
  else if(b.dataset.dw!==undefined){const i=+b.dataset.dw;r.walls.splice(i,1);r.open=r.open.filter(o=>o.w!==i);r.open.forEach(o=>{if(o.w>i)o.w--})}
  else if(id==='bHr'){delete r.h}
  else if(id==='bLink'){if(linked(r))r.link=false;else{r.link=true;r.walls[2].l=r.walls[0].l;r.walls[3].l=r.walls[1].l}}
  else if(b.dataset.tpl==='rect'){const a=r.walls[0]?.l||4,c=r.walls[1]?.l||3;r.walls=rect(a,c);r.link=true;r.open=r.open.filter(o=>o.w<4);selWall=0}
  else if(b.dataset.tpl==='L'){const a=r.walls[0]?.l||5,c=r.walls[1]?.l||4;r.walls=[{l:a,a:90},{l:c/2,a:90},{l:a/2,a:270},{l:c/2,a:90},{l:a/2,a:90},{l:c,a:90}];r.open=r.open.filter(o=>o.w<6);selWall=0}
  else if(id==='bDoor'||id==='bWin'){const w=r.walls[selWall]||r.walls[0],wd=id==='bDoor'?0.9:1.2;r.open.push({w:selWall,t:id==='bDoor'?'door':'win',o:Math.round(Math.max(0,(w.l-wd)/2)*100)/100,wd,ht:id==='bDoor'?2.0:1.5,hg:'L',out:false})}
  else if(b.dataset.do!==undefined){r.open.splice(+b.dataset.do,1)}
  else if(id==='bRotL'||id==='bRotR'){r.rot=((r.rot+(id==='bRotR'?90:-90))%360+360)%360;if(mode==='room')setMode('flat',false)}
  else if(id==='bClose'){closeRoom(r)}
  else if(id==='bFuAdd'){const c=CAT.find(x=>x.k===$('#fuSel').value);if(!c){undo.pop();return}const g=geo(r);r.furn=r.furn||[];const f={id:uid(),k:c.k,x:Math.round(g.cen[0]*100)/100,y:Math.round(g.cen[1]*100)/100,rot:0,w:c.w,d:c.d};r.furn.push(f);selFu=f.id;toast('Dodano: '+c.n+'. Przeciągnij na miejsce.')}
  else if(b.dataset.frot){const f=(r.furn||[]).find(x=>x.id===b.dataset.frot);if(f){f.rot=rq((f.rot||0)+90);snapFu(r,f)}}
  else if(b.dataset.fdel){r.furn=(r.furn||[]).filter(x=>x.id!==b.dataset.fdel);if(selFu===b.dataset.fdel)selFu=null}
  else{undo.pop();return}
  save();all();
});
function closeRoom(r){const n=r.walls.length;if(n<3)return;const g=geo(r),G=g.pts[n];
  const u=i=>{const h=g.hd[i]*Math.PI/180;return[Math.cos(h),Math.sin(h)]};
  const order=[selWall,...[...Array(n).keys()].reverse().filter(i=>i!==selWall)];
  for(const ia of order){const ua=u(ia);
    for(const ib of order){if(ib===ia)continue;const ub=u(ib),det=ua[0]*ub[1]-ua[1]*ub[0];if(Math.abs(det)<0.5)continue;
      const da=(-G[0]*ub[1]+G[1]*ub[0])/det,db=(-ua[0]*G[1]+ua[1]*G[0])/det,na=r.walls[ia].l+da,nb=r.walls[ib].l+db;
      if(na<0.05||nb<0.05)continue;
      const ch=[];if(Math.abs(da)>=0.0005){ch.push(`${L(ia)}: ${fm(r.walls[ia].l)} → ${fm(na)} m`);r.walls[ia].l=r3(na)}
      if(Math.abs(db)>=0.0005){ch.push(`${L(ib)}: ${fm(r.walls[ib].l)} → ${fm(nb)} m`);r.walls[ib].l=r3(nb)}
      toast('Domknięto, kąty bez zmian. '+ch.join(', '));return}}
  toast('Nie da się domknąć bez zmiany kątów. Popraw wymiary ręcznie.')}
