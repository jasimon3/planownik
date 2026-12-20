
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
// ---------- widok 3D (test): dane w metrach, współrzędne świata (x w prawo, y w dół planu) ----------
function data3D(all){const rooms=[],ops=[],only=!all&&mode==='room'&&cur()?cur():null;
  for(const r of only?[only]:P.rooms){const g=geo(r),T=tf(r,false),poly=nxOutline(r),n=poly.length,edges=[];
    const inside=q=>{let k=false;for(let i=0,j=n-1;i<n;j=i++){const[xi,yi]=poly[i],[xj,yj]=poly[j];if((yi>q[1])!==(yj>q[1])&&q[0]<(xj-xi)*(q[1]-yi)/(yj-yi)+xi)k=!k}return k};
    for(let i=0;i<n;i++){const a=poly[i],b=poly[(i+1)%n],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);if(len<1e-4)continue;const ux=dx/len,uy=dy/len,mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
      let nx=uy,ny=-ux;if(inside([mid[0]+nx*.01,mid[1]+ny*.01])){nx=-nx;ny=-ny}
      const eo=[];r.open.forEach(op=>{const P0=g.pts[op.w],Q=g.pts[op.w+1]||g.pts[0];if(!P0||!Q)return;const Lw=Math.hypot(Q[0]-P0[0],Q[1]-P0[1]),wx=(Q[0]-P0[0])/Lw,wy=(Q[1]-P0[1])/Lw;
        const off=p=>Math.abs((p[0]-P0[0])*wy-(p[1]-P0[1])*wx);if(off(a)>2e-3||off(b)>2e-3)return;const ta=(a[0]-P0[0])*wx+(a[1]-P0[1])*wy,tb=(b[0]-P0[0])*wx+(b[1]-P0[1])*wy;
        const lo=Math.min(ta,tb),hi=Math.max(ta,tb);if(op.o<lo-1e-3||op.o+op.wd>hi+1e-3)return;const s0=ta<tb?op.o-ta:ta-(op.o+op.wd);
        eo.push({s0,s1:s0+op.wd,t:op.t,sk:op.sk||1,hs:op.hs==='R'?(ta<tb?'R':'L'):(ta<tb?'L':'R'),hg:op.hg==='R'?(ta<tb?'R':'L'):(ta<tb?'L':'R'),out:!!op.out,nd:op.t==='door'?0:ndOf(op),ht:op.ht||2,sl:slOf(op)})});
      const A=T(a),B=T(b),c=Math.cos(r.rot*Math.PI/180),sn=Math.sin(r.rot*Math.PI/180);
      edges.push({a:A,b:B,n:[nx*c-ny*sn,nx*sn+ny*c],ops:eo});
      for(const o of eo){const P1=[A[0]+(B[0]-A[0])*o.s0/len,A[1]+(B[1]-A[1])*o.s0/len],P2=[A[0]+(B[0]-A[0])*o.s1/len,A[1]+(B[1]-A[1])*o.s1/len];ops.push({p0:P1,p1:P2,lo:o.t==='win'?o.sl:0,hi:o.sl+o.ht})}}
    const furn=(r.furn||[]).map(f=>{const c=catOf(f),h=onTop(f)&&tvHost(r,f);return{t:c.t,k:f.k,w:f.w,d:f.d,c:T([f.x,f.y]),rot:(r.rot||0)+(f.rot||0),host:h?catOf(h).t:null,hostK:h?h.k:null,nb:f.nb,cs:!!f.cs,doors:f.doors===2?2:!!f.doors,inr:f.inr|0,fr:f.fr|0,fs:f.fs|0,side:f.side,col:(c.t==='shower'||c.t==='showerq')?colPos(c.t,f.w,f.d,colWall(f)):null}});
    rooms.push({name:r.name,out:isOut(r),floor:poly.map(T),edges,furn})}
  const fi=only?0:-1;
  return{H:P.h||2.6,t:P.wt||.12,rooms,ops,focus:fi}}
// widok 3D: biblioteka Three.js (okrojona) w częściach v3d/partN.js -> sklejona i uruchomiona jako moduł -> globalThis.__THREE;
// potem mój kod 3D (v3d.js). Bez części (np. niewgrane) biblioteka zapasowo z internetu. Service worker trzyma wszystko w pamięci.
let mod3D=null;
function load3D(base){return mod3D||(mod3D=(async()=>{
  if(!globalThis.__THREE){try{const ix=await(await fetch(base+'v3d/index.json')).json();
      const parts=await Promise.all(Array.from({length:ix.n},(_,i)=>fetch(base+'v3d/part'+i+'.js').then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.text()})));
      const url=URL.createObjectURL(new Blob(parts,{type:'text/javascript'}));try{globalThis.__THREE=await import(url)}finally{URL.revokeObjectURL(url)}}
    catch(e){console.warn('Biblioteka 3D z części niedostępna, wczytuję z internetu',e);globalThis.__THREE=await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js')}}
  return import(base+'v3d.js')})().catch(e=>{mod3D=null;throw e}))}
$('#b3d').onclick=async()=>{document.querySelectorAll('details.menu').forEach(d=>d.open=false);if(!P||!P.rooms.length)return toast('Brak pokoi do pokazania');toast('Wczytywanie widoku 3D…');
  try{const base=location.protocol==='file:'?'https://planownik.simon.vot.pl/':location.pathname.includes('/test/')?'../':'./';const m=await load3D(base);m.open3D(data3D())}
  catch(e){console.error(e);toast('Nie udało się wczytać widoku 3D. Sprawdź połączenie z internetem.')}};
