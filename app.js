
{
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
  const ls=listFor(mode);cv.innerHTML=gr+bands(ls,P.wt)+ls.map(({r,local})=>roomSVG(r,o,local)).join('');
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
  const r=cur(),e=$('#ed');
  if(!r){e.innerHTML=`<p class="mut">${P.rooms.length?'Kliknij pomieszczenie na planie albo na liście, żeby je edytować.':'Dodaj pomieszczenie, żeby zacząć.'}</p>`;return}
  const st=stats(r),n=r.walls.length;
  e.innerHTML=`
  <div class="row"><input id="rName" value="${esc(r.name)}" aria-label="Nazwa pomieszczenia"><button id="bDup">Duplikuj</button><button id="bDel" class="danger">Usuń</button></div>
  <label class="fld">Rodzaj <select id="rKind"><option value="room" ${!isOut(r)?'selected':''}>Pomieszczenie</option><option value="out" ${isOut(r)?'selected':''}>Balkon, taras lub ogród</option></select></label>
  <div class="stats">${(isOut(r)?[['Powierzchnia',fm(st.area)+' m²'],['Obwód',fm(st.per)+' m']]:[['Podłoga',fm(st.area)+' m²'],['Obwód',fm(st.per)+' m'],['Ściany netto',fm(st.wallA)+' m²'],['Kubatura',fm(st.vol)+' m³']]).map(([a,b])=>`<div><small>${a}</small><b>${b}</b></div>`).join('')}</div>
  ${st.gap>0.005?`<div class="warn"><span>Obrys nie domyka się o <b>${fm(st.gap*100,1)} cm</b> (czerwona przerywana linia). Sprawdź pomiary lub kąty.</span><button id="bClose">Domknij, zachowując kąty</button><span class="mut" style="font-size:12px">Zmieni długość zaznaczonej ściany (jeśli biegnie w kierunku przerwy) albo ostatniej ściany w tym kierunku.</span></div>`:''}
  <div class="row"${isOut(r)?' hidden':''}><label class="fld">Wysokość pomieszczenia <input id="rH" class="num" value="${fm(Hh(r))}" inputmode="decimal"> m</label>${r.h!==undefined?`<button id="bHr" class="link">Jak w projekcie (${fm(P.h)} m)</button>`:'<span class="mut" style="font-size:13px">z ustawień projektu</span>'}</div>
  <div><h3>Ściany <span class="mut">kąt = kąt wewnętrzny między ścianą a następną</span></h3>
  ${isRect(r)?`<div class="row" style="margin:6px 0"><span style="font-size:13px;flex:1">${linked(r)?'Przeciwległe ściany połączone: A = C, B = D':'Ściany rozłączone, każdą wpisujesz osobno'}</span><button id="bLink" class="link">${linked(r)?'Rozłącz':'Połącz A = C, B = D'}</button></div>`:''}
  <table><thead><tr><th>Ściana</th><th>Długość [m]</th><th>Kąt [°]</th><th></th></tr></thead><tbody>
  ${r.walls.map((w,i)=>`<tr class="${i===selWall?'on':''}" data-i="${i}"><td><span class="lt${linked(r)?' p'+(i%2):''}">${L(i)}</span></td><td><input class="num wl" data-i="${i}" value="${fm(w.l,3)}" inputmode="decimal" aria-label="Długość ściany ${L(i)}"></td><td><input class="num wa" data-i="${i}" value="${fm(w.a,1)}" inputmode="decimal" aria-label="Kąt po ścianie ${L(i)}"></td><td><button class="x" data-dw="${i}" title="Usuń ścianę" ${n<=3?'disabled':''}>×</button></td></tr>`).join('')}
  </tbody></table>
  <div class="row" style="margin-top:6px"><button id="bWall">+ Ściana</button><button data-tpl="rect">Prostokąt</button><button data-tpl="L">Kształt L</button></div></div>
  <div><h3>Drzwi i okna <span class="mut">odległość liczona od początku ściany</span></h3>
  ${r.open.length?`<table class="op"><thead><tr><th>Ściana</th><th>Typ</th><th>Od [m]</th><th>Szer.</th><th>Wys.</th><th></th></tr></thead><tbody>
  ${r.open.map((o,j)=>`<tr><td><select data-oj="${j}" data-k="w">${r.walls.map((_,i)=>`<option value="${i}" ${i===o.w?'selected':''}>${L(i)}</option>`).join('')}</select></td>
  <td><select data-oj="${j}" data-k="t"><option value="door" ${o.t==='door'?'selected':''}>Drzwi</option><option value="win" ${o.t==='win'?'selected':''}>Okno</option></select></td>
  <td><input data-oj="${j}" data-k="o" value="${fm(o.o)}" inputmode="decimal"></td><td><input data-oj="${j}" data-k="wd" value="${fm(o.wd)}" inputmode="decimal"></td><td><input data-oj="${j}" data-k="ht" value="${fm(o.ht)}" inputmode="decimal"></td>
  <td><button class="x" data-do="${j}" title="Usuń">×</button></td></tr>${o.t==='door'?`<tr class="sub"><td></td><td colspan="5"><div class="row"><select data-oj="${j}" data-k="hg" aria-label="Zawias"><option value="L" ${o.hg!=='R'?'selected':''}>Zawias z lewej</option><option value="R" ${o.hg==='R'?'selected':''}>Zawias z prawej</option></select><select data-oj="${j}" data-k="out" aria-label="Kierunek"><option value="0" ${!o.out?'selected':''}>Do środka</option><option value="1" ${o.out?'selected':''}>Na zewnątrz</option></select></div></td></tr>`:''}`).join('')}</tbody></table>
  <p class="mut" style="font-size:12px;margin:4px 0 0">Drzwi i okna możesz przesuwać myszką na planie. Lewa i prawa strona: patrząc z wnętrza pokoju na ścianę.</p>`:'<p class="mut" style="margin:4px 0">Brak.</p>'}
  <div class="row" style="margin-top:6px"><button id="bDoor">+ Drzwi</button><button id="bWin">+ Okno</button></div></div>
  <div><h3>Ułożenie na planie mieszkania</h3><div class="row" style="margin-top:6px"><button id="bRotL">Obróć w lewo</button><button id="bRotR">Obróć w prawo</button></div></div>`;
}
function all(){if(view==='home')return home();clampWall();side();ed();draw()}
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

