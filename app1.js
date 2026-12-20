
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
function migFu(p){for(const r of p.rooms||[])for(const f of r.furn||[]){if(f.tb)continue;f.tb=1;
  if(f.k==='dsq'&&Math.abs(f.w-1.4)<.005&&Math.abs(f.d-1.4)<.005){f.w=.8;f.d=.8}
  else if(f.k==='dround'&&Math.abs(f.w-1.6)<.005&&Math.abs(f.d-1.6)<.005){f.w=1;f.d=1}
  else if(f.k==='desk'&&f.d>.75){const a=(f.rot||0)*Math.PI/180,sh=(f.d-Math.max(.3,f.d-.45))/2;f.d=Math.round(Math.max(.3,f.d-.45)*100)/100;f.x=Math.round((f.x+sh*Math.sin(a))*100)/100;f.y=Math.round((f.y-sh*Math.cos(a))*100)/100}}}
function normProj(p){if(!p.id)p.id=uid();migFu(p);if(!Array.isArray(p.rooms))p.rooms=[];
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
let mode='flat', selWall=0, selSeg=null, undo=[], redo=[];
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
  let area=Math.abs(a2)/2;for(const w of r.walls)for(const z of w.nx||[])area+=(z.t==='in'?-1:1)*z.w*z.d;area=Math.max(0,area);
  const cen=Math.abs(a2)>1e-9?[cx/(3*a2),cy/(3*a2)]:[pts.reduce((s,p)=>s+p[0],0)/pts.length,pts.reduce((s,p)=>s+p[1],0)/pts.length];
  return{pts,hd,gap,area,sgn:a2<0?-1:1,cen};
}
function tf(r,local){if(local)return p=>p;const t=r.rot*Math.PI/180,c=Math.cos(t),s=Math.sin(t);return p=>[p[0]*c-p[1]*s+r.x,p[0]*s+p[1]*c+r.y]}
function wverts(r){const g=geo(r),f=tf(r);return g.pts.slice(0,r.walls.length).map(f)}
function stats(r){const g=geo(r),per=r.walls.reduce((s,w)=>s+w.l+(w.nx||[]).reduce((t,z)=>t+2*z.d,0),0)+(g.gap>0.005?g.gap:0),op=r.open.reduce((s,o)=>s+o.wd*o.ht,0);
  return{area:g.area,per,wallA:Math.max(0,per*Hh(r)-op),vol:g.area*Hh(r),gap:g.gap}}
const nAng=a=>{a=((a+180)%360+360)%360-180;return a};
// ---------- wnęki (na zewnątrz, t:'out') i wypusty (do środka, t:'in') zapisane przy ścianie: {o,w,d,t} ----------
function nxList(r,i){const L=r.walls[i].l;return(r.walls[i].nx||[]).filter(z=>z.w>0.005&&z.o>=-1e-6&&z.o+z.w<=L+1e-6).sort((a,b)=>a.o-b.o)}
function nxGeom(r,g,i){const P=g.pts[i],Q=g.pts[i+1],L=r.walls[i].l||1,u=[(Q[0]-P[0])/L,(Q[1]-P[1])/L],ni=[-u[1]*g.sgn,u[0]*g.sgn];return{P,Q,L,u,ni}}
function nxOutline(r){const g=geo(r),n=r.walls.length,out=[];
  for(let i=0;i<n;i++){const{P,u,ni}=nxGeom(r,g,i);out.push(P);
    for(const z of nxList(r,i)){const dir=z.t==='in'?ni:[-ni[0],-ni[1]],a=[P[0]+u[0]*z.o,P[1]+u[1]*z.o],b=[P[0]+u[0]*(z.o+z.w),P[1]+u[1]*(z.o+z.w)];
      out.push(a,[a[0]+dir[0]*z.d,a[1]+dir[1]*z.d],[b[0]+dir[0]*z.d,b[1]+dir[1]*z.d],b)}}
  if(g.gap>0.005)out.push(g.pts[n]);return out}
const wvertsX=r=>nxOutline(r).map(tf(r));
// zamienia wnęki/wypusty ściany i na zwykłe ściany
function explodeNx(r,i){const zs=nxList(r,i),L=r.walls[i].l;if(!zs.length)return false;let pos=0;for(const z of zs){if(z.o<pos+0.01||z.o+z.w>L-0.01)return false;pos=z.o+z.w}
  const nw=[],a0=r.walls[i].a,ranges=[];pos=0;
  for(const z of zs){const ang=z.t==='in'?[90,270,270,90]:[270,90,90,270];ranges.push([pos,z.o,nw.length]);nw.push({l:r3(z.o-pos),a:ang[0]},{l:r3(z.d),a:ang[1]},{l:r3(z.w),a:ang[2]},{l:r3(z.d),a:ang[3]});pos=z.o+z.w}
  ranges.push([pos,L,nw.length]);nw.push({l:r3(L-pos),a:a0});
  const add=nw.length-1;
  for(const op of r.open){if(op.w>i)op.w+=add;else if(op.w===i){const rg=ranges.find(([a,b])=>op.o>=a-1e-6&&op.o+op.wd<=b+1e-6)||ranges[0];op.w=i+rg[2];op.o=r3(op.o-rg[0])}}
  r.walls.splice(i,1,...nw);delete r.link;return true}
// ---------- odcinki ściany z oknami/drzwiami do pomiaru dalmierzem: A1, okno, A2 ... ----------
function wallSegs(r,i){if(!r||i>=r.walls.length)return null;const L0=r.walls[i].l,ops=r.open.filter(o=>o.w===i).sort((a,b)=>a.o-b.o);if(!ops.length)return null;
  const out=[];let pos=0,g=1;for(const op of ops){out.push({k:'gap',a:pos,b:op.o,n:L(i)+g++});out.push({k:'op',op,a:op.o,b:op.o+op.wd,n:opName(op)+' na '+L(i)});pos=op.o+op.wd}
  out.push({k:'gap',a:pos,b:L0,n:L(i)+g,last:true});return out}
function applySeg(r,i,k,v){const sg=wallSegs(r,i),x=sg&&sg[k];if(!x)return;
  if(x.last){setLen(r,i,r3(x.a+v));return}
  const delta=x.k==='op'?v-x.op.wd:v-(x.b-x.a);if(x.k==='op')x.op.wd=r3(v);
  for(const op of r.open)if(op.w===i&&op!==x.op&&op.o>=x.b-1e-6)op.o=r3(op.o+delta)}
function advanceSeg(r){const sg=wallSegs(r,selWall);if(sg&&selSeg!=null&&selSeg+1<sg.length){selSeg++;return}selWall=nextWall(r,selWall);selSeg=wallSegs(r,selWall)?0:null}
function laserApply(r,m){const i=selWall,sg=wallSegs(r,i);if(sg&&selSeg!=null&&sg[selSeg]){const nm=sg[selSeg].n;applySeg(r,i,selSeg,m);advanceSeg(r);return nm+' = '+fm(m,3)+' m'}
  setLen(r,i,m);selWall=nextWall(r,i);selSeg=wallSegs(r,selWall)?0:null;return'Ściana '+L(i)+' = '+fm(m,3)+' m'}

