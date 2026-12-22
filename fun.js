/* "Ride for fun": rides of a chosen length and amount of climbing, found on the
   rider's device. The search is fun-search.js, grades are VTUtility's and
   addresses go through VTRouter. What is real and what is a guess:
   docs/ride-for-fun.md. */
{
'use strict';
const $=i=>document.getElementById(i);let fr=new URLSearchParams(location.search).get('lang')==='fr';
const L=(en,f)=>fr?f:en,esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const num=(v,d=0)=>v.toLocaleString(fr?'fr-CA':'en-CA',{minimumFractionDigits:d,maximumFractionDigits:d});
const hours=m=>{m=Math.round(m/5)*5;const h=m/60|0,r=m%60;return h?h+' h'+(r?' '+String(r).padStart(2,'0'):''):r+' min'};
const plain=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
let g,x,land,places,ask={mode:'loop',unit:'min',min:120,km:40,low:0,high:1000,pace:'steady',paved:true,carfree:true},A,B,found=null,on=0,shown=3,picking=null,at=null,ticket=0,seek=null;
const KINDS={view:['#7a3fa0','★',()=>L('Lookout','Belvédère')],water:['#1677b8','W',()=>L('Drinking water','Eau potable')],wc:['#5a6a70','T',()=>L('Washroom','Toilettes')],cafe:['#8a5a1c','C',()=>L('Café or bakery','Café ou boulangerie')]};
const SPOTS=[['Champlain Lookout','Belvédère Champlain',-75.91297,45.50831],['Rideau Falls','Chutes Rideau',-75.69643,45.44102],['Old Hull','Vieux-Hull',-75.7135,45.4285],['ByWard Market','Marché By',-75.6925,45.4275],['Aylmer Marina','Marina d’Aylmer',-75.8475,45.3925],['Britannia Beach','Plage Britannia',-75.801,45.374],['Lac Leamy','Lac Leamy',-75.7215,45.4525],['Mooney’s Bay','Mooney’s Bay',-75.6955,45.369],['Old Chelsea','Vieux-Chelsea',-75.8185,45.5015],['Hog’s Back Falls','Chutes Hog’s Back',-75.6978,45.3712]];
// ---------- Loading ----------
const PPD=8300,WEST=-75.95,RAD=Math.PI/180,merc=l=>Math.asinh(Math.tan(l*RAD))/RAD,TOP=merc(45.532),toX=lon=>(lon-WEST)*PPD,toY=lat=>(TOP-merc(lat))*PPD,UNIT=PPD/78100;
const back=y=>Math.atan(Math.sinh((TOP-y/PPD)*RAD))/RAD;
const wait=s=>{$('wait').textContent=s},pause=()=>new Promise(r=>setTimeout(r,12));
async function load(){
  wait(L('Loading both cities…','Chargement des deux villes…'));
  const D=await fetch($('lane').dataset.map).then(r=>{if(!r.ok)throw Error('map '+r.status);return r.json()});
  g=VTRide.unpack(D);x=VTRide.engine(g);places=g.places.map(([k,lon,lat,name])=>({k,lon,lat,name,x:toX(lon),y:toY(lat)}));let q=0;g.line=[];
  for(let e=0;e<g.n;e++){let X=g.raw[2*g.a[e]],Y=g.raw[2*g.a[e]+1];const p=[toX(X/1e6),toY(Y/1e6)];for(let i=0;i<g.count[e];i++){X+=g.shape[q++];Y+=g.shape[q++];p.push(toX(X/1e6),toY(Y/1e6))}p.push(toX(g.nodes[2*g.b[e]]),toY(g.nodes[2*g.b[e]+1]));g.line.push(p)}
  land=g.land.map((p,i)=>[['#dfeedd','#d3e7d5','#bcdcec'][i],new Path2D(p)]);streets();
  A=place(-75.7135,45.4285,L('Old Hull','Vieux-Hull'));B=place(-75.91297,45.50831,L('Champlain Lookout','Belvédère Champlain'));
  fit();draw();form();about();await search();
}
// A ride starts at a junction. If that is not next door, the page says so.
function place(lon,lat,name){const node=x.nearest(lon,lat),at=[g.nodes[2*node],g.nodes[2*node+1]];return {node,lon:at[0],lat:at[1],name:name||street(node),away:name?Math.hypot((at[0]-lon)*78100,(at[1]-lat)*111195):0}}
function street(v){let n='',m=0;for(let e=0;e<g.n;e++)if((g.a[e]===v||g.b[e]===v)&&g.name[e]&&g.m[e]>m&&g.names[g.name[e]]){m=g.m[e];n=clean(g.names[g.name[e]])}return n||L('Point on the map','Point sur la carte')}
const clean=n=>/^(Sentier|promenade Sentier)/.test(n)?n.replace(/^promenade /,'').replace(/^Sentier de la Rivière-Gatineau$/,'Sentier de la Rivière Gatineau').replace(/ (Park )?Pathway$/,'').replace('Parc de la Gatineau','Parc-de-la-Gatineau'):n;
// ---------- Searching ----------
let due;const later=()=>{clearTimeout(due);due=setTimeout(search,260)};
async function search(){
  const me=++ticket,v=ask[ask.unit],k=ask.unit==='km'?1000:1;document.body.classList.add('busy');wait(L('Trying rides…','Essai des sorties…'));await pause();
  const it=x.find({mode:ask.mode,start:A.node,end:B.node,unit:ask.unit,size:[v*.9*k,v*1.1*k],climb:[ask.low,ask.high>=1000?1e5:ask.high],pace:ask.pace,paved:ask.paved,carfree:ask.carfree});let t=performance.now();
  for(;;){const r=it.next();if(r.done){found=r.value;break}if(performance.now()-t>20){await pause();if(me!==ticket)return;t=performance.now()}}
  if(me!==ticket)return;for(const r of found.rides)dress(r);on=0;shown=3;at=null;wait('');document.body.classList.remove('busy');list();show();
}
// What the page says about a ride.
function dress(r){
  const p=[],d=[];let m=0;for(const b of r.blocks){const e=Math.abs(b)-1,l=g.line[e],k=l.length;let len=0;const seg=[];for(let i=0;i<k;i+=2){const X=b>0?l[i]:l[k-2-i],Y=b>0?l[i+1]:l[k-1-i];if(i)len+=Math.hypot(X-seg.at(-1)[0],Y-seg.at(-1)[1]);seg.push([X,Y,len])}
    for(const [X,Y,s] of seg){const w=m+(len?s/len:0)*g.m[e];if(p.length&&Math.hypot(p.at(-1)[0]-X,p.at(-1)[1]-Y)<.05)continue;p.push([X,Y]);d.push(w)}m+=g.m[e]}
  r.p=p;r.at=d;r.long=r.busy>VTUtility.dealbreakers.long;r.grade=VTUtility.grade(r.score,r.long);r.climbs=x.climbs(r).slice(0,5);
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const [X,Y] of p){x0=Math.min(x0,X);x1=Math.max(x1,X);y0=Math.min(y0,Y);y1=Math.max(y1,Y)}r.box=[x0,y0,x1,y1];
  // Places within 70 m (lookouts: 110 m).
  const cell=new Set(p.flatMap(([X,Y])=>{const a=X/14|0,b=Y/14|0;return [-1,0,1].flatMap(i=>[-1,0,1].map(j=>(a+i)*4096+b+j))}));
  r.near=places.filter(q=>{if(!cell.has((q.x/14|0)*4096+(q.y/14|0)))return false;const max=(q.k==='view'?110:70)*UNIT;for(let i=1;i<p.length;i++){const [ax,ay]=p[i-1],dx=p[i][0]-ax,dy=p[i][1]-ay,s=dx*dx+dy*dy,t=s?Math.max(0,Math.min(1,((q.x-ax)*dx+(q.y-ay)*dy)/s)):0;if(Math.hypot(ax+t*dx-q.x,ay+t*dy-q.y)<max){q.m=d[i];return true}}return false}).map(q=>({...q}));
  // Lookouts mapped twice under almost the same name.
  r.views=[...new Map(r.near.filter(q=>q.k==='view'&&q.name&&!/Entrance|Plane|Airport|Stromato/.test(q.name)).map(q=>[q.name.replace(/ (Lookout|viewpoint|lookout)$/,''),1])).keys()];
  const by=new Map();for(const b of r.blocks){const e=Math.abs(b)-1,n=clean(g.names[g.name[e]]||'');if(n&&!/^Trail/.test(n))by.set(n,(by.get(n)||0)+g.m[e])}
  const top=[...by].sort((a,b)=>b[1]-a[1]).map(k=>k[0]);r.top=top;
  const big=r.views.filter(v=>/^(Champlain|Pink Lake|Huron|Étienne-Brûlé|Rideau Falls|Belvédère Lauriault|Fortune Lake)$/.test(v));r.title=(big.length?[big.includes('Champlain')?L('Champlain Lookout','Belvédère Champlain'):fr&&big[0]==='Pink Lake'?'Lac Pink':big[0]]:[]).concat(top).slice(0,2).join(' · ');
  // Street by street, small bits left out.
  const s=[];for(const b of r.blocks){const e=Math.abs(b)-1,n=clean(g.names[g.name[e]]||''),o=s.at(-1);if(o&&o[0]===n)o[1]+=g.m[e];else s.push([n,g.m[e]])}
  r.steps=[];for(const q of s){if(!q[0]||q[1]<120)continue;const o=r.steps.at(-1);if(o&&o[0]===q[0])o[1]+=q[1];else r.steps.push([...q])}
}
// ---------- Map ----------
const C1=$('land'),C2=$('dots'),stage=$('stage');let view={x:0,y:0,k:.2},w=0,h=0,dpr=1,drawn={x:0,y:0,k:.2},layers=[],ways,labels=[];
const PLACES=[['Gatineau',-75.655,45.488,2],['Ottawa',-75.697,45.4165,2],['Hull',-75.727,45.4395,1],['Aylmer',-75.838,45.398,1],['Vanier',-75.664,45.4395,0],['Orléans',-75.508,45.4675,1],['Kanata',-75.907,45.32,1],['Barrhaven',-75.755,45.272,1],['Nepean',-75.765,45.338,1],['Westboro',-75.753,45.391,0],['Chelsea',-75.7925,45.5015,1],['Stittsville',-75.925,45.258,0]];
const add=(p,l)=>{p.moveTo(l[0],l[1]);for(let i=2;i<l.length;i+=2)p.lineTo(l[i],l[i+1])};
function streets(){
  ways=new Path2D();const P=[0,1,2,3,4].map(()=>new Path2D()),longest=new Map();
  for(let e=0;e<g.n;e++){const k=g.kind[e],l=g.line[e];if(k<8)add(P[k<3?0:k===3?1:k===4?2:k<6?3:4],l);if((g.code[e]===1||g.code[e]===2)&&k!==9)add(ways,l);
    if(g.name[e]&&k>=2&&k<=5){const n=g.name[e],o=longest.get(n);if(!o||g.m[e]>g.m[o])longest.set(n,e)}}
  layers=[[P[4],.35,2.6,1.1],[P[3],.17,3.6,.8],[P[2],.1,5,.9],[P[1],.1,6,1.1],[P[0],.05,6,1.6]];
  labels=[...longest].map(([n,e])=>{const l=g.line[e];let i=2,b=0;for(let q=2;q<l.length;q+=2){const d=Math.hypot(l[q]-l[q-2],l[q+1]-l[q-1]);if(d>b){b=d;i=q}}let a=Math.atan2(l[i+1]-l[i-1],l[i]-l[i-2]);if(a>Math.PI/2)a-=Math.PI;if(a<-Math.PI/2)a+=Math.PI;return {t:g.names[n],x:(l[i]+l[i-2])/2,y:(l[i+1]+l[i-1])/2,a,r:g.kind[e]}}).sort((a,b)=>a.r-b.r);
}
const left=()=>innerWidth>820?412:0,low=()=>$('hill').hidden?40:$('hill').offsetHeight+40;
function size(){const b=stage.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);if(b.width===w&&b.height===h&&d===dpr)return;w=b.width;h=b.height;dpr=d;for(const c of [C1,C2]){c.width=w*d;c.height=h*d}}
function fit(box){size();const [x0,y0,x1,y1]=box||[toX(-75.84),toY(45.505),toX(-75.53),toY(45.34)],l=left(),bot=low(),pw=w-l-90,ph=h-bot-60;view.k=Math.max(.09,Math.min(2.5,Math.min(pw/(x1-x0),ph/(y1-y0))));view.x=(x0+x1)/2-(l+(w-l)/2)/view.k;view.y=(y0+y1)/2-(30+ph/2)/view.k}
const INK={ride:'#1d5fc4',other:'#7f9fcb',hill:'#c8470f'};
function line(c,p){c.beginPath();p.forEach(([X,Y],i)=>i?c.lineTo(X,Y):c.moveTo(X,Y));c.stroke()}
function cut(r,from,to){const o=[];for(let i=0;i<r.p.length;i++)if(r.at[i]>=from&&r.at[i]<=to)o.push(r.p[i]);return o}
function draw(){
  if(!land)return;size();drawn={...view};C1.style.transform='';const c=C1.getContext('2d'),k=view.k,s=k*dpr;
  c.setTransform(1,0,0,1,0,0);c.fillStyle='#f3f5f4';c.fillRect(0,0,C1.width,C1.height);c.setTransform(s,0,0,s,-view.x*s,-view.y*s);
  for(const [f,p] of land){c.fillStyle=f;c.fill(p,'evenodd')}c.lineCap=c.lineJoin='round';
  for(const [p,min,wide,thin] of layers){if(k<min)continue;const px=Math.max(thin,Math.min(9,wide*k*1.4));c.strokeStyle='#c3cfd0';c.lineWidth=(px+(k>.7?1.6:0))/k;if(k>.7){c.stroke(p);c.strokeStyle='#fff';c.lineWidth=px/k}c.stroke(p)}
  c.strokeStyle='#6fbfa8';c.lineWidth=Math.max(.9,Math.min(3.4,1.2+k*1.1))/k;c.stroke(ways);
  const list=(found?.rides||[]).slice(0,shown);
  list.forEach((r,i)=>{if(i===on)return;c.strokeStyle='#fff';c.lineWidth=6/k;line(c,r.p);c.strokeStyle=INK.other;c.lineWidth=3/k;line(c,r.p)});
  const r=list[on];if(r){c.strokeStyle='#fff';c.lineWidth=10.5/k;line(c,r.p);c.strokeStyle=INK.ride;c.lineWidth=6.5/k;line(c,r.p);c.strokeStyle=INK.hill;for(const q of r.climbs)line(c,cut(r,q.from,q.to));
    // Arrows show which way round.
    c.setTransform(dpr,0,0,dpr,0,0);const gap=95/k/UNIT;for(let m=gap*.6,i=1;m<r.m;m+=gap){while(i<r.at.length-1&&r.at[i]<m)i++;const a=r.p[i-1],b=r.p[i],X=((a[0]+b[0])/2-view.x)*k,Y=((a[1]+b[1])/2-view.y)*k;if(X<0||Y<0||X>w||Y>h)continue;c.save();c.translate(X,Y);c.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]));c.beginPath();c.moveTo(-2,-2.7);c.lineTo(1.8,0);c.lineTo(-2,2.7);c.strokeStyle='#fff';c.lineWidth=1.7;c.stroke();c.restore()}}
  c.setTransform(dpr,0,0,dpr,0,0);c.textAlign='center';c.textBaseline='middle';const taken=[],font='-apple-system,"Segoe UI",Arial,sans-serif';
  const free=(X,Y,a,b)=>{if(X<-20||Y<-20||X>w+20||Y>h+20)return false;for(const t of taken)if(Math.abs(t[0]-X)<t[2]+a&&Math.abs(t[1]-Y)<t[3]+b)return false;taken.push([X,Y,a,b]);return true};
  for(const [t,lon,lat,z] of PLACES){if(k<[.24,.13,0][z]||k>1.3)continue;const X=(toX(lon)-view.x)*k,Y=(toY(lat)-view.y)*k;c.font=(z===2?'700 17px ':'650 14px ')+font;if(!free(X,Y,c.measureText(t).width/2+5,11))continue;c.strokeStyle='#ffffffd0';c.lineWidth=4;c.strokeText(t,X,Y);c.fillStyle='#23413d';c.fillText(t,X,Y)}
  if(k>.42)for(const q of labels){if(q.r>(k<.7?4:5))continue;const X=(q.x-view.x)*k,Y=(q.y-view.y)*k;c.font='500 12.5px '+font;const W=c.measureText(q.t).width/2+8,co=Math.abs(Math.cos(q.a)),si=Math.abs(Math.sin(q.a));if(!free(X,Y,W*co+8*si,W*si+8*co))continue;c.save();c.translate(X,Y);c.rotate(q.a);c.strokeStyle='#ffffffe6';c.lineWidth=3.5;c.strokeText(q.t,0,0);c.fillStyle='#3d5653';c.fillText(q.t,0,0);c.restore()}
  pins();dot();
}
const px=(X,Y)=>[(X-view.x)*view.k,(Y-view.y)*view.k];
function pins(){
  if(!A)return;const r=found?.rides[on],out=[],seen=[];
  if(r)for(const q of [...r.near].sort((a,b)=>'view water wc cafe'.indexOf(a.k)-'view water wc cafe'.indexOf(b.k))){const [X,Y]=px(q.x,q.y);if(X<left()||Y<0||X>w||Y>h||seen.some(s=>Math.hypot(s[0]-X,s[1]-Y)<17))continue;seen.push([X,Y]);const [c,t,n]=KINDS[q.k];out.push('<span class="poi" style="--c:'+c+';left:'+X+'px;top:'+Y+'px" title="'+esc(n()+(q.name?': '+q.name:''))+'">'+t+'</span>')}
  for(const [s,n] of [[B,'B'],[A,'A']]){if(n==='B'&&ask.mode==='loop')continue;const [X,Y]=px(toX(s.lon),toY(s.lat));out.push('<button type="button" class="flag '+n+'" data-flag="'+n+'" style="left:'+X+'px;top:'+Y+'px" aria-label="'+(n==='A'?L('Start: ','Départ : '):L('Destination: ','Destination : '))+esc(s.name)+'">'+n+'</button>')}
  if(!drag)$('pins').innerHTML=out.join('');
}
function dot(){const c=C2.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,C2.width,C2.height);const r=found?.rides[on];if(at===null||!r)return;let i=1;while(i<r.at.length-1&&r.at[i]<at)i++;const f=Math.max(0,Math.min(1,(at-r.at[i-1])/(r.at[i]-r.at[i-1]||1))),[X,Y]=px(r.p[i-1][0]+(r.p[i][0]-r.p[i-1][0])*f,r.p[i-1][1]+(r.p[i][1]-r.p[i-1][1])*f);c.setTransform(dpr,0,0,dpr,0,0);c.beginPath();c.arc(X,Y,8,0,7);c.fillStyle='#102f2c';c.fill();c.lineWidth=3;c.strokeStyle='#fff';c.stroke()}
let rest;function moved(){const r=view.k/drawn.k;C1.style.transform='translate('+(drawn.x-view.x)*view.k+'px,'+(drawn.y-view.y)*view.k+'px) scale('+r+')';pins();dot();clearTimeout(rest);rest=setTimeout(draw,130)}
function zoom(f,X=left()+(w-left())/2,Y=h/2){const k=Math.max(.07,Math.min(5,view.k*f)),wx=view.x+X/view.k,wy=view.y+Y/view.k;view={k,x:wx-X/k,y:wy-Y/k};moved()}
const touches=new Map();let pinch=0,press=null,drag=null;const local=e=>{const b=stage.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]};
C1.addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();C1.setPointerCapture(e.pointerId);touches.set(e.pointerId,local(e));press=touches.size===1?local(e):null;pinch=0;C1.classList.add('drag')});
C1.addEventListener('pointermove',e=>{if(!touches.has(e.pointerId))return;const was=touches.get(e.pointerId),p=local(e);if(press&&Math.hypot(p[0]-press[0],p[1]-press[1])<6)return;press=null;touches.set(e.pointerId,p);
  if(touches.size===1){view.x-=(p[0]-was[0])/view.k;view.y-=(p[1]-was[1])/view.k;moved();return}
  const [a,b]=[...touches.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),c=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(pinch){view.x-=(c[0]-pinch.c[0])/view.k;view.y-=(c[1]-pinch.c[1])/view.k;zoom(d/pinch.d,...c)}pinch={d,c}});