// ---------- płótno: przesuwanie, zoom, zaznaczanie ----------
let drag=null;
const toW=e=>{const b=cv.getBoundingClientRect(),W=cv.clientWidth,H=cv.clientHeight;return[V.cx+(e.clientX-b.left-W/2)/V.s,V.cy+(e.clientY-b.top-H/2)/V.s]};
let SNAP=12;const COARSE=matchMedia('(pointer:coarse)');const setSnap=()=>{SNAP=COARSE.matches?28:12};setSnap();COARSE.addEventListener('change',setSnap);
const toLocal=(r,dx,dy)=>{if(mode==='room')return[dx,dy];const t=-r.rot*Math.PI/180,c=Math.cos(t),s=Math.sin(t);return[dx*c-dy*s,dx*s+dy*c]};
const rotV=(r,v)=>{const t=r.rot*Math.PI/180,c=Math.cos(t),s=Math.sin(t);return[v[0]*c-v[1]*s,v[0]*s+v[1]*c]};
const PT=new Map();let lastTap={t:0,id:null};
function pinchStart(){const[a,b]=[...PT.values()],bx=cv.getBoundingClientRect(),mx=(a.x+b.x)/2,my=(a.y+b.y)/2,W=cv.clientWidth,H=cv.clientHeight;
  drag={k:'pinch',d0:Math.hypot(a.x-b.x,a.y-b.y)||1,s0:V.s,c0:[V.cx+(mx-bx.left-W/2)/V.s,V.cy+(my-bx.top-H/2)/V.s]}}