// ---------- rysowanie SVG ----------
function roomSVG(r,o,local){
  const g=geo(r),f=tf(r,local),n=r.walls.length,P2=g.pts.map(f),fs=o.fpx/o.px,fsS=fs*0.9;
  const sel=r.id===o.sel, room=o.mode==='room', hl=room||sel, lk=linked(r), pc=i=>lk&&hl&&!o.print?' p'+(i%2):'';
  let s=`<g class="rm${sel&&!room?' sel':''}${isOut(r)?' out':''}" ${room?'':`data-room="${r.id}"`}>`;
  s+=`<polygon class="fl" points="${nxOutline(r).map(f).map(p=>p.join(',')).join(' ')}"/>`;
  if(!o.thumb)for(const fu of r.furn||[])s+=furnSVG(fu,r,local,o);
  const dash=isOut(r)?` stroke-dasharray="${8/o.px} ${5/o.px}" style="vector-effect:none;stroke-width:${2.5/o.px}"`:'';
  let nh='';
  for(let i=0;i<n;i++){const p=P2[i],q=P2[i+1],cl=`w${pc(i)}${hl&&i===o.selWall&&(o.selSeg==null||!o.segs)?' on':''}`,zs=nxList(r,i);
    if(!zs.length)s+=`<line${dash} class="${cl}" x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"/>`;
    else{const{P,u,ni}=nxGeom(r,g,i);let pos=0;const pt=(t,dd=0,dir=[0,0])=>f([P[0]+u[0]*t+dir[0]*dd,P[1]+u[1]*t+dir[1]*dd]);
      zs.forEach((z,j)=>{const dir=z.t==='in'?ni:[-ni[0],-ni[1]],a=pt(pos),b=pt(z.o),c=pt(z.o,z.d,dir),d2=pt(z.o+z.w,z.d,dir),e=pt(z.o+z.w);
        s+=`<polyline${dash} class="${cl}" fill="none" points="${[a,b,c,d2,e].map(x=>x.join(',')).join(' ')}"/>`;pos=z.o+z.w;
        if(hl&&!o.print){nh+=`<line class="nhit" data-nx="${i}:${(r.walls[i].nx||[]).indexOf(z)}" x1="${c[0]}" y1="${c[1]}" x2="${d2[0]}" y2="${d2[1]}"/>`;
          if(!o.thumb){const m=[(c[0]+d2[0])/2,(c[1]+d2[1])/2],ang0=Math.atan2(d2[1]-c[1],d2[0]-c[0])*180/Math.PI,an=ang0>90?ang0-180:ang0<=-90?ang0+180:ang0;
            nh+=`<text class="dim nxd" font-size="${fsS*0.85}" x="${m[0]}" y="${m[1]}" text-anchor="middle" dominant-baseline="middle" transform="rotate(${an} ${m[0]} ${m[1]})">${fm(z.w)}×${fm(z.d)}</text>`}}});
      const e=pt(pos);s+=`<line${dash} class="${cl}" x1="${e[0]}" y1="${e[1]}" x2="${q[0]}" y2="${q[1]}"/>`}
    if(hl&&!o.print) s+=`<line class="hit" data-wall="${i}" x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"/>`}
  if(hl&&!o.print&&o.segs&&o.selSeg!=null&&o.selWall<n){const sg=o.segs[o.selSeg];if(sg){const{P,u}=nxGeom(r,g,o.selWall),a=f([P[0]+u[0]*sg.a,P[1]+u[1]*sg.a]),b=f([P[0]+u[0]*sg.b,P[1]+u[1]*sg.b]);
    s+=`<line class="w on" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`}}
  s+=nh;
  if(g.gap>0.005){const p=P2[n],q=P2[0];s+=`<line class="gapl" stroke-dasharray="${6/o.px} ${4/o.px}" x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"/>`}
  let oh='';
  r.open.forEach((op,j)=>{if(op.w>=n)return;const p=P2[op.w],q=P2[op.w+1],L0=r.walls[op.w].l||1;
    const ux=(q[0]-p[0])/L0,uy=(q[1]-p[1])/L0,a=[p[0]+ux*op.o,p[1]+uy*op.o],b=[p[0]+ux*(op.o+op.wd),p[1]+uy*(op.o+op.wd)];
    const nx=-uy*g.sgn,ny=ux*g.sgn; // do środka
    s+=`<line class="og" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`;
    if(op.t==='win'||op.t==='bdoor'){let A=a,B=b;const nd=ndOf(op);if(nd>0){const k=-Math.min(nd,.6);A=[a[0]+nx*k,a[1]+ny*k];B=[b[0]+nx*k,b[1]+ny*k];
        s+=`<polygon class="fl" points="${a.join(',')} ${b.join(',')} ${B.join(',')} ${A.join(',')}"/><line class="w" x1="${a[0]}" y1="${a[1]}" x2="${A[0]}" y2="${A[1]}"/><line class="w" x1="${b[0]}" y1="${b[1]}" x2="${B[0]}" y2="${B[1]}"/>`}
      s+=winSym(A,ux,uy,nx,ny,op.wd,op.sk||1);if(!o.thumb)s+=winSwing(A,ux,uy,nx,ny,op.wd,op.sk||1,op.hs)}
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
  if(!o.thumb&&!o.print&&selFu){const sf=(r.furn||[]).find(x=>x.id===selFu);if(sf)s+=fuDims(r,sf,f,fsS)}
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
    for(const{r}of list){const pts=wvertsX(r);x.beginPath();pts.forEach((q,i)=>i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]));x.closePath();x.fill();if(stroke)x.stroke()}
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
 {g:'Sypialnia',k:'night',n:'Szafka nocna',w:.45,d:.4,t:'night'},
 {g:'Salon',k:'sofa',n:'Sofa',w:2.1,d:.9,t:'sofa'},
 {g:'Salon',k:'sofaL',n:'Narożnik z szezlongiem',w:2.6,d:1.6,t:'sofaL'},
 {g:'Salon',k:'arm',n:'Fotel',w:.8,d:.8,t:'arm'},
 {g:'Salon',k:'ctsq',n:'Stolik kawowy kwadratowy',w:.7,d:.7,t:'tsq'},
 {g:'Salon',k:'ctr',n:'Stolik kawowy okrągły',w:.7,d:.7,t:'tround'},
 {g:'Salon',k:'hemnes8',n:'Komoda HEMNES 8 szuflad 160×50',w:1.6,d:.5,t:'chest'},
 {g:'Salon',k:'malm4',n:'Komoda MALM 4 szuflady 80×48',w:.8,d:.48,t:'chest'},
 {g:'Salon',k:'lillb3',n:'Komoda LILLBERGET 3 szuflady 70×43',w:.7,d:.43,t:'chest'},
 {g:'Salon',k:'lillb6',n:'Komoda LILLBERGET 6 szuflad 140×43',w:1.4,d:.43,t:'chest'},
 {g:'Salon',k:'rtv',n:'Szafka RTV',w:1.2,d:.4,t:'rtv'},{g:'Salon',k:'rtvol',n:'Szafka RTV skandynawska 100',w:1,d:.4,t:'rtv'},
 {g:'Salon',k:'shelf',n:'Regał',w:.8,d:.28,t:'shelf'},
 {g:'Jadalnia',k:'dsq',n:'Stół prostokątny z krzesłami',w:.8,d:.8,t:'dsq'},
 {g:'Jadalnia',k:'dround',n:'Stół okrągły z krzesłami',w:1,d:1,t:'dround'},
 {g:'Jadalnia',k:'chair',n:'Krzesło',w:.45,d:.5,t:'chair'},
 {g:'Salon',k:'tv',n:'Telewizor 55" (połóż na meblu)',w:1.23,d:.25,t:'tv'},  {g:'Salon',k:'tv32',n:'Telewizor 32" (połóż na meblu)',w:.73,d:.18,t:'tv'},  {g:'Salon',k:'tv40',n:'Telewizor 40" (połóż na meblu)',w:.9,d:.2,t:'tv'},  {g:'Salon',k:'tv65',n:'Telewizor 65" (połóż na meblu)',w:1.45,d:.3,t:'tv'},  {g:'Salon',k:'xbox',n:'Xbox Series X (połóż na meblu)',w:.151,d:.151,t:'xbox'},
 {g:'Inne',k:'custom',n:'Własny mebel',w:.6,d:.6,t:'custom'},
 {g:'Biuro',k:'desk',n:'Biurko z krzesłem',w:1.2,d:.6,t:'desk'},
 {g:'Kuchnia METOD (dolne)',k:'m20',n:'Szafka METOD 20',w:.2,d:.6,t:'cab'},
 {g:'Kuchnia METOD (dolne)',k:'m30',n:'Szafka METOD 30',w:.3,d:.6,t:'cab'},
 {g:'Kuchnia METOD (dolne)',k:'m40',n:'Szafka METOD 40',w:.4,d:.6,t:'cab'},
 {g:'Kuchnia METOD (dolne)',k:'m60',n:'Szafka METOD 60',w:.6,d:.6,t:'cab'},
 {g:'Kuchnia METOD (dolne)',k:'m80',n:'Szafka METOD 80',w:.8,d:.6,t:'cab'},
 {g:'Kuchnia METOD (dolne)',k:'mcor',n:'Szafka narożna METOD 128×60',w:1.28,d:.6,t:'cabcor'},
 {g:'Kuchnia METOD (dolne)',k:'mcor88',n:'Szafka narożna METOD 88×88',w:.88,d:.88,t:'cabc88'},
 {g:'Kuchnia METOD (dolne)',k:'top',n:'Blat 186×63,5',w:1.86,d:.635,t:'top'},
 {g:'Kuchnia METOD (dolne)',k:'sink',n:'Zlew w szafce 80',w:.8,d:.6,t:'sink'},
 {g:'Kuchnia METOD (dolne)',k:'hob',n:'Płyta grzewcza w szafce 60',w:.6,d:.6,t:'hob'},
 {g:'Kuchnia METOD (dolne)',k:'dw',n:'Zmywarka w zabudowie 60',w:.6,d:.6,t:'dw'},
 {g:'Kuchnia METOD (dolne)',k:'dw45',n:'Zmywarka w zabudowie 45',w:.45,d:.6,t:'dw'},
 {g:'Kuchnia METOD (dolne)',k:'wmb',n:'Pralka w zabudowie 60',w:.6,d:.6,t:'wmb'},
 {g:'Łazienka',k:'vanity',n:'Szafka z umywalką 120×40',w:1.2,d:.4,t:'vanity'},
 {g:'Łazienka',k:'basin',n:'Umywalka 60',w:.6,d:.45,t:'basin'},
 {g:'Łazienka',k:'wc',n:'WC podwieszane ze stelażem',w:.5,d:.74,t:'wc'},
 {g:'Łazienka',k:'bidet',n:'Bidet',w:.38,d:.55,t:'bidet'},
 {g:'Łazienka',k:'showerq',n:'Kabina narożna półokrągła 80×80',w:.8,d:.8,t:'showerq'},
 {g:'Łazienka',k:'shower',n:'Kabina prysznicowa 80×80',w:.8,d:.8,t:'shower'},
 {g:'Łazienka',k:'bath',n:'Wanna 170×75',w:1.7,d:.75,t:'bath'},
 {g:'Łazienka',k:'bathc',n:'Wanna narożna 140×140',w:1.4,d:1.4,t:'bathc'},
 {g:'Kuchnia',k:'cart',n:'Wózek kuchenny 67×37 (3 szuflady + półki)',w:.67,d:.37,t:'cart'},
 {g:'AGD',k:'wm',n:'Pralkosuszarka wolnostojąca',w:.6,d:.6,t:'wm'},
 {g:'AGD',k:'dwf',n:'Zmywarka wolnostojąca 60',w:.6,d:.6,t:'dwf'},
 {g:'AGD',k:'dwf45',n:'Zmywarka wolnostojąca 45',w:.45,d:.6,t:'dwf'},
 {g:'AGD',k:'fridge',n:'Lodówka',w:.6,d:.65,t:'fridge'},
 {g:'Elementy budowlane',k:'wallp',n:'Ścianka działowa',w:1,d:.12,t:'wallp'},
 {g:'Elementy budowlane',k:'col',n:'Słup',w:.3,d:.3,t:'col'},
 {g:'Elementy budowlane',k:'shaft',n:'Pion / szacht instalacyjny',w:.3,d:.3,t:'shaft'},
 {g:'Sypialnia',k:'bed130',n:'Łóżko 130×200',w:1.3,d:2.05,t:'bed',hide:true}];
