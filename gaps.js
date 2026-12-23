/* "Worst gaps" (docs/worst-gaps.md): the missing links that spoil the most rides
   to work, ranked. mockups/worst-gaps/find.cjs and pack.cjs make gaps.json. */
{
'use strict';
const $=i=>document.getElementById(i);let fr=new URLSearchParams(location.search).get('lang')==='fr';
const L=(en,f)=>fr?f:en,esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const num=v=>Math.round(v).toLocaleString(fr?'fr-CA':'en-CA'),about=v=>num(v<1000?Math.round(v/50)*50:Math.round(v/100)*100);
const GAP='#c9341c',RIDE='#1d5fc4',NET='#00775c';
let D,season='winter',city=-1,picked=null;
// What riders told us about a gap. The key is the season and the place in the season's list.
const SAID={'winter0':[
  'A local rider confirms it: this is one of the main ways to ride from Gatineau to Ottawa, and it is not cleared. It is meant to be groomed for skiing and fat bikes, but that rarely happens.',
  'Un cycliste d’ici le confirme : c’est l’un des principaux chemins de Gatineau à Ottawa, et il n’est pas déneigé. Il devrait être damé pour le ski et les vélos à pneus surdimensionnés, mais c’est rarement fait.']};
const list=()=>D[season].filter(g=>city<0||g.side===city).slice(0,10);
const name=g=>g.name||L('Path','Sentier'),span=g=>g.ends.filter(Boolean).join(' – ');
// ---------- Map ----------
const C=$('land'),stage=$('stage');let view={x:0,y:0,k:.02},drawn={...view},w=0,h=0,dpr=1,layers,land,net,spots=[];
const PPD=83000,WEST=-75.95,RAD=Math.PI/180,merc=l=>Math.asinh(Math.tan(l*RAD))/RAD,TOP=merc(45.532),toX=lon=>(lon-WEST)*PPD,toY=lat=>(TOP-merc(lat))*PPD;
const PLACES=[['Gatineau',-75.655,45.488,2],['Ottawa',-75.697,45.4165,2],['Hull',-75.727,45.4395,1],['Aylmer',-75.838,45.398,1],['Vanier',-75.664,45.4395,0],['Orléans',-75.508,45.4675,1],['Kanata',-75.907,45.32,1],['Barrhaven',-75.755,45.272,1],['Nepean',-75.765,45.338,1],['Westboro',-75.753,45.391,0],['Chelsea',-75.7925,45.5015,1],['Buckingham',-75.41,45.53,0]];
const wide=()=>innerWidth>820,left=()=>wide()?412:0;
async function load(){
  $('wait').textContent=L('Loading the map…','Chargement de la carte…');
  const r=await fetch($('lane').dataset.map);if(!r.ok)throw Error(r.status);D=await r.json();
  land=D.land.map(p=>new Path2D(p));layers=D.roads.map(p=>new Path2D(p));net={summer:new Path2D(D.net.summer),winter:new Path2D(D.net.winter)};
  for(const s of ['summer','winter'])D[s].forEach((g,i)=>{
    g.key=s+i;g.flow=g.flow.map(p=>new Path2D(p));g.path=new Path2D();g.b=[1e9,1e9,-1e9,-1e9];let long=0;
    g.line=g.line.map(f=>{let x=0,y=0,m=0;const p=[];for(let i=0;i<f.length;i+=2){const X=x+f[i],Y=y+f[i+1];if(i)m+=Math.hypot(f[i],f[i+1]);x=X;y=Y;p.push(x,y);g.b=[Math.min(g.b[0],x),Math.min(g.b[1],y),Math.max(g.b[2],x),Math.max(g.b[3],y)]}trace(g.path,p);if(m>long){long=m;let r=m/2;for(let i=2;i<p.length;i+=2){const l=Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1]);if(r<=l){g.at=[p[i-2]+(p[i]-p[i-2])*r/l,p[i-1]+(p[i+1]-p[i-1])*r/l];break}r-=l}}return p})});
  $('wait').textContent='';panel();fit();draw();
}
const trace=(c,p)=>{c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])};
function size(){const b=stage.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);if(b.width===w&&b.height===h&&d===dpr)return;w=b.width;h=b.height;dpr=d;C.width=w*d;C.height=h*d}
const join=gs=>gs.reduce((a,{b})=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])],[1e9,1e9,-1e9,-1e9]);
// The map sits between the panel, the buttons at the top and the open card.
function fit(){
  size();const g=picked,[a,b,c,d]=join(g?[g]:list()),m=g?1500:300,[x0,y0,x1,y1]=[a-m,b-m,c+m,d+m],l=left(),low=g&&wide()?$('card').offsetHeight+44:40,top=70;
  view.k=Math.max(.008,Math.min(.12,Math.min((w-l-70)/(x1-x0),(h-top-low)/(y1-y0))));view.x=(x0+x1)/2-(l+(w-l)/2)/view.k;view.y=(y0+y1)/2-(top+(h-top-low)/2)/view.k;
}
function draw(){
  if(!D)return;size();drawn={...view};C.style.transform='';const c=C.getContext('2d'),k=view.k,s=k*dpr,snow=season==='winter';
  c.setTransform(1,0,0,1,0,0);c.fillStyle=snow?'#f8fafb':'#f3f5f4';c.fillRect(0,0,C.width,C.height);
  c.setTransform(s*10,0,0,s*10,-view.x*s,-view.y*s);(snow?['#ebf3ee','#e6f0ea','#c8dfec']:['#dfeedd','#d3e7d5','#bcdcec']).forEach((f,i)=>{c.fillStyle=f;c.fill(land[i],'evenodd')});
  c.setTransform(s,0,0,s,-view.x*s,-view.y*s);c.lineCap=c.lineJoin='round';
  for(const [i,min,wd,thin] of [[4,.045,26,.9],[3,.02,36,.8],[2,.011,50,.9],[1,0,60,1.1],[0,0,60,1.6]]){if(k<min)continue;const px=Math.max(thin,Math.min(9,wd*k*1.4));c.strokeStyle='#cbd5d8';c.lineWidth=(px+(k>.07?1.6:0))/k;if(k>.07){c.stroke(layers[i]);c.strokeStyle='#fff';c.lineWidth=px/k}c.stroke(layers[i])}
  const grow=Math.max(.8,Math.min(1.7,.75+k*9));
  c.globalAlpha=picked?.35:.62;c.strokeStyle=NET;c.lineWidth=1.7*grow/k;c.stroke(net[season]);c.globalAlpha=1;
  if(picked){c.strokeStyle=RIDE;picked.flow.forEach((p,i)=>{c.globalAlpha=[.5,.62,.75,.85][i];c.lineWidth=[1.6,3,5,7.5][i]*grow/k;c.stroke(p)});c.globalAlpha=1}
  for(const g of list()){if(picked&&g!==picked)continue;c.strokeStyle='#fff';c.lineWidth=8.5*grow/k;c.stroke(g.path);c.strokeStyle=GAP;c.lineWidth=5.4*grow/k;c.stroke(g.path)}
  c.setTransform(dpr,0,0,dpr,0,0);c.textAlign='center';c.textBaseline='middle';const taken=[],font='-apple-system,"Segoe UI",Arial,sans-serif';
  // Numbers first, so that names keep clear of them.
  spots=list().map((g,i)=>[g,i,(g.at[0]-view.x)*k,(g.at[1]-view.y)*k]).filter(([g])=>!picked||g===picked);
  for(const [,,X,Y] of spots)taken.push([X,Y,16,16]);
  const free=(X,Y,a,b)=>{if(X<-20||Y<-20||X>w+20||Y>h+20)return false;for(const t of taken)if(Math.abs(t[0]-X)<t[2]+a&&Math.abs(t[1]-Y)<t[3]+b)return false;taken.push([X,Y,a,b]);return true};
  for(const [t,lon,lat,z] of PLACES){if(k<[.024,.013,0][z]||k>.13)continue;const X=(toX(lon)-view.x)*k,Y=(toY(lat)-view.y)*k;c.font=(z===2?'700 17px ':'650 14px ')+font;if(!free(X,Y,c.measureText(t).width/2+5,11))continue;c.strokeStyle='#ffffffd0';c.lineWidth=4;c.strokeText(t,X,Y);c.fillStyle='#23413d';c.fillText(t,X,Y)}
  if(k>.042)for(const [t,x,y,a,r] of D.labels){if(r>(k<.07?4:5))continue;const X=(x-view.x)*k,Y=(y-view.y)*k;if(X<-20||Y<-20||X>w+20||Y>h+20)continue;c.font='500 12.5px '+font;const m=c.measureText(t).width/2+8,co=Math.abs(Math.cos(a)),si=Math.abs(Math.sin(a));if(!free(X,Y,m*co+8*si,m*si+8*co))continue;c.save();c.translate(X,Y);c.rotate(a);c.strokeStyle='#ffffffe6';c.lineWidth=3.5;c.strokeText(t,0,0);c.fillStyle='#3d5653';c.fillText(t,0,0);c.restore()}
  // The worst is drawn last, on top.
  c.font='700 13.5px '+font;for(const [,i,X,Y] of [...spots].reverse()){c.beginPath();c.arc(X,Y,13.5,0,7);c.fillStyle='#fff';c.fill();c.beginPath();c.arc(X,Y,11.5,0,7);c.fillStyle=GAP;c.fill();c.fillStyle='#fff';c.fillText(i+1,X,Y+.5)}
}
let rest;function moved(){const r=view.k/drawn.k;C.style.transform='translate('+(drawn.x-view.x)*view.k+'px,'+(drawn.y-view.y)*view.k+'px) scale('+r+')';clearTimeout(rest);rest=setTimeout(draw,130)}
function zoom(f,X=left()+(w-left())/2,Y=h/2){const k=Math.max(.007,Math.min(.5,view.k*f)),wx=view.x+X/view.k,wy=view.y+Y/view.k;view={k,x:wx-X/k,y:wy-Y/k};moved()}
const touches=new Map();let pinch=0,press=null;const local=e=>{const b=stage.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]};
C.addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();C.setPointerCapture(e.pointerId);touches.set(e.pointerId,local(e));press=touches.size===1?local(e):null;pinch=0;C.classList.add('drag')});
C.addEventListener('pointermove',e=>{if(!touches.has(e.pointerId))return;const was=touches.get(e.pointerId),p=local(e);if(press&&Math.hypot(p[0]-press[0],p[1]-press[1])<6)return;press=null;touches.set(e.pointerId,p);
  if(touches.size===1){view.x-=(p[0]-was[0])/view.k;view.y-=(p[1]-was[1])/view.k;moved();return}
  const [a,b]=[...touches.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),c=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(pinch){view.x-=(c[0]-pinch.c[0])/view.k;view.y-=(c[1]-pinch.c[1])/view.k;zoom(d/pinch.d,...c)}pinch={d,c}});