cv.addEventListener('pointerdown',e=>{
  PT.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(PT.size===2){if(drag&&drag.k!=='pan'&&drag.k!=='pinch'&&drag.moved){undo.push(drag.snap);redo=[];save();all()}cv.setPointerCapture(e.pointerId);pinchStart();return}
  if(PT.size>2)return;
  const oh=e.target.closest('[data-op]'),w=e.target.closest('[data-wall]'),rm=e.target.closest('[data-room]');
  const base={sx:e.clientX,sy:e.clientY,moved:false,snap:JSON.stringify(P)};
  if(oh&&cur()){const r=cur(),j=+oh.dataset.op;cv.setPointerCapture(e.pointerId);selWall=r.open[j].w;all();drag={...base,k:'op',r,j,o0:r.open[j].o};return}
  if(w&&cur()){const r=cur();cv.setPointerCapture(e.pointerId);selWall=+w.dataset.wall;all();
    drag={...base,k:'wall',r,i:selWall,orig:JSON.stringify(r.walls),ox:r.x,oy:r.y,vcx:V.cx,vcy:V.cy};cv.style.cursor='grabbing';return}
  cv.setPointerCapture(e.pointerId);
  if(rm&&mode==='flat'&&e.detail>=2){setMode('room');return}
  if(rm&&mode==='flat'&&e.pointerType!=='mouse'){const now=Date.now();if(lastTap.id===rm.dataset.room&&now-lastTap.t<380){lastTap={t:0,id:null};setMode('room');return}lastTap={t:now,id:rm.dataset.room}}
  if(rm&&mode==='flat'){const id=rm.dataset.room;if(P.sel!==id){P.sel=id;selWall=0;all()}const r=cur();drag={...base,k:'room',r,ox:r.x,oy:r.y};return}
  drag={k:'pan',sx:e.clientX,sy:e.clientY,cx:V.cx,cy:V.cy,empty:!rm};cv.style.cursor='grabbing';
});
function wallDrag(d,lx,ly){
  const r=d.r;r.walls=JSON.parse(d.orig);r.x=d.ox;r.y=d.oy;if(mode==='room'){V.cx=d.vcx;V.cy=d.vcy}
  const g=geo(r),n=r.walls.length,i=d.i,Pp=g.pts[i],Q=g.pts[i+1],len=r.walls[i].l||1;
  const ux=(Q[0]-Pp[0])/len,uy=(Q[1]-Pp[1])/len,nx=uy*g.sgn,ny=-ux*g.sgn;
  let dd=lx*nx+ly*ny;
  if(mode==='flat'){const thr=SNAP/V.s,t0=-r.rot*Math.PI/180,c0=Math.cos(t0),s0=Math.sin(t0);let bs=null;
    for(const o of P.rooms){if(o===r)continue;for(const q of wverts(o)){const qx=q[0]-r.x,qy=q[1]-r.y,lq=[qx*c0-qy*s0,qx*s0+qy*c0];
      const dq0=(lq[0]-Pp[0])*nx+(lq[1]-Pp[1])*ny,tw=P.wt||0,tq=(lq[0]-Pp[0])*ux+(lq[1]-Pp[1])*uy,inSpan=tq>-0.01&&tq<len+0.01;for(const dq of tw>0&&inSpan?[dq0-Math.sign(dq0)*tw]:[dq0])if(Math.abs(dq-dd)<thr&&(!bs||Math.abs(dq-dd)<bs.e))bs={e:Math.abs(dq-dd),v:dq}}}
    dd=bs?Math.round(bs.v*1000)/1000:Math.round(dd*100)/100}
  else dd=Math.round(dd*100)/100;
  if(!dd)return;
  const ip=(i-1+n)%n,inx=(i+1)%n,hp=g.hd[ip]*Math.PI/180,hn=g.hd[inx]*Math.PI/180,up=[Math.cos(hp),Math.sin(hp)],un=[Math.cos(hn),Math.sin(hn)];
  const dp=up[0]*nx+up[1]*ny,dn=un[0]*nx+un[1]*ny;if(Math.abs(dp)<0.15||Math.abs(dn)<0.15)return;
  const t=dd/dp,sx=dd/dn,P2=[Pp[0]+up[0]*t,Pp[1]+up[1]*t],Q2=[Q[0]+un[0]*sx,Q[1]+un[1]*sx];
  const lp=r.walls[ip].l+t,ln=r.walls[inx].l-sx,li=Math.hypot(Q2[0]-P2[0],Q2[1]-P2[1]);if(lp<0.05||ln<0.05||li<0.05)return;
  r.walls[ip].l=r3(lp);r.walls[inx].l=r3(ln);r.walls[i].l=r3(li);
  const sh=i===0?[up[0]*t,up[1]*t]:i===n-1?[un[0]*sx,un[1]*sx]:[0,0];
  if(sh[0]||sh[1]){const w=rotV(r,sh);r.x=Math.round((d.ox+w[0])*1000)/1000;r.y=Math.round((d.oy+w[1])*1000)/1000;if(mode==='room'){V.cx=d.vcx-sh[0];V.cy=d.vcy-sh[1]}}
  for(const o of r.open){const L0=r.walls[o.w].l;if(o.o+o.wd>L0)o.o=Math.max(0,Math.round((L0-o.wd)*100)/100)}
}
const closest=(v,p,q)=>{const dx=q[0]-p[0],dy=q[1]-p[1],l2=dx*dx+dy*dy;let t=l2?((v[0]-p[0])*dx+(v[1]-p[1])*dy)/l2:0;t=Math.max(0,Math.min(1,t));return[p[0]+dx*t,p[1]+dy*t]};
const edges=v=>v.map((p,i)=>[p,v[(i+1)%v.length]]);
function snapRoom(r){const thr=SNAP/V.s,t=P.wt||0,mv=wverts(r),me=edges(mv),G={};
  const others=P.rooms.filter(o=>o!==r);
  // pary równoległych krawędzi: naprzeciw siebie -> odstęp = grubość ściany; w tym samym kierunku -> wyrównanie w linii
  for(const o of others){const so=geo(o).sgn;for(const[p,q]of edges(wverts(o))){const L0=Math.hypot(q[0]-p[0],q[1]-p[1]);if(L0<0.01)continue;const u=[(q[0]-p[0])/L0,(q[1]-p[1])/L0],nn=[-u[1],u[0]];
    for(const[a,b]of me){const lm=Math.hypot(b[0]-a[0],b[1]-a[1]);if(lm<0.01)continue;const um=[(b[0]-a[0])/lm,(b[1]-a[1])/lm];if(Math.abs(u[0]*um[1]-u[1]*um[0])>0.05)continue;
      const ta=(a[0]-p[0])*u[0]+(a[1]-p[1])*u[1],tb=(b[0]-p[0])*u[0]+(b[1]-p[1])*u[1];if(Math.min(Math.max(ta,tb),L0)-Math.max(Math.min(ta,tb),0)<-thr)continue;
      const dm=(a[0]-p[0])*nn[0]+(a[1]-p[1])*nn[1],facing=u[0]*um[0]+u[1]*um[1]<0;
      const tg=facing?[[-so*t,0]]:[[0,thr*0.15]];
      const key=((Math.round(Math.atan2(nn[1],nn[0])*180/Math.PI)%180)+180)%180;
      for(const[x,w]of tg){const sh=x-dm;if(Math.abs(sh)<thr){const k=Math.abs(sh)+w;if(!G[key]||k<G[key].k)G[key]={k,dx:nn[0]*sh,dy:nn[1]*sh}}}}}}
  const keys=Object.keys(G);
  if(keys.length){for(const k of keys){r.x+=G[k].dx;r.y+=G[k].dy}r.x=Math.round(r.x*1000)/1000;r.y=Math.round(r.y*1000)/1000;return}
  let best=null;if(t===0){const cand=(ox,oy)=>{const d=Math.hypot(ox,oy);if(d<thr&&(!best||d<best.k))best={k:d,x:ox,y:oy}};
    for(const o of others)for(const q of wverts(o))for(const v of mv)cand(q[0]-v[0],q[1]-v[1])}
  if(best){r.x+=best.x;r.y+=best.y}else{r.x=Math.round(r.x*100)/100;r.y=Math.round(r.y*100)/100}}
cv.addEventListener('pointermove',e=>{if(PT.has(e.pointerId))PT.set(e.pointerId,{x:e.clientX,y:e.clientY});if(!drag)return;
  if(drag.k==='pinch'){if(PT.size<2)return;const[a,b]=[...PT.values()],bx=cv.getBoundingClientRect(),mx=(a.x+b.x)/2,my=(a.y+b.y)/2,W=cv.clientWidth,H=cv.clientHeight;
    V.s=Math.min(2000,Math.max(5,drag.s0*Math.hypot(a.x-b.x,a.y-b.y)/drag.d0));V.cx=drag.c0[0]-(mx-bx.left-W/2)/V.s;V.cy=drag.c0[1]-(my-bx.top-H/2)/V.s;draw();return}
  const dx=(e.clientX-drag.sx)/V.s,dy=(e.clientY-drag.sy)/V.s;
  if(drag.k==='pan'){if(Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)>3)drag.pm=true;V.cx=drag.cx-dx;V.cy=drag.cy-dy;draw();return}
  if(!drag.moved&&Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<3)return;drag.moved=true;
  const r=drag.r;
  if(drag.k==='room'){r.x=drag.ox+dx;r.y=drag.oy+dy;snapRoom(r)}
  else if(drag.k==='wall'){const l=toLocal(r,dx,dy);wallDrag(drag,l[0],l[1])}
  else if(drag.k==='op'){const o=r.open[drag.j],g=geo(r),Pp=g.pts[o.w],Q=g.pts[o.w+1],L0=r.walls[o.w].l||1,l=toLocal(r,dx,dy);
    const t=(l[0]*(Q[0]-Pp[0])+l[1]*(Q[1]-Pp[1]))/L0;o.o=Math.round(Math.max(0,Math.min(L0-o.wd,drag.o0+t))*100)/100}
  draw()});