// gra: plan bieżącego projektu zostaje tylko na tym urządzeniu (pamięć przeglądarki albo adres po #, który nie trafia na serwer)
$('#bGame').onclick=()=>{document.querySelectorAll('details.menu').forEach(d=>d.open=false);if(!P||!P.rooms.length)return toast('Brak pokoi');
  const j=JSON.stringify({id:P.id,name:P.name,D:data3D(true)});
  if(location.protocol==='file:'){window.open('https://planownik.simon.vot.pl/gra/#d='+encodeURIComponent(btoa(unescape(encodeURIComponent(j)))),'_blank');return}
  try{localStorage.setItem('gra.dom',j)}catch(e){}location.href='gra/?p'};
$('#pWn').onchange=e=>{const v=pn(e.target.value);if(!(v>=0&&v<100))return side();mark();P.wnd=v/100;save();all()};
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
  else if(t.classList.contains('sgv')){if(!(v>=0))return all();mark();applySeg(r,+t.dataset.sw,+t.dataset.sk,v)}
  else if(t.dataset.nk){const i=+t.dataset.nw,j=+t.dataset.nj,z=(r.walls[i].nx||[])[j],k=t.dataset.nk;if(!z)return all();mark();
    if(k==='wall'){r.walls[i].nx.splice(j,1);const q=+t.value;(r.walls[q].nx=r.walls[q].nx||[]).push(z);z.o=r3(Math.max(0,Math.min(z.o,r.walls[q].l-z.w)))}
    else if(k==='t')z.t=t.value;else{if(!(v>=0))return all();const Lw=r.walls[i].l;if(k==='w')z.w=r3(Math.min(Math.max(0.05,v),Lw));else if(k==='d')z.d=r3(Math.max(0.01,v));else z.o=r3(Math.max(0,v));if(z.o+z.w>Lw)z.o=r3(Math.max(0,Lw-z.w))}}
  else if(t.classList.contains('wl')){if(!(v>0))return all();mark();setLen(r,+t.dataset.i,v)}
  else if(t.classList.contains('wa')){if(!(v>0&&v<360))return all();mark();r.walls[+t.dataset.i].a=v}
  else if(t.dataset.fside){const f=(r.furn||[]).find(x=>x.id===t.dataset.fside);if(!f)return;mark();f.side=t.value}
  else if(t.dataset.fk){const f=(r.furn||[]).find(x=>x.id===t.dataset.fid);if(!f||!(v>=5&&v<=1000))return all();mark();setFuSize(f,t.dataset.fk,v/100);clampFu(r,f)}
  else if(t.dataset.oj){const o=r.open[+t.dataset.oj],k=t.dataset.k;mark();if(k==='t')o.t=t.value;else if(k==='w')o.w=+t.value;else if(k==='hg')o.hg=t.value;else if(k==='out')o.out=t.value==='1';else if(k==='sk')o.sk=+t.value;else if(k==='hs')o.hs=t.value;else if(k==='nd'&&t.value.trim()==='')delete o.nd;else{if(!(v>=0))return all();o[k]=v}}
  else return;
  save();all();
});
E.addEventListener('keydown',e=>{const t=e.target;if(e.key==='Enter'&&t.classList.contains('sgv')){e.preventDefault();t.dispatchEvent(new Event('change',{bubbles:true}));const r=cur();if(!r)return;selWall=+t.dataset.sw;selSeg=+t.dataset.sk;advanceSeg(r);all();const n=selSeg!=null?E.querySelector(`.sgv[data-sw="${selWall}"][data-sk="${selSeg}"]`):E.querySelector(`.wl[data-i="${selWall}"]`);n&&n.select();return}if(e.key!=='Enter'||!t.classList.contains('wl'))return;e.preventDefault();
  const i=+t.dataset.i;t.dispatchEvent(new Event('change',{bubbles:true}));const r=cur();if(!r)return;selWall=nextWall(r,i);all();
  const n=E.querySelector(`.wl[data-i="${selWall}"]`);n&&n.select()});
