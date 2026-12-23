/* "Winter riding" (docs/winter-riding.md): who clears which path, how long it takes after a
   snowfall, and what a ride is like. Clearing times are the cities' own targets
   (mockups/winter-riding/README.md has the sources). Nothing here knows what
   was really cleared. */
{
'use strict';
const $=i=>document.getElementById(i);let fr=new URLSearchParams(location.search).get('lang')==='fr';
const L=(en,f)=>fr?f:en,esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const num=v=>Math.round(v).toLocaleString(fr?'fr-CA':'en-CA'),link=(u,t)=>'<a href="'+u+'">'+t+'</a>';
const clock=h=>{const q=((Math.round(h*4)/4)%24+24)%24,H=Math.floor(q),m=Math.round((q-H)*60);return fr?H+' h'+(m?' '+String(m).padStart(2,'0'):''):H+':'+String(m).padStart(2,'0')};
let D,W=null,sky='loading',season='winter',cm=10,after=6,bike='town',trip=10,open=null,tapped=null,playing=0;
// ---------- What each kind of line is ----------
// States of the map file, and the five kinds a rider sees.
const KIND=[0,0,0,1,2,3,4];
const LOOK=[['--clear','#00775c',4.2,[]],['--street','#1d6fc4',3.4,[]],['--groomed','#7b4fc4',3.2,[1,5]],['--left','#b9612b',1.7,[]],['--off','#8b7d74',1.3,[5,4]]],WAIT='#e09a00';
const NAMES=()=>[L('Cleared of snow','Déneigé'),L('Lane plowed with its street','Bande déneigée avec sa rue'),L('Groomed snow trail','Sentier damé sur neige'),L('Path left under the snow','Sentier laissé sous la neige'),L('Lane or shoulder on no winter list','Bande ou accotement hors du réseau d’hiver')];
const ABOUT=()=>[
  [L('Paths, separated tracks and Ottawa’s winter bike routes. Expect bare pavement, thin packed snow or patches of ice, with grit in Gatineau. This is the part to build a winter commute on.','Sentiers, pistes séparées et trajets d’hiver d’Ottawa. Attendez-vous à du pavé nu, à une mince neige tapée ou à des plaques de glace, avec de l’abrasif à Gatineau. C’est la base d’un trajet d’hiver.'),
   L('In Ottawa this includes some lanes and plain streets.','À Ottawa, cela comprend des bandes et de simples rues.')],
  [L('Gatineau clears these with the street. The city says the room left varies with the snow and the width of the road. Snowbanks and parked cars can push you into traffic.','Gatineau les déneige en même temps que la rue. La Ville précise que l’espace varie selon la neige et la largeur de la chaussée. Les bancs de neige et les autos garées peuvent vous pousser dans la circulation.')],
  [L('Packed snow, shared with skiers, walkers and snowshoers. For fat bikes only: the planner counts it as not cleared for any other bike. Stay off the ski tracks. Ottawa’s trails are kept by volunteers, so the state of the snow changes from day to day.','De la neige tapée, partagée avec les skieurs, les marcheurs et les raquetteurs. Pour les vélos à pneus larges seulement : le planificateur le compte comme non déneigé pour les autres vélos. Ne roulez pas dans les traces de ski. À Ottawa, des bénévoles les entretiennent : l’état change de jour en jour.'),
   L('On the list does not mean groomed today. A local rider says the path by Lac-Leamy, a main way from Gatineau to Ottawa, is groomed very rarely.','Être sur la liste ne veut pas dire damé aujourd’hui. Selon une personne qui y roule, le sentier près du lac Leamy, un lien important de Gatineau vers Ottawa, est très rarement damé.')],
  [L('No one plows these. A few centimetres can be ridden on wide tires; after that, plan another way. The planner gives a D at best to a route with more than 1 km of them.','Personne ne les déneige. Quelques centimètres passent avec des pneus larges; ensuite, prévoyez un autre chemin. Le planificateur donne un D au mieux à un trajet qui en compte plus de 1 km.')],
  [L('The street gets plowed, but no city promises the lane or shoulder. It often holds the snowbank. Count on riding with the cars.','La rue est déneigée, mais aucune ville ne promet la bande ou l’accotement. Le banc de neige s’y trouve souvent. Prévoyez rouler avec les autos.')]];
// Gatineau: policy PO-058, 11.2 and 9.2. Ottawa starts at 2.5 cm and may take 4 hours.
const OTTAWA=4,START=2.5,gatineau=()=>VTWeather.clearing(cm);
const due=s=>cm===0?0:s===1?cm<START?0:OTTAWA:gatineau();
const ready=s=>s<4&&after>=due(s);
// ---------- Map ----------
const C=$('land'),stage=$('stage');let view={x:0,y:0,k:.02},drawn={...view},w=0,h=0,dpr=1,layers,land,paths;
const PPD=83000,WEST=-75.95,RAD=Math.PI/180,merc=l=>Math.asinh(Math.tan(l*RAD))/RAD,TOP=merc(45.532),toX=lon=>(lon-WEST)*PPD,toY=lat=>(TOP-merc(lat))*PPD;
const PLACES=[['Gatineau',-75.655,45.488,2],['Ottawa',-75.697,45.4165,2],['Hull',-75.727,45.4395,1],['Aylmer',-75.838,45.398,1],['Vanier',-75.664,45.4395,0],['Orléans',-75.508,45.4675,1],['Kanata',-75.907,45.32,1],['Barrhaven',-75.755,45.272,1],['Nepean',-75.765,45.338,1],['Westboro',-75.753,45.391,0],['Chelsea',-75.7925,45.5015,1],['Buckingham',-75.41,45.53,0]];
const left=()=>innerWidth>820?412:0;
async function load(){
  const wait=$('wait');wait.textContent=L('Loading the winter map…','Chargement de la carte d’hiver…');
  const get=f=>fetch(f).then(r=>{if(!r.ok)throw Error(f+' '+r.status);return r.json()});
  D=await get($('lane').dataset.map);
  land=D.land.map(p=>new Path2D(p));layers=D.roads.map(p=>new Path2D(p));paths=[0,1,2,3,4,5,6].map(()=>new Path2D());
  for(const l of D.lines){l.fresh=l[0]/10|0;l[0]%=10;let x=0,y=0,b=[1e9,1e9,-1e9,-1e9];const p=[];for(let i=2;i<l.length;i+=2){x+=l[i];y+=l[i+1];p.push(x,y);b=[Math.min(b[0],x),Math.min(b[1],y),Math.max(b[2],x),Math.max(b[3],y)]}
    l.p=p;l.b=b;trace(paths[l[0]],p)}
  wait.textContent='';fit();draw();panel();weather();
}
// The reading is asked again when half an hour old, or two minutes after a
// failure. The last one stays until a new one comes, for three hours at most.
let asked=0;
function weather(){
  if(document.hidden||Date.now()-asked<(sky==='ready'?30:2)*6e4)return;asked=Date.now();
  VTWeather.load().then(w=>{W=w;sky=w.hours||w.depth!==null||w.temps.length?'ready':'failed'},()=>{sky='failed';if(W&&Date.now()-W.at>3*36e5)W=null}).then(()=>{if($('now'))$('now').outerHTML=now()});
}
setInterval(weather,6e4);document.addEventListener('visibilitychange',weather);
const trace=(c,p)=>{c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])};
function size(){const b=stage.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);if(b.width===w&&b.height===h&&d===dpr)return;w=b.width;h=b.height;dpr=d;C.width=w*d;C.height=h*d}
function fit(box){size();const [x0,y0,x1,y1]=box||[toX(-75.85),toY(45.505),toX(-75.56),toY(45.34)],l=left(),pw=w-l-80,ph=h-90;view.k=Math.max(.009,Math.min(.16,Math.min(pw/(x1-x0||1),ph/(y1-y0||1))));view.x=(x0+x1)/2-(l+(w-l)/2)/view.k;view.y=(y0+y1)/2-(h/2)/view.k}
const mix=(a,b,t)=>'rgb('+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t)).join(',')+')';
function draw(){
  if(!paths)return;size();drawn={...view};C.style.transform='';const c=C.getContext('2d'),k=view.k,s=k*dpr,snowy=season==='winter',white=snowy?Math.min(1,.55+cm/60):0;
  c.setTransform(1,0,0,1,0,0);c.fillStyle=mix('#f3f5f4','#fafcfd',white);c.fillRect(0,0,C.width,C.height);
  // The land comes in units ten times larger than the lines.
  c.setTransform(s*10,0,0,s*10,-view.x*s,-view.y*s);['#dfeedd','#d3e7d5','#bcdcec'].forEach((f,i)=>{c.fillStyle=i===2?mix(f,'#cfe3ee',white):mix(f,'#f1f6f6',white);c.fill(land[i],'evenodd')});
  c.setTransform(s,0,0,s,-view.x*s,-view.y*s);c.lineCap=c.lineJoin='round';
  for(const [i,min,wide,thin] of [[4,.045,26,.9],[3,.02,36,.8],[2,.011,50,.9],[1,0,60,1.1],[0,0,60,1.6]]){if(k<min)continue;const px=Math.max(thin,Math.min(9,wide*k*1.4));c.strokeStyle='#cbd5d8';c.lineWidth=(px+(k>.07?1.6:0))/k;if(k>.07){c.stroke(layers[i]);c.strokeStyle='#fff';c.lineWidth=px/k}c.stroke(layers[i])}
  const grow=Math.max(.8,Math.min(1.9,.75+k*9));
  if(!snowy){c.strokeStyle='#00775c';c.lineWidth=2.3*grow/k;for(const p of paths)c.stroke(p)}
  else for(const st of [6,5,4,3,2,1,0]){const n=KIND[st],[,col,wide,dash]=LOOK[n];c.globalAlpha=open!==null&&open!==n?.16:st>4&&open===null&&k<.05?.6:1;
    if(st<5){c.setLineDash([]);c.strokeStyle='#fff';c.lineWidth=(wide+2)*grow/k;c.stroke(paths[st])}
    const late=st<4&&!ready(st);c.strokeStyle=late?WAIT:col;c.lineWidth=wide*grow/k;c.setLineDash((late?[2,6]:dash).map(v=>v*grow/k));c.stroke(paths[st]);c.setLineDash([]);c.globalAlpha=1}
  if(tapped){const p=new Path2D();for(const l of same(tapped))trace(p,l.p);c.strokeStyle='#102f2c';c.lineWidth=9/k;c.stroke(p);c.strokeStyle='#fff';c.lineWidth=5.5/k;c.stroke(p);c.strokeStyle=snowy&&tapped[0]<4&&!ready(tapped[0])?WAIT:snowy?LOOK[KIND[tapped[0]]][1]:'#00775c';c.lineWidth=3.4/k;c.stroke(p)}
  c.setTransform(dpr,0,0,dpr,0,0);c.textAlign='center';c.textBaseline='middle';const taken=[],font='-apple-system,"Segoe UI",Arial,sans-serif';
  const free=(X,Y,a,b)=>{if(X<-20||Y<-20||X>w+20||Y>h+20)return false;for(const t of taken)if(Math.abs(t[0]-X)<t[2]+a&&Math.abs(t[1]-Y)<t[3]+b)return false;taken.push([X,Y,a,b]);return true};
  for(const [t,lon,lat,z] of PLACES){if(k<[.024,.013,0][z]||k>.13)continue;const X=(toX(lon)-view.x)*k,Y=(toY(lat)-view.y)*k;c.font=(z===2?'700 17px ':'650 14px ')+font;if(!free(X,Y,c.measureText(t).width/2+5,11))continue;c.strokeStyle='#ffffffd0';c.lineWidth=4;c.strokeText(t,X,Y);c.fillStyle='#23413d';c.fillText(t,X,Y)}
  if(k>.042)for(const [t,x,y,a,r] of D.labels){if(r>(k<.07?4:5))continue;const X=(x-view.x)*k,Y=(y-view.y)*k;if(X<-20||Y<-20||X>w+20||Y>h+20)continue;c.font='500 12.5px '+font;const m=c.measureText(t).width/2+8,co=Math.abs(Math.cos(a)),si=Math.abs(Math.sin(a));if(!free(X,Y,m*co+8*si,m*si+8*co))continue;c.save();c.translate(X,Y);c.rotate(a);c.strokeStyle='#ffffffe6';c.lineWidth=3.5;c.strokeText(t,0,0);c.fillStyle='#3d5653';c.fillText(t,0,0);c.restore()}
}
let rest;function moved(){const r=view.k/drawn.k;C.style.transform='translate('+(drawn.x-view.x)*view.k+'px,'+(drawn.y-view.y)*view.k+'px) scale('+r+')';clearTimeout(rest);rest=setTimeout(draw,130)}
function zoom(f,X=left()+(w-left())/2,Y=h/2){const k=Math.max(.007,Math.min(.5,view.k*f)),wx=view.x+X/view.k,wy=view.y+Y/view.k;view={k,x:wx-X/k,y:wy-Y/k};moved()}
const touches=new Map();let pinch=0,press=null;const local=e=>{const b=stage.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]};
C.addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();C.setPointerCapture(e.pointerId);touches.set(e.pointerId,local(e));press=touches.size===1?local(e):null;pinch=0;C.classList.add('drag')});
C.addEventListener('pointermove',e=>{if(!touches.has(e.pointerId))return;const was=touches.get(e.pointerId),p=local(e);if(press&&Math.hypot(p[0]-press[0],p[1]-press[1])<6)return;press=null;touches.set(e.pointerId,p);
  if(touches.size===1){view.x-=(p[0]-was[0])/view.k;view.y-=(p[1]-was[1])/view.k;moved();return}
  const [a,b]=[...touches.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),c=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(pinch){view.x-=(c[0]-pinch.c[0])/view.k;view.y-=(c[1]-pinch.c[1])/view.k;zoom(d/pinch.d,...c)}pinch={d,c}});