const up=e=>{PT.delete(e.pointerId);if(drag&&drag.k==='pinch'){if(PT.size===0)drag=null;return}if(!drag)return;const d=drag;drag=null;cv.style.cursor='';
  if(d.k==='pan'&&!d.pm&&d.empty&&mode==='flat'&&P.sel){P.sel=null;selWall=0;all();return}
  if(d.k!=='pan'&&d.moved){undo.push(d.snap);if(undo.length>150)undo.shift();redo=[];P.sample=false;save();all()}};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{e.preventDefault();const p=toW(e),k=Math.exp(-e.deltaY*0.0015);V.s=Math.min(2000,Math.max(5,V.s*k));const q=toW(e);V.cx+=p[0]-q[0];V.cy+=p[1]-q[1];draw()},{passive:false});
new ResizeObserver(()=>draw()).observe(cv);

document.addEventListener('keydown',e=>{const inF=/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName||'');
  if(view==='home')return;
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!inF){e.preventDefault();(e.shiftKey?$('#bRedo'):$('#bUndo')).click()}
  else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'&&!inF){e.preventDefault();$('#bRedo').click()}
  else if(!inF&&view==='proj'&&mode==='flat'&&e.key.startsWith('Arrow')&&cur()){e.preventDefault();const r=cur(),s=e.shiftKey?0.1:0.01;
    if(!e.repeat)mark();if(e.key==='ArrowLeft')r.x-=s;if(e.key==='ArrowRight')r.x+=s;if(e.key==='ArrowUp')r.y-=s;if(e.key==='ArrowDown')r.y+=s;
    r.x=Math.round(r.x*100)/100;r.y=Math.round(r.y*100)/100;save();draw()}
});

// ---------- plik ----------
$('#bNew').onclick=()=>{$('.menu').open=false;newProj()};
$('#bExp').onclick=()=>{$('.menu').open=false;const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S,null,1)],{type:'application/json'}));
  const d=new Date(),z=n=>String(n).padStart(2,'0');a.download=`planownik-kopia-${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}.json`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
$('#bImp').onclick=()=>{$('.menu').open=false;$('#fImp').click()};
$('#fImp').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;let d;try{d=normStore(JSON.parse(await f.text()))}catch(err){}
  if(!d)return toast('To nie jest plik kopii Planownika');let add=0,upd=0;
  for(const p of d.projects){const i=S.projects.findIndex(x=>x.id===p.id);if(i<0){S.projects.push(p);add++}else if((p.ts||0)>(S.projects[i].ts||0)){if(S.projects[i]===P)P=p;S.projects[i]=p;upd++}}
  S.ts=Date.now();persist();queueSync();toast(`Wczytano kopię: ${add} nowych, ${upd} zaktualizowanych projektów`);go('home')};

// ---------- PDF / druk ----------
$('#bPrint').onclick=()=>{if(!P.rooms.length)return toast('Brak pomieszczeń do wydruku');$('#dP').showModal()};
$('#pC').onclick=()=>$('#dP').close();
$('#pGo').onclick=()=>{const m=document.querySelector('[name=pm]:checked').value;$('#dP').close();buildPrint(m);setTimeout(()=>window.print(),50)};
function printSVG(list,m){const b=bounds(list),bw=b[2]-b[0],bh=b[3]-b[1],pad=Math.max(bw,bh)*0.08+0.4,vb=[b[0]-pad,b[1]-pad,bw+2*pad,bh+2*pad],px=Math.min(680/vb[2],560/vb[3]);
  return `<svg class="pr" viewBox="${vb.join(' ')}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">${bands(list,P.wt)}${list.map(({r,local})=>roomSVG(r,{px,fpx:10,mode:m,sel:null,selWall:-1,print:true},local)).join('')}</svg>`}