// ---------- wybór wielu mebli naraz (pola wyboru + liczba sztuk) ----------
let FUSEL={};
function fuPickRender(){const q=($('#fuQ').value||'').trim().toLowerCase(),L0=$('#fuList'),keep=FUSEL;
  const fit=c=>!c.hide&&(!q||(c.n+' '+c.g).toLowerCase().includes(q));
  L0.innerHTML=CATG.filter(g=>CAT.some(c=>c.g===g&&fit(c))).map(g=>`<h4>${g}</h4>`+CAT.filter(c=>c.g===g&&fit(c)).map(c=>`<label data-k="${c.k}" class="${keep[c.k]?'ck':''}"><input type="checkbox" ${keep[c.k]?'checked':''}><span>${c.n}</span><input class="qty" type="number" min="1" max="20" value="${keep[c.k]||1}" inputmode="numeric" aria-label="Liczba sztuk"></label>`).join('')).join('')||'<p class="mut">Nic nie znaleziono.</p>';
  fuPickCount()}
const fuQty=v=>Math.max(1,Math.min(20,Math.round(+v)||1));
function fuPickCount(){const n=Object.values(FUSEL).reduce((s,v)=>s+fuQty(v),0);$('#fuOk').disabled=!n;$('#fuOk').textContent=n?`Dodaj zaznaczone (${n})`:'Dodaj zaznaczone'}
function openFuPick(){if(!cur())return;FUSEL={};$('#fuQ').value='';$('#fuList').innerHTML='';fuPickRender();$('#dFu').showModal();try{document.activeElement.blur()}catch(e){}$('#fuList').scrollTop=0}
$('#fuList').addEventListener('change',e=>{const l=e.target.closest('label');if(!l)return;if(e.target.type==='checkbox'){l.classList.toggle('ck',e.target.checked);if(e.target.checked)FUSEL[l.dataset.k]=fuQty(l.querySelector('.qty').value);else delete FUSEL[l.dataset.k]}else if(l.classList.contains('ck'))FUSEL[l.dataset.k]=fuQty(e.target.value);fuPickCount()});
$('#fuList').addEventListener('input',e=>{const l=e.target.closest('label');if(e.target.classList.contains('qty')&&l&&l.classList.contains('ck')){FUSEL[l.dataset.k]=fuQty(e.target.value);fuPickCount()}});
$('#fuList').addEventListener('click',e=>{if(e.target.classList.contains('qty'))e.preventDefault()});
$('#fuQ').addEventListener('input',fuPickRender);
// przy otwartej klawiaturze okno mebli kurczy się do widocznej części ekranu, lista dalej się przewija
if(window.visualViewport){const vv=()=>{$('#dFu').style.maxHeight=Math.round(visualViewport.height*.92)+'px'};visualViewport.addEventListener('resize',vv);vv()}
$('#fuCancel').onclick=()=>$('#dFu').close();
$('#fuOk').onclick=()=>{const r=cur();if(!r)return;const items=[];CAT.forEach(c=>{if(FUSEL[c.k])for(let i=0;i<fuQty(FUSEL[c.k]);i++)items.push(c)});
  if(!items.length)return;mark();const g=geo(r),xs=g.pts.map(p=>p[0]),ys=g.pts.map(p=>p[1]),X0=Math.min(...xs)+.05,X1=Math.max(...xs)-.05,Y0=Math.min(...ys)+.05;
  let x=X0,y=Y0,rowD=0;r.furn=r.furn||[];let last=null;
  for(const c of items){const w=c.w,d=c.k==='wallp'?(P.wt||0.12):c.d;if(x+w>X1&&x>X0){x=X0;y+=rowD+.05;rowD=0}
    const f={id:uid(),tb:1,k:c.k,x:Math.round((x+w/2)*100)/100,y:Math.round((y+d/2)*100)/100,rot:0,w,d};clampFu(r,f);r.furn.push(f);last=f;x+=w+(c.t==='cab'||c.t==='pax'||c.t==='chest'?0:.05);rowD=Math.max(rowD,d)}
  selFu=last.id;$('#dFu').close();save();all();toast(items.length===1?'Dodano: '+items[0].n+'. Przeciągnij na miejsce.':'Dodano '+items.length+' mebli. Przeciągnij je na miejsce.')};