for(const n of ['pointerup','pointercancel'])C.addEventListener(n,e=>{const tap=n==='pointerup'&&press;touches.delete(e.pointerId);pinch=0;press=null;C.classList.remove('drag');if(tap)tapAt(tap)});
stage.addEventListener('wheel',e=>{if(e.target.closest('#card'))return;e.preventDefault();zoom(Math.exp(-Math.max(-60,Math.min(60,e.deltaY))/170),...local(e))},{passive:false});
$('zin').onclick=()=>zoom(1.6);$('zout').onclick=()=>zoom(1/1.6);$('zfit').onclick=()=>{fit();draw()};
new ResizeObserver(()=>{if(paths&&(stage.clientWidth!==w||stage.clientHeight!==h)){size();fit();draw()}}).observe(stage);
// ---------- Tap a line ----------
const same=l=>l.all||(l[1]?D.lines.filter(q=>q[1]===l[1]&&KIND[q[0]]===KIND[l[0]]):[l]);
function tapAt([X,Y]){
  const x=view.x+X/view.k,y=view.y+Y/view.k,max=16/view.k;let best=null,d0=max;
  for(const l of D.lines){if(x<l.b[0]-max||x>l.b[2]+max||y<l.b[1]-max||y>l.b[3]+max)continue;const p=l.p;
    for(let i=2;i<p.length;i+=2){const dx=p[i]-p[i-2],dy=p[i+1]-p[i-1],s=dx*dx+dy*dy,t=s?Math.max(0,Math.min(1,((x-p[i-2])*dx+(y-p[i-1])*dy)/s)):0,d=Math.hypot(p[i-2]+t*dx-x,p[i-1]+t*dy-y)+(l[0]>4?2/view.k:0);if(d<d0){d0=d;best=l}}}
  tapped=best;card();draw();
}
const title=n=>{const s=D.names[n];return !s?L('Bike path','Piste cyclable'):/^Sentier/.test(s)?s.replace(/ Pathway$/,'').replace('Ruisseau-Leamy','Ruisseau Leamy'):s};
const swatch=(n,late)=>{const [,col,wide,dash]=LOOK[n];return '<svg viewBox="0 0 34 12" aria-hidden="true"><path d="M2 6h30" stroke="'+(late?WAIT:col)+'" stroke-width="'+(wide+.6)+'" stroke-linecap="round" stroke-dasharray="'+(late?[2,6]:dash).join(' ')+'"/></svg>'};
function promise(s){
  if(s===2)return L('Cleared for the National Capital Commission by the city. No time is given.','Déneigé par la Ville pour la Commission de la capitale nationale. Aucun délai n’est donné.');
  if(s===1)return cm&&cm<START?L('Ottawa starts clearing these at 2.5 cm.','Ottawa commence à les déneiger à 2,5 cm.'):L('Ottawa: up to 4 hours after the last flake.','Ottawa : jusqu’à 4 heures après le dernier flocon.');
  const h=gatineau();return s===3?L('Gatineau: with the street, '+h+' hours after '+cm+' cm.','Gatineau : avec la rue, '+h+' heures après '+cm+' cm.'):L('Gatineau: '+h+' hours after '+cm+' cm.','Gatineau : '+h+' heures après '+cm+' cm.');
}
function card(){
  const b=$('card');b.hidden=!tapped;$('hint').hidden=!!tapped;if(!tapped)return;const s=tapped[0],n=KIND[s],late=season==='winter'&&s<4&&!ready(s);
  b.innerHTML='<b>'+esc(tapped.all?NEW()[tapped.i][1]:title(tapped[1]))+'</b><p class="sort">'+swatch(n,late)+(late?L('Waiting for the plow','En attente de la charrue'):NAMES()[n])+'</p><p>'+(s<4?promise(s)+(n===1?' '+L('The room left for bikes varies.','L’espace laissé aux vélos varie.'):''):ABOUT()[n][0].split(/(?<=[.]) /).slice(0,2).join(' '))+'</p><button type="button" aria-label="'+L('Close','Fermer')+'">×</button>';
  b.querySelector('button').onclick=()=>{tapped=null;card();draw()};
}
// ---------- Panel ----------
const total=()=>D.km.reduce((a,b)=>a+b),byKind=()=>{const o=[0,0,0,0,0];D.km.forEach((v,s)=>o[KIND[s]]+=v);return o};
const days=[['Sunday','dimanche'],['Monday','lundi'],['Tuesday','mardi'],['Wednesday','mercredi'],['Thursday','jeudi'],['Friday','vendredi'],['Saturday','samedi']];
const dayName=h=>{const d=Math.floor(h/24);return d===0?L('today','aujourd’hui'):d===-1?L('yesterday','hier'):d===1?L('tomorrow','demain'):L('on ','')+days[((W.weekday+d)%7+7)%7][fr?1:0]};
function now(){
  if(!W||!W.hours&&W.depth===null&&!W.temps.length)return '<div id="now" role="status"><p>'+(sky==='loading'?L('Checking today’s weather…','Lecture de la météo du jour…'):L('Today’s weather could not be loaded. The rest of the page works without it.','La météo du jour n’a pas pu être chargée. Le reste de la page fonctionne sans elle.'))+'</p></div>';
  const t0=VTWeather.now(W);
  const c=VTWeather.at(W,t0),x=c.x,deg=t=>(t<0?'−':'')+Math.abs(Math.round(t))+(fr?' °C':'°C'),last=W.snow.filter(s=>s.to<=t0&&s.cm>=VTWeather.rules.fresh).at(-1),next=W.snow.find(s=>s.to>t0&&s.cm>=VTWeather.rules.fresh);
  let t='';
  if(last){const end=last.to+VTWeather.clearing(last.cm);t=' '+L('The last '+num(last.cm)+' cm stopped '+dayName(last.to)+' at '+clock(last.to)+'. ','Les derniers '+num(last.cm)+' cm ont cessé '+dayName(last.to)+' à '+clock(last.to)+'. ')+(end<=t0?L('Both cities’ clearing times have passed.','Les délais des deux villes sont passés.'):L('Gatineau aims to be done '+dayName(end)+' by '+clock(end)+'.','Gatineau vise à finir '+dayName(end)+' avant '+clock(end)+'.'))}
  if(next)t+=' '+L('About '+num(next.cm)+' cm more is forecast.','Environ '+num(next.cm)+' cm de plus sont prévus.');
  const icy=c.ice||W.ice.find(i=>i.h>=t0-1&&i.h<t0+12),end=icy&&Math.max(...W.ice.map(i=>i.h))+1,seen=icy&&end<=t0;
  return '<div id="now"><b>'+(x?deg(x.t)+(x.feels!==null&&Math.abs(x.feels-x.t)>=3?L(', feels like ',', ressenti ')+deg(x.feels):'')+'. ':'')+(W.depth===null?'':W.depth?L(W.depth+' cm of snow on the ground.',W.depth+' cm de neige au sol.'):L('No snow on the ground.','Pas de neige au sol.'))+'</b>'+(t?'<p>'+t.trim()+'</p>':'')+
    (icy?'<p class="warn">'+(seen?L('Freezing rain fell in the last hours, and it has stayed below zero. Ice can cover paths that were cleared.','Il est tombé de la pluie verglaçante ces dernières heures et il a fait sous zéro depuis. La glace peut couvrir des sentiers déneigés.'):L('Freezing rain is possible until '+clock(end)+' '+dayName(end)+'. Ice can cover paths that were cleared.','Pluie verglaçante possible jusqu’à '+clock(end)+' '+dayName(end)+'. La glace peut couvrir des sentiers déneigés.'))+'</p>':'')+
    '<small>'+L('Read at '+clock(W.now)+'. Snow is measured at the Central Experimental Farm.','Relevé à '+clock(W.now)+'. La neige est mesurée à la Ferme expérimentale centrale.')+'<br>'+link('https://eccc-msc.github.io/open-data/licence/readme_'+L('en','fr')+'/',L('Data Source: Environment and Climate Change Canada','Source des données : Environnement et Changement climatique Canada'))+'</small></div>';
}
function clearing(){
  const all=D.km[0]+D.km[1]+D.km[2]+D.km[3],done=[0,1,2,3].reduce((a,s)=>a+(ready(s)?D.km[s]:0),0),g=gatineau();
  const row=(n,s)=>{const d=due(s),ok=after>=d;return '<li class="'+(ok?'done':'due')+'"><span>'+n+'</span><em>'+(ok?L('should be clear','devrait être fait'):L('in '+(d-after)+' h','dans '+(d-after)+' h'))+'</em></li>'};
  $('tally').innerHTML='<p class="big"><strong>'+num(done)+' km</strong><span>'+L('of the '+num(all)+' km on a winter clearing list should be clear','des '+num(all)+' km à déneiger l’hiver devraient être faits')+'</span></p>'+
    '<div class="bar" aria-hidden="true"><i style="width:'+done/all*100+'%;background:var(--clear)"></i><i style="width:'+(1-done/all)*100+'%;background:#f3cf7e"></i></div>'+
    '<ul class="when">'+row(L('Ottawa, winter bike network','Ottawa, réseau cyclable d’hiver'),1)+row(L('Gatineau, paths and streets','Gatineau, sentiers et rues'),0)+'</ul>'+
    '<p class="note">'+(cm===0?L('With no new snow, everything on the lists should be clear.','Sans nouvelle neige, tout ce qui est à déneiger devrait être fait.'):cm<START?L('Ottawa starts at 2.5 cm. Gatineau’s time is 12 hours.','Ottawa commence à 2,5 cm. Le délai de Gatineau est de 12 heures.'):cm>25?L('Over 25 cm, Gatineau warns that 24 hours may not be enough.','Au-delà de 25 cm, Gatineau prévient que 24 heures pourraient ne pas suffire.'):L('For '+cm+' cm: up to 4 hours in Ottawa, '+g+' hours in Gatineau.','Pour '+cm+' cm : jusqu’à 4 heures à Ottawa, '+g+' heures à Gatineau.'))+' '+L('These are targets. We found no public record of what was really cleared.','Ce sont des objectifs. Nous n’avons trouvé aucun relevé public de ce qui a vraiment été déneigé.')+'</p>';
  $('cm').value=cm;$('after').value=after;$('cmOut').textContent=cm+' cm';$('afterOut').textContent=after===0?L('just now','à l’instant'):after+' h';
  $('cm').setAttribute('aria-valuetext',cm+' cm');$('after').setAttribute('aria-valuetext',L(after+' hours',after+' heures'));
  $('play').textContent=playing?L('Stop','Arrêter'):L('▶ Play the day after','▶ Voir la suite');
}
function kinds(){
  const v=byKind(),names=NAMES(),about=ABOUT();
  $('kinds').innerHTML=names.map((n,i)=>'<li><button type="button" id="k'+i+'" data-kind="'+i+'" aria-expanded="'+(open===i)+'">'+swatch(i)+'<span>'+n+'</span><span>'+num(v[i])+' km</span></button>'+(open===i?about[i].map(p=>'<p>'+p+'</p>').join(''):'')+'</li>').join('');
}
const BIKES=()=>({town:L('City or hybrid','Ville ou hybride'),road:L('Road bike','Vélo de route'),electric:L('E-bike','Vélo électrique'),fat:L('Fat bike','Pneus larges')});
function pace(){
  const b=VTUtility.bikes[bike],t=[60*trip/b.pace,60*trip/b.pace/b.winter,60*trip/b.pace/b.winter/b.snow],max=60*trip/21/.65/.5;
  const rows=[[L('Dry summer day','Jour d’été au sec'),'#7fb8a4'],[L('Winter, cleared path','Hiver, sentier déneigé'),'var(--clear)'],[L('Fresh snow','Neige fraîche'),'var(--wait)']];
  $('chips').innerHTML=Object.entries(BIKES()).map(([k,n])=>'<button type="button" class="pill" id="b'+k+'" data-bike="'+k+'" aria-pressed="'+(k===bike)+'">'+n+'</button>').join('');
  $('trip').value=trip;$('tripOut').textContent=trip+' km';$('trip').setAttribute('aria-valuetext',trip+' km');
  $('pace').innerHTML=rows.map(([n,c],i)=>'<li><span>'+n+'</span><em>'+num(t[i])+' min</em><i style="--c:'+c+';width:'+Math.min(100,t[i]/max*100)+'%"></i></li>').join('');
}
const NEW=()=>[['Hull',L('Lac-des-Fées path, Gamelin to Scott','Sentier du Lac-des-Fées, Gamelin à Scott'),2600],['Gatineau',L('Sanscartier park, Main to Hurtubise','Parc Sanscartier, Main à Hurtubise'),1344],['Hull',L('Montclair, Rapibus to the Sentier de l’Île','Montclair, du Rapibus au sentier de l’Île'),900],['Aylmer',L('Robert-Stewart path, to Jockey','Sentier Robert-Stewart, jusqu’à Jockey'),740],['Gatineau',L('A.-Gibeault, Labrosse to Davidson','A.-Gibeault, Labrosse à Davidson'),530],['Masson',L('Progrès, Laurette-Routhier to Forteresse','Progrès, Laurette-Routhier à Forteresse'),365],['Gatineau',L('La Tire path, Grands-Jardins to Tire','Sentier de la Tire, Grands-Jardins à Tire'),360]];
const TIPS=()=>[[L('Tires','Pneus'),L('Studded tires for ice, wide ones for snow. Lower the pressure for grip, but stay above the minimum on the tire’s side.','Pneus cloutés pour la glace, larges pour la neige. Baissez la pression pour l’adhérence, sans passer sous le minimum indiqué sur le pneu.')],
  [L('Brakes','Freins'),L('Check them before every ride. Cables rust and parts freeze. Brake early and gently.','Vérifiez-les à chaque départ. Les câbles rouillent et des pièces figent. Freinez tôt et doucement.')],
  [L('Lights','Lumières'),L('White in front, red behind. It is dark by late afternoon. ','Blanche à l’avant, rouge à l’arrière. Il fait noir en fin d’après-midi. ')+link('./rules.html?lang='+L('en','fr')+'#lights',L('What the law asks','Ce que la loi exige'))],
  [L('Slippery spots','Endroits glissants'),L('Painted lines, metal covers, bridge joints and rails. Cross them straight and slowly.','Lignes peintes, plaques de métal, joints de pont et rails. Traversez-les droit et lentement.')],
  [L('Snowbanks','Bancs de neige'),L('Drivers cannot see you behind them. Make sure they have before you cross.','Les automobilistes ne vous voient pas derrière. Assurez-vous d’être vu avant de traverser.')],
  [L('Plows','Charrues'),L('Do not ride beside one or on a street being cleared. The blind spots are large.','Ne roulez pas à côté d’une charrue ni dans une rue qu’on déneige. Les angles morts sont grands.')],
  [L('After the ride','Après la sortie'),L('Wipe off the salt, dry the chain and oil it.','Enlevez le sel, asséchez la chaîne et huilez-la.')]];