E.addEventListener('focusin',e=>{const t=e.target;if(t.classList&&t.classList.contains('sgv')){selWall=+t.dataset.sw;selSeg=+t.dataset.sk;E.querySelectorAll('tr[data-i]').forEach(tr=>tr.classList.toggle('on',+tr.dataset.i===selWall));E.querySelectorAll('tr[data-si]').forEach(tr=>tr.classList.toggle('on',+tr.dataset.si===selWall&&+tr.dataset.sk===selSeg));draw();return}if(!t.dataset||t.dataset.i===undefined)return;const i=+t.dataset.i;if(i===selWall)return;pickWall(i,false)});
function pickWall(i,focus){selWall=i;selSeg=null;E.querySelectorAll('tr[data-si]').forEach(tr=>tr.classList.remove('on'));E.querySelectorAll('tr[data-i]').forEach(tr=>tr.classList.toggle('on',+tr.dataset.i===i));draw();if(focus){const n=E.querySelector(`.wl[data-i="${i}"]`);n&&n.select()}}
E.addEventListener('click',e=>{const r=cur();if(!r)return;const tr=e.target.closest('tr[data-i]');if(tr&&!e.target.closest('button,input,select')){pickWall(+tr.dataset.i,true);return}
  const sr=e.target.closest('tr[data-si]');if(sr&&!e.target.closest('button,input,select')){const n=sr.querySelector('.sgv');n&&n.focus();return}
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
  else if(id==='bDoor'||id==='bWin'||id==='bBdoor'){const w=r.walls[selWall]||r.walls[0],wd=id==='bDoor'?0.9:id==='bBdoor'?0.9:1.2;r.open.push({w:selWall,t:id==='bDoor'?'door':id==='bBdoor'?'bdoor':'win',o:Math.round(Math.max(0,(w.l-wd)/2)*100)/100,wd,ht:id==='bDoor'||id==='bBdoor'?2.1:1.5,hg:'L',out:false})}
  else if(b.dataset.do!==undefined){r.open.splice(+b.dataset.do,1)}
  else if(id==='bRotL'||id==='bRotR'){r.rot=((r.rot+(id==='bRotR'?90:-90))%360+360)%360;if(mode==='room')setMode('flat',false)}
  else if(id==='bClose'){closeRoom(r)}
  else if(id==='bNxOut'||id==='bNxIn'){const w=r.walls[selWall];if(!w){undo.pop();return}const ww=r3(Math.min(1,w.l*0.5));(w.nx=w.nx||[]).push({o:r3((w.l-ww)/2),w:ww,d:0.3,t:id==='bNxIn'?'in':'out'});toast((id==='bNxIn'?'Dodano wypust':'Dodano wnękę')+' na ścianie '+L(selWall))}
  else if(b.dataset.nxdel){const[i,j]=b.dataset.nxdel.split(':').map(Number);(r.walls[i].nx||[]).splice(j,1)}
  else if(b.dataset.nxex){if(!explodeNx(r,+b.dataset.nxex)){undo.pop();return toast('Wnęka nie może zaczynać się w narożniku ani nachodzić na inną')}selSeg=null;toast('Ściana podzielona na zwykłe ściany')}
  else if(id==='bFuPick'){undo.pop();openFuPick();return}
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
  if(PT.size===2){if(drag&&drag.k==='draw'){SK.cur=null}else if(drag&&drag.k!=='pan'&&drag.k!=='pinch'&&drag.moved){undo.push(drag.snap);redo=[];save();all()}cv.setPointerCapture(e.pointerId);pinchStart();return}
  if(PT.size>2)return;
  if(SK.on){cv.setPointerCapture(e.pointerId);SK.cur=[toW(e)];drag={k:'draw',sx:e.clientX,sy:e.clientY,lx:e.clientX,ly:e.clientY};return}
  const fh=e.target.closest('[data-fu]'),oh=e.target.closest('[data-op]'),w=e.target.closest('[data-wall]'),rm=e.target.closest('[data-room]');
  const base={sx:e.clientX,sy:e.clientY,moved:false,snap:JSON.stringify(P)};
  if(fh){const h=findFu(fh.dataset.fu);if(h){cv.setPointerCapture(e.pointerId);if(P.sel!==h.r.id){P.sel=h.r.id;selWall=0}selFu=h.f.id;all();drag={...base,k:'fu',r:h.r,f:h.f,ox:h.f.x,oy:h.f.y,att:onTop(h.f)?[]:tvsOn(h.r,h.f),att2:onTop(h.f)?[]:topsOn(h.r,h.f).map(o=>({o,dx:o.x-h.f.x,dy:o.y-h.f.y}))};return}}
  if(oh&&cur()){const r=cur(),j=+oh.dataset.op;cv.setPointerCapture(e.pointerId);selWall=r.open[j].w;all();drag={...base,k:'op',r,j,o0:r.open[j].o};return}
  const nxh=e.target.closest('[data-nx]');
  if(nxh&&cur()){const r=cur(),[i,j]=nxh.dataset.nx.split(':').map(Number),z=(r.walls[i].nx||[])[j];if(z){cv.setPointerCapture(e.pointerId);selWall=i;selSeg=null;all();drag={...base,k:'nx',r,i,z,o0:z.o,d0:z.d};return}}
  if(w&&cur()){const r=cur();cv.setPointerCapture(e.pointerId);selWall=+w.dataset.wall;
    {const sg=wallSegs(r,selWall);selSeg=null;if(sg){const W=toW(e);let q=W;if(mode!=='room'){const a=-r.rot*Math.PI/180,dx=W[0]-r.x,dy=W[1]-r.y;q=[dx*Math.cos(a)-dy*Math.sin(a),dx*Math.sin(a)+dy*Math.cos(a)]}
      const{P:P0,u}=nxGeom(r,geo(r),selWall),t=(q[0]-P0[0])*u[0]+(q[1]-P0[1])*u[1],k=sg.findIndex(x=>t>=x.a-1e-6&&t<=x.b+1e-6);selSeg=k<0?null:k}}
    all();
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
  if(drag.k==='draw'){if(!SK.cur)return;if(Math.hypot(e.clientX-drag.lx,e.clientY-drag.ly)>=4){SK.cur.push(toW(e));drag.lx=e.clientX;drag.ly=e.clientY;draw()}return}
  const dx=(e.clientX-drag.sx)/V.s,dy=(e.clientY-drag.sy)/V.s;
  if(drag.k==='pan'){if(Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)>3)drag.pm=true;V.cx=drag.cx-dx;V.cy=drag.cy-dy;draw();return}
  if(!drag.moved&&Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<3)return;drag.moved=true;
  const r=drag.r;
  if(drag.k==='room'){r.x=drag.ox+dx;r.y=drag.oy+dy;snapRoom(r)}
  else if(drag.k==='wall'){const l=toLocal(r,dx,dy);wallDrag(drag,l[0],l[1])}
  else if(drag.k==='nx'){const l=toLocal(r,dx,dy),{u,ni,L:Lw}=nxGeom(r,geo(r),drag.i),z=drag.z,dir=z.t==='in'?ni:[-ni[0],-ni[1]];
    z.o=Math.round(Math.max(0,Math.min(Lw-z.w,drag.o0+l[0]*u[0]+l[1]*u[1]))*100)/100;z.d=Math.round(Math.max(0.02,drag.d0+l[0]*dir[0]+l[1]*dir[1])*100)/100}
  else if(drag.k==='fu'){const l=toLocal(r,dx,dy);drag.f.x=drag.ox+l[0];drag.f.y=drag.oy+l[1];snapFu(r,drag.f);for(const tv of drag.att||[]){tv.x=drag.f.x;tv.y=drag.f.y;tv.rot=drag.f.rot||0}for(const a of drag.att2||[]){a.o.x=drag.f.x+a.dx;a.o.y=drag.f.y+a.dy}}
  else if(drag.k==='op'){const o=r.open[drag.j],g=geo(r),Pp=g.pts[o.w],Q=g.pts[o.w+1],L0=r.walls[o.w].l||1,l=toLocal(r,dx,dy);
    const t=(l[0]*(Q[0]-Pp[0])+l[1]*(Q[1]-Pp[1]))/L0;o.o=Math.round(Math.max(0,Math.min(L0-o.wd,drag.o0+t))*100)/100}
  draw()});