for(const n of ['pointerup','pointercancel'])C.addEventListener(n,e=>{const tap=n==='pointerup'&&press;touches.delete(e.pointerId);pinch=0;press=null;C.classList.remove('drag');if(tap&&D)tapAt(tap)});
stage.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-Math.max(-60,Math.min(60,e.deltaY))/170),...local(e))},{passive:false});
$('zin').onclick=()=>zoom(1.6);$('zout').onclick=()=>zoom(1/1.6);$('zfit').onclick=()=>pick(null);
new ResizeObserver(()=>{if(D&&(stage.clientWidth!==w||stage.clientHeight!==h)){fit();draw()}}).observe(stage);
// ---------- Pick a gap, on the map or in the list ----------
function tapAt([X,Y]){
  let best=null,d0=22;for(const [g,,x,y] of spots){const d=Math.hypot(X-x,Y-y);if(d<d0){d0=d;best=g}}
  if(!best){const x=view.x+X/view.k,y=view.y+Y/view.k;d0=14/view.k;for(const [g] of spots)for(const p of g.line)for(let i=2;i<p.length;i+=2){const dx=p[i]-p[i-2],dy=p[i+1]-p[i-1],s=dx*dx+dy*dy,t=s?Math.max(0,Math.min(1,((x-p[i-2])*dx+(y-p[i-1])*dy)/s)):0,d=Math.hypot(p[i-2]+t*dx-x,p[i-1]+t*dy-y);if(d<d0){d0=d;best=g}}}
  if(best&&best!==picked)pick(best);
}
function pick(g){picked=g;card();rank();words();fit();draw()}
function card(){
  const g=picked,box=$('card');box.hidden=!g;if(!g)return;const snow=season==='winter',t=Math.round(Math.abs(g.faster)),q=g.cross;
  const kind=snow?(g.groomed>.5?L('Path left under the snow, on the grooming list','Sentier laissé sous la neige, sur la liste de damage'):L('Path on no snow clearing list','Sentier sur aucune liste de déneigement')):g.shoulder>.5?L('Busy, fast road with only a paved shoulder','Route rapide et achalandée, avec seulement un accotement'):L('Busy street with no bike lane or path','Rue achalandée sans bande ni piste cyclable');
  const river=q>=.95?L('Nearly all of these people cross the river.','Presque toutes ces personnes traversent la rivière.'):q>=.6?L('Most of these people cross the river.','La plupart de ces personnes traversent la rivière.'):q>=.4?L('About half of these people cross the river.','Environ la moitié de ces personnes traversent la rivière.'):q>=.25?L('About a third of these people cross the river.','Environ le tiers de ces personnes traversent la rivière.'):'';
  const notes=[SAID[g.key]&&L(...SAID[g.key]),river,g.unknown>.3&&L('Our street data has holes here. This one needs a check on site.','Nos données ont des trous ici. À vérifier sur place.')].filter(Boolean);
  box.innerHTML='<button type="button" aria-label="'+L('Close','Fermer')+'">×</button><h3>'+esc(name(g))+'</h3><small>'+esc(span(g))+' · '+(g.m/1000).toLocaleString(fr?'fr-CA':'en-CA',{minimumFractionDigits:1,maximumFractionDigits:1})+' km</small><p class="kind">'+kind+'</p>'+notes.map(n=>'<p>'+n+'</p>').join('')+
    '<div class="nums"><div><strong>'+about(g.people)+'</strong><span>'+L('people with a<br>better ride','personnes mieux<br>servies')+'</span></div><div><strong>'+g.before+' → '+g.after+'</strong><span>'+L('their safety score,<br>today and fixed','leur cote de sécurité,<br>avant et après')+'</span></div><div><strong>'+(t<1?'0':(g.faster>0?'−':'+')+t)+' min</strong><span>'+L('average<br>ride time','durée moyenne<br>du trajet')+'</span></div></div>';
  box.querySelector('button').onclick=()=>{const i=list().indexOf(g);pick(null);$('g'+i)?.focus({preventScroll:true})};
}
// ---------- Panel ----------
function rank(){
  $('rank').innerHTML=list().map((g,i)=>'<li><button type="button" id="g'+i+'" data-gap="'+i+'" aria-pressed="'+(g===picked)+'"><span class="no">'+(i+1)+'</span><span><b>'+esc(name(g))+'</b><small>'+esc(span(g))+'</small></span><em>'+g.index+'</em><i><span style="width:'+g.index+'%"></span></i></button></li>').join('');
  $('cities').innerHTML=[[-1,L('Both','Les deux')],[1,'Gatineau'],[0,'Ottawa']].map(([v,n])=>'<button type="button" class="pill" id="c'+v+'" data-city="'+v+'" aria-pressed="'+(v===city)+'">'+n+'</button>').join('');
}
function panel(){
  const snow=season==='winter',was=$('how')?.open,was2=$('sure')?.open;
  $('panel').innerHTML='<h1>'+L('Worst gaps','Pires lacunes')+'</h1><p class="lead">'+(snow?L('Ten paths that winter closes, and that would help the most people get to work if they were cleared.','Dix sentiers que l’hiver ferme et qui, déneigés, aideraient le plus de gens à se rendre au travail.'):L('Ten busy stretches where a protected lane would help the most people get to work.','Dix tronçons achalandés où une piste protégée aiderait le plus de gens à se rendre au travail.'))+'</p>'+
  '<ul class="key"><li><i style="--c:'+GAP+'"></i>'+L('A gap','Une lacune')+'</li><li><i style="--c:'+NET+'"></i>'+(snow?L('Cleared in winter','Déneigé l’hiver'):L('Paths and bike lanes','Sentiers et bandes cyclables'))+'</li><li><i style="--c:'+RIDE+'"></i>'+L('Rides that would use it, once you pick a gap','Trajets qui y passeraient, quand vous en choisissez une')+'</li></ul>'+
  '<div class="chips" id="cities" role="group" aria-label="'+L('City','Ville')+'"></div><ol class="rank" id="rank"></ol><p class="note">'+L('100 is the worst gap of the season in either city.','100 est la pire lacune de la saison, dans les deux villes.')+'</p>'+
  '<details id="how"'+(was?' open':'')+'><summary>'+L('How the ranking works','Comment fonctionne le classement')+'</summary><p>'+L('We took everyone who drives or bikes to work and found their best bike ride, the way the route planner does. Then we fixed one gap at a time and looked again.','Nous avons pris toutes les personnes qui vont au travail en auto ou à vélo et trouvé leur meilleur trajet à vélo, comme le planificateur. Puis nous avons comblé une lacune à la fois et recommencé.')+'</p><p>'+L('A gap ranks high when many rides get better, and when they get much better. Safety and time both count, as in the score. Rides of up to 12 km count.','Une lacune est haut classée quand beaucoup de trajets s’améliorent, et quand ils s’améliorent beaucoup. La sécurité et le temps comptent, comme dans la cote. Les trajets de 12 km ou moins comptent.')+'</p><p>'+(snow?L('An uncleared path counts as a slow walk through the snow, at 5 km/h. Fixed, it is as good as in summer.','Un sentier non déneigé compte comme une marche lente dans la neige, à 5 km/h. Déneigé, il vaut autant qu’en été.'):L('A gap is a busy street with no lane, track or path on it or within 35 m. Fixed, it has a protected lane.','Une lacune est une rue achalandée sans bande, piste ni sentier à moins de 35 m. Comblée, elle a une piste protégée.'))+'</p></details>'+
  '<details id="sure"'+(was2?' open':'')+'><summary>'+L('What we don’t know','Ce que nous ne savons pas')+'</summary><p>'+L('These are possible riders, not counts of cyclists. Most of them drive today, and we don’t guess how many would switch.','Ce sont des cyclistes possibles, pas des cyclistes comptés. La plupart prennent l’auto aujourd’hui, et nous ne devinons pas combien changeraient.')+'</p><p>'+L('Homes and jobs come from the 2021 census. Who works where is estimated, so read the numbers as “about”. Trips to school, shops and friends are missing.','Les domiciles et les emplois viennent du recensement de 2021. Qui travaille où est estimé : lisez « environ ». Les trajets vers l’école, les magasins et les amis manquent.')+'</p><p>'+L('Each gap is fixed alone. Two gaps on the same way would help more together. A city may already have a project for some of these.','Chaque lacune est comblée seule. Deux lacunes sur le même chemin aideraient plus ensemble. Une ville a peut-être déjà un projet pour certaines.')+'</p>'+
    '<p>'+(snow?L('The top is solid, the rest less so. If we count only rides under 7 km, the same two paths lead, and six of the ten worst stay on the list.','Le haut est solide, le reste moins. Si on ne compte que les trajets de moins de 7 km, les deux mêmes sentiers sont en tête, et six des dix pires restent sur la liste.'):L('The order is not exact. If we count only rides under 7 km, seven of the ten worst stay on the list.','L’ordre n’est pas exact. Si on ne compte que les trajets de moins de 7 km, sept des dix pires restent sur la liste.'))+'</p>'+(snow?'<p>'+L('“Not cleared” means the path is on no city or NCC clearing list. Someone may still plow it.','« Non déneigé » veut dire que le sentier n’est sur aucune liste des villes ou de la CCN. Quelqu’un le déneige peut-être quand même.')+'</p>':'')+'<p>'+L('Adapted from Statistics Canada, tables 98-10-0459, 98-10-0480 and 98-10-0504, 2021 Census, <a href="https://statcan.gc.ca/reference/licence">Statistics Canada Open Licence</a>. This does not constitute an endorsement by Statistics Canada of this product.','Adapté de Statistique Canada, tableaux 98-10-0459, 98-10-0480 et 98-10-0504, Recensement de 2021, <a href="https://statcan.gc.ca/reference/licence">Licence ouverte de Statistique Canada</a>. Cela ne constitue pas une approbation de ce produit par Statistique Canada.')+'</p></details>';
  rank();
}
$('panel').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.gap){const g=list()[+d.gap];pick(g===picked?null:g);$('g'+d.gap).focus({preventScroll:true});if(picked&&!wide())stage.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
  else if(d.city){city=+d.city;pick(null);$('c'+city).focus({preventScroll:true})}});