function sources(){return '<details><summary>'+L('Where this comes from','D’où viennent ces données')+'</summary>'+[
  [L('Gatineau','Gatineau'),L('Winter network map, ','Carte du réseau d’hiver, ')+link('https://www.gatineau.ca/portail/default.aspx?p=guichet_municipal/mobilite_securite_stationnement/velo/velo_hivernal',L('winter cycling page','page du vélo d’hiver'))+L(' and ',' et ')+link('https://www.gatineau.ca/docs/guichet_municipal/administration_municipale/politiques_vision/politique_viabilite_hivernale.fr-CA.pdf',L('snow policy','politique de viabilité hivernale'))+L('. Under 15 cm: 12 hours. 15 to 25 cm: 16. Over 25 cm: 24.','. Moins de 15 cm : 12 heures. De 15 à 25 cm : 16. Plus de 25 cm : 24.')],
  ['Ottawa',L('Winter network map and ','Carte du réseau d’hiver et ')+link('https://ottawa.ca/en/parking-roads-and-travel/roads-sidewalks-and-pathways/snow-plowing-and-clearing/when-roads-and-sidewalks-get-plowed',L('plowing times','délais de déneigement'))+L('. The city can pause its times in a big storm.','. La Ville peut suspendre ses délais lors d’une grosse tempête.')],
  [L('National Capital Commission','Commission de la capitale nationale'),link('https://ncc-ccn.gc.ca/places/snow-removal-on-pathways',L('Cleared paths','Sentiers déneigés'))+L(' and ',' et ')+link('https://ncc-ccn.gc.ca/places/groomed-multi-use-winter-trails',L('groomed trails','sentiers damés'))+L('. The ends of the groomed trails were placed by hand from its descriptions, so they are approximate.','. Les bouts des sentiers damés ont été placés à la main d’après ses descriptions; ils sont approximatifs.')],
  [L('Distances','Distances'),L('A lane on each side of a street counts twice. Only what is on this map is counted.','Une bande de chaque côté d’une rue compte deux fois. Seul ce qui est sur cette carte est compté.')],
  [L('Times on the bike','Temps à vélo'),L('The planner’s own estimates, without stops. No study found measures speed by bike and kind of snow.','Les estimations du planificateur, sans les arrêts. Aucune étude trouvée ne mesure la vitesse par vélo et type de neige.')],
  [L('Advice','Conseils'),link('https://saaq.gouv.qc.ca/en/road-safety/modes-transportation/bicycle/winter','SAAQ')+L(' and Ville de Gatineau.',' et Ville de Gatineau.')],
  [L('Not known','Ce qu’on ne sait pas'),L('What was really cleared today, how icy it is, and what is closed. Check the ','Ce qui a vraiment été déneigé aujourd’hui, la glace et les fermetures. Voyez les ')+link('https://ncc-ccn.gc.ca/closures',L('NCC closures','fermetures de la CCN'))+L(', and call 3-1-1 in either city to report a path.',' et faites le 3-1-1 dans l’une ou l’autre ville pour signaler un sentier.')]
  ].map(([a,b])=>'<p><b>'+a+'</b>'+b+'</p>').join('')+'</details>'}