for(const n of ['pointerup','pointercancel'])C1.addEventListener(n,e=>{const tap=n==='pointerup'&&press;touches.delete(e.pointerId);pinch=0;press=null;C1.classList.remove('drag');if(tap)tapped(tap)});
stage.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-Math.max(-60,Math.min(60,e.deltaY))/170),...local(e))},{passive:false});
const world=([X,Y])=>[WEST+(view.x+X/view.k)/PPD,back(view.y+Y/view.k)];
function tapped(p){
  if(picking){put(picking,p);return}
  const list=(found?.rides||[]).slice(0,shown);let best=-1,d0=14;list.forEach((r,i)=>{if(i===on)return;for(let q=1;q<r.p.length;q++){const [a,b]=px(...r.p[q-1]),[c,d]=px(...r.p[q]),dx=c-a,dy=d-b,s=dx*dx+dy*dy,t=s?Math.max(0,Math.min(1,((p[0]-a)*dx+(p[1]-b)*dy)/s)):0,m=Math.hypot(a+t*dx-p[0],b+t*dy-p[1]);if(m<d0){d0=m;best=i}}});
  if(best>=0)choose(best);
}
function put(which,p){const [lon,lat]=world(p),s=place(lon,lat);taking[which]?.abort();said[which]='';if(which==='A')A=s;else B=s;pick(null);form();search()}
function pick(k){if(k){taking[k]?.abort();const i=$('in'+k);if(i){i.value=(k==='A'?A:B).name;mark(k)}}picking=k;document.body.classList.toggle('picking',!!k);const t=$('tools');t.hidden=!k;t.innerHTML=k?'<span>'+(k==='A'?L('Tap the map where you start','Touchez la carte à votre départ'):L('Tap the map where you want to go','Touchez la carte où vous voulez aller'))+'</span><button type="button">'+L('Cancel','Annuler')+'</button>':'';document.querySelectorAll('[data-pick]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pick===k));if(k&&innerWidth<=820)stage.scrollIntoView({behavior:'smooth'})}
$('tools').onclick=e=>{if(e.target.closest('button'))pick(null)};
// The two markers can be dragged.
$('pins').addEventListener('pointerdown',e=>{const b=e.target.closest('[data-flag]');if(!b)return;e.preventDefault();b.setPointerCapture(e.pointerId);drag={b,k:b.dataset.flag,from:local(e),p:null}});
$('pins').addEventListener('pointermove',e=>{if(!drag)return;const p=local(e);if(!drag.p&&Math.hypot(p[0]-drag.from[0],p[1]-drag.from[1])<5)return;drag.p=p;drag.b.style.left=p[0]+'px';drag.b.style.top=p[1]+'px'});
for(const n of ['pointerup','pointercancel'])$('pins').addEventListener(n,()=>{if(!drag)return;const {k,p}=drag;drag=null;if(p&&n==='pointerup')put(k,p);else pins()});
$('zin').onclick=()=>zoom(1.6);$('zout').onclick=()=>zoom(1/1.6);$('zfit').onclick=()=>{fit(found?.rides[on]?.box);draw()};
new ResizeObserver(()=>{if(g&&(stage.clientWidth!==w||stage.clientHeight!==h)){size();fit(found?.rides[on]?.box);draw();hill()}}).observe(stage);
// ---------- What you ask for ----------
const press2=(k,v,t)=>'<button type="button" id="o'+k+v+'" data-set="'+k+'" data-to="'+v+'" aria-pressed="'+(ask[k]===v)+'">'+t+'</button>';
const said={};  // what happened to the text typed for each end
function away(k){const s=k==='A'?A:B;return s.away>150?L((k==='A'?'The ride starts ':'The ride stops ')+num(Math.round(s.away/10)*10)+' m from there, at '+esc(street(s.node))+'.',(k==='A'?'La sortie part à ':'La sortie arrête à ')+num(Math.round(s.away/10)*10)+' m de là : '+esc(street(s.node))+'.'):''}
const spot=(k,s,label)=>'<div class="spot"><span class="mark '+k+'">'+k+'</span><input id="in'+k+'" data-in="'+k+'" type="text" autocomplete="off" role="combobox" aria-expanded="false" aria-label="'+label+'" value="'+esc(s.name)+'"><button type="button" class="pill" data-pick="'+k+'" aria-pressed="'+(picking===k)+'">'+L('Map','Carte')+'</button></div>'+'<p class="off" id="say'+k+'" role="status">'+esc(said[k]||'')+'</p><p class="off" id="off'+k+'"'+(away(k)?'':' hidden')+'>'+away(k)+'</p>';
const climbText=()=>ask.low===0&&ask.high>=1000?L('Any','Peu importe'):ask.high>=1000?num(ask.low)+' m '+L('or more','et plus'):ask.low===0?L('Up to ','Jusqu’à ')+num(ask.high)+' m':num(ask.low)+'–'+num(ask.high)+' m';
let settled=false;
const PARKNOTE=()=>L('In 2026, no cars before noon except on Wednesdays, and none all day on most summer weekdays. A shuttle bus still runs. <a href="https://ncc-ccn.gc.ca/places/getting-around-on-the-gatineau-park-parkways">NCC schedule</a>','En 2026 : pas d’autos avant midi, sauf le mercredi, ni de la journée la plupart des jours de semaine l’été. Une navette circule. <a href="https://ccn-ncc.gc.ca/endroits/circuler-sur-les-promenades-du-parc-de-la-gatineau">Horaire de la CCN</a>');
const optText=()=>[{easy:L('Easy pace','Allure douce'),steady:L('Steady pace','Allure soutenue'),fast:L('Fast pace','Allure rapide')}[ask.pace],ask.paved?L('paved','asphalte'):L('gravel too','gravier aussi'),ask.carfree?L('car-free park','parc sans autos'):L('park with cars','parc avec autos')].join(' · ');
function form(){
  settled=true;
  const opts=$('opts')?.open,focus=document.activeElement?.id,km=ask.unit==='km',v=ask[ask.unit];
  $('ask').innerHTML='<h1>'+L('Ride for fun','Rouler pour le plaisir')+'</h1><p class="lead">'+L('Summer rides, for training or just going out. Say how long and how hilly.','Sorties d’été, pour s’entraîner ou se promener. Dites la durée et le dénivelé.')+'</p>'
  +'<div class="toggle modes" role="group" aria-label="'+L('Kind of ride','Type de sortie')+'">'+press2('mode','loop',L('Round trip','Boucle'))+press2('mode','there',L('Out and back','Aller-retour'))+press2('mode','oneway',L('One way','Aller simple'))+'</div>'
  +spot('A',A,L('Start','Départ'))+(ask.mode==='loop'?'':spot('B',B,L('Destination','Destination')))
  +'<div class="field"><div class="lab"><span id="lenLab">'+L('How long','Longueur')+'<span class="unit" role="group">'+press2('unit','min',L('Time','Durée'))+press2('unit','km',L('Distance','Distance'))+'</span></span><output id="lenOut">'+(km?v+' km':hours(v))+'</output></div><input type="range" id="len" aria-labelledby="lenLab" min="'+(km?10:30)+'" max="'+(km?120:300)+'" step="'+(km?5:15)+'" value="'+v+'"></div>'
  +'<div class="field"><div class="lab"><span>'+L('Climbing','Dénivelé')+'</span><output id="upOut">'+climbText()+'</output></div><div class="two"><i></i><input type="range" id="low" min="0" max="1000" step="50" value="'+ask.low+'" aria-label="'+L('Least climbing, in metres','Dénivelé minimum, en mètres')+'"><input type="range" id="high" min="0" max="1000" step="50" value="'+ask.high+'" aria-label="'+L('Most climbing, in metres','Dénivelé maximum, en mètres')+'"></div></div>'
  +'<details id="opts"'+(opts?' open':'')+'><summary><span>'+optText()+'</span><b>'+L('Change','Changer')+'</b></summary><div class="field"><div class="lab"><span>'+L('Your pace on flat ground','Votre vitesse sur le plat')+'</span></div><div class="toggle" role="group">'+[['easy',L('Easy','Douce')],['steady',L('Steady','Soutenue')],['fast',L('Fast','Rapide')]].map(([k,t])=>press2('pace',k,t+'<small>'+VTRide.PACE[k].flat+' km/h</small>')).join('')+'</div></div>'
  +'<div class="checks"><label class="check"><input type="checkbox" id="paved"'+(ask.paved?' checked':'')+'><span>'+L('Paved only','Asphalte seulement')+'</span></label><label class="check"><input type="checkbox" id="carfree"'+(ask.carfree?' checked':'')+'><span>'+L('Gatineau Park roads while closed to cars','Routes du parc de la Gatineau sans autos')+'<small>'+PARKNOTE()+'</small></span></label></div></details>';
  band();if(focus&&$(focus))$(focus).focus({preventScroll:true});settled=false
}
const band=()=>{const i=document.querySelector('.two i');if(i){i.style.left='calc('+ask.low/10+'% + '+(13-ask.low/1000*26)+'px)';i.style.right='calc('+(100-ask.high/10)+'% + '+(13-(1-ask.high/1000)*26)+'px)'}};
$('ask').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.pick){pick(picking===b.dataset.pick?null:b.dataset.pick);return}if(b.dataset.go){const {go,lon,lat,name}=b.dataset;seek?.abort();clearTimeout(suggest.due);taking[go]?.abort();if(lon==='me'){$('in'+go).value=A.name;mark(go);locate();return}settle(go,place(+lon,+lat,name));return}
  const {set,to}=b.dataset;if(!set||ask[set]===to)return;ask[set]=to;if(set==='mode'&&to!=='loop'&&found?.rides[0]){const need=Math.hypot((A.lon-B.lon)*78.1,(A.lat-B.lat)*111.2)*1.35*(to==='there'?2:1);if(ask.km<need*.95)ask.km=Math.min(120,Math.ceil(need/5)*5);const t=need/VTRide.PACE[ask.pace].flat*60*1.35;if(ask.min<t*.95)ask.min=Math.min(300,Math.ceil(t/15)*15)}form();search()});