const CATG=[...new Set(CAT.filter(c=>!c.hide).map(c=>c.g))];
const catOf=f=>CAT.find(c=>c.k===f.k)||{n:'Mebel',t:'box'};
let selFu=null;
const rq=a=>((Math.round(a)%360)+360)%360;
function fuBox(f){const q=rq(f.rot||0),sw=q===90||q===270,w=sw?f.d:f.w,d=sw?f.w:f.d;return{x0:f.x-w/2,x1:f.x+w/2,y0:f.y-d/2,y1:f.y+d/2,ax:q%90===0}}
function furnSVG(f,r,local,o){const c=catOf(f),T=tf(r,local),p=T([f.x,f.y]),ang=(local?0:r.rot)+(f.rot||0),w=f.w,d=f.d,x0=-w/2,y0=-d/2,x1=w/2,y1=d/2;
  const Rc=(x,y,ww,hh,cl='fb',rx=0)=>`<rect class="${cl}" x="${x}" y="${y}" width="${Math.max(ww,0.001)}" height="${Math.max(hh,0.001)}"${rx?` rx="${rx}"`:''}/>`;
  const Ci=(cx,cy,rr,cl='fb')=>`<circle class="${cl}" cx="${cx}" cy="${cy}" r="${rr}"/>`,Ln=(a,b,c2,d2)=>`<line class="fd" x1="${a}" y1="${b}" x2="${c2}" y2="${d2}"/>`;
  const flip=(((ang%360)+360)%360)>90&&(((ang%360)+360)%360)<=270,Tx=(t,sz,yy=0)=>`<text class="ftx" x="0" y="${yy}" font-size="${sz}" text-anchor="middle" dominant-baseline="middle"${flip?` transform="rotate(180 0 ${yy})"`:''}>${t}</text>`;
  const ochair=(cx,cy,a)=>{let l='';for(let i=0;i<5;i++){const t=(i*72+36)*Math.PI/180;l+=Ln(0,0,.3*Math.sin(t),-.3*Math.cos(t))}
    return`<g transform="translate(${cx} ${cy}) rotate(${a})">${l}${Rc(-.24,-.2,.48,.44,'fb',.12)}${Rc(-.23,-.27,.46,.09,'fb',.045)}</g>`};
  const colSVG=f=>{const[px,py,nx,ny]=colPos(c.t,w,d,colWall(f));return Ci(px,py,.025,'fd')+Ln(px,py,px+nx*.2,py+ny*.2)+Ci(px+nx*.2,py+ny*.2,.1,'fd')};
  const chair=(cx,cy,a)=>`<g transform="translate(${cx} ${cy}) rotate(${a})">${Rc(-.22,-.22,.44,.44,'fb',.05)}${Ln(-.2,-.17,.2,-.17)}</g>`;
  let g='';
  switch(c.t){
   case'bed':{g=Rc(x0,y0,w,d);const pw=w>=1.2?w/2-.09:w-.16;if(w>=1.2){g+=Rc(x0+.06,y0+.08,pw,.34,'fd2',.06)+Rc(.03,y0+.08,pw,.34,'fd2',.06)}else g+=Rc(x0+.08,y0+.08,pw,.34,'fd2',.06);g+=Ln(x0,y0+.55,x1,y0+.55)+Ln(x1-.35,y0+.55,x1,y0+.9);break}
   case'pax':g=Rc(x0,y0,w,d)+Ln(x0,y0,x1,y1)+(f.doors?Ln(x0,y1-.03,x1,y1-.03)+(w>.6?(()=>{const xm=Math.abs(w-.75)<.03?x0+.5:0;return Ln(xm,y1-.03,xm,y1)})():''):'');break;
   case'sofa':g=Rc(x0,y0,w,d,'fb',.06)+Rc(x0,y0,w,.22,'fd2')+Rc(x0,y0,.18,d,'fd2')+Rc(x1-.18,y0,.18,d,'fd2');for(let i=1;i<3;i++)g+=Ln(x0+.18+(w-.36)*i/3,y0+.22,x0+.18+(w-.36)*i/3,y1);break;
   case'sofaL':{const cw=.9;g=(f.side==='L'?'<g transform="scale(-1 1)">':'<g>')+`<path class="fb" d="M${x0} ${y0}H${x1}V${y1}H${x1-cw}V${y0+.9}H${x0}Z"/>`+Rc(x0,y0,w,.22,'fd2')+Rc(x0,y0,.18,.9,'fd2')+Rc(x1-.18,y0,.18,d,'fd2')+Ln(x1-cw,y0+.9,x1-.18,y0+.9)+Ln(x0+.18+(w-cw-.18)/2,y0+.22,x0+.18+(w-cw-.18)/2,y0+.9)+'</g>';break}
   case'arm':g=Rc(x0,y0,w,d,'fb',.06)+Rc(x0,y0,w,.2,'fd2')+Rc(x0,y0,.15,d,'fd2')+Rc(x1-.15,y0,.15,d,'fd2');break;
   case'tsq':g=Rc(x0,y0,w,d,'fb',.02);break;
   case'tround':g=Ci(0,0,Math.min(w,d)/2);break;
   case'dsq':case'dround':// krzesła 44×44 wsunięte pod blat; przy dłuższym blacie dochodzą kolejne
     g=seatPos(c.t,w,d,SEAT_IN).map(([x,y,a])=>chair(x,y,a)).join('')+(c.t==='dsq'?Rc(-w/2,-d/2,w,d,'fb',.02):`<ellipse class="fb" cx="0" cy="0" rx="${w/2}" ry="${d/2}"/>`);break;
   case'desk':{g=ochair(0,y1+SEAT_IN,180)+Rc(x0,y0,w,d,'fb',.02);// na blacie: laptop z lewej, lampka z prawej
     const k=Math.min(1,w/1.2,d/.6),lw=.34*k,lh=.24*k,lx=x0+.06*k+lw/2,ly=y0+d*.55,lr=.09*k,px=x1-.06*k-lr,py=y0+.06*k+lr;
     g+=Rc(lx-lw/2,ly-lh/2,lw,lh*.4,'fd',.01)+Rc(lx-lw/2,ly-lh/2+lh*.45,lw,lh*.55,'fd',.01)+Rc(lx-lw*.18,ly+lh*.3,lw*.36,lh*.14,'fd',.005)
       +Ci(px,py,lr,'fd')+Ci(px,py,lr*.35,'fd')+Ln(px,py+lr,px,py+lr*1.5);break}
   case'night':{const lr=Math.min(.08,w*.18);g=Rc(x0,y0,w,d)+Ln(x0,y1-.03,x1,y1-.03)+Ci(0,(y0+y1)/2-.02,lr,'fd')+Ci(0,(y0+y1)/2-.02,lr*.35,'fd');break}
   case'vanity':{// umywalka (1 lub 2) prostokątna, bateria wycentrowana za każdą
     const n=f.nb===2?2:1,bw=Math.min(n===2?.45:.6,w*(n===2?.36:.5)),bd=Math.min(d*.58,d-.13),by=y0+.1;g=Rc(x0,y0,w,d,'fb',.02);
     for(let i=0;i<n;i++){const cx=n===2?(i?w/4:-w/4):0;g+=Rc(cx-bw/2,by,bw,bd,'fd',.05)+Ci(cx,by+bd/2,.012,'fd')+Rc(cx-.02,y0+.02,.04,.05,'fd',.01)+Ln(cx,y0+.07,cx,by+.04)}break}
   case'basin':{const r0=Math.min(w,d)*.2;g=`<path class="fb" d="M${x0} ${y0}L${x1} ${y0}L${x1} ${y1-r0}Q${x1} ${y1} ${x1-r0} ${y1}L${x0+r0} ${y1}Q${x0} ${y1} ${x0} ${y1-r0}Z"/><ellipse class="fd" cx="0" cy="${y0+d*.58}" rx="${w*.36}" ry="${d*.3}"/>`+Ci(0,y0+d*.58,.012,'fd')+Ci(0,y0+.05,.015,'fd');break}
   case'wc':{// stelaż podtynkowy (prostokąt z przyciskiem) + podwieszana miska przyklejona do zabudowy
     const fh=Math.min(.2,d*.3),bw=Math.min(.36,w*.9),by0=y0+fh,bl=d-fh,r0=bw/2;
     g=Rc(x0,y0,w,fh,'fb',.01)+Rc(-Math.min(.12,w*.3),y0+fh*.3,Math.min(.24,w*.6),fh*.4,'fd',.01)+Ln(0,y0+fh*.3,0,y0+fh*.7)
      +`<path class="fb" d="M${-bw/2} ${by0}L${bw/2} ${by0}L${bw/2} ${y1-r0}A${r0} ${bl-r0>0?r0*1.15:r0} 0 0 1 ${-bw/2} ${y1-r0}Z"/>`
      +`<path class="fd" d="M${-bw/2+.05} ${by0+.07}L${bw/2-.05} ${by0+.07}L${bw/2-.05} ${y1-r0}A${r0-.05} ${(r0-.05)*1.15} 0 0 1 ${-bw/2+.05} ${y1-r0}Z"/>`;break}
   case'bidet':g=`<path class="fb" d="M${x0} ${y0}L${x1} ${y0}L${x1} ${y1-w/2}A${w/2} ${w/2} 0 0 1 ${x0} ${y1-w/2}Z"/><path class="fd" d="M${x0+.06} ${y0+.07}L${x1-.06} ${y0+.07}L${x1-.06} ${y1-w/2}A${w/2-.06} ${w/2-.06} 0 0 1 ${x0+.06} ${y1-w/2}Z"/>`+Ci(0,y0+.035,.012,'fd')+Ci(0,y1-w/2,.012,'fd');break;
   case'shower':g=Rc(x0,y0,w,d,'fb',.03)+Rc(x0+.04,y0+.04,w-.08,d-.08,'fd',.02)+(()=>{const cw=colWall(f),dx=cw==='L'?x1-.13:x0+.13;return Ci(dx,0,.035,'fd')+Ci(dx,0,.015,'fd')})()+colSVG(f);break;
   case'bath':g=Rc(x0,y0,w,d,'fb',.04)+Rc(x0+.06,y0+.06,w-.12,d-.12,'fd',.08)+Ln(x0+.1,-.06,x0+.1,.06)+Ln(x0+.1,0,x0+.16,0)+Ci(x0+.28,0,.02,'fd');break;
   case'bathc':{const i=.07;g=`<path class="fb" d="M${x0} ${y0}L${x1} ${y0}L${x1} ${y1}A${w} ${d} 0 0 1 ${x0} ${y0}Z"/><path class="fd" d="M${x0+i*1.8} ${y0+i}L${x1-i} ${y0+i}L${x1-i} ${y1-i*1.8}A${w-i*1.5} ${d-i*1.5} 0 0 1 ${x0+i*1.8} ${y0+i}Z"/>`+Ln(x1-.08,y0+.12,x1-.08,y0+.2)+`<ellipse class="fd" cx="${x1-.2}" cy="${y0+d*.45}" rx=".04" ry=".02"/>`;break}
   case'chair':g=`<g transform="scale(${w/.44} ${d/.44})">${chair(0,0,180)}</g>`;break;
   case'showerq':g=`<path class="fb" d="M${x0} ${y0}L${x1} ${y0}L${x1} ${y1}A${w} ${d} 0 0 1 ${x0} ${y0}Z"/><path class="fd" d="M${x0+.07} ${y0+.04}L${x1-.04} ${y0+.04}L${x1-.04} ${y1-.07}A${w-.08} ${d-.08} 0 0 1 ${x0+.07} ${y0+.04}Z"/>`+Ci(x1-.13,0,.035,'fd')+Ci(x1-.13,0,.015,'fd')+colSVG(f);break;
   case'tv':{const sw=Math.min(w*.35,.4),sd=Math.max(.06,d*.55);g=Rc(-sw/2,-sd/2,sw,sd,'fb',.02)+Rc(x0,y0+.02,w,.05,'fwall',.01);break}
   case'xbox':g=Rc(x0,y0,w,d,'fwall',.012)+Ci(0,0,w*.32,'fd');break;
   case'custom':g=Rc(x0,y0,w,d)+Tx(esc(f.lab||'Mebel'),Math.max(.05,Math.min(.14,w/Math.max(4,(f.lab||'Mebel').length)*1.6,d*.35)));break;
   case'cart':{// wózek: z lewej 3 szuflady, z prawej półki z listewek, kółka w narożnikach (widok z góry = blat)
     const dx=x0+w*.57;g=Rc(x0,y0,w,d,'fb',.01)+Ln(dx,y0,dx,y1)+Ln(x0+.08,y1-.025,dx-.08,y1-.025)+Ln(dx+.03,y0+d*.33,x1-.03,y0+d*.33)+Ln(dx+.03,y0+d*.66,x1-.03,y0+d*.66)
       +Ci(x0+.03,y0+.03,.02,'fd')+Ci(x1-.03,y0+.03,.02,'fd')+Ci(x0+.03,y1-.03,.02,'fd')+Ci(x1-.03,y1-.03,.02,'fd');break}
   case'rtv':{const tw=Math.min(w*.8,1.4),sz=Math.min(.13,d*.32,w*.18);g=Rc(x0,y0,w,d)+Rc(-tw/2,y0+.04,tw,.05,'fwall',.01)+Ln(-.12,y0+.09,-.12,y0+.13)+Ln(.12,y0+.09,.12,y0+.13)+Tx('RTV',sz,(y1+y0+.13)/2);break}
   case'shelf':{// regał widziany z góry: rama, słupki co ok. 80 cm, grzbiety książek o różnej grubości
     g=Rc(x0,y0,w,d)+Ln(x0,y1-.012,x1,y1-.012)+Ln(x0,y1-.028,x1,y1-.028);const n=Math.max(1,Math.round(w/.8)),bk=[.03,.022,.035,.026,.04,.02,.03,.028,.024,.036,.018,.032];let k=0;
     for(let i=1;i<n;i++){const xx=x0+w*i/n;g+=Ln(xx,y0,xx,y1)}
     for(let i=0;i<n;i++){let x=x0+w*i/n+.015;const e=x0+w*(i+1)/n-.015;while(x<e-.02){const bw=Math.min(bk[k%bk.length],e-x),bd=d*(.62+((k*7)%5)*.05);g+=Rc(x,y0+.015,bw,Math.min(bd,d-.07),'fd');x+=bw+.002;k++;if(k%7===0)x+=.05+((k*3)%3)*.025}}
     break}
   case'chest':g=Rc(x0,y0,w,d)+Ln(x0,y1-.03,x1,y1-.03)+(w>1?Ln(0,y1-.03,0,y1):'')+Tx(Math.round(w*100),Math.min(.14,w*.3));break;
   case'cab':g=Rc(x0,y0,w,d)+Ln(x0,y1-.03,x1,y1-.03)+(w>=.3?Tx(Math.round(w*100),Math.min(.14,w*.45)):'');break;
   case'cabcor':{// część „ślepa” (przekątna) przy narożniku: domyślnie z lewej, f.side==='R' = z prawej; zlew w części otwieranej
     let m=Rc(x0,y0,w,d)+Ln(x0,y1-.03,x1,y1-.03)+`<path class="fd" d="M${x0+.6} ${y0}V${y1}M${x0} ${y0}L${x0+.6} ${y1}"/>`;
     if(f.cs){const bx=x0+.68,bw=w-.76;m+=Rc(bx,y0+.12,bw,d-.2,'fd2',.06)+Ci(bx+bw/2,y0+.12+(d-.2)/2,.03,'fd')+Ci(bx+bw/2,y0+.06,.025,'fd')}
     g=(f.side==='R'?'<g transform="scale(-1 1)">':'<g>')+m+'</g>'+(f.cs?'':Tx('128',.14,0));break}
   case'cabc88':{// szafka narożna 88×88 w kształcie L: narożnik domyślnie z lewej, f.side==='R' = z prawej; zlew w narożniku (skośnie)
     const a=.6;let m=`<path class="fb" d="M${x0} ${y0}H${x1}V${y0+a}H${x0+a}V${y1}H${x0}Z"/>`+Ln(x0+a,y0+a-.03,x1,y0+a-.03)+Ln(x0+a-.03,y0+a,x0+a-.03,y1)+`<path class="fd" d="M${x0} ${y0}L${x0+a} ${y0+a}"/>`;
     if(f.cs){const cx=x0+.36,cy=y0+.36;m+=`<rect class="fd2" x="${cx-.2}" y="${cy-.16}" width=".4" height=".32" rx=".06" transform="rotate(-45 ${cx} ${cy})"/>`+Ci(cx,cy,.03,'fd')+Ci(x0+.12,y0+.12,.025,'fd')}
     g=(f.side==='R'?'<g transform="scale(-1 1)">':'<g>')+m+'</g>';break}
   case'top':g=Rc(x0,y0,w,d,'ftop');break;
   case'sink':{g=Rc(x0,y0,w,d);const n=f.nb===2?2:1,iw=(w-.16-(n-1)*.04)/n;for(let i=0;i<n;i++){const bx=x0+.08+i*(iw+.04);g+=Rc(bx,y0+.12,iw,d-.2,'fd2',.06)+Ci(bx+iw/2,y0+.12+(d-.2)/2,.03,'fd')}g+=Ci(0,y0+.06,.025,'fd');break}
   case'hob':{g=Rc(x0,y0,w,d);const ox=w/4,oy=d/4;g+=Ci(-ox,-oy,.09,'fd')+Ci(ox,-oy,.07,'fd')+Ci(-ox,oy,.07,'fd')+Ci(ox,oy,.09,'fd');break}
   case'dw':g=Rc(x0,y0,w,d)+Ln(x0,y1-.03,x1,y1-.03)+Tx('ZM',.14);break;
   case'wmb':g=Rc(x0,y0,w,d)+Ln(x0,y1-.03,x1,y1-.03)+Ci(0,.02,.2,'fd')+Tx('PR',.12,.02);break;
   case'wm':g=Rc(x0,y0,w,d)+Rc(x0,y0,w,.1,'fd2')+Ci(0,.05,.21,'fd');break;
   case'dwf':g=Rc(x0,y0,w,d)+Rc(x0,y0,w,.08,'fd2')+Tx('ZM',.13,.03);break;
   case'wallp':g=Rc(x0,y0,w,d,'fwall');break;
   case'col':g=Rc(x0,y0,w,d,'fwall');break;
   case'shaft':g=Rc(x0,y0,w,d)+Ln(x0,y0,x1,y1)+Ln(x1,y0,x0,y1);break;
   case'fridge':g=Rc(x0,y0,w,d)+Ln(x0,y1-.05,x1,y1-.05)+Tx('LOD',.13);break;
   default:g=Rc(x0,y0,w,d)}
  const sel=!o.print&&f.id===selFu;
  if(sel&&(c.t==='dsq'||c.t==='dround'||c.t==='desk')){const sz=c.t==='desk'?.5:.44;
    for(const[x,y,a]of seatPos(c.t,w,d,c.t==='desk'?.42:.34))g+=`<rect class="fzone${chairBad(r,f,x,y,a,sz)?' bad':''}" x="${x-sz/2}" y="${y-sz/2}" width="${sz}" height="${sz}" rx=".05" transform="rotate(${a} ${x} ${y})"/>`}
  if(sel){const zn=c.t==='pax'&&!f.doors?{z:.3}:fuZone(c.t,w,d);if(zn){const bad=zoneBad(r,f,zn)?' bad':'';
    if(zn.arcs)for(const[hx,dir,rr]of zn.arcs){const ex=hx+dir*rr;g+=`<path class="fzone${bad}" d="M${hx} ${y1}L${hx} ${y1+rr}A${rr} ${rr} 0 0 ${dir>0?0:1} ${ex} ${y1}"/>`}
    else g+=`<rect class="fzone${bad}" x="${x0}" y="${y1}" width="${w}" height="${zn.z}"/>`}}
  return`<g class="fu${sel?' fsel':''}" transform="translate(${p[0]} ${p[1]}) rotate(${ang})">${g}${o.print?'':`<rect class="fhit" data-fu="${f.id}" data-fr="${r.id}" x="${x0}" y="${y0}" width="${w}" height="${d}"/>`}</g>`}
