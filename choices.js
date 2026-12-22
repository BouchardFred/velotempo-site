'use strict';
/* "Which would you ride?": ten pairs of real routes, then how the answers
   compare with the score. The trips are scored ahead by tools/choices.cjs.
   Answers go to the address in <main data-store> (answers/worker.js). With no
   address the page says so and keeps them on the device. */
{
const $=i=>document.getElementById(i),NS='http://www.w3.org/2000/svg',W=3818,H=1538;
let fr=new URLSearchParams(location.search).get('lang')==='fr';
const T=(en,f)=>fr?f:en,L=p=>p[fr?1:0];
const kinds=[['Path, no cars near','Loin des autos'],['Path by a street','Bord de rue'],['Painted lane','Bande peinte'],['Quiet street','Rue calme'],['In traffic','Circulation'],['Other, unknown','Autre, inconnu'],['Not cleared of snow','Non déneigé']];
const often=[['Most days','Presque chaque jour'],['Some weeks','Certaines semaines'],['Rarely','Rarement'],['Not yet','Pas encore']];
const know=[['Gatineau','Gatineau'],['Ottawa','Ottawa'],['Both','Les deux'],['Neither','Aucun des deux']];
const reasons=[['Less traffic','Moins de circulation'],['Faster','Plus rapide'],['Nicer ride','Plus agréable'],['Simpler to follow','Plus simple à suivre'],['Lighting','Éclairage'],['Snow clearing','Déneigement'],['I know the route','Je connais le trajet']];
let trips=[],labels=[],Q=[],at=-1,A={},look=null,view={x:0,y:0,k:1},fitK=1,focus=null,drawn=[];
// A.sides[i]: which route is on the left. A.picks[i]: route index, or 'unsure'.
// A.id is made when the rider starts; A.sent is the last version the store took.
const KEY='vt-choices',STORE=$('play').dataset.store;let set=0,chain=Promise.resolve(),mail='';
function start(){const sides=trips.map(()=>Math.random()<.5?0:1);A={set,id:A.id||null,run:A.run||0,sides:[...sides,1-sides[1]],picks:[],often:A.often??null,know:A.know??null,why:[],sent:A.sent||''};keep()}
function keep(){try{localStorage.setItem(KEY,JSON.stringify({...A,at}))}catch{}}
function begin(){A.id??=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('');A.run++}
const post=body=>fetch(STORE,{method:'POST',body,credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)}).then(r=>{if(!r.ok)throw Error(r.status)});
const letter=()=>JSON.stringify({id:A.id,run:A.run,set:A.set,lang:fr?'fr':'en',often:A.often,know:A.know,sides:A.sides.join(''),picks:A.picks.map(p=>p==='unsure'?'u':p).join(''),why:[...A.why].sort().join('')});
// One save at a time, always the latest answers. A failed save is tried again
// with the next answer, when the connection returns or when the page reopens.
function send(){
  if(!STORE||!A.id||!A.run||at<0)return;
  chain=chain.then(async()=>{
    if(!A.id)return;const l=letter();if(l===A.sent)return tell();
    mail='busy';tell();
    try{await post(l);A.sent=l;keep();mail=''}catch{mail='failed'}tell();
  });
}
addEventListener('online',send);
function tell(){
  const e=$('mail');if(!e)return;e.replaceChildren();
  if(!STORE)e.textContent=T('Preview: your answers stay on this device.','Aperçu : vos réponses restent sur cet appareil.');
  else if(mail==='failed'){const b=h('button',{className:'text',type:'button'},T('Try again','Réessayer'));b.onclick=send;e.append(T('Your answers have not reached us yet. ','Vos réponses ne nous sont pas encore parvenues. '),b)}
  else e.textContent=mail==='busy'?T('Saving your answers…','Enregistrement de vos réponses…'):T('Your answers are saved. Thank you!','Vos réponses sont enregistrées. Merci!');
}
function remove(button){
  button.disabled=true;
  chain=chain.then(async()=>{
    try{
      if(STORE)await post(JSON.stringify({id:A.id,delete:true}));
      try{localStorage.removeItem(KEY)}catch{}
      A={};at=-1;look=null;start();show();$('mail').textContent=T('Your answers were deleted.','Vos réponses ont été supprimées.');
    }catch{button.disabled=false;$('mail').textContent=T('Your answers could not be deleted. Check your connection and try again.','Vos réponses n’ont pas pu être supprimées. Vérifiez votre connexion et réessayez.')}
  });
}
const eraser=()=>{const b=h('button',{className:'text',type:'button'},T('Delete my answers','Supprimer mes réponses'));b.onclick=()=>remove(b);return b};
const el=(n,o={},txt)=>{const e=document.createElementNS(NS,n);for(const k in o)e.setAttribute(k,o[k]);if(txt!=null)e.textContent=txt;return e};
const h=(n,o={},...kids)=>{const e=document.createElement(n);for(const k in o)k in e&&k!=='list'?e[k]=o[k]:e.setAttribute(k,o[k]);e.append(...kids.filter(x=>x!=null));return e};
const num=v=>v.toLocaleString(fr?'fr-CA':'en-CA',{minimumFractionDigits:1,maximumFractionDigits:1});
const badge=g=>h('span',{className:'grade g'+g,role:'img','aria-label':T('Grade ','Cote ')+g},g);
const chips=(list,on,tap,name)=>h('div',{className:'chips',role:'group','aria-label':name},...list.map((x,i)=>{const b=h('button',{type:'button'},L(x));b.setAttribute('aria-pressed',on(i));b.onclick=()=>{tap(i);keep();send();[...b.parentNode.children].forEach((c,n)=>c.setAttribute('aria-pressed',on(n)))};return b}));