$('ask').addEventListener('input',e=>{const t=e.target,v=+t.value;if(t.id==='len'){ask[ask.unit]=v;$('lenOut').textContent=ask.unit==='km'?v+' km':hours(v);later()}
  else if(t.id==='low'||t.id==='high'){if(t.id==='low')ask.low=t.value=Math.min(v,ask.high-50);else ask.high=t.value=Math.max(v,ask.low+50);ask.low=+ask.low;ask.high=+ask.high;$('upOut').textContent=climbText();band();later()}
  else if(t.dataset.in)suggest(t)});
$('ask').addEventListener('change',e=>{const t=e.target;if(t.type==='checkbox'){ask[t.id]=t.checked;$('opts').querySelector('summary span').textContent=optText();search()}});
// Places and streets come from the map in the page. A house number, or three
// letters and a short pause, also asks the planner's address search.
const near=(lon,lat)=>lon>-75.96&&lon<-75.39&&lat>45.21&&lat<45.54;
function suggest(t){
  const k=t.dataset.in,q=plain(t.value.trim()),hits=[];seek?.abort();seek=null;clearTimeout(suggest.due);
  if(q.length<2||t.value===(k==='A'?A:B).name){options(t,(k==='A'?[[L('My location','Ma position'),'me']]:[]).concat(SPOTS.slice(0,5).map(s=>[fr?s[1]:s[0],s[2],s[3]])));return}
  const number=/^\d/.test(q);
  if(!number){for(const s of SPOTS)if(plain(s[0]+' '+s[1]).includes(q))hits.push([fr?s[1]:s[0],s[2],s[3]]);
    const best=new Map();for(let e=0;e<g.n;e++){const n=g.names[g.name[e]];if(!n||g.kind[e]>=9)continue;const o=best.get(n);if(o!==undefined?o<0||g.m[e]<=g.m[o]:!plain(n).includes(q)){if(o===undefined)best.set(n,-1);continue}best.set(n,e)}
    for(const [n,e] of [...best].filter(b=>b[1]>=0).sort((a,b)=>plain(a[0]).indexOf(q)-plain(b[0]).indexOf(q)||a[0].length-b[0].length).slice(0,5-Math.min(5,hits.length)))hits.push([n,g.nodes[2*g.a[e]],g.nodes[2*g.a[e]+1]])}
  options(t,hits,q.length<3?'':L('Looking for addresses…','Recherche d’adresses…'));if(q.length<3)return;
  const mine=seek=new AbortController(),text=t.value.trim();
  suggest.due=setTimeout(async()=>{let failed=false;
    // The service sometimes answers with nothing for an address it knows: ask twice.
    const terms=VTSuggestions.addressQueries(text,[]);for(const term of [...terms,...terms]){if(mine.signal.aborted||hits.length>=7||terms.done&&hits.length)break;if(term===terms.at(-1))terms.done=true;
      try{for(const h of await VTRouter.suggest(term,fr?'fr':'en',mine.signal)){if(hits.length>=7||!near(h.lon,h.lat)||hits.some(o=>plain(o[0])===plain(h.label)))continue;hits.push([h.label,h.lon,h.lat])}}catch{failed=true}
      if(mine.signal.aborted)return;options(t,hits,L('Looking for addresses…','Recherche d’adresses…'))}
    if(!mine.signal.aborted)options(t,hits,hits.length?'':failed?L('Address search is unavailable. Use the map.','Recherche indisponible. Utilisez la carte.'):L('Nothing yet. Press Enter to search further.','Rien encore. Appuyez sur Entrée pour chercher plus loin.'))},350);
}
// Enter, or leaving the field with something typed: go to the place it names,
// without needing a press on a suggestion. Never to a place it does not name.
const PLAIN=/^(rue|street|st|avenue|ave|av|boulevard|boul|blvd|chemin|ch|road|rd|drive|dr|promenade|parkway|place|the|les?|la|des?|du|aux?|nord|sud|est|ouest|north|south|east|west)$/;
const parts=t=>plain(t).split(/[^a-z0-9]+/).filter(Boolean);
function names(text,label){const q=parts(text),l=parts(label),number=/^\d/.test(q[0]||'');if(/^[a-z]\d[a-z]( ?\d[a-z]\d)?$/.test(plain(text.trim())))return l.length===1&&l[0]===q[0].slice(0,3);  // a postal code: the service knows its area only
  if(number&&l[0]!==q[0])return false;const own=q.slice(number?1:0).find(w=>!PLAIN.test(w)&&w.length>2);return !!own&&l.some(w=>w.startsWith(own))}