// strefa otwierania przed frontem mebla (lokalnie: przód = y1): łuki drzwi albo prostokąt wysuwu szuflad / klapy
function fuZone(t,w,d){
  if(t==='pax'||t==='fridge'){if(t==='pax'&&w>.76){const h=w/2;return{arcs:[[-w/2,1,h],[w/2,-1,h]],z:h}}return{arcs:[[-w/2,1,w]],z:w}}
  if(t==='cab'||t==='sink'||t==='cabcor')return{z:.55};
  if(t==='dw'||t==='dwf')return{z:Math.max(.5,d)};
  if(t==='wm'||t==='wmb')return{z:.55};
  if(t==='chest'||t==='night'||t==='rtv'||t==='vanity'||t==='cart')return{z:Math.max(.35,Math.min(.55,d*.9))};
  return null}
function zoneBad(r,f,zn){const a=(f.rot||0)*Math.PI/180,c=Math.cos(a),sn=Math.sin(a),T=(x,y)=>[f.x+x*c-y*sn,f.y+x*sn+y*c],y1=f.d/2,z=zn.z,
    pts=[T(-f.w/2,y1+z),T(f.w/2,y1+z),T(-f.w/2,y1+.01),T(f.w/2,y1+.01),T(0,y1+z)],poly=nxOutline(r);
  const inside=(q)=>{let k=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const[xi,yi]=poly[i],[xj,yj]=poly[j];if((yi>q[1])!==(yj>q[1])&&q[0]<(xj-xi)*(q[1]-yi)/(yj-yi)+xi)k=!k}return k};
  if(pts.some(q=>!inside(q)))return true;
  const xs=pts.map(q=>q[0]),ys=pts.map(q=>q[1]),zx0=Math.min(...xs)+.005,zx1=Math.max(...xs)-.005,zy0=Math.min(...ys)+.005,zy1=Math.max(...ys)-.005;
  return(r.furn||[]).some(o=>{if(o===f||onTop(o))return false;const b=fuBox(o);return b.x0<zx1&&b.x1>zx0&&b.y0<zy1&&b.y1>zy0})}
// odległości zaznaczonego mebla do ścian i najbliższych mebli (4 kierunki)
function fuDims(r,f,T,fs){const b=fuBox(f);if(!b.ax)return'';const poly=nxOutline(r),segs=[];
  for(let i=0;i<poly.length;i++)segs.push([poly[i],poly[(i+1)%poly.length]]);
  for(const o of r.furn||[]){if(o===f||onTop(o))continue;const c=fuBox(o);if(!c.ax)continue;segs.push([[c.x0,c.y0],[c.x1,c.y0]],[[c.x1,c.y0],[c.x1,c.y1]],[[c.x1,c.y1],[c.x0,c.y1]],[[c.x0,c.y1],[c.x0,c.y0]])}
  const cast=(p,dx,dy)=>{let best=1e9;for(const[a,q]of segs){const ex=q[0]-a[0],ey=q[1]-a[1],den=dx*ey-dy*ex;if(Math.abs(den)<1e-9)continue;
    const t=((a[0]-p[0])*ey-(a[1]-p[1])*ex)/den,u=((a[0]-p[0])*dy-(a[1]-p[1])*dx)/den;if(t>1e-4&&u>=-1e-6&&u<=1+1e-6&&t<best)best=t}return best};
  const mx=(b.x0+b.x1)/2,my=(b.y0+b.y1)/2;let s='';
  for(const[p,dx,dy]of[[[b.x0,my],-1,0],[[b.x1,my],1,0],[[mx,b.y0],0,-1],[[mx,b.y1],0,1]]){const t=cast(p,dx,dy);if(!(t<20)||t<.005)continue;
    const q=[p[0]+dx*t,p[1]+dy*t],A=T(p),B=T(q),M=T([(p[0]+q[0])/2,(p[1]+q[1])/2]);
    s+=`<line class="fdl" x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}"/><text class="fdt" font-size="${fs}" stroke-width="${fs*.35}" x="${M[0]}" y="${M[1]}" text-anchor="middle" dominant-baseline="middle">${Math.round(t*100)}</text>`}
  return s}