function panel(){
  const at=$('panel').scrollTop,slide=(id,max,step,label)=>'<div class="field"><label for="'+id+'"><span>'+label+'</span><output id="'+id+'Out" for="'+id+'"></output></label><input type="range" id="'+id+'" min="'+(id==='trip'?2:0)+'" max="'+max+'" step="'+step+'"></div>',share=Math.round((D.km[0]+D.km[1]+D.km[2]+D.km[3])/total()*100);
  $('panel').innerHTML='<h1>'+L('Winter riding','Rouler l’hiver')+'</h1><p class="lead">'+L('Which paths get cleared, how fast, and what to expect.','Quels sentiers sont déneigés, en combien de temps, et à quoi s’attendre.')+'</p>'+now()+
    '<section><h2>'+L('After a snowfall','Après une chute de neige')+'</h2>'+slide('cm',40,1,L('Snow that fell','Neige tombée'))+slide('after',26,1,L('Since it stopped','Depuis la fin'))+'<div id="tally"></div><p style="margin-top:12px"><button type="button" class="pill solid" id="play"></button></p></section>'+
    '<section><h2>'+L('What is on the map','Ce que montre la carte')+'</h2><p class="note">'+L('The cities aim to clear '+share+'% of the '+num(total())+' km of paths, lanes and shoulders on this map. Tap a kind to see it alone.','Les villes visent à déneiger '+share+' % des '+num(total())+' km de sentiers, de bandes et d’accotements de cette carte. Touchez un type pour le voir seul.')+'</p><ul class="kinds" id="kinds"></ul></section>'+
    '<section><h2>'+L('How long your ride takes','Combien de temps prend votre trajet')+'</h2><div class="chips" id="chips" role="group" aria-label="'+L('Your bike','Votre vélo')+'"></div>'+slide('trip',25,1,L('Your ride','Votre trajet'))+'<ul class="pace" id="pace"></ul><p class="note">'+L('Our estimates. Ride your route once on a quiet day to get your own.','Nos estimations. Faites votre trajet un jour tranquille pour connaître les vôtres.')+'</p></section>'+
    '<section><h2>'+L('Who rides in winter','Qui roule l’hiver')+'</h2><p class="note">'+L('Cyclists a day on the former rue Gamelin path in Gatineau:','Cyclistes par jour sur la piste de l’ancienne rue Gamelin, à Gatineau :')+'</p><ul class="stay"><li><strong>980</strong>'+L('in summer 2025','à l’été 2025')+'</li><li><strong>70</strong>'+L('last winter','l’hiver dernier')+'</li></ul><p class="note">'+L('The best winter there was 2023–2024, with 110 a day. ','Le meilleur hiver y a été 2023-2024, avec 110 par jour. ')+link('https://docweb.gatineau.ca/Doc-Web/masson/documents/pdf/CTDDS_2026-05-21_R%C3%A9seau%20cyclable%20hivernal.pdf',L('City counts','Comptages de la Ville'))+'</p></section>'+
    '<section><h2>'+L('New this winter in Gatineau','Nouveau cet hiver à Gatineau')+'</h2><p class="note">'+L('The city’s winter network grew by 30 km. These are the longest new links. Tap one to see it.','Le réseau d’hiver de la Ville a gagné 30 km. Voici les plus longs nouveaux liens. Touchez-en un pour le voir.')+'</p><ul class="new">'+NEW().map(([s,n,m],i)=>'<li><button type="button" id="n'+i+'" data-new="'+i+'"><span>'+n+'<small>'+s+'</small></span><span>'+(m/1000).toLocaleString(fr?'fr-CA':'en-CA',{minimumFractionDigits:1,maximumFractionDigits:1})+' km</span></button></li>').join('')+'</ul></section>'+
    '<section><h2>'+L('Before you leave','Avant de partir')+'</h2><ul class="tips">'+TIPS().map(([a,b])=>'<li><b>'+a+'</b>'+b+'</li>').join('')+'</ul></section>'+sources();
  clearing();kinds();pace();
  $('cm').oninput=e=>{stop();cm=+e.target.value;change()};$('after').oninput=e=>{stop();after=+e.target.value;change()};$('trip').oninput=e=>{trip=+e.target.value;pace()};
  $('play').onclick=()=>playing?(stop(),clearing()):play();$('panel').scrollTop=at;words();
}
function change(){if(season!=='winter'){season='winter';words()}clearing();card();draw()}
const stop=()=>{clearInterval(playing);playing=0};
function play(){const end=Math.min(26,due(0)+1);if(cm===0)cm=10;after=0;if(innerWidth<=820)stage.scrollIntoView({behavior:'smooth'});if(matchMedia('(prefers-reduced-motion:reduce)').matches){after=end;change();return}
  playing=setInterval(()=>{after++;if(after>=end)stop();change()},420);change()}