const taking={};
function mark(k,text){said[k]=text||'';const i=$('in'+k);if(!i)return;shut(i.closest('.spot'));i.setAttribute('aria-expanded','false');$('say'+k).textContent=said[k];const o=$('off'+k);if(o){o.innerHTML=away(k);o.hidden=!o.innerHTML}}
function settle(k,s){taking[k]?.abort();if(k==='A')A=s;else B=s;const i=$('in'+k);if(i)i.value=s.name;mark(k);search()}
async function take(k,text,shown=[]){
  seek?.abort();clearTimeout(suggest.due);taking[k]?.abort();const mine=taking[k]=new AbortController(),old=(k==='A'?A:B).name;let failed=false;
  const go=hits=>{const h=hits.find(h=>names(text,h[0]));if(h)settle(k,place(+h[1],+h[2],h[0]));return !!h},ok=l=>l.filter(h=>near(h.lon,h.lat)).map(h=>[h.label,h.lon,h.lat]);
  if(go(shown))return;mark(k,L('Looking for “'+text+'”…','Recherche de « '+text+' »…'));
  for(const find of [...VTSuggestions.addressQueries(text,[]).map(q=>()=>VTRouter.suggest(q,fr?'fr':'en',mine.signal)),()=>VTRouter.search(text,fr?'fr':'en',mine.signal),()=>VTRouter.suggest(text,fr?'fr':'en',mine.signal)]){
    let hits=[];try{hits=ok(await find())}catch{failed=true}if(mine.signal.aborted)return;if(go(hits))return}
  const i=$('in'+k);if(i)i.value=old;mark(k,failed?L('The address search did not answer. Still at '+old+'. Try again, or use the map.','La recherche d’adresses n’a pas répondu. Toujours à : '+old+'. Réessayez, ou utilisez la carte.'):L('“'+text+'” was not found on this map. Still at '+old+'.','« '+text+' » est introuvable sur cette carte. Toujours à : '+old+'.'));
}
const shownHits=box=>[...box.querySelectorAll('.drop button:not([data-lon=me])')].map(b=>[b.dataset.name,b.dataset.lon,b.dataset.lat]);
// Closes a list. The focus goes back to the field first: taking away a focused
// button would count as leaving the field.
function shut(spot){const d=spot.querySelector('.drop');if(!d)return;if(d.contains(document.activeElement)){settled=true;spot.querySelector('input').focus({preventScroll:true});settled=false}d.remove()}
function options(t,hits,note=''){
  const box=t.parentNode;if(!box.isConnected||document.activeElement!==t&&!box.contains(document.activeElement))return;shut(box);t.setAttribute('aria-expanded',!!hits.length);if(!hits.length&&!note)return;
  const d=document.createElement('div');d.className='drop';d.id='drop'+t.dataset.in;d.innerHTML='<ul>'+hits.map(([n,lon,lat])=>'<li><button type="button" data-go="'+t.dataset.in+'" data-lon="'+lon+'" data-lat="'+lat+'" data-name="'+esc(n)+'">'+esc(n)+'</button></li>').join('')+'</ul>'+(note?'<p role="status">'+esc(note)+'</p>':'');box.append(d);
}
function locate(){
  wait(L('Finding you…','Recherche de votre position…'));const sorry=m=>{wait(m);setTimeout(()=>{if($('wait').textContent===m)wait('')},5000)};
  if(!navigator.geolocation){sorry(L('This browser cannot share a location.','Ce navigateur ne donne pas de position.'));return}
  navigator.geolocation.getCurrentPosition(({coords:c})=>{if(!near(c.longitude,c.latitude)){sorry(L('You are outside the map.','Vous êtes hors de la carte.'));return}wait('');A=place(c.longitude,c.latitude,L('My location','Ma position'));form();search()},()=>sorry(L('Your location was not shared.','Votre position n’a pas été partagée.')),{timeout:12000,maximumAge:60000});
}
$('ask').addEventListener('focusin',e=>{if(e.target.dataset.in){e.target.select();if(!settled&&!e.target.parentNode.querySelector('.drop'))suggest(e.target)}});
$('ask').addEventListener('click',e=>{if(e.target.dataset.in&&!e.target.parentNode.querySelector('.drop'))suggest(e.target)});
// Safari does not focus a pressed button: without this the field would close
// its list before the press arrives.
$('ask').addEventListener('mousedown',e=>{if(e.target.closest('.drop'))e.preventDefault()});
$('ask').addEventListener('focusout',e=>{const s=e.target.closest('.spot');if(settled||!s||s.contains(e.relatedTarget)||!document.hasFocus())return;
  const i=s.querySelector('input'),k=i.dataset.in,t=i.value.trim(),hits=shownHits(s);seek?.abort();clearTimeout(suggest.due);shut(s);i.setAttribute('aria-expanded','false');
  if(t.length>2&&t!==(k==='A'?A:B).name)take(k,t,hits);else i.value=(k==='A'?A:B).name});