function words(){
  document.title=L('Worst gaps','Pires lacunes')+' · VéloTempo';
  $('tools').setAttribute('aria-label',L('Season','Saison'));$('tools').innerHTML=[['summer',L('Summer','Été')],['winter',L('Winter','Hiver')]].map(([k,n])=>'<button type="button" id="s'+k+'" data-season="'+k+'" aria-pressed="'+(k===season)+'">'+n+'</button>').join('');
  $('hint').textContent=picked?'':L('Tap a number','Touchez un numéro');$('hint').hidden=!!picked;
  $('zin').setAttribute('aria-label',L('Zoom in','Agrandir'));$('zout').setAttribute('aria-label',L('Zoom out','Réduire'));$('zfit').setAttribute('aria-label',L('All the gaps','Toutes les lacunes'));
  $('credit').textContent=wide()?L('© OpenStreetMap contributors · Ville de Gatineau · City of Ottawa · NCC · Statistics Canada','© contributeurs d’OpenStreetMap · Ville de Gatineau · Ville d’Ottawa · CCN · Statistique Canada'):'© OpenStreetMap · Gatineau · Ottawa · '+L('NCC · StatCan','CCN · StatCan');
}
$('tools').onclick=e=>{const b=e.target.closest('button');if(!b||!D)return;season=b.dataset.season;picked=null;card();panel();words();$('s'+season).focus({preventScroll:true});fit();draw()};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&picked)pick(null)});
$('language').onclick=()=>{fr=!fr;VTNav.sync(fr);words();if(D){panel();card();draw()}};
words();
load().catch(e=>{$('wait').textContent=L('The map could not be loaded. Reload the page.','La carte n’a pas pu être chargée. Rechargez la page.');console.error(e)});
}