function buildPrint(m){const d=new Date().toLocaleDateString('pl-PL'),IR=inRooms(P),tot=IR.reduce((s,r)=>s+geo(r).area,0),ot=P.rooms.filter(isOut).reduce((s,r)=>s+geo(r).area,0);let h='';
  if(m!=='room'){h+=`<section class="pg"><h1>${esc(P.name)}</h1><p class="meta">Plan mieszkania · ${d} · powierzchnia podłóg ${fm(tot)} m²${P.wt>0&&IR.length>1?` · ze ścianami wewnętrznymi (po obrysie) ${fm(gross(P))} m²`:''}${ot>0?` · razem z balkonem / ogrodem ${fm(gross(P)+ot)} m²`:''}</p>${printSVG(listFor('flat'),'flat')}
    <table><thead><tr><th>Pomieszczenie</th><th class="r">Podłoga [m²]</th><th class="r">Obwód [m]</th><th class="r">Wysokość [m]</th><th class="r">Ściany netto [m²]</th><th class="r">Kubatura [m³]</th></tr></thead><tbody>
    ${IR.map(r=>{const s=stats(r);return`<tr><td>${esc(r.name)}</td><td class="r">${fm(s.area)}</td><td class="r">${fm(s.per)}</td><td class="r">${fm(Hh(r))}</td><td class="r">${fm(s.wallA)}</td><td class="r">${fm(s.vol)}</td></tr>`}).join('')}
    <tr><td><b>Razem pomieszczenia</b></td><td class="r"><b>${fm(tot)}</b></td><td></td><td></td><td class="r"><b>${fm(IR.reduce((s,r)=>s+stats(r).wallA,0))}</b></td><td class="r"><b>${fm(IR.reduce((s,r)=>s+stats(r).vol,0))}</b></td></tr>
    ${P.rooms.filter(isOut).map(r=>{const s=stats(r);return`<tr><td>${esc(r.name)} (na zewnątrz)</td><td class="r">${fm(s.area)}</td><td class="r">${fm(s.per)}</td><td class="r">–</td><td class="r">–</td><td class="r">–</td></tr>`}).join('')}
    ${ot>0?`<tr><td><b>Razem podłogi z balkonem / ogrodem</b></td><td class="r"><b>${fm(tot+ot)}</b></td><td></td><td></td><td></td><td></td></tr>`:''}</tbody></table></section>`}
  const rs=m==='all'?P.rooms:m==='room'?[cur()].filter(Boolean):[];
  for(const r of rs){const s=stats(r);h+=`<section class="pg"><h2>${esc(r.name)}</h2><p class="meta">${esc(P.name)} · ${d} · podłoga ${fm(s.area)} m² · obwód ${fm(s.per)} m ${isOut(r)?' · balkon, taras lub ogród':` · wysokość ${fm(Hh(r))} m · ściany netto ${fm(s.wallA)} m² · kubatura ${fm(s.vol)} m³`}${s.gap>0.005?` · obrys niedomknięty o ${fm(s.gap*100,1)} cm`:''}</p>
    ${printSVG([{r,local:true}],'room')}
    <table><thead><tr><th>Ściana</th><th class="r">Długość [m]</th><th class="r">Kąt [°]</th><th class="r">Powierzchnia brutto [m²]</th></tr></thead><tbody>${r.walls.map((w,i)=>`<tr><td>${L(i)}</td><td class="r">${fm(w.l,3)}</td><td class="r">${fm(w.a,1)}</td><td class="r">${isOut(r)?'–':fm(w.l*Hh(r))}</td></tr>`).join('')}</tbody></table>
    ${r.open.length?`<table><thead><tr><th>Element</th><th>Ściana</th><th class="r">Od początku [m]</th><th class="r">Szerokość [m]</th><th class="r">Wysokość [m]</th></tr></thead><tbody>${r.open.map(o=>`<tr><td>${o.t==='door'?'Drzwi':'Okno'}</td><td>${L(o.w)}</td><td class="r">${fm(o.o)}</td><td class="r">${fm(o.wd)}</td><td class="r">${fm(o.ht)}</td></tr>`).join('')}</tbody></table>`:''}</section>`}
  $('#print').innerHTML=h}

// ---------- dalmierz Bosch (Web Bluetooth) ----------
const bt={dev:null,ch:null,buf:[],last:null};
function btLog(t){const p=$('#btLog'),l=(new Date().toLocaleTimeString('pl-PL'))+'  '+t+'\n';p.textContent=(l+p.textContent).slice(0,6000)}
function btSet(name,msg){$('#bBt').classList.toggle('on',!!name);$('#bBt3').classList.toggle('on',!!name);$('#bBt2').textContent=name?'Rozłącz dalmierz ('+name+')':'Połącz dalmierz';$('#btTxt').textContent=name?'Połączono: '+name:'Połącz dalmierz';$('#btState').textContent=msg||(name?'Gotowy. Zmierz odległość przyciskiem na dalmierzu.':'Nie połączono.')}
const hex=a=>Array.from(a,b=>b.toString(16).padStart(2,'0')).join(' ');
async function btConnect(allDev){
  if(bt.dev&&bt.dev.gatt.connected){bt.dev.gatt.disconnect();return}
  if(!navigator.bluetooth){toast('Ta przeglądarka nie obsługuje Bluetooth. Otwórz plik w Chrome albo Edge.');btSet(null,'Bluetooth niedostępny w tej przeglądarce. Użyj Chrome lub Edge na komputerze z Bluetooth.');return}
  try{
    const dev=await navigator.bluetooth.requestDevice(allDev?{acceptAllDevices:true,optionalServices:[SVC]}:{filters:[{namePrefix:'PLR'},{namePrefix:'GLM'},{namePrefix:'Bosch'},{services:[SVC]}],optionalServices:[SVC]});
    btSet(null,'Łączenie z '+(dev.name||'urządzeniem')+'…');btLog('Wybrano: '+(dev.name||dev.id));
    dev.addEventListener('gattserverdisconnected',()=>{btSet(null,'Rozłączono. Dalmierz mógł się wyłączyć.');btLog('Rozłączono');bt.ch=null});
    const srv=await dev.gatt.connect(),svc=await srv.getPrimaryService(SVC),ch=await svc.getCharacteristic(CHR);
    ch.addEventListener('characteristicvaluechanged',onBt);await ch.startNotifications();
    const cmd=new Uint8Array([0xC0,0x55,0x02,0x01,0x00,0x1A]);
    try{await ch.writeValueWithResponse(cmd)}catch(e){try{await ch.writeValueWithoutResponse(cmd)}catch(e2){btLog('Nie wysłano polecenia synchronizacji: '+e2.message)}}
    bt.dev=dev;bt.ch=ch;btSet(dev.name||'dalmierz');btLog('Połączono, wysłano C0 55 02 01 00 1A');
  }catch(e){if(e.name==='NotFoundError'){btSet(null);return}btLog('Błąd: '+e.name+' '+e.message);
    btSet(null,e.name==='NotFoundError'?'':'Nie udało się połączyć: '+e.message+'. Wyłącz i włącz Bluetooth w dalmierzu i spróbuj ponownie. Zamknij MeasureOn na telefonie.')}
}
function onBt(e){const dv=e.target.value,a=new Uint8Array(dv.buffer,dv.byteOffset,dv.byteLength);btLog(hex(a));bt.buf.push(...a);parse()}
function parse(){const b=bt.buf;
  for(;;){let i=-1;for(let k=0;k+1<b.length;k++)if(b[k]===0xC0&&b[k+1]===0x55){i=k;break}
    if(i<0){b.splice(0,Math.max(0,b.length-1));return}
    if(i>0)b.splice(0,i);if(b.length<4)return;
    if(b[2]===0x10){if(b.length<11)return;if(b[3]===0x06){const m=new DataView(new Uint8Array(b.slice(7,11)).buffer).getFloat32(0,true);if(m>0&&m<300)measure(m);else btLog('Odrzucona wartość: '+m)}}
    b.splice(0,2)}}