const up=e=>{PT.delete(e.pointerId);if(drag&&drag.k==='pinch'){if(PT.size===0)drag=null;return}if(!drag)return;const d=drag;drag=null;cv.style.cursor='';
  if(d.k==='draw'){if(SK.cur&&SK.cur.length>=6){SK.strokes.push(SK.cur)}else if(SK.cur)toast('Za krótki szkic, narysuj cały obrys pokoju');SK.cur=null;drawbar();draw();return}
  if(d.k==='op'&&!d.moved){selFu=null;selOp=d.j;selOpR=P.sel;all();return}
  if(d.k==='pan'&&!d.pm&&selOp!=null){selOp=null;all();return}
  if(d.k==='pan'&&!d.pm&&selFu){selFu=null;all();return}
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
    ${r.open.length?`<table><thead><tr><th>Element</th><th>Ściana</th><th class="r">Od początku [m]</th><th class="r">Szerokość [m]</th><th class="r">Wysokość [m]</th></tr></thead><tbody>${r.open.map(o=>`<tr><td>${opName(o)}</td><td>${L(o.w)}</td><td class="r">${fm(o.o)}</td><td class="r">${fm(o.wd)}</td><td class="r">${fm(o.ht)}</td></tr>`).join('')}</tbody></table>`:''}</section>`}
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
  const r=cur(),ae=document.activeElement;
  // pomiar do pola, w którym stoi kursor (okna, drzwi, wnęki, odcinki, meble); pole w cm przelicza na centymetry
  if(ae&&ae.tagName==='INPUT'&&(ae.closest('#ed')||ae.closest('#futb')||ae.closest('#optb'))&&(/^(decimal|numeric)$/.test(ae.inputMode)||ae.closest('#optb'))&&!ae.classList.contains('wl')&&!ae.classList.contains('sgv')){
    const cm=!!(ae.closest('table.fut')||ae.closest('#futb')||ae.closest('#optb')),txt=cm?String(Math.round(m*1000)/10).replace('.',','):fm(m,3);
    const sel=[...ae.attributes].filter(x=>x.name.startsWith('data-')||x.name==='id').map(x=>`[${x.name}="${CSS.escape(x.value)}"]`).join('');
    ae.value=txt;ae.dispatchEvent(new Event('change',{bubbles:true}));toast('Wpisano pomiar: '+txt+(cm?' cm':' m'));
    setTimeout(()=>{const n=sel&&document.querySelector('input'+sel);if(n&&document.activeElement!==n){n.focus({preventScroll:true});try{n.select()}catch(e){}}},50);$('#bIns').hidden=true;return}
  if($('#auto').checked&&r&&r.walls.length){mark();const msg=laserApply(r,m);save();all();toast(msg);$('#bIns').hidden=true}
  else{$('#bIns').hidden=!r;$('#bIns').textContent=r?`Wstaw do ściany ${L(selWall)}`:'Wstaw ostatni pomiar'}}
$('#bIns').onclick=()=>{const r=cur();if(!r||bt.last==null)return;mark();toast(laserApply(r,bt.last));save();all();$('#bIns').hidden=true};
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
  if(!port){toast(quick?'Telefon nie pokazał listy urządzeń. Szczegóły w Wymiary → Dalmierz → Diagnostyka.':'Nie wybrano dalmierza');if(MOB.matches){sheet('side');const d=document.querySelector('.laser details');if(d)d.open=true}return}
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
try{const c=JSON.parse(localStorage.getItem('planownik.sync')||(localStorage.getItem('planownik.sync-off')?null:localStorage.getItem('planownik.sync-test'))||'null');if(c&&c.url&&c.key){SY.url=c.url;SY.key=c.key;SY.on=true}}catch(e){}
function sySt(){const b=$('#bSync');document.body.classList.toggle('syncon',SY.on);b.hidden=!SY.on;b.classList.remove('syok','syerr');if(!SY.on)return;
  if(SY.busy){b.textContent='Synchronizacja…';return}
  if(SY.err){b.classList.add('syerr');b.textContent='Sync: błąd';b.title=SY.err;return}
  b.classList.add('syok');b.textContent=SY.t?'Sync ✓ '+SY.t:'Sync ✓';b.title='Ostatnia synchronizacja '+(SY.t||'')}
function queueSync(){if(!SY.on)return;clearTimeout(SY.q);SY.q=setTimeout(()=>syncNow(false),1500)}
// diagnoza, gdy przeglądarka nie przyjęła odpowiedzi serwera
async function syDiag(){if(!navigator.onLine)return'Brak internetu';
  try{await fetch(SY.url,{mode:'no-cors',cache:'no-store'})}catch(e){return'Serwer nieosiągalny pod tym adresem albo ma nieprawidłowy certyfikat https. Sprawdź adres i certyfikat Let\u2019s Encrypt dla tej subdomeny.'}
  try{const r=await fetch(SY.url,{cache:'no-store'});const t=await r.text();return /serwer synchronizacji/.test(t)?'Serwer odpowiada na zwykłe otwarcie, ale blokuje wysyłanie danych (zabezpieczenia hostingu). Potrzebny wyjątek u dostawcy.':'Serwer odpowiada, ale to nie jest plik sync.php Planownika (status '+r.status+').'}
  catch(e){return'Serwer odpowiada, ale nie zezwala aplikacji na połączenie (brak nagłówka CORS – możliwe, że hosting zwraca własną stronę błędu albo przekierowanie).'}}
async function syncNow(manual){if(!SY.on)return;if(SY.busy){SY.again=true;return}SY.busy=true;sySt();
  try{const body=JSON.stringify({key:SY.key,projects:S.projects.filter(p=>!p.sample),deleted:S.deleted||{}});
    const r=await fetch(SY.url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body,cache:'no-store'});
    let d=null;try{d=await r.json()}catch(e){}
    if(!r.ok||!d||!Array.isArray(d.projects))throw new Error(d&&d.error?d.error:'Serwer odpowiedział '+r.status);
    applyRemote(d);SY.err=null;SY.t=new Date().toLocaleTimeString('pl-PL',{hour:'2-digit',minute:'2-digit'});if(manual)toast('Zsynchronizowano projekty')}
  catch(e){SY.err=e.message;if(e instanceof TypeError){SY.err=await syDiag()};if(manual)toast('Synchronizacja: '+SY.err)}
  SY.busy=false;sySt();if(SY.again){SY.again=false;syncNow(false)}}
function applyRemote(d){(d.projects||[]).forEach(migFu);let ch=false,cur=false;S.deleted=S.deleted||{};
  for(const[id,t]of Object.entries(d.deleted||{}))if(!(S.deleted[id]>=t)){S.deleted[id]=t}
  for(const rp of d.projects){normProj(rp);const i=S.projects.findIndex(x=>x.id===rp.id);
    if(i<0){S.projects.push(rp);ch=true}else if((rp.ts||0)>(S.projects[i].ts||0)){if(S.projects[i]===P){P=rp;cur=true}S.projects[i]=rp;ch=true}}
  for(const[id,t]of Object.entries(S.deleted)){const i=S.projects.findIndex(x=>x.id===id);if(i>=0&&(S.projects[i].ts||0)<=t){if(S.projects[i]===P)cur=true;S.projects.splice(i,1);ch=true}}
  if(d.projects.length&&S.projects.some(p=>p.sample)&&S.projects.some(p=>!p.sample)){const before=S.projects.length;S.projects=S.projects.filter(p=>!p.sample);if(S.projects.length!==before)ch=true;if(P&&P.sample)cur=true}
  if(!ch)return;
  if(!P||!S.projects.includes(P)){P=S.projects.find(p=>p.id===S.cur)||S.projects[0]||null;if(!P){P=sample();S.projects.push(P)}}
  if(cur){undo=[];redo=[];clampWall()}
  persist(true);if(drag)return;if(view==='home')home();else{all();if(cur){fit();draw()}}}
$('#bSyncSet').onclick=()=>{$('.menu').open=false;$('#syU').value=SY.url||'https://sync.simon.vot.pl/planownik_sync/sync.php';$('#syK').value=SY.key;
  $('#syInfo').textContent=SY.on?(SY.err?'Ostatni błąd: '+SY.err:(SY.t?'Ostatnia synchronizacja: '+SY.t:'Włączona')):'Wyłączona';$('#dS').showModal()};
$('#bSync').onclick=()=>syncNow(true);
$('#syC').onclick=()=>$('#dS').close();
$('#syLink').onclick=async()=>{const k=$('#syK').value.trim()||SY.key;if(!k||k.length<12)return $('#syInfo').textContent='Najpierw wpisz klucz';
  const u=location.origin+location.pathname+'#sync='+encodeURIComponent(k),v=$('#syLinkV');v.value=u;v.hidden=false;v.select();
  try{await navigator.clipboard.writeText(u);toast('Link skopiowany. Zapisz go w bezpiecznym miejscu.')}catch(e){toast('Zaznacz link i skopiuj go ręcznie')}};
// link przywracania ...#sync=KLUCZ: część po # nie jest wysyłana na serwer strony, a od razu znika z paska adresu
(()=>{const m=location.hash.match(/[#&]sync=([^&]+)/);if(!m)return;let k='';try{k=decodeURIComponent(m[1]).trim()}catch(e){}
  try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}if(k.length<12)return;
  SY.url=SY.url||'https://sync.simon.vot.pl/planownik_sync/sync.php';SY.key=k;SY.on=true;SY.err=null;try{localStorage.removeItem('planownik.sync-off');localStorage.setItem('planownik.sync',JSON.stringify({url:SY.url,key:k}))}catch(e){}sySt();
  setTimeout(()=>syncNow(false).then(()=>toast(SY.err?'Błąd synchronizacji: '+SY.err:'Synchronizacja przywrócona. Projekty: '+S.projects.filter(p=>!p.sample).length)),300)})();
// brak synchronizacji i tylko przykładowy projekt (np. po wyczyszczeniu danych przeglądarki): od razu pokaż okno synchronizacji
setTimeout(()=>{if(!SY.on&&S.projects.every(p=>p.sample)&&!document.querySelector('dialog[open]')){$('#bSyncSet').click();
  $('#syInfo').textContent='Na tym urządzeniu nie ma Twoich projektów ani ustawień synchronizacji (np. po wyczyszczeniu danych Chrome). Wpisz klucz albo otwórz zapisany link przywracania.'}},1200);
$('#syOff').onclick=()=>{SY.on=false;SY.err=null;try{localStorage.removeItem('planownik.sync');localStorage.setItem('planownik.sync-off','1')}catch(e){}sySt();$('#dS').close();toast('Synchronizacja wyłączona. Projekty zostają na tym urządzeniu.')};
$('#syGo').onclick=async()=>{const u=$('#syU').value.trim(),k=$('#syK').value.trim();if(!/^https:\/\//.test(u))return $('#syInfo').textContent='Adres musi zaczynać się od https://';if(k.length<12)return $('#syInfo').textContent='Klucz jest za krótki';
  SY.url=u;SY.key=k;SY.on=true;SY.err=null;try{localStorage.removeItem('planownik.sync-off');localStorage.setItem('planownik.sync',JSON.stringify({url:u,key:k}))}catch(e){}$('#syInfo').textContent='Łączenie…';await syncNow(false);
  if(SY.err){$('#syInfo').textContent='Błąd: '+SY.err}else{$('#dS').close();toast('Synchronizacja działa. Projekty: '+S.projects.length)}};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')syncNow(false)});
window.addEventListener('online',()=>syncNow(false));
setInterval(()=>{if(document.visibilityState==='visible')syncNow(false)},60000);
sySt();

// ---------- rysowanie pokoi palcem ----------
const SK={on:false,strokes:[],cur:null};
function rdp(pts,eps){if(pts.length<3)return pts.slice();let dm=0,ix=0;const a=pts[0],b=pts[pts.length-1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);
  for(let i=1;i<pts.length-1;i++){const p=pts[i],d=L<1e-9?Math.hypot(p[0]-a[0],p[1]-a[1]):Math.abs((b[0]-a[0])*(a[1]-p[1])-(a[0]-p[0])*(b[1]-a[1]))/L;if(d>dm){dm=d;ix=i}}
  if(dm>eps){const l=rdp(pts.slice(0,ix+1),eps),r=rdp(pts.slice(ix),eps);return l.slice(0,-1).concat(r)}return[a,b]}
// zamienia szkic na prostokątny wielokąt (same kąty proste), w metrach, wierzchołki co 5 cm
function sketchPoly(pts){const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),bx=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)],diag=Math.hypot(bx[2]-bx[0],bx[3]-bx[1]);
  const sn=v=>Math.round(v*20)/20,box=()=>[[sn(bx[0]),sn(bx[1])],[sn(bx[2]),sn(bx[1])],[sn(bx[2]),sn(bx[3])],[sn(bx[0]),sn(bx[3])]];
  if(diag<0.5)return null;
  const closed=pts.concat([pts[0]]),eps=Math.max(0.12,diag*0.05);let v=rdp(closed,eps);
  // odcinki -> orientacja H/V, scalanie sąsiednich o tej samej orientacji
  let G=[];for(let i=0;i<v.length-1;i++){const a=v[i],b=v[i+1],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);if(L<0.08)continue;const H=Math.abs(dx)>=Math.abs(dy),c=H?(a[1]+b[1])/2:(a[0]+b[0])/2;
    const last=G[G.length-1];if(last&&last.H===H){last.c=(last.c*last.L+c*L)/(last.L+L);last.L+=L}else G.push({H,c,L})}
  if(G.length>1&&G[0].H===G[G.length-1].H){const a=G.pop(),b=G[0];b.c=(b.c*b.L+a.c*a.L)/(a.L+b.L);b.L+=a.L}
  if(G.length<4||G.length%2)return box();
  let P2=[];for(let i=0;i<G.length;i++){const a=G[i],b=G[(i+1)%G.length];P2.push(a.H?[sn(b.c),sn(a.c)]:[sn(a.c),sn(b.c)])}
  // usuń zdublowane i współliniowe wierzchołki
  for(let k=0;k<3;k++){P2=P2.filter((p,i)=>{const q=P2[(i+1)%P2.length];return Math.hypot(p[0]-q[0],p[1]-q[1])>1e-6});
    P2=P2.filter((p,i)=>{const a=P2[(i-1+P2.length)%P2.length],b=P2[(i+1)%P2.length];return!((Math.abs(a[0]-p[0])<1e-6&&Math.abs(b[0]-p[0])<1e-6)||(Math.abs(a[1]-p[1])<1e-6&&Math.abs(b[1]-p[1])<1e-6))})}
  if(P2.length<4)return box();
  for(let i=0;i<P2.length;i++){const a=P2[i],b=P2[(i+1)%P2.length];if(Math.abs(a[0]-b[0])>1e-6&&Math.abs(a[1]-b[1])>1e-6)return box()}
  return P2}
function polyRoom(P2,name){let a2=0;for(let i=0;i<P2.length;i++){const p=P2[i],q=P2[(i+1)%P2.length];a2+=p[0]*q[1]-q[0]*p[1]}
  let v=a2<0?P2.slice().reverse():P2.slice();
  let st=v.findIndex((p,i)=>{const q=v[(i+1)%v.length];return Math.abs(q[1]-p[1])<1e-6&&q[0]>p[0]});if(st<0)st=0;v=v.slice(st).concat(v.slice(0,st));
  const n=v.length,hd=v.map((p,i)=>{const q=v[(i+1)%n];return Math.atan2(q[1]-p[1],q[0]-p[0])*180/Math.PI});
  const walls=v.map((p,i)=>{const q=v[(i+1)%n],turn=nAng(hd[(i+1)%n]-hd[i]);return{l:r3(Math.hypot(q[0]-p[0],q[1]-p[1])),a:Math.round(180-turn)}});
  const r={id:uid(),name,x:v[0][0],y:v[0][1],rot:0,walls,open:[]};if(isRect(r))r.link=true;return r}
// przesuwa ścianę i pokoju o dd (na zewnątrz), bez przyciągania
function moveWallBy(r,i,dd){const g=geo(r),n=r.walls.length,Pp=g.pts[i],Q=g.pts[i+1],len=r.walls[i].l||1,ux=(Q[0]-Pp[0])/len,uy=(Q[1]-Pp[1])/len,nx=uy*g.sgn,ny=-ux*g.sgn;
  const ip=(i-1+n)%n,inx=(i+1)%n,hp=g.hd[ip]*Math.PI/180,hn=g.hd[inx]*Math.PI/180,up=[Math.cos(hp),Math.sin(hp)],un=[Math.cos(hn),Math.sin(hn)];
  const dp=up[0]*nx+up[1]*ny,dn=un[0]*nx+un[1]*ny;if(Math.abs(dp)<0.15||Math.abs(dn)<0.15)return false;
  const t=dd/dp,sx=dd/dn,P2=[Pp[0]+up[0]*t,Pp[1]+up[1]*t],Q2=[Q[0]+un[0]*sx,Q[1]+un[1]*sx],lp=r.walls[ip].l+t,ln=r.walls[inx].l-sx,li=Math.hypot(Q2[0]-P2[0],Q2[1]-P2[1]);
  if(lp<0.2||ln<0.2||li<0.2)return false;r.walls[ip].l=r3(lp);r.walls[inx].l=r3(ln);r.walls[i].l=r3(li);
  const sh=i===0?[up[0]*t,up[1]*t]:i===n-1?[un[0]*sx,un[1]*sx]:[0,0];if(sh[0]||sh[1]){const w=rotV(r,sh);r.x=r3(r.x+w[0]);r.y=r3(r.y+w[1])}return true}
// dopasowanie nowego pokoju do sąsiadów: odstęp = grubość ściany, zewnętrzne ściany w jednej linii
function fitRoom(r,others){const t=P.wt||0,TOL=0.8;
  for(let pass=0;pass<2;pass++)for(let i=0;i<r.walls.length;i++){const mv=wverts(r),a=mv[i],b=mv[(i+1)%mv.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<0.05)continue;
    const g=geo(r),u=[(b[0]-a[0])/L,(b[1]-a[1])/L],n=[u[1]*g.sgn,-u[0]*g.sgn];let best=null;
    for(const o of others){const ov=wverts(o);for(let j=0;j<ov.length;j++){const p=ov[j],q=ov[(j+1)%ov.length],Lo=Math.hypot(q[0]-p[0],q[1]-p[1]);if(Lo<0.05)continue;const uo=[(q[0]-p[0])/Lo,(q[1]-p[1])/Lo];
      if(Math.abs(u[0]*uo[1]-u[1]*uo[0])>0.02)continue;const dot=u[0]*uo[0]+u[1]*uo[1],d=(p[0]-a[0])*n[0]+(p[1]-a[1])*n[1];
      const ta=(p[0]-a[0])*u[0]+(p[1]-a[1])*u[1],tb=(q[0]-a[0])*u[0]+(q[1]-a[1])*u[1],ovl=Math.min(Math.max(ta,tb),L)-Math.max(Math.min(ta,tb),0);
      if(dot<0&&ovl>0.25&&d>-TOL&&d<TOL){const k=Math.abs(d-t);if(!best||k<best.k)best={k,dd:d-t}}
      else if(dot>0&&Math.abs(d)<0.35&&ovl>-1.5&&ovl<=0.25){const k=Math.abs(d)+0.5;if(!best||k<best.k)best={k,dd:d}}}}
    if(best&&Math.abs(best.dd)>0.004)moveWallBy(r,i,best.dd)}}
function skSVG(){const px=V.s,ln=pts=>pts.map(p=>p.join(',')).join(' ');let out='';
  SK.strokes.forEach(st=>{out+=`<polyline class="skl" points="${ln(st)}"/>`;const pg=sketchPoly(st);if(pg)out+=`<polygon class="skp" stroke-dasharray="${6/px} ${4/px}" points="${ln(pg)}"/>`});
  if(SK.cur)out+=`<polyline class="skl cur" points="${ln(SK.cur)}"/>`;return out}
function drawbar(){$('#drawbar').hidden=!SK.on;$('#bDraw').classList.toggle('on',SK.on);document.body.classList.toggle('drawing',SK.on);
  if(SK.on){const n=SK.strokes.length;$('#drOk').textContent=n?`Zamień na pokoje (${n})`:'Zamień na pokoje';$('#drOk').disabled=!n;$('#drUndo').disabled=!n;
    $('#drawTxt').textContent=n?`Szkiców: ${n}. Narysuj kolejny pokój obok albo zamień szkice na pokoje.`:'Narysuj obrys pokoju jednym pociągnięciem. Możesz narysować kilka pokoi obok siebie. Dwoma palcami przesuwasz i przybliżasz plan.'}}
function drawMode(on){SK.on=on;SK.strokes=[];SK.cur=null;if(on){selFu=null;if(mode!=='flat')setMode('flat',false);if(typeof sheet==='function')sheet('')}drawbar();all()}
$('#bDraw').onclick=()=>drawMode(!SK.on);
$('#drCancel').onclick=()=>drawMode(false);
$('#drUndo').onclick=()=>{SK.strokes.pop();drawbar();draw()};
$('#drOk').onclick=()=>{if(!SK.strokes.length)return;mark();const made=[];let nr=P.rooms.length;
  for(const st of SK.strokes){const pg=sketchPoly(st);if(!pg)continue;const r=polyRoom(pg,'Pokój '+(++nr));fitRoom(r,P.rooms.filter(o=>!isOut(o)).concat(made));made.push(r)}
  if(!made.length){undo.pop();toast('Nie udało się rozpoznać szkiców');return}
  P.rooms.push(...made);P.sel=made[made.length-1].id;selWall=0;SK.on=false;SK.strokes=[];drawbar();save();all();fit();draw();
  toast(`Dodano ${made.length} ${made.length===1?'pokój':made.length<5?'pokoje':'pokoi'}. Popraw wymiary w edycji albo zmierz dalmierzem.`)};
$('#futbRot').onclick=()=>{const h=selFu&&findFu(selFu);if(!h)return;mark();const att=onTop(h.f)?[]:tvsOn(h.r,h.f),att2=onTop(h.f)?[]:topsOn(h.r,h.f).map(o=>({o,dx:o.x-h.f.x,dy:o.y-h.f.y}));h.f.rot=rq((h.f.rot||0)+90);snapFu(h.r,h.f);for(const a of att2){a.o.x=h.f.x-a.dy;a.o.y=h.f.y+a.dx;a.o.rot=h.f.rot}for(const tv of att){tv.x=h.f.x;tv.y=h.f.y;tv.rot=h.f.rot}save();all()};
$('#futbDel').onclick=()=>{const h=selFu&&findFu(selFu);if(!h)return;mark();h.r.furn=h.r.furn.filter(x=>x!==h.f);selFu=null;save();all()};
$('#futbOk').onclick=()=>{selFu=null;all()};
$('#futbDup').onclick=()=>{const h=selFu&&findFu(selFu);if(!h)return;mark();const c=dupFu(h.r,h.f);selFu=c.id;save();all()};
$('#futbFr').onclick=()=>{const h=selFu&&findFu(selFu);if(!h)return;mark();h.f.fr=((h.f.fr|0)+1)%CABFR.length;save();all();toast('Fronty szafki: '+CABFR[h.f.fr]+' (widok 3D)')};
$('#futbFs').onclick=()=>{const h=selFu&&findFu(selFu);if(!h)return;mark();h.f.fs=((h.f.fs|0)+1)%CABFS.length;save();all();toast('Styl frontów: '+CABFS[h.f.fs]+' (widok 3D)')};
$('#futbIn').onclick=()=>{const h=selFu&&findFu(selFu);if(!h)return;mark();h.f.inr=((h.f.inr|0)+1)%PAXIN.length;save();all();toast('Wnętrze szafy: '+PAXIN[h.f.inr]+(h.f.doors?' (widać po wyłączeniu drzwi)':''))};
$('#futbNb').onclick=()=>{const h=selFu&&findFu(selFu);if(!h)return;mark();const tt=catOf(h.f).t;if(tt==='pax'){const v=h.f.doors===true?1:(h.f.doors|0);h.f.doors=Math.abs(h.f.w-.75)<.03?(v?0:1):(v+1)%3}else if(tt==='shower'||tt==='showerq'){const o=tt==='showerq'?['B','R']:['B','L','R'];h.f.cw=o[(o.indexOf(colWall(h.f))+1)%o.length]}else if(tt==='cabcor'||tt==='cabc88')h.f.cs=!h.f.cs;else h.f.nb=h.f.nb===2?1:2;save();all()};
$('#futbL').onchange=e=>{const h=selFu&&findFu(selFu);if(!h)return;mark();h.f.lab=e.target.value.trim().slice(0,40);save();all()};
$('#futbSide').onclick=()=>{const h=selFu&&findFu(selFu);if(!h)return;mark();const t=catOf(h.f).t;if(t==='cabcor'||t==='cabc88')h.f.side=h.f.side==='R'?'L':'R';else h.f.side=h.f.side==='L'?'R':'L';save();all()};
for(const[id,k]of[['#futbW','w'],['#futbD','d']])$(id).onchange=e=>{const h=selFu&&findFu(selFu),v=pn(e.target.value);if(!h||!(v>=5&&v<=1000))return futb();mark();setFuSize(h.f,k,v/100);clampFu(h.r,h.f);save();all()};
// ---------- telefon: zamykanie paneli przeciągnięciem w dół ----------
document.querySelectorAll('.grab').forEach(gb=>{const sh=gb.parentElement;let y0=null,dy=0;
  gb.addEventListener('pointerdown',e=>{y0=e.clientY;dy=0;gb.setPointerCapture(e.pointerId);sh.classList.add('drag')});
  gb.addEventListener('pointermove',e=>{if(y0===null)return;dy=Math.max(0,e.clientY-y0);sh.style.transform=`translateY(${dy}px)`});
  const end=()=>{if(y0===null)return;y0=null;sh.classList.remove('drag');sh.style.transform='';if(dy>60||dy<4)sheet('')};
  gb.addEventListener('pointerup',end);gb.addEventListener('pointercancel',end)});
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
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
go(view);