// The lists are drawn again after a press, so the pressed button gets its focus back.
$('panel').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.kind){open=open===+d.kind?null:+d.kind;season='winter';kinds();words();draw();$('k'+d.kind).focus({preventScroll:true})}
  else if(d.bike){bike=d.bike;pace();$('b'+bike).focus({preventScroll:true})}
  else if(d.new){stop();const list=D.lines.filter(l=>l.fresh===+d.new+1),b=list.reduce((a,{b})=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])],[1e9,1e9,-1e9,-1e9]);
    tapped=Object.assign([list[0][0]],{all:list,i:+d.new});open=null;season='winter';kinds();words();clearing();fit([b[0]-250,b[1]-250,b[2]+250,b[3]+250]);card();draw();if(innerWidth<=820)stage.scrollIntoView({behavior:'smooth'})}});
function words(){
  document.title=L('Winter riding','Rouler l’hiver')+' · VéloTempo';
  $('tools').setAttribute('aria-label',L('Season','Saison'));$('tools').innerHTML=[['summer',L('Summer','Été')],['winter',L('Winter','Hiver')]].map(([k,n])=>'<button type="button" id="s'+k+'" data-season="'+k+'" aria-pressed="'+(k===season)+'">'+n+'</button>').join('');
  $('hint').textContent=season==='summer'?L('Every path, lane and shoulder','Tous les sentiers, bandes et accotements'):L('Tap a line to see who clears it','Touchez une ligne pour savoir qui la déneige');
  $('zin').setAttribute('aria-label',L('Zoom in','Agrandir'));$('zout').setAttribute('aria-label',L('Zoom out','Réduire'));$('zfit').setAttribute('aria-label',L('Whole map','Toute la carte'));
  $('credit').textContent=innerWidth<=820?'© OpenStreetMap · Gatineau · Ottawa · '+L('NCC','CCN'):L('© OpenStreetMap contributors · Ville de Gatineau · City of Ottawa · NCC','© contributeurs d’OpenStreetMap · Ville de Gatineau · Ville d’Ottawa · CCN');
}
$('tools').onclick=e=>{const b=e.target.closest('button');if(!b)return;season=b.dataset.season;stop();words();$('s'+season).focus({preventScroll:true});clearing();card();draw()};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&tapped){tapped=null;card();draw()}});
$('language').onclick=()=>{fr=!fr;VTNav.sync(fr);words();if(D){panel();card();draw()}};
words();
load().catch(e=>{$('wait').textContent=L('The map could not be loaded. Reload the page.','La carte n’a pas pu être chargée. Rechargez la page.');console.error(e)});
}