// symbol okna jak na rysunku technicznym: rama, szyba w każdym skrzydle, słupki między skrzydłami
function winSym(A,ux,uy,nx,ny,L,sk){const P=(t,q)=>[A[0]+ux*t+nx*q,A[1]+uy*t+ny*q],poly=(c,pts)=>`<polygon class="${c}" points="${pts.map(p=>p.join(',')).join(' ')}"/>`,
    ln=(t0,q0,t1,q1)=>{const p=P(t0,q0),q=P(t1,q1);return`<line class="wf" x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"/>`},F=.065,m=Math.min(.07,L*.08);
  let s=ln(0,F,L,F)+ln(0,-F,L,-F)+ln(0,-F,0,F)+ln(L,-F,L,F);sk=Math.max(1,Math.min(3,sk|0));
  for(let i=0;i<sk;i++){const t0=L*i/sk+(i?m/2:0)+.03,t1=L*(i+1)/sk-(i<sk-1?m/2:0)-.03;if(t1>t0)s+=poly('wg',[P(t0,-.022),P(t1,-.022),P(t1,.022),P(t0,.022)])}
  for(let i=1;i<sk;i++){const t=L*i/sk;s+=poly('wm2',[P(t-m/2,-F),P(t+m/2,-F),P(t+m/2,F),P(t-m/2,F)])}
  return s}
// linie otwarcia skrzydeł okna (do środka pokoju): 1 skrzydło z lewej, 2 skrzydła na zewnętrznych krawędziach, 3: lewe, środkowe, prawe
function winSwing(A,ux,uy,nx,ny,L,sk,hs){sk=Math.max(1,Math.min(3,sk|0));const P=t=>[A[0]+ux*t,A[1]+uy*t];let s='';
  const arc=(h,e)=>{const H=P(h),Ee=P(e),r=Math.abs(e-h),lf=[H[0]+nx*r,H[1]+ny*r],lx=lf[0]-H[0],ly=lf[1]-H[1],ex=Ee[0]-H[0],ey=Ee[1]-H[1],cr=lx*ey-ly*ex;
    return`<path class="wsw" d="M${H[0]} ${H[1]}L${lf[0]} ${lf[1]}A${r} ${r} 0 0 ${cr>0?1:0} ${Ee[0]} ${Ee[1]}"/>`};
  const w=L/sk;if(sk===1)s+=hs==='R'?arc(L,0):arc(0,L);else if(sk===2)s+=arc(0,w)+arc(L,w);else s+=arc(0,w)+arc(w,2*w)+arc(L,2*w);return s}
const fuName=f=>catOf(f).t==='custom'&&f.lab?f.lab:catOf(f).n;
const isTV=f=>catOf(f).t==='tv',onTop=f=>{const t=catOf(f).t;return t==='tv'||t==='xbox'};   // telewizor i konsola kładzione na meblu
// telewizor położony na meblu: środek na środku mebla, ten sam obrót, rysowany nad nim
function tvHost(r,f){return(r.furn||[]).find(o=>o!==f&&!onTop(o)&&(()=>{const b=fuBox(o);return f.x>b.x0&&f.x<b.x1&&f.y>b.y0&&f.y<b.y1})())}
function topsOn(r,h){return(r.furn||[]).filter(o=>catOf(o).t==='xbox'&&tvHost(r,o)===h)}   // konsole leżące na meblu (jadą razem z nim)
function tvsOn(r,h){return(r.furn||[]).filter(o=>isTV(o)&&Math.abs(o.x-h.x)<.01&&Math.abs(o.y-h.y)<.01)}
const opName=o=>o.t==='door'?'Drzwi':o.t==='bdoor'?'Drzwi balkonowe':'Okno',slOf=o=>o.t==='win'?(o.sl!=null?o.sl:.9):0;
const wnG=()=>P&&P.wnd!=null?P.wnd:.2,ndOf=op=>op.nd!=null?op.nd:wnG();
// miejsca krzeseł wokół stołu / przy biurku: [x, y, obrót] w układzie mebla; off = odległość środka krzesła od krawędzi blatu
const SEAT_IN=-.04;
function seatPos(t,w,d,off){const o=[];if(t==='desk'){o.push([0,d/2+off,180]);return o}
  const nx=Math.max(1,Math.floor(w/.6+1e-6)),ny=Math.max(1,Math.floor(d/.6+1e-6));
  for(let i=0;i<nx;i++){const cx=-w/2+w*(i+.5)/nx;o.push([cx,-d/2-off,0],[cx,d/2+off,180])}
  for(let i=0;i<ny;i++){const cy=-d/2+d*(i+.5)/ny;o.push([w/2+off,cy,90],[-w/2-off,cy,270])}
  return o}
// czy odsunięte krzesło wychodzi poza pokój albo wchodzi na inny mebel
function chairBad(r,f,cx,cy,ad,sz){const a=(f.rot||0)*Math.PI/180,c=Math.cos(a),sn=Math.sin(a),b=ad*Math.PI/180,cb=Math.cos(b),sb=Math.sin(b),h=sz/2-.01,poly=nxOutline(r);
  const pts=[[-h,-h],[h,-h],[h,h],[-h,h]].map(([x,y])=>{const lx=cx+x*cb-y*sb,ly=cy+x*sb+y*cb;return[f.x+lx*c-ly*sn,f.y+lx*sn+ly*c]});
  const inside=q=>{let k=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const[xi,yi]=poly[i],[xj,yj]=poly[j];if((yi>q[1])!==(yj>q[1])&&q[0]<(xj-xi)*(q[1]-yi)/(yj-yi)+xi)k=!k}return k};
  if(pts.some(q=>!inside(q)))return true;const xs=pts.map(q=>q[0]),ys=pts.map(q=>q[1]),X0=Math.min(...xs),X1=Math.max(...xs),Y0=Math.min(...ys),Y1=Math.max(...ys);
  return(r.furn||[]).some(o=>{if(o===f||onTop(o))return false;const q=fuBox(o);return q.x0<X1&&q.x1>X0&&q.y0<Y1&&q.y1>Y0})}
// kolumna prysznicowa: ściana kabiny (B = tył, L = lewa, R = prawa); domyślnie krótsza ściana
const CABFR=['szuflada + drzwi','drzwi','2 szuflady','3 szuflady','4 szuflady'],CABFS=['gładkie','z ramką','frezowane'],COLW={B:'tył',L:'lewa',R:'prawa'},PAXIN=['półki','drążek + szuflady','2 drążki + kosz','półki + szuflady'];
function colWall(f){const t=catOf(f).t;if(t==='showerq')return f.cw==='R'?'R':'B';return f.cw||(f.w>f.d+1e-6?'L':'B')}
function colPos(t,w,d,cw){if(t==='showerq')return cw==='R'?[w/2-.06,-d/2+.3,-1,0]:[w/2-.3,-d/2+.06,0,1];
  return cw==='L'?[-w/2+.06,0,1,0]:cw==='R'?[w/2-.06,0,-1,0]:[0,-d/2+.06,0,1]}
function findFu(id){for(const r of P.rooms)for(const f of r.furn||[])if(f.id===id)return{r,f};return null}
const NOSNAP=new Set(['tsq','tround','dsq','dround']);
function snapFu(r,f){if(catOf(f).t==='xbox'){const h=tvHost(r,f);f.x=Math.round(f.x*100)/100;f.y=Math.round(f.y*100)/100;if(h){f.rot=h.rot||0;const i=r.furn.indexOf(f);if(i>=0&&i<r.furn.length-1){r.furn.splice(i,1);r.furn.push(f)}}return}   // konsola: leży tam, gdzie ją położysz
  if(isTV(f)){const h=tvHost(r,f);if(h){f.x=h.x;f.y=h.y;f.rot=h.rot||0;const i=r.furn.indexOf(f);if(i>=0&&i<r.furn.length-1){r.furn.splice(i,1);r.furn.push(f)}return}}
  const thr=SNAP/V.s,b=fuBox(f);if(!b.ax||NOSNAP.has(catOf(f).t)){f.x=Math.round(f.x*100)/100;f.y=Math.round(f.y*100)/100;clampFu(r,f);return}
  const g=geo(r),n=r.walls.length,bx={v:null,e:thr},by={v:null,e:thr},tryX=(dlt)=>{if(Math.abs(dlt)<bx.e){bx.e=Math.abs(dlt);bx.v=dlt}},tryY=(dlt)=>{if(Math.abs(dlt)<by.e){by.e=Math.abs(dlt);by.v=dlt}};
  const ov=(a0,a1,b0,b1)=>Math.min(a1,b1)-Math.max(a0,b0)>-thr;
  for(let i=0;i<n;i++){const p=g.pts[i],q=g.pts[i+1];
    if(Math.abs(p[0]-q[0])<1e-6&&ov(b.y0,b.y1,Math.min(p[1],q[1]),Math.max(p[1],q[1]))){tryX(p[0]-b.x0);tryX(p[0]-b.x1)}
    if(Math.abs(p[1]-q[1])<1e-6&&ov(b.x0,b.x1,Math.min(p[0],q[0]),Math.max(p[0],q[0]))){tryY(p[1]-b.y0);tryY(p[1]-b.y1)}}
  for(const o of r.furn||[]){if(o===f||onTop(o))continue;const c=fuBox(o);if(!c.ax)continue;
    if(ov(b.y0,b.y1,c.y0,c.y1)){tryX(c.x1-b.x0);tryX(c.x0-b.x1);tryX(c.x0-b.x0);tryX(c.x1-b.x1)}
    if(ov(b.x0,b.x1,c.x0,c.x1)){tryY(c.y1-b.y0);tryY(c.y0-b.y1);tryY(c.y0-b.y0);tryY(c.y1-b.y1)}}
  f.x=bx.v!==null?Math.round((f.x+bx.v)*1000)/1000:Math.round(f.x*100)/100;f.y=by.v!==null?Math.round((f.y+by.v)*1000)/1000:Math.round(f.y*100)/100;clampFu(r,f)}