function measure(m){m=Math.round(m*1000)/1000;bt.last=m;const v=$('#btVal');v.textContent=fm(m,3)+' m';v.classList.add('flash');setTimeout(()=>v.classList.remove('flash'),600);
  const r=cur();
  if($('#auto').checked&&r&&r.walls.length){mark();const i=selWall;setLen(r,i,m);selWall=nextWall(r,i);save();all();toast(`Ściana ${L(i)} = ${fm(m,3)} m`);$('#bIns').hidden=true}
  else{$('#bIns').hidden=!r;$('#bIns').textContent=r?`Wstaw do ściany ${L(selWall)}`:'Wstaw ostatni pomiar'}}
$('#bIns').onclick=()=>{const r=cur();if(!r||bt.last==null)return;mark();setLen(r,selWall,bt.last);selWall=nextWall(r,selWall);save();all();$('#bIns').hidden=true};
// --- klasyczny Bluetooth (port szeregowy SPP) przez Web Serial ---
const SPP='00001101-0000-1000-8000-00805f9b34fb';
const ser={port:null,reader:null,on:false};
async function serConnect(){
  if(ser.on){ser.on=false;try{await ser.reader?.cancel()}catch(e){}return}
  if(bt.dev&&bt.dev.gatt.connected){bt.dev.gatt.disconnect();return}
  if(!navigator.serial){btSet(null,'Ta przeglądarka nie udostępnia połączenia z dalmierzem (brak Web Serial). Na telefonie użyj aktualnego Chrome.');sheet('side');toast('Brak obsługi połączenia z dalmierzem w tej przeglądarce');return}
  let port;
  const and=/Android/i.test(navigator.userAgent);
  btLog('Start: Web Serial '+(navigator.serial?'tak':'nie')+', Web Bluetooth '+(navigator.bluetooth?'tak':'nie')+', '+(navigator.userAgent.match(/Chrome\/[\d.]+/)||[''])[0]+(and?', Android':''));
  const tries=and?[{allowedBluetoothServiceClassIds:[SPP],filters:[{bluetoothServiceClassId:SPP}]},{allowedBluetoothServiceClassIds:[SPP]}]:[{allowedBluetoothServiceClassIds:[SPP]}];
  let quick=false;
  for(const o of tries){const t0=Date.now();
    try{port=await navigator.serial.requestPort(o);break}
    catch(e){const dt=Date.now()-t0;btLog('Wybór portu'+(o.filters?' (filtr Bluetooth)':' (bez filtra)')+': '+e.name+' '+e.message+' po '+dt+' ms');
      if(e.name==='NotFoundError'&&dt<1200){quick=true;continue}
      if(e.name!=='NotFoundError')toast('Błąd: '+e.message);else toast('Nie wybrano dalmierza');return}}
  if(!port){toast(quick?'Telefon nie pokazał listy urządzeń. Szczegóły w Pokoje → Dalmierz → Diagnostyka.':'Nie wybrano dalmierza');if(MOB.matches){sheet('side');const d=document.querySelector('.laser details');if(d)d.open=true}return}
  const info=port.getInfo?port.getInfo():{};btLog('Wybrano port '+JSON.stringify(info));
  try{btSet(null,'Łączenie…');toast('Łączenie z dalmierzem…');await port.open({baudRate:9600})}catch(e){btLog('Otwieranie portu: '+e.name+' '+e.message);btSet(null,'Nie udało się otworzyć portu: '+e.message+'. Włącz Bluetooth w dalmierzu, zamknij MeasureOn i Floor Plan Creator na telefonie i spróbuj ponownie.');return}
  ser.port=port;ser.on=true;bt.buf=[];btSet('PLR (port szeregowy)');toast('Połączono z dalmierzem. Zmierz ścianę.');
  const cmd=new Uint8Array([0xC0,0x55,0x02,0x01,0x00,0x1A]);
  try{const w=port.writable.getWriter();await w.write(cmd);w.releaseLock();btLog('Wysłano C0 55 02 01 00 1A')}catch(e){btLog('Zapis: '+e.message)}
  try{while(ser.on&&port.readable){ser.reader=port.readable.getReader();
      try{for(;;){const{value,done}=await ser.reader.read();if(done)break;if(value&&value.length){btLog('◀ '+hex(value));bt.buf.push(...value);parse()}}}
      catch(e){btLog('Odczyt: '+e.message);break}finally{ser.reader.releaseLock()}}}
  finally{ser.on=false;try{await port.close()}catch(e){}ser.port=null;btSet(null,'Rozłączono.');btLog('Port zamknięty')}
}
$('#bBt').onclick=()=>serConnect();
$('#bBle').onclick=()=>btConnect(false);
if(!navigator.serial&&!navigator.bluetooth)$('#btState').textContent='Ta przeglądarka nie obsługuje połączenia z dalmierzem. Otwórz plik w Chrome lub Edge.';

// ---------- plik danych obok HTML (File System Access API) ----------
const FD={h:null,ok:false,t:null,busy:false,again:false};
function idb(){return new Promise((res,rej)=>{const q=indexedDB.open('planownik',1);q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})}
async function kv(k,v){try{const d=await idb();return await new Promise(res=>{const tx=d.transaction('kv',v===undefined?'readonly':'readwrite'),st=tx.objectStore('kv');
  const q=v===undefined?st.get(k):v===null?st.delete(k):st.put(v,k);q.onsuccess=()=>res(q.result);q.onerror=()=>res(null)})}catch(e){return null}}