$('ask').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset.in){const t=e.target,k=t.dataset.in,b=t.parentNode.querySelector('.drop button:not([data-lon=me])'),v=t.value.trim();if(b)b.click();else if(v.length>2&&v!==(k==='A'?A:B).name)take(k,v);if(innerWidth<=820)t.blur()}
  if(e.key==='Escape'&&e.target.closest('.spot')){const s=e.target.closest('.spot'),i=s.querySelector('input');i.value=(i.dataset.in==='A'?A:B).name;seek?.abort();clearTimeout(suggest.due);shut(s)}
  // Arrows move through the suggestions.
  if((e.key==='ArrowDown'||e.key==='ArrowUp')&&e.target.closest('.spot')){const s=e.target.closest('.spot'),l=[s.querySelector('input'),...s.querySelectorAll('.drop button')],i=l.indexOf(e.target)+(e.key==='ArrowDown'?1:-1);if(l.length>1&&l[i]){e.preventDefault();l[i].focus()}}});
// ---------- The rides ----------
const km=m=>num(m/1000,m<9950?1:0)+' km',pc=v=>num(v*100)+' %'.replace(' ',fr?' ':'');
function list(){
  const box=$('found');if(!found)return;if(!found.rides.length){box.innerHTML='<p class="warn">'+L('No ride found from here. Move the start or allow gravel.','Aucune sortie d’ici. Déplacez le départ ou acceptez le gravier.')+'</p>';return}
  const R=found.rides.slice(0,shown),a=R[0];let say='';
  if(!found.fits){const v=ask.unit==='km'?a.m/1000:a.minutes,want=ask[ask.unit],bits=[];if(v<want*.9)bits.push(L('shorter','plus court'));if(v>want*1.1)bits.push(L('longer','plus long'));if(a.climb<ask.low)bits.push(L('flatter','plus plat'));if(a.climb>ask.high&&ask.high<1000)bits.push(L('hillier','plus vallonné'));if(!bits.length)bits.push(L('more repetitive','plus répétitif'));say=L('Nothing fits exactly. The closest is '+bits.join(' and ')+' than you asked.','Rien ne correspond exactement. Le plus proche est '+bits.join(' et ')+' que demandé.')}
  box.innerHTML='<h2>'+(found.fits?L(R.length===1?'One ride fits':'Rides for you',R.length===1?'Une sortie convient':'Des sorties pour vous'):L('Closest rides','Les plus proches'))+'</h2>'+(say?'<p class="warn">'+say+'</p>':'')+(R.every(r=>r.long)?'<p class="warn">'+L('Every ride found from here uses a busy road with no bike lane. A different start may help.','Toutes les sorties trouvées d’ici passent par une route passante sans bande cyclable. Un autre départ peut aider.')+'</p>':'')
  +'<ul class="rides">'+R.map((r,i)=>'<li'+(i===on?' class="on"':'')+'><button type="button" class="ride" id="r'+i+'" data-ride="'+i+'" aria-expanded="'+(i===on)+'"><b>'+esc(r.title)+'</b><span class="facts"><strong>'+km(r.m)+'</strong> · '+hours(r.minutes)+' · ↑ '+num(Math.round(r.climb/10)*10)+' m</span><span class="score g'+r.grade+'">'+r.grade+'<small>'+L('score ','note ')+r.score+'</small></span></button>'+(i===on?more(r):'')+'</li>').join('')+'</ul>'
  +(found.rides.length>shown?'<p style="margin-top:12px"><button type="button" class="pill" id="moreRides">'+L('Show more rides','Plus de sorties')+'</button></p>':'');
}
function more(r){
  const row=(a,b,bad)=>'<li'+(bad?' class="bad"':'')+'><span>'+a+'</span><strong>'+b+'</strong></li>',n=k=>r.near.filter(q=>q.k===k).length,c=r.climbs[0];
  return '<div class="more"><ul>'+row(L('On paths or roads without cars','Sentiers ou routes sans autos'),pc(r.paths))+row(L('Beside trees or water','Près des arbres ou de l’eau'),pc(r.nature))
  +row(L('Longest stretch without a stop','Plus long bout sans arrêt'),km(r.steady))+row(L('Stops along the way','Arrêts en chemin')+(r.signals?'<small>'+L(r.signals+' at traffic lights',r.signals+' à des feux')+'</small>':''),r.stops)
  +(c?row(L('Biggest climb','Plus grosse montée')+'<small>'+km(c.to-c.from)+L(' at ',' à ')+pc(c.grade)+'</small>','↑ '+num(c.up)+' m'):'')
  +(r.busy>=150?row(L('Worst stretch','Pire bout')+'<small>'+esc(g.names[r.busyName]||L('Busy road','Route passante'))+L(', busy, no bike lane',', passant, sans bande cyclable')+(r.long?L('. Over 600 m in a row, so a D at best.','. Plus de 600 m de suite : D au mieux.'):'.')+'</small>',r.busy<1000?num(Math.round(r.busy/10)*10)+' m':km(r.busy),1):'')
  +(r.again>300?row(L('Ridden twice','Parcouru deux fois'),km(r.again)):'')+(r.soft>150?row(L('Gravel or dirt','Gravier ou terre'),km(r.soft)):'')
  +(r.views.length?row(L('Lookouts','Belvédères')+'<small>'+esc(r.views.slice(0,5).map(v=>fr&&v==='Pink Lake'?'Lac Pink':v).join(', '))+'</small>',n('view')):'')+'</ul>'
  +'<p class="key">'+['view','water','wc','cafe'].filter(n).map(k=>'<span><i style="--c:'+KINDS[k][0]+'">'+KINDS[k][1]+'</i>'+KINDS[k][2]()+'</span>').join('')+'</p>'
  +'<details id="steps"><summary>'+L('Street by street','Rue par rue')+'</summary><ol>'+r.steps.map(([n,m])=>'<li><span>'+esc(n)+'</span><strong>'+(m<1000?num(Math.round(m/10)*10)+' m':km(m))+'</strong></li>').join('')+'</ol></details>'
  +'<div class="acts"><button type="button" class="pill" id="gpx">'+L('Save for my bike computer (GPX)','Pour mon compteur (GPX)')+'</button></div></div>';
}
function choose(i){on=i;at=null;list();show()}
function show(){hill();fit(found?.rides[on]?.box);draw()}
$('found').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.ride){if(+b.dataset.ride!==on){choose(+b.dataset.ride);$('r'+on).focus({preventScroll:true});$('r'+on).scrollIntoView({block:'nearest'})}}else if(b.id==='moreRides'){shown+=3;list();draw()}
  else if(b.id==='gpx'){const r=found.rides[on],a=document.createElement('a');a.href=URL.createObjectURL(new Blob([gpx(r)],{type:'application/gpx+xml'}));a.download='velotempo-'+Math.round(r.m/1000)+'km.gpx';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}};