function clampFu(r,f){const g=geo(r),xs=g.pts.map(p=>p[0]),ys=g.pts.map(p=>p[1]),b=fuBox(f),mx=Math.min(...xs),Mx=Math.max(...xs),my=Math.min(...ys),My=Math.max(...ys);
  if(b.x1-b.x0<=Mx-mx){if(b.x0<mx)f.x+=mx-b.x0;else if(b.x1>Mx)f.x-=b.x1-Mx}if(b.y1-b.y0<=My-my){if(b.y0<my)f.y+=my-b.y0;else if(b.y1>My)f.y-=b.y1-My}f.x=r3(f.x);f.y=r3(f.y)}
function futb(){const t=$('#futb'),h=selFu&&findFu(selFu);t.hidden=!h||view!=='proj';if(t.hidden)return;
  $('#futbN').textContent=fuName(h.f);$('#futbDel').hidden=mode!=='room';
  for(const[id,k]of[['#futbW','w'],['#futbD','d']]){const i=$(id);if(document.activeElement!==i)i.value=Math.round(h.f[k]*100)}
  const ct=catOf(h.f).t,crn=ct==='cabcor'||ct==='cabc88',shw=ct==='shower'||ct==='showerq',pax=ct==='pax',nbOk=ct==='sink'||ct==='vanity'||crn||shw||pax;$('#futbNb').hidden=!nbOk;{const cb=ct==='cab';$('#futbFr').hidden=$('#futbFs').hidden=!cb;if(cb){$('#futbFr').textContent='Fronty: '+CABFR[h.f.fr|0];$('#futbFs').textContent='Styl: '+CABFS[h.f.fs|0]}}if(nbOk)$('#futbIn').hidden=!pax;if(pax)$('#futbIn').textContent='Wnętrze: '+PAXIN[h.f.inr|0];$('#futbNb').textContent=pax?'Drzwi: '+(h.f.doors?(Math.abs(h.f.w-.75)<.03?'gładkie 25+50':h.f.doors===2?'TONSTAD':'BERGSBO'):'brak'):shw?'Kolumna: '+COLW[colWall(h.f)]:crn?'Zlew: '+(h.f.cs?'tak':'nie'):(ct==='sink'?'Komory: ':'Umywalki: ')+(h.f.nb===2?2:1);
  $('#futbLw').hidden=ct!=='custom';if(ct==='custom'&&document.activeElement!==$('#futbL'))$('#futbL').value=h.f.lab||'';
  const sl=catOf(h.f).t==='sofaL';$('#futbSide').hidden=!sl&&!crn;if(sl)$('#futbSide').textContent='Szezlong: '+(h.f.side==='L'?'L':'P');if(crn)$('#futbSide').textContent='Narożnik: '+(h.f.side==='R'?'P':'L')}
// zmiana głębokości nie odsuwa mebla od ściany (tył zostaje na miejscu)
function setFuSize(f,k,v){if(k==='d'){const dd=(v-f.d)/2,a=(f.rot||0)*Math.PI/180;f.x=r3(f.x-dd*Math.sin(a));f.y=r3(f.y+dd*Math.cos(a))}f[k]=v}
// kopia mebla przyklejona bokiem (kolejna szafa lub szafka w rzędzie, tyłem do tej samej ściany)
function dupFu(r,f){const c={...f,id:uid()},along=[f.w,0],a=(f.rot||0)*Math.PI/180,v=[along[0]*Math.cos(a)-along[1]*Math.sin(a),along[0]*Math.sin(a)+along[1]*Math.cos(a)];
  const g=geo(r),xs=g.pts.map(p=>p[0]),ys=g.pts.map(p=>p[1]),inside=b=>b.x0>=Math.min(...xs)-1e-6&&b.x1<=Math.max(...xs)+1e-6&&b.y0>=Math.min(...ys)-1e-6&&b.y1<=Math.max(...ys)+1e-6;
  const free=b=>!(r.furn||[]).some(o=>{const q=fuBox(o);return Math.min(b.x1,q.x1)-Math.max(b.x0,q.x0)>0.01&&Math.min(b.y1,q.y1)-Math.max(b.y0,q.y0)>0.01});
  let ok=false;for(const sg of[1,-1]){c.x=r3(f.x+v[0]*sg);c.y=r3(f.y+v[1]*sg);const b=fuBox(c);if(inside(b)&&free(b)){ok=true;break}}
  if(!ok){c.x=r3(f.x+v[0]);c.y=r3(f.y+v[1])}r.furn.push(c);return c}
function bands(list,wt){if(!(wt>0))return'';return list.filter(({r})=>!isOut(r)).map(({r,local})=>{const g=geo(r),f=tf(r,local);return`<polygon class="wb" stroke-width="${wt}" points="${nxOutline(r).map(f).map(p=>p.join(',')).join(' ')}"/>`}).join('')}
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
  const o={px:V.s,fpx:13,mode,sel:P.sel,selWall,selSeg,segs:cur()?wallSegs(cur(),selWall):null};
  const ls=listFor(mode);cv.innerHTML=gr+bands(ls,P.wt)+ls.map(({r,local})=>roomSVG(r,o,local)).join('')+(SK.on?skSVG():'');
}