function chip(){const b=$('#bData');b.classList.remove('ok','warn');
  if(!fsOK){b.textContent='Dane: na tym urządzeniu';return}
  if(FD.h&&FD.ok){b.classList.add('ok');b.textContent='Dane: '+FD.h.name+(FD.t?' · zapisano '+FD.t:'')}
  else if(FD.h){b.classList.add('warn');b.textContent='Kliknij, aby połączyć: '+FD.h.name}
  else{b.classList.add('warn');b.textContent='Dane: tylko w przeglądarce'}}
function queueFile(){if(!FD.h||!FD.ok)return;clearTimeout(FD.q);FD.q=setTimeout(writeFile,400)}
async function writeFile(){if(FD.busy){FD.again=true;return}FD.busy=true;
  try{const w=await FD.h.createWritable();await w.write(JSON.stringify(S,null,1));await w.close();FD.t=new Date().toLocaleTimeString('pl-PL',{hour:'2-digit',minute:'2-digit'})}
  catch(e){FD.ok=false;toast('Nie udało się zapisać pliku danych: '+e.message)}
  FD.busy=false;chip();if(FD.again){FD.again=false;writeFile()}}
async function readFile(){const txt=(await (await FD.h.getFile()).text()).trim();
  if(!txt){await writeFile();toast('Utworzono plik danych');return}
  const d=normStore(JSON.parse(txt));if(!d)throw new Error('to nie jest plik Planownika');
  const onlySample=S.projects.every(p=>p.sample);
  if((d.ts||0)>=(S.ts||0)||onlySample){S=d;P=S.projects.find(p=>p.id===S.cur)||S.projects[0]||null;try{localStorage.setItem(KEY2,JSON.stringify(S))}catch(e){}undo=[];redo=[];
    if(!P){const p=sample();S.projects.push(p);P=p}go(S.projects.length>1?'home':'proj');toast('Wczytano dane z pliku')}
  else{await writeFile();toast('Plik danych uzupełniony nowszymi zmianami')}}
async function attach(h,ask){FD.h=h;FD.ok=false;
  try{let st=await h.queryPermission({mode:'readwrite'});if(st!=='granted'&&ask)st=await h.requestPermission({mode:'readwrite'});
    if(st==='granted'){FD.ok=true;await kv('file',h);await readFile()}}
  catch(e){toast('Plik danych: '+e.message);FD.ok=false}chip()}
const fsOK=!!window.showSaveFilePicker;
const types=[{description:'Dane Planownika',accept:{'application/json':['.json']}}];
async function newFile(){if(!fsOK)return toast('Ta przeglądarka nie obsługuje plików danych. Użyj Chrome lub Edge.');
  try{const h=await showSaveFilePicker({suggestedName:'planownik-dane.json',types});FD.h=h;FD.ok=true;await kv('file',h);await writeFile();toast('Plan zapisuje się teraz w '+h.name)}catch(e){if(e.name!=='AbortError')toast(e.message)}chip()}
async function openFile(){if(!fsOK)return toast('Ta przeglądarka nie obsługuje plików danych. Użyj Chrome lub Edge.');
  try{const[h]=await showOpenFilePicker({types});await attach(h,true)}catch(e){if(e.name!=='AbortError')toast(e.message)}}
$('#bData').onclick=()=>{if(!fsOK)return toast('Projekty zapisują się na tym urządzeniu. Kopię zrobisz w Plik → Zapisz kopię.');if(FD.h&&!FD.ok)return attach(FD.h,true);if(FD.h&&FD.ok)return toast('Plan zapisuje się automatycznie w pliku '+FD.h.name);$('#dD').showModal()};
$('#dC').onclick=()=>$('#dD').close();
$('#dNew').onclick=()=>{$('#dD').close();newFile()};
$('#dOpen').onclick=()=>{$('#dD').close();openFile()};
$('#bDataNew').onclick=()=>{$('.menu').open=false;newFile()};
$('#bDataOpen').onclick=()=>{$('.menu').open=false;openFile()};
$('#bDataOff').onclick=async()=>{$('.menu').open=false;FD.h=null;FD.ok=false;await kv('file',null);chip();toast('Odłączono plik danych. Plan zostaje w przeglądarce.')};
(async()=>{const h=fsOK?await kv('file'):null;if(h)await attach(h,false);chip();if(typeof syncNow==='function')syncNow(false)})();
try{if(window.self!==window.top)$('#pv').hidden=false}catch(e){$('#pv').hidden=false}

// ---------- synchronizacja przez sync.php ----------
const SY={url:'',key:'',on:false,busy:false,again:false,t:null,err:null,q:null};
try{const c=JSON.parse(localStorage.getItem('planownik.sync')||'null');if(c&&c.url&&c.key){SY.url=c.url;SY.key=c.key;SY.on=true}}catch(e){}
function sySt(){const b=$('#bSync');document.body.classList.toggle('syncon',SY.on);b.hidden=!SY.on;b.classList.remove('syok','syerr');if(!SY.on)return;
  if(SY.busy){b.textContent='Synchronizacja…';return}
  if(SY.err){b.classList.add('syerr');b.textContent='Sync: błąd';b.title=SY.err;return}
  b.classList.add('syok');b.textContent=SY.t?'Sync ✓ '+SY.t:'Sync ✓';b.title='Ostatnia synchronizacja '+(SY.t||'')}