function height(r,m){const d=r.d;let i=0,j=d.length-1;while(j-i>1){const q=(i+j)>>1;if(d[q]<=m)i=q;else j=q}return r.h[i]+(r.h[j]-r.h[i])*((m-d[i])/(d[j]-d[i]||1))}
function gpx(r){return '<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="VeloTempo" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>'+esc(r.title)+'</name><trkseg>\n'+r.p.map(([X,Y],i)=>'<trkpt lat="'+back(Y).toFixed(6)+'" lon="'+(WEST+X/PPD).toFixed(6)+'"><ele>'+height(r,r.at[i]).toFixed(1)+'</ele></trkpt>').join('\n')+'\n</trkseg></trk></gpx>\n'}
// ---------- The climbs, as a picture ----------
function hill(){
  const box=$('hill'),r=found?.rides[on];box.hidden=!r;if(!r)return;const W=Math.max(280,box.clientWidth-30),H=innerWidth>820?122:84,x0=38,x1=W-6,y1=H-20,y0=8,lo=Math.min(...r.h),hi=Math.max(lo+60,...r.h),X=m=>x0+(x1-x0)*m/r.m,Y=z=>y1-(y1-y0)*(z-lo)/(hi-lo);
  const n=Math.min(420,W/2|0),pt=[];for(let i=0;i<=n;i++){const m=r.m*i/n;pt.push([m,height(r,m)])}
  const area=p=>p.length<2?'':'M'+X(p[0][0]).toFixed(1)+','+y1+p.map(([m,z])=>'L'+X(m).toFixed(1)+','+Y(z).toFixed(1)).join('')+'L'+X(p.at(-1)[0]).toFixed(1)+','+y1+'Z';
  const step=[1,2,5,10,20].find(s=>r.m/1000/s<=(W>600?9:5)),ticks=[];for(let k=0;k<=r.m/1000;k+=step)ticks.push(k);
  box.innerHTML='<header><b>'+(innerWidth>820?L('Hills on this ride','Les côtes de cette sortie'):L('Hills','Côtes'))+'</b><span id="hillAt"></span></header><svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+L('From '+num(lo)+' to '+num(Math.max(...r.h))+' metres high','De '+num(lo)+' à '+num(Math.max(...r.h))+' mètres')+'"><path d="M'+x0+' '+y1+'H'+x1+'M'+x0+' '+y0+'H'+x1+'" stroke="#dfe7e5"/><path d="'+area(pt)+'" fill="#b8cfee"/>'
  +r.climbs.map(c=>'<path d="'+area(pt.filter(p=>p[0]>=c.from&&p[0]<=c.to))+'" fill="#e8895c"/>').join('')+'<path d="M'+pt.map(([m,z])=>X(m).toFixed(1)+','+Y(z).toFixed(1)).join('L')+'" fill="none" stroke="#1d5fc4" stroke-width="2"/>'
  +'<text x="'+(x0-6)+'" y="'+(y0+5)+'" text-anchor="end">'+num(hi)+' m</text><text x="'+(x0-6)+'" y="'+(y1+1)+'" text-anchor="end">'+num(lo)+' m</text>'+ticks.map(k=>'<text x="'+X(k*1000)+'" y="'+(H-3)+'" text-anchor="'+(k?'middle':'start')+'">'+k+(k===ticks.at(-1)&&X(k*1000)<x1-22?' km':'')+'</text>').join('')
  +'<line id="hillLine" y1="'+y0+'" y2="'+y1+'" stroke="#102f2c" stroke-width="1.5" visibility="hidden"/></svg>';
  const s=box.querySelector('svg'),say=$('hillAt'),idle=()=>{at=null;$('hillLine').setAttribute('visibility','hidden');say.innerHTML=r.climbs.length?'<i style="display:inline-block;width:11px;height:11px;border-radius:3px;background:#e8895c;margin-right:6px"></i>'+L('Climbs of 25 m or more','Montées de 25 m et plus'):L('No long climb','Aucune longue montée');dot()};
  s.onpointermove=s.onpointerdown=e=>{const b=s.getBoundingClientRect(),m=Math.max(0,Math.min(r.m,((e.clientX-b.left)/b.width*W-x0)/(x1-x0)*r.m)),a=Math.max(0,m-60),c=Math.min(r.m,m+60);at=m;$('hillLine').setAttribute('x1',X(m));$('hillLine').setAttribute('x2',X(m));$('hillLine').setAttribute('visibility','visible');const k=(height(r,c)-height(r,a))/(c-a)*100;say.textContent=num(m/1000,1)+' km · '+num(height(r,m))+' m · '+(k>.5?'↑ ':k<-.5?'↓ ':'')+num(Math.abs(k))+(fr?' %':'%');dot()};
  s.onpointerleave=idle;idle();
}
function about(){const open=$('how')?.open;$('about').innerHTML='<details id="how"'+(open?' open':'')+'><summary>'+L('How rides are chosen','Comment les sorties sont choisies')+'</summary>'
  +[[L('Same safety score as the planner','La même cote que le planificateur'),L('A grade means the same thing on both pages. More than 600 m in a row on a busy road with no lane is a D at best. <a href="./score.html?lang=en">How the score works</a>','Une cote a le même sens sur les deux pages. Plus de 600 m de suite sur une route passante sans bande donne un D au mieux. <a href="./score.html?lang=fr">Comment la cote est calculée</a>')],
    [L('Time is a goal, not a cost','Le temps est un but, pas un coût'),L('Trees, water and long stretches without stops make a ride better. Riding the same street twice makes it worse.','Les arbres, l’eau et les longs bouts sans arrêt améliorent une sortie. Repasser sur la même rue la gâche.')],
    [L('The hills are measured','Les côtes sont mesurées'),L('From Canada’s laser survey of the ground. Rises under 3 m do not count. Your own device may show a bit more or less.','D’après le relevé laser du Canada. Les bosses de moins de 3 m ne comptent pas. Votre appareil peut donner un peu plus ou un peu moins.')],
    [L('The time is an estimate','Le temps est estimé'),L('From your pace, plus the climbs, the stops and the gravel. Your fitness, wind and breaks are not included.','D’après votre vitesse, plus les montées, les arrêts et le gravier. Votre forme, le vent et les pauses ne comptent pas.')],
    [L('Summer only for now','L’été seulement pour l’instant'),L('In winter the Gatineau Park parkways are ski trails. The map also stops just past Champlain Lookout.','L’hiver, les promenades du parc sont des pistes de ski. La carte s’arrête aussi juste après le belvédère Champlain.')],
    [L('Not known','Ce qu’on ne sait pas'),L('How crowded a path is, today’s closures, and the state of the pavement.','L’achalandage des sentiers, les fermetures du jour et l’état de la chaussée.')],
    [L('Your privacy','Vie privée'),L('Rides are worked out on your device, and we keep nothing. If you type a place, Natural Resources Canada’s address search receives the text. Use the map to avoid that. A GPX file holds your start and your ride.','Les sorties sont calculées sur votre appareil, et nous ne gardons rien. Si vous tapez un lieu, la recherche d’adresses de Ressources naturelles Canada reçoit le texte. La carte évite cet envoi. Un fichier GPX contient votre départ et votre sortie.')],
    [L('Sources','Sources'),L('Streets and paths: © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, <a href="https://opendatacommons.org/licenses/odbl/">ODbL</a>, with bike lanes from Gatineau, Ottawa and the NCC. Heights: <a href="https://open.canada.ca/data/en/dataset/0fe65119-e96e-4a57-8bfe-9d9245fba06b">HRDEM</a>, Natural Resources Canada, <a href="https://open.canada.ca/en/open-government-licence-canada">Open Government Licence – Canada</a>. <a href="./fun-map.json" download>Map data</a>','Rues et sentiers : © <a href="https://www.openstreetmap.org/copyright">contributeurs OpenStreetMap</a>, <a href="https://opendatacommons.org/licenses/odbl/">ODbL</a>, avec les voies cyclables de Gatineau, d’Ottawa et de la CCN. Altitudes : <a href="https://ouvert.canada.ca/data/fr/dataset/0fe65119-e96e-4a57-8bfe-9d9245fba06b">MNEHR</a>, Ressources naturelles Canada, <a href="https://ouvert.canada.ca/fr/licence-du-gouvernement-ouvert-canada">Licence du gouvernement ouvert – Canada</a>. <a href="./fun-map.json" download>Données de la carte</a>')]].map(([a,b])=>'<p><b>'+a+'</b>'+b+'</p>').join('')+'</details>'}