// ---------- panele ----------
function side(){
  $('#pname').value=P.name;
  if(document.activeElement!==$('#pH'))$('#pH').value=fm(P.h);if(document.activeElement!==$('#pT'))$('#pT').value=fm(P.wt*100,1).replace(/,0$/,'');if(document.activeElement!==$('#pWn'))$('#pWn').value=fm(wnG()*100,1).replace(/,0$/,'');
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
  ${r.walls.map((w,i)=>`<tr class="${i===selWall?'on':''}" data-i="${i}"><td><span class="lt${linked(r)?' p'+(i%2):''}">${L(i)}</span></td><td><input class="num wl" data-i="${i}" value="${fm(w.l,3)}" inputmode="decimal" aria-label="Długość ściany ${L(i)}"></td><td><input class="num wa" data-i="${i}" value="${fm(w.a,1)}" inputmode="decimal" aria-label="Kąt po ścianie ${L(i)}"></td><td><button class="x" data-dw="${i}" title="Usuń ścianę" ${n<=3?'disabled':''}>×</button></td></tr>${(wallSegs(r,i)||[]).map((x,k)=>`<tr class="seg${i===selWall&&selSeg===k?' on':''}" data-si="${i}" data-sk="${k}"><td></td><td colspan="2"><div class="sgr"><span>${x.n}</span><input class="num sgv" data-sw="${i}" data-sk="${k}" value="${fm(x.b-x.a,3)}" inputmode="decimal" aria-label="${x.n}"></div></td><td></td></tr>`).join('')}`).join('')}
  </tbody></table>
  <div class="row" style="margin-top:6px"><button data-tpl="rect">Prostokąt</button><button data-tpl="L">Kształt L</button></div></div>
  <label class="fld">Rodzaj <select id="rKind"><option value="room" ${!isOut(r)?'selected':''}>Pomieszczenie</option><option value="out" ${isOut(r)?'selected':''}>Balkon, taras lub ogród</option></select></label>
  <div class="stats">${(isOut(r)?[['Powierzchnia',fm(st.area)+' m²'],['Obwód',fm(st.per)+' m']]:[['Podłoga',fm(st.area)+' m²'],['Obwód',fm(st.per)+' m'],['Ściany netto',fm(st.wallA)+' m²'],['Kubatura',fm(st.vol)+' m³']]).map(([a,b])=>`<div><small>${a}</small><b>${b}</b></div>`).join('')}</div>
  ${st.gap>0.005?`<div class="warn"><span>Obrys nie domyka się o <b>${fm(st.gap*100,1)} cm</b> (czerwona przerywana linia). Sprawdź pomiary lub kąty.</span><button id="bClose">Domknij, zachowując kąty</button><span class="mut" style="font-size:12px">Zmieni długość zaznaczonej ściany (jeśli biegnie w kierunku przerwy) albo ostatniej ściany w tym kierunku.</span></div>`:''}
  <div class="row"${isOut(r)?' hidden':''}><label class="fld">Wysokość pomieszczenia <input id="rH" class="num" value="${fm(Hh(r))}" inputmode="decimal"> m</label>${r.h!==undefined?`<button id="bHr" class="link">Jak w projekcie (${fm(P.h)} m)</button>`:'<span class="mut" style="font-size:13px">z ustawień projektu</span>'}</div>
  <div><h3>Wnęki i wypusty <span class="mut">wnęka powiększa pokój, wypust (np. komin) wchodzi do środka</span></h3>
  <div class="row" style="margin:6px 0"><button id="bNxOut">+ Wnęka na ścianie ${L(selWall)}</button><button id="bNxIn">+ Wypust na ścianie ${L(selWall)}</button></div>
  ${(()=>{const rows=[];r.walls.forEach((w,i)=>(w.nx||[]).forEach((z,j)=>rows.push(`<tr><td><select data-nw="${i}" data-nj="${j}" data-nk="wall">${r.walls.map((_,q)=>`<option value="${q}" ${q===i?'selected':''}>${L(q)}</option>`).join('')}</select></td>
    <td><select data-nw="${i}" data-nj="${j}" data-nk="t"><option value="out" ${z.t!=='in'?'selected':''}>Wnęka</option><option value="in" ${z.t==='in'?'selected':''}>Wypust</option></select></td>
    <td><input data-nw="${i}" data-nj="${j}" data-nk="o" value="${fm(z.o)}" inputmode="decimal"></td><td><input data-nw="${i}" data-nj="${j}" data-nk="w" value="${fm(z.w)}" inputmode="decimal"></td><td><input data-nw="${i}" data-nj="${j}" data-nk="d" value="${fm(z.d)}" inputmode="decimal"></td>
    <td><button class="x" data-nxdel="${i}:${j}" title="Usuń">×</button></td></tr><tr class="sub"><td></td><td colspan="5"><button class="link" data-nxex="${i}">Zamień ścianę ${L(i)} na zwykłe ściany</button></td></tr>`)));
    return rows.length?`<table class="op"><thead><tr><th>Ściana</th><th>Typ</th><th>Od [m]</th><th>Szer.</th><th>Gł.</th><th></th></tr></thead><tbody>${rows.join('')}</tbody></table><p class="mut" style="font-size:12px;margin:4px 0 0">Na planie przeciągnij dno wnęki lub czoło wypustu: wzdłuż ściany przesuwasz, w poprzek zmieniasz głębokość.</p>`:'<p class="mut" style="margin:4px 0">Brak.</p>'})()}</div>
  <div><h3>Drzwi i okna <span class="mut">odległość liczona od początku ściany</span></h3>
  ${r.open.length?`<table class="op"><thead><tr><th>Ściana</th><th>Typ</th><th>Od [m]</th><th>Szer.</th><th>Wys.</th><th></th></tr></thead><tbody>
  ${r.open.map((o,j)=>`<tr><td><select data-oj="${j}" data-k="w">${r.walls.map((_,i)=>`<option value="${i}" ${i===o.w?'selected':''}>${L(i)}</option>`).join('')}</select></td>
  <td><select data-oj="${j}" data-k="t"><option value="door" ${o.t==='door'?'selected':''}>Drzwi</option><option value="win" ${o.t==='win'?'selected':''}>Okno</option><option value="bdoor" ${o.t==='bdoor'?'selected':''}>Drzwi balkonowe</option></select></td>
  <td><input data-oj="${j}" data-k="o" value="${fm(o.o)}" inputmode="decimal"></td><td><input data-oj="${j}" data-k="wd" value="${fm(o.wd)}" inputmode="decimal"></td><td><input data-oj="${j}" data-k="ht" value="${fm(o.ht)}" inputmode="decimal"></td>
  <td><button class="x" data-do="${j}" title="Usuń">×</button></td></tr>${o.t==='door'?`<tr class="sub"><td></td><td colspan="5"><div class="row"><select data-oj="${j}" data-k="hg" aria-label="Zawias"><option value="L" ${o.hg!=='R'?'selected':''}>Zawias z lewej</option><option value="R" ${o.hg==='R'?'selected':''}>Zawias z prawej</option></select><select data-oj="${j}" data-k="out" aria-label="Kierunek"><option value="0" ${!o.out?'selected':''}>Do środka</option><option value="1" ${o.out?'selected':''}>Na zewnątrz</option></select></div></td></tr>`:`<tr class="sub"><td></td><td colspan="5"><div class="row" style="align-items:center;gap:8px;font-size:13px"><select data-oj="${j}" data-k="sk" aria-label="Skrzydła"><option value="1" ${(o.sk||1)==1?'selected':''}>1 skrzydło</option><option value="2" ${o.sk==2?'selected':''}>2 skrzydła</option><option value="3" ${o.sk==3?'selected':''}>3 skrzydła</option></select><span class="mut">Wnęka, głęb. [m]</span><input data-oj="${j}" data-k="nd" value="${o.nd!=null?fm(o.nd):''}" placeholder="${fm(wnG())}" inputmode="decimal" style="width:80px"><span class="mut">puste = globalna</span>${o.t==='win'?`<span class="mut">Parapet [m]</span><input data-oj="${j}" data-k="sl" value="${fm(slOf(o))}" inputmode="decimal" style="width:70px">`:''}${(o.sk||1)==1?`<select data-oj="${j}" data-k="hs" aria-label="Strona otwierania"><option value="L" ${o.hs!=='R'?'selected':''}>Zawias z lewej</option><option value="R" ${o.hs==='R'?'selected':''}>Zawias z prawej</option></select>`:''}</div></td></tr>`}`).join('')}</tbody></table>
  <p class="mut" style="font-size:12px;margin:4px 0 0">Drzwi i okna możesz przesuwać myszką na planie. Lewa i prawa strona: patrząc z wnętrza pokoju na ścianę.</p>`:'<p class="mut" style="margin:4px 0">Brak.</p>'}
  <div class="row" style="margin-top:6px"><button id="bDoor">+ Drzwi</button><button id="bWin">+ Okno</button><button id="bBdoor">+ Drzwi balkonowe</button></div></div>
  <div><h3>Meble <span class="mut">przesuwasz je na planie, obracasz przyciskiem</span></h3>
  <div class="row" style="margin:6px 0"><button id="bFuPick" class="btnp" style="flex:1">+ Dodaj meble…</button></div>
  ${(r.furn||[]).length?`<table class="fut"><thead><tr><th>Mebel</th><th>Szer. [cm]</th><th>Gł. [cm]</th><th></th><th></th></tr></thead><tbody>${r.furn.map(f=>`<tr data-fid="${f.id}" class="${f.id===selFu?'on':''}"><td style="font-size:13px">${esc(fuName(f))}${catOf(f).t==='sofaL'?` <select data-fside="${f.id}" style="padding:2px 4px;min-height:28px"><option value="R" ${f.side!=='L'?'selected':''}>szezlong P</option><option value="L" ${f.side==='L'?'selected':''}>szezlong L</option></select>`:''}</td><td><input class="num" data-fk="w" data-fid="${f.id}" value="${Math.round(f.w*100)}" inputmode="numeric"></td><td><input class="num" data-fk="d" data-fid="${f.id}" value="${Math.round(f.d*100)}" inputmode="numeric"></td><td><button class="x" data-frot="${f.id}" title="Obróć o 90°">⟳</button></td><td><button class="x" data-fdel="${f.id}" title="Usuń">×</button></td></tr>`).join('')}</tbody></table>`:'<p class="mut" style="margin:4px 0">Brak mebli.</p>'}</div>
  <div><h3>Ułożenie na planie mieszkania</h3><div class="row" style="margin-top:6px"><button id="bRotL">Obróć w lewo</button><button id="bRotR">Obróć w prawo</button></div></div>`;
}
let selOp=null,selOpR=null;
function optb(){const t=$('#optb'),r=cur(),o=r&&selOp!=null&&selOpR===P.sel&&r.open[selOp];t.hidden=!o||view!=='proj'||!!selFu;if(t.hidden)return;
  const win=o.t!=='door';$('#optbN').textContent=opName(o)+' na ścianie '+L(o.w);t.querySelector('[data-ok="sl"]').parentNode.hidden=o.t!=='win';$('#optbW').hidden=!win;$('#optbD').hidden=win;
  const cm=v=>String(Math.round(v*1000)/10).replace('.',',');
  t.querySelectorAll('[data-ok]').forEach(i=>{if(document.activeElement===i)return;const k=i.dataset.ok;
    if(k==='o'||k==='wd'||k==='ht')i.value=cm(o[k]||0);else if(k==='sl')i.value=cm(slOf(o));else if(k==='nd'){i.value=o.nd!=null?cm(o.nd):'';i.placeholder=cm(wnG())}
    else if(k==='sk')i.value=String(o.sk||1);else if(k==='hs')i.value=o.hs==='R'?'R':'L';else if(k==='hg')i.value=o.hg==='R'?'R':'L';else if(k==='out')i.value=o.out?'1':'0'});
  t.querySelector('[data-ok="hs"]').hidden=(o.sk||1)!==1}
$('#optb').addEventListener('change',e=>{const i=e.target,k=i.dataset.ok,r=cur(),o=r&&selOp!=null&&r.open[selOp];if(!k||!o)return;mark();
  if(k==='sk')o.sk=+i.value;else if(k==='hs')o.hs=i.value;else if(k==='hg')o.hg=i.value;else if(k==='out')o.out=i.value==='1';
  else if(k==='nd'&&i.value.trim()==='')delete o.nd;else{const v=pn(i.value);if(!(v>=0)){undo.pop();return all()}o[k]=Math.round(v*10)/1000}
  save();all()});
$('#optbDel').onclick=()=>{const r=cur();if(!r||selOp==null)return;mark();r.open.splice(selOp,1);selOp=null;save();all()};
$('#optbOk').onclick=()=>{selOp=null;all()};
function all(){if(view==='home'){futb();optb();return home()}clampWall();side();ed();draw();futb();optb()}