/* Map: the site's base map without its labels, in a day, night or winter colour. */
const maps={},tints={day:{},night:{'#edf1f1':'#13212a','#d0e7d6':'#17322e','#c4dfce':'#1a3833','#b3d8e9':'#0c3f5c','#fff':'#3a4d57','#ffffff':'#2c3d46','#a9bdc4':'#0f1a21','#d8e0df':'#0f1a21'},
  winter:{'#edf1f1':'#f7f9fb','#d0e7d6':'#e9eff1','#c4dfce':'#e2eaec','#b3d8e9':'#c3d3e0','#a9bdc4':'#a3b0ba','#d8e0df':'#d3dbe1'}};
async function chart(){
  const svg=(await(await fetch('basemap.svg')).text()).replace(/<text[\s\S]*?<\/text>\n?/g,'');
  for(const k in tints)maps[k]=URL.createObjectURL(new Blob([svg.replace(/#[0-9a-fA-F]{3,6}\b/g,c=>tints[k][c.toLowerCase()]||c)],{type:'image/svg+xml'}));
  if(!$('play').hidden)paint();
}
function shape(r,o){
  const key=(p,q)=>{const a=p.join(),b=q.join();return a<b?a+b:b+a},edges=new Set(),out={};let last='';
  for(let n=1;n<o.pts.length;n++)edges.add(key(o.pts[n-1],o.pts[n]));
  for(const [from,to,g] of r.runs)for(let n=from;n<to;n++){if(!r.pts[n+1])continue;const id=(g<2?'s':'d')+(edges.has(key(r.pts[n],r.pts[n+1]))?'2':'1');
    out[id]=(out[id]||'')+(last===id?'L':'M'+r.pts[n].join(' ')+'L')+r.pts[n+1].join(' ');last=id}
  return {out,all:'M'+r.pts.map(p=>p.join(' ')).join('L')};
}
const wide=()=>matchMedia('(min-width:861px)').matches;
// The part of the map the panel does not cover.
function free(){const s=$('stage').getBoundingClientRect(),p=$('panel').getBoundingClientRect();return {l:wide()?p.right-s.left:0,w:s.width,h:s.height}}
function paint(){
  if(!drawn.length)return;const s=$('stage'),w=s.clientWidth,ht=s.clientHeight,t=Q[Math.max(0,look??at)],{x,y,k}=view,dx=w/2-x*k,dy=ht/2-y*k,night=t.sky==='night',L0=free().l;
  s.className=t.sky;const src=maps[t.sky],im=$('base');if(src&&im.getAttribute('src')!==src)im.src=src;
  im.style.cssText=`width:${W*k}px;height:${H*k}px;transform:translate(${dx}px,${dy}px)`;
  const art=$('art');art.replaceChildren();const g=el('g',{transform:`translate(${dx} ${dy}) scale(${k})`,fill:'none','stroke-linejoin':'round'}),col={A:night?'#6fb0ff':'#0b57d0',B:night?'#ff85b3':'#d61f69'};
  const add=(d,c,wd,dash,o)=>g.append(el('path',{d,stroke:c,'stroke-width':wd,'vector-effect':'non-scaling-stroke',opacity:o,...(dash?{'stroke-dasharray':'9 4'}:{})}));
  drawn.forEach(d=>add(d.all,night?'#0b141a':'#fff',12,0,1));
  drawn.forEach(d=>{const o=focus&&focus!==d.c?.18:1;for(const id in d.out)add(d.out[id],col[d.c],id[1]==='2'?(d.c==='B'?3.5:9):6.5,id[0]==='d',o)});art.append(g);
  const boxes=[[0,0,L0+4,ht],[w-66,0,w,152],[w<560?0:w-600,ht-(w<560?58:44),w,ht]],halo=night?'#13212a':'#fff';
  const fits=(X,Y,tw,th)=>{const b=[X-tw/2,Y-th,X+tw/2,Y+4];if(b[0]<4||b[2]>w-4||b[1]<4||b[3]>ht-4||boxes.some(q=>b[0]<q[2]+5&&b[2]>q[0]-5&&b[1]<q[3]+3&&b[3]>q[1]-3))return false;boxes.push(b);return true};
  const p0=drawn[0].r.pts;[[p0[0],L(t.from),0],[p0.at(-1),L(t.to),1]].forEach(([p,txt,end])=>{const X=p[0]*k+dx,Y=p[1]*k+dy;if(X<L0||X>w+20||Y<-20||Y>ht+20)return;boxes.push([X-10,Y-10,X+10,Y+10]);
    const tw=txt.length*7.7+18,cx=Math.max(L0+tw/2+8,Math.min(w-tw/2-(Y<190?66:6),X)),up=Y>46?Y-22:Y+32;boxes.push([cx-tw/2,up-15,cx+tw/2,up+8]);
    art.append(el('circle',{cx:X,cy:Y,r:7.5,fill:end?'#152e34':'#fff',stroke:end?'#fff':'#152e34','stroke-width':3.5}),el('rect',{x:cx-tw/2,y:up-15,width:tw,height:23,rx:6,fill:'#152e34'}),el('text',{x:cx,y:up+1.5,fill:'#fff','font-size':14,'font-weight':700,style:'stroke:none'},txt))});
  const seen=new Set();drawn.flatMap(d=>d.r.marks).sort((a,b)=>b.m-a.m).forEach(m=>{const n=fr?m.f:m.t,X=m.p[0]*k+dx,Y=m.p[1]*k+dy-9;if(m.m*k/9.4<34||seen.has(n)||!fits(X,Y,n.length*7,13))return;seen.add(n);art.append(el('text',{x:X,y:Y,'font-size':13,'font-weight':700,fill:night?'#fff':'#152e34',stroke:halo},n))});
  labels.forEach(l=>{const X=l.x*k+dx,Y=l.y*k+dy;if(seen.has(l.t)||(l.k==='road'&&k<.45)||!fits(X,Y,l.t.length*(l.k==='place'?9.6:6.8),12))return;
    art.append(el('text',{x:X,y:Y,'font-size':12.5,'font-weight':600,'letter-spacing':l.k==='place'?1.2:.2,stroke:halo,fill:(night?{water:'#8cc4e6',park:'#8fc7ad',place:'#b7c8cf',road:'#a5b8ba'}:{water:'#2f6a88',park:'#3f6d56',place:'#4b6168',road:'#5a6b70'})[l.k]},l.t))});
}
function fit(){if(!drawn.length)return;const f=free(),w=f.w-f.l,p=drawn.flatMap(d=>d.r.pts),X=p.map(q=>q[0]),Y=p.map(q=>q[1]),x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y),small=f.w<560;
  fitK=Math.max(.08,Math.min((w-(small?96:150))/(x1-x0||1),(f.h-(small?104:150))/(y1-y0||1),3));view={k:fitK,x:(x0+x1)/2-(f.l/2-(small?20:16))/fitK,y:(y0+y1)/2+(small?6:-4)/fitK};paint()}
function zoom(m,cx,cy){const s=$('stage'),w=s.clientWidth,ht=s.clientHeight;cx??=(w+free().l)/2;cy??=ht/2;const k=Math.max(fitK*.7,Math.min(5,view.k*m)),px=view.x+(cx-w/2)/view.k,py=view.y+(cy-ht/2)/view.k;view={k,x:px-(cx-w/2)/k,y:py-(cy-ht/2)/k};soon()}
let frame=0;const soon=()=>{frame||=requestAnimationFrame(()=>{frame=0;paint()})},fingers=new Map(),st=$('stage');
st.onpointerdown=e=>{if(e.target.closest('button,a'))return;fingers.set(e.pointerId,[e.clientX,e.clientY]);st.setPointerCapture(e.pointerId)};
st.onpointermove=e=>{const was=fingers.get(e.pointerId);if(!was)return;const now=[e.clientX,e.clientY],o=[...fingers].find(([id])=>id!==e.pointerId)?.[1];fingers.set(e.pointerId,now);
  if(o){const d=p=>Math.hypot(p[0]-o[0],p[1]-o[1]),b=st.getBoundingClientRect();if(d(was)>5)zoom(d(now)/d(was),(now[0]+o[0])/2-b.left,(now[1]+o[1])/2-b.top)}else{view.x-=(now[0]-was[0])/view.k;view.y-=(now[1]-was[1])/view.k;soon()}};
st.onpointerup=st.onpointercancel=e=>fingers.delete(e.pointerId);
st.addEventListener('wheel',e=>{e.preventDefault();const b=st.getBoundingClientRect();zoom(Math.exp(-e.deltaY*(e.ctrlKey?.01:.0018)),e.clientX-b.left,e.clientY-b.top)},{passive:false});
$('zin').onclick=()=>zoom(1.6);$('zout').onclick=()=>zoom(1/1.6);$('zfit').onclick=fit;
const ro=new ResizeObserver(()=>{if(st.clientWidth)fit()});ro.observe(st);

/* Panel */
function stored(){return h('details',{},h('summary',{},T('What is kept','Ce qui est conservé')),
  h('ul',{},...[T('Your choice on each question, and which side each route was on','Votre choix à chaque question et le côté de chaque trajet'),T('The two answers above, if you give them','Les deux réponses ci-dessus, si vous les donnez'),T('What usually decided it, if you say so at the end','Ce qui a décidé le plus souvent, si vous le dites à la fin'),T('The language, the day, and a random number that links your answers together','La langue, la date et un numéro au hasard qui relie vos réponses')].map(x=>h('li',{},x))),
  h('p',{},T('Never your name, address, location or the trips you search. You can delete your answers from this device at any time. A backup copy lasts up to 7 more days.','Jamais votre nom, votre adresse, votre position ni les trajets que vous cherchez. Vous pouvez supprimer vos réponses depuis cet appareil en tout temps. Une copie de sauvegarde dure jusqu’à 7 jours de plus.')),
  h('p',{},T('Cloudflare, an American company, stores the answers for VéloTempo. Like any website, it sees your internet address while your answers are sent. We do not keep it.','Cloudflare, une entreprise américaine, conserve les réponses pour VéloTempo. Comme tout site Web, elle voit votre adresse Internet pendant l’envoi. Nous ne la gardons pas.')))}
function intro(){
  const f=(q,list,key)=>h('fieldset',{},h('legend',{},q),chips(list,i=>A[key]===i,i=>A[key]=A[key]===i?null:i,q)),go=h('button',{className:'go',type:'button'},T('Start','Commencer'));
  go.onclick=()=>{begin();at=0;show();send()};
  return [h('h1',{tabIndex:-1},T('Which would you ride?','Lequel prendriez-vous?')),
    h('p',{},T('Two real routes for the same trip. Tap the one you would ride. There is no right answer: your choices test the score that ranks routes on VéloTempo.','Deux vrais trajets pour le même déplacement. Touchez celui que vous prendriez. Il n’y a pas de bonne réponse : vos choix mettent à l’épreuve la cote qui classe les trajets sur VéloTempo.')),
    h('p',{className:'small'},T('10 questions, about 3 minutes.','10 questions, environ 3 minutes.')),
    f(T('How often do you bike to get somewhere?','À quelle fréquence vous déplacez-vous à vélo?'),often,'often'),
    f(T('Where do you know the streets?','Où connaissez-vous les rues?'),know,'know'),
    h('div',{className:'act'},go),
    h('p',{className:'small',id:'mail',role:'status'},STORE?T('Your answers are collected anonymously once you start.','Vos réponses sont recueillies de façon anonyme dès que vous commencez.'):T('Preview: your answers stay on this device.','Aperçu : vos réponses restent sur cet appareil.')),stored(),A.id?eraser():null].filter(Boolean);
}
function sides(i){const t=Q[i],l=A.sides[i];return [t.routes[l],t.routes[1-l]]}
function question(i,review){
  const t=Q[i],two=sides(i),max=Math.max(...two.flatMap(r=>r.parts));
  const head=(r,c)=>{const b=h('button',{type:'button',className:c},h('span',{className:'big'},String(r.min),h('span',{},'min')),h('b',{},L(r.name)),h('small',{},L(r.streets).filter(n=>n!==L(r.name)).slice(0,3).join(', ')));if(review)b.prepend(badge(r.grade));b.setAttribute('aria-label',T('Highlight on the map: ','Montrer sur la carte : ')+L(r.name)+', '+r.min+' min');b.onclick=()=>{focus=focus===c?null:c;paint()};return b};
  const cell=(v,c,txt)=>{const e=h('div',{className:'bar '+c}),b=h('i');if(txt)e.append(txt);else{b.style.width=v/max*56+'%';if(v)e.append(b);e.append(v?num(v):'–')}return e};
  const row=(l,x,y,tx,ty)=>h('div',{className:'row'},cell(x,'A',tx),h('span',{},l),cell(y,'B',ty));
  const rows=h('div',{id:'rows'},row(T('Distance, km','Distance, km'),0,0,num(two[0].km),num(two[1].km)),...[4,0,1,2,3,6,5].filter(n=>two.some(r=>r.parts[n]>=.2)).map(n=>row(L(kinds[n]),two[0].parts[n],two[1].parts[n])));
  const out=[h('div',{className:'steps',role:'img','aria-label':T('Question ','Question ')+(i+1)+T(' of ',' sur ')+Q.length},...Q.map((_,n)=>h('i',{className:n<=i?'on':''}))),
    h('h2',{tabIndex:-1},L(t.from)+T(' to ',' → ')+L(t.to)),h('p',{className:'small'},L(t.when)),h('div',{className:'vs'},head(two[0],'A'),head(two[1],'B')),rows];
  if(review){const b=h('button',{className:'go',type:'button'},T('Back to your results','Retour à vos résultats'));b.onclick=()=>{look=null;show()};return [...out.slice(1),h('div',{className:'act'},b)]}
  const pick=(n,c,txt)=>{const b=h('button',{type:'button',className:c},txt);b.onclick=()=>choose(n);return b},back=h('button',{className:'text',type:'button'},T('Back','Précédent')),un=h('button',{className:'text',type:'button'},T('Not sure','Je ne sais pas'));
  back.onclick=()=>{at--;show()};un.onclick=()=>choose('unsure');
  return [...out,h('div',{className:'act'},h('div',{className:'pick'},pick(0,'A',T('I’d ride blue','Je prends le bleu')),pick(1,'B',T('I’d ride pink','Je prends le rose'))),h('div',{className:'links'},back,un))];
}
function choose(n){A.picks[at]=n==='unsure'?n:n?1-A.sides[at]:A.sides[at];at++;show();send()}
addEventListener('keydown',e=>{if(at<0||at>=Q.length||look!=null||e.metaKey||e.ctrlKey||e.altKey)return;if(e.key==='ArrowLeft')choose(0);if(e.key==='ArrowRight')choose(1)});

/* Results. In a real choice, route 0 is the faster one and route 1 the calmer one. */
function results(){
  const real=Q.map((t,i)=>({t,i,p:A.picks[i]})).filter(x=>x.t.kind==='real'&&x.i<trips.length),sure=real.filter(x=>x.p!=='unsure'),same=sure.filter(x=>x.p===x.t.score);
  for(const x of real){const [f,c]=x.t.routes;x.more=c.min-f.min;x.less=+(f.parts[4]-c.parts[4]).toFixed(1);x.price=x.t.sky==='winter'?null:x.more/x.less}
  const priced=real.filter(x=>x.price).sort((a,b)=>a.price-b.price),top=priced.at(-1).price,took=priced.filter(x=>x.p===1),kept=priced.filter(x=>x.p===0),best=took.at(-1);
  const checks=Q.map((t,i)=>({t,i})).filter(x=>x.t.kind==='clear').map(x=>A.picks[x.i]===x.t.score),twice=A.picks[Q.length-1]===A.picks[1]&&A.picks[1]!=='unsure',passed=checks.filter(Boolean).length;
  const row=x=>{
    const [f,c]=x.t.routes,see=h('button',{className:'text',type:'button'},T('See it again','Revoir'));see.onclick=()=>{look=x.i;show()};
    const word=v=>v==='unsure'?T('Not sure','Je ne sais pas'):L(x.t.routes[v].name),trade=h('div');
    if(x.price){const b=h('div',{className:'price '+(x.p===1?'took':x.p==='unsure'?'unsure':'')});b.style.width=Math.max(4,x.price/top*100)+'%';trade.append(h('div',{},T(`${x.more} more min to skip ${num(x.less)} km of traffic`,`${x.more} min de plus pour éviter ${num(x.less)} km de circulation`)),b,h('small',{},num(x.price)+T(' min per km',' min par km')))}
    else trade.append(h('div',{},T(`${num(c.parts[6])} km of uncleared snow to skip ${num(x.less)} km of traffic`,`${num(c.parts[6])} km non déneigés pour éviter ${num(x.less)} km de circulation`)));
    const who=(k,v,no)=>h('div',{className:'who'+(no?' no':'')},h('small',{},k),h('b',{},word(v)));
    return h('div',{className:'trade'},h('div',{},h('h3',{},L(x.t.from)+T(' to ',' → ')+L(x.t.to)),see),trade,who(T('You','Vous'),x.p),who(T('The score','La cote'),x.t.score,x.p!=='unsure'&&x.p!==x.t.score))};
  const paid=!took.length?T('You kept the faster route every time.','Vous avez gardé le trajet le plus rapide chaque fois.'):T(`The most you gave was ${num(best.price)} minutes for each kilometre of traffic you skipped.`,`Le plus que vous avez donné : ${num(best.price)} minutes par kilomètre de circulation évité.`)+(kept.length&&kept[0].price>best.price?T(` At ${num(kept[0].price)} you kept the faster route.`,` À ${num(kept[0].price)}, vous avez gardé le plus rapide.`):'')+(best&&kept.some(x=>x.price<best.price)?T(' You also turned down a cheaper detour, so more than traffic decided.',' Vous avez aussi refusé un détour moins coûteux : la circulation n’a donc pas tout décidé.'):'');
  const again=h('button',{className:'text',type:'button'},T('Start again','Recommencer'));
  again.onclick=()=>{at=-1;start();show()};
  const why=T('What usually decided it?','Qu’est-ce qui a décidé le plus souvent?');
  $('end').replaceChildren(
    h('div',{className:'band top'},h('h1',{tabIndex:-1},sure.length?T(`You and the score agree on ${same.length} of ${sure.length} trips`,`Vous et la cote êtes d’accord sur ${same.length} trajets sur ${sure.length}`):T('Seven close calls','Sept choix serrés')),
      h('div',{className:'tally','aria-hidden':'true'},...real.map(x=>h('i',{className:x.p==='unsure'?'half':x.p===x.t.score?'yes':''}))),
      h('p',{},sure.length&&same.length===sure.length?T('The score picked what you would ride each time. Answers like yours show where it already works.','La cote a choisi votre trajet chaque fois. Des réponses comme les vôtres montrent où elle fonctionne déjà.'):T('Where you differ, the score may be wrong. That is what your answers are for.','Là où vous différez, c’est peut-être la cote qui se trompe. C’est à cela que servent vos réponses.'))),
    h('div',{className:'band'},h('h2',{},T('What a calmer ride was worth to you','Ce que valait un trajet plus calme')),h('p',{},paid),
      h('div',{className:'legend'},...[['took',T('You took the calmer route','Vous avez pris le plus calme')],['',T('You kept the faster one','Vous avez gardé le plus rapide')],['unsure',T('Not sure','Je ne sais pas')]].map(([c,x])=>h('span',{},h('i',{className:c}),x))),
      ...priced.map(row),...real.filter(x=>!x.price).map(row),
      h('p',{className:'small',style:'margin-top:14px'},T('The score weighs more than this: long busy stretches, darkness, scenery and snow also count.','La cote tient compte d’autres choses : longs tronçons achalandés, noirceur, paysage et neige.'))),
    h('div',{className:'band tint two'},h('div',{},h('h2',{},why),chips(reasons,i=>A.why.includes(i),i=>A.why=A.why.includes(i)?A.why.filter(x=>x!==i):[...A.why,i],why)),
      h('div',{},h('h2',{},T('How steady your answers were','La constance de vos réponses')),h('p',{style:'margin-top:10px'},T(`Three questions were checks. Two had one route that was faster and calmer: you picked it ${passed} of 2 times. The last repeated question 2 with the sides swapped: you ${twice?'chose the same route':'did not choose the same route'}.`,`Trois questions servaient de vérification. Dans deux d’entre elles, un trajet était plus rapide et plus calme : vous l’avez choisi ${passed} fois sur 2. La dernière reprenait la question 2, côtés inversés : vous ${twice?'avez choisi le même trajet':'n’avez pas choisi le même trajet'}.`)),h('p',{},T('Steadier answers count for more. Preferring speed to calm never counts against you.','Des réponses constantes comptent davantage. Préférer la vitesse au calme ne vous nuit jamais.')))),
    h('div',{className:'band two'},h('div',{},h('h2',{},T('Try it on your own trip','Essayez avec votre trajet')),h('a',{className:'go',href:'index.html?lang='+(fr?'fr':'en')},T('Plan a ride','Planifier un trajet'))),h('div',{},h('p',{id:'mail',role:'status'}),stored(),h('div',{className:'links'},again,eraser()))));
  tell();
}
function show(top=true){
  keep();const done=at>=Q.length&&look==null;$('play').hidden=done;$('end').hidden=!done;$(done?'panel':'end').replaceChildren();focus=null;
  VTNav.sync(fr);document.title=T('Which would you ride?','Lequel prendriez-vous?')+' · VéloTempo';
  $('zin').setAttribute('aria-label',T('Zoom in','Agrandir'));$('zout').setAttribute('aria-label',T('Zoom out','Réduire'));$('zfit').setAttribute('aria-label',T('Show both routes','Voir les deux trajets'));$('stage').setAttribute('aria-label',T('Map of the two routes','Carte des deux trajets'));
  $('key').replaceChildren(h('span',{},T('Separate from cars','Séparé des autos')),h('span',{},T('Road or unknown','Route ou inconnu')),h('a',{href:'https://www.openstreetmap.org/copyright',target:'_blank',rel:'noopener'},'© OpenStreetMap'));
  if(done)results();else{const i=look??at;$('panel').replaceChildren(...(i<0?intro():question(i,look!=null)));const two=sides(Math.max(0,i));drawn=two.map((r,n)=>({r,c:'AB'[n],...shape(r,two[1-n])}));$('panel').scrollTop=0;fit()}
  if(top){scrollTo(0,0);(done?$('end'):$('panel')).querySelector('[tabindex]').focus({preventScroll:true})}
}
$('language').onclick=()=>{fr=!fr;const u=new URL(location.href);u.searchParams.set('lang',fr?'fr':'en');history.replaceState(null,'',u);show(false)};
(async()=>{
  try{const d=await(await fetch($('play').dataset.trips)).json();trips=d.trips;labels=d.labels;set=d.set}catch{$('panel').textContent=T('The trips could not load. Reload the page to try again.','Les trajets n’ont pas pu charger. Rechargez la page.');return}
  Q=[...trips,trips[1]];chart().catch(()=>{});let s=null;
  try{s=JSON.parse(localStorage.getItem(KEY))}catch{}
  if(s?.set===set&&s.sides?.length===Q.length&&Array.isArray(s.picks)&&Array.isArray(s.why)){A=s;at=s.at??-1}else{if(s?.id)A={id:s.id,run:s.run};start()}
  show(false);send();
})();
}