function words(){$('zin').setAttribute('aria-label',L('Zoom in','Agrandir'));$('zout').setAttribute('aria-label',L('Zoom out','Réduire'));$('zfit').setAttribute('aria-label',L('Whole ride','Toute la sortie'));$('credit').textContent=innerWidth<=820?L('© OpenStreetMap · Natural Resources Canada','© OpenStreetMap · Ressources naturelles Canada'):L('© OpenStreetMap contributors · Gatineau · Ottawa · NCC · Elevation: Natural Resources Canada','© contributeurs OpenStreetMap · Gatineau · Ottawa · CCN · Altitude : Ressources naturelles Canada')}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&picking)pick(null)});
$('language').onclick=()=>{fr=!fr;VTNav.sync(fr);words();if(!g)return;for(const s of [A,B])for(const p of SPOTS)if(s.name===p[0]||s.name===p[1])s.name=fr?p[1]:p[0];form();about();if(found){for(const r of found.rides)dress(r);list();hill();draw()}};
words();
load().catch(e=>{wait(L('The map could not be loaded. Reload the page.','La carte n’a pas pu être chargée. Rechargez la page.'));console.error(e)});
globalThis.VTFun={SPOTS,get:()=>({g,x,ask,A,B,found,on,view,at}),gpx,px,toX,toY};
}