function queueSync(){if(!SY.on)return;clearTimeout(SY.q);SY.q=setTimeout(()=>syncNow(false),1500)}
async function syncNow(manual){if(!SY.on)return;if(SY.busy){SY.again=true;return}SY.busy=true;sySt();
  try{const body=JSON.stringify({key:SY.key,projects:S.projects.filter(p=>!p.sample),deleted:S.deleted||{}});
    const r=await fetch(SY.url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body,cache:'no-store'});
    let d=null;try{d=await r.json()}catch(e){}
    if(!r.ok||!d||!Array.isArray(d.projects))throw new Error(d&&d.error?d.error:'Serwer odpowiedział '+r.status);
    applyRemote(d);SY.err=null;SY.t=new Date().toLocaleTimeString('pl-PL',{hour:'2-digit',minute:'2-digit'});if(manual)toast('Zsynchronizowano projekty')}
  catch(e){SY.err=e.message==='Failed to fetch'?'Brak połączenia z serwerem':e.message;if(manual)toast('Synchronizacja: '+SY.err)}
  SY.busy=false;sySt();if(SY.again){SY.again=false;syncNow(false)}}
function applyRemote(d){let ch=false,cur=false;S.deleted=S.deleted||{};
  for(const[id,t]of Object.entries(d.deleted||{}))if(!(S.deleted[id]>=t)){S.deleted[id]=t}
  for(const rp of d.projects){normProj(rp);const i=S.projects.findIndex(x=>x.id===rp.id);
    if(i<0){S.projects.push(rp);ch=true}else if((rp.ts||0)>(S.projects[i].ts||0)){if(S.projects[i]===P){P=rp;cur=true}S.projects[i]=rp;ch=true}}
  for(const[id,t]of Object.entries(S.deleted)){const i=S.projects.findIndex(x=>x.id===id);if(i>=0&&(S.projects[i].ts||0)<=t){if(S.projects[i]===P)cur=true;S.projects.splice(i,1);ch=true}}
  if(d.projects.length&&S.projects.some(p=>p.sample)&&S.projects.some(p=>!p.sample)){const before=S.projects.length;S.projects=S.projects.filter(p=>!p.sample);if(S.projects.length!==before)ch=true;if(P&&P.sample)cur=true}
  if(!ch)return;
  if(!P||!S.projects.includes(P)){P=S.projects.find(p=>p.id===S.cur)||S.projects[0]||null;if(!P){P=sample();S.projects.push(P)}}
  if(cur){undo=[];redo=[];clampWall()}
  persist(true);if(drag)return;if(view==='home')home();else{all();if(cur){fit();draw()}}}
$('#bSyncSet').onclick=()=>{$('.menu').open=false;$('#syU').value=SY.url||'https://simon.vot.pl/planownik-sync/sync.php';$('#syK').value=SY.key;
  $('#syInfo').textContent=SY.on?(SY.err?'Ostatni błąd: '+SY.err:(SY.t?'Ostatnia synchronizacja: '+SY.t:'Włączona')):'Wyłączona';$('#dS').showModal()};
$('#bSync').onclick=()=>syncNow(true);
$('#syC').onclick=()=>$('#dS').close();
$('#syOff').onclick=()=>{SY.on=false;SY.err=null;try{localStorage.removeItem('planownik.sync')}catch(e){}sySt();$('#dS').close();toast('Synchronizacja wyłączona. Projekty zostają na tym urządzeniu.')};
$('#syGo').onclick=async()=>{const u=$('#syU').value.trim(),k=$('#syK').value.trim();if(!/^https:\/\//.test(u))return $('#syInfo').textContent='Adres musi zaczynać się od https://';if(k.length<12)return $('#syInfo').textContent='Klucz jest za krótki';
  SY.url=u;SY.key=k;SY.on=true;SY.err=null;try{localStorage.setItem('planownik.sync',JSON.stringify({url:u,key:k}))}catch(e){}$('#syInfo').textContent='Łączenie…';await syncNow(false);
  if(SY.err){$('#syInfo').textContent='Błąd: '+SY.err}else{$('#dS').close();toast('Synchronizacja działa. Projekty: '+S.projects.length)}};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')syncNow(false)});
window.addEventListener('online',()=>syncNow(false));
setInterval(()=>{if(document.visibilityState==='visible')syncNow(false)},60000);
sySt();
// ---------- motyw: automatyczny / jasny / ciemny ----------
const THEMES=['auto','light','dark'],TN={auto:'automatyczny',light:'jasny',dark:'ciemny'};
let theme='auto';try{theme=localStorage.getItem('planownik.theme')||'auto'}catch(e){}
function applyTheme(){if(theme==='auto')document.documentElement.removeAttribute('data-theme');else document.documentElement.dataset.theme=theme;
  $('#bTheme').textContent='Motyw: '+TN[theme];
  const dark=theme==='dark'||(theme==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches);
  document.querySelector('meta[name=theme-color]').content=MOB.matches?(dark?'#0e1838':'#ffffff'):'#0b1f4b';draw()}
$('#bTheme').onclick=()=>{theme=THEMES[(THEMES.indexOf(theme)+1)%3];try{localStorage.setItem('planownik.theme',theme)}catch(e){}applyTheme()};
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',applyTheme);MOB.addEventListener('change',applyTheme);applyTheme();
// ---------- instalacja (PWA) ----------
let inst=null;
window.addEventListener('beforeinstallprompt',e=>{inst=e;$('#bInstall').hidden=false;if(MOB.matches&&!sessionStorage.getItem('ibx'))$('#ib').hidden=false});
$('#ibGo').onclick=()=>{$('#ib').hidden=true;$('#bInstall').click()};
$('#ibX').onclick=()=>{$('#ib').hidden=true;try{sessionStorage.setItem('ibx','1')}catch(e){}};
$('#bInstall').onclick=async()=>{$('.menu').open=false;if(!inst)return;inst.prompt();await inst.userChoice;inst=null;$('#bInstall').hidden=true};
window.addEventListener('appinstalled',()=>{toast('Zainstalowano Planownik');$('#bInstall').hidden=true;$('#ib').hidden=true});
if('serviceWorker' in navigator&&location.protocol.startsWith('http')&&window.self===window.top)navigator.serviceWorker.register('sw.js').catch(()=>{});
if(!fsOK&&navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
go(view);
}
