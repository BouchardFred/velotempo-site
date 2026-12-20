// Match the complete ordered VOIE_PUBLIQUE line in local decimetres,
// independent of camera direction and any automatic continuation of the ride.
// Montagne 2754, 2750 and 2726. The two builds store different vertices for 2726.
const VTCityRoadNote=(()=>{
 const montagne=new Set([
   '173084,105438 173062,105560',
   '173062,105560 172976,105882',
   '172976,105882 172959,105935 172924,106024 172882,106109 172832,106190 172830,106193 172828,106197 172826,106200 172786,106254 172744,106306 172697,106355 172478,106562 172261,106768 172008,107027 171487,107540 171265,107775 171181,107859 171096,107942 171010,108023 170933,108091 170856,108157 170777,108223 170697,108287 170615,108350 170532,108411 170145,108700 169833,108928 169577,109099',
   '172976,105882 172924,106024 172882,106109 172826,106200 172744,106306 172261,106768 172008,107027 171487,107540 171265,107775 171096,107943 170856,108157 170615,108350 169833,108928 169577,109099'
 ]);
 // Pink through lanes only. Westbound 7511 (both builds), 2749 and
 // 2763. Eastbound 2762 and 2753. Link 2746 has its own alignment.
 const pinkWest=new Set([
   '176944,106013 174352,105723 173901,105672 173444,105612',
   '176944,106013 173901,105672 173444,105612',
   '173444,105612 173062,105560',
   '173062,105560 171819,105337'
 ]);
 const pinkEast=new Set([
   '171825,105220 172456,105308 173084,105438',
   '173084,105438 174966,105665 176275,105814 176959,105884'
 ]);
 // Maloney Est from Main to Napoléon-Groulx. The city splits the
 // carriageways at different points, including a branch to Notre-Dame.
 const maloneyEast=new Set([
   '272196,148688 272395,148708 272726,148753 273055,148809 273381,148878',
   '273381,148878 274222,149044',
   '274222,149044 274640,149123',
   '274640,149123 275241,149211',
   '275241,149211 275992,149293',
   '275992,149293 276715,149358',
   '276715,149358 277444,149412'
 ]);
 const maloneyWest=new Set([
   '277437,149492 276709,149432',
   '276709,149432 275986,149369',
   '275986,149369 275235,149285',
   '275235,149285 274609,149196',
   '274609,149196 274214,149136',
   '274214,149136 272718,148863 272171,148783'
 ]);
 // Lorrain 2425 south of Maloney Est. Both builds keep the endpoints.
 const lorrainSouth=new Set([
   '309683,151661 309551,152203 309543,152250 309539,152299 309540,152347',
   '309683,151661 309551,152203 309539,152299 309540,152347'
 ]);
 // 7016, 6998, 6961 and 6929 north of Maloney Est. Exclude 6907 beyond Beauchamp.
 const lorrainNorth=new Set([
   '309593,152514 309690,153501',
   '309690,153501 309734,153953 309740,154087 309742,154222 309739,154356 309725,154617',
   '309690,153501 309734,153953 309740,154087 309739,154356 309725,154617',
   '309725,154617 309700,154842 309666,155060 309629,155276 309587,155492 309527,155780',
   '309725,154617 309700,154842 309666,155060 309629,155276 309527,155780',
   '309527,155780 309305,156862 309281,156979 309255,157097 309225,157213 309194,157321 309160,157429 309124,157536 309091,157638',
   '309527,155780 309255,157097 309194,157321 309091,157638'
 ]);
 // La Vérendrye Ouest 6713. The public line has two fewer points near Paquette.
 const verendryeEastbound=new Set([
   '267134,167153 267154,167160 267173,167167 267193,167174 267517,167268 267847,167339 268180,167389 270642,167618',
   '267134,167153 267193,167174 267517,167268 267847,167338 268180,167389 270642,167618'
 ]);
 return ({layer,type,name,ps},lang)=>{
   if(layer!==0)return '';
   const key=ps.map(([x,y])=>Math.round(x*10)+','+Math.round(y*10)).join(' ');
   if(name==='Boulevard La Vérendrye Ouest'&&type===4){
     // 8138 westbound. The path has its own line in the cycling layer.
     if(key==='270646,167729 268144,167512 267799,167452 267458,167377 267120,167286')return lang==='fr'
       ?'Vers l’ouest, de la rue Main à la rue Paquette, la Ville indique une limite de 70 km/h. La piste polyvalente longe la chaussée à droite, du côté nord.'
       :'Westbound from Rue Main to Rue Paquette, the city lists a 70 km/h limit. A separate shared path runs to the right, on the north side.';
     if(verendryeEastbound.has(key))return lang==='fr'
       ?'Vers l’est, de la rue Paquette à la rue Main, la Ville indique une limite de 70 km/h. La piste polyvalente se trouve de l’autre côté du boulevard, au nord des deux chaussées.'
       :'Eastbound from Rue Paquette to Rue Main, the city lists a 70 km/h limit. The shared path is across the boulevard, north of both carriageways.';
   }
   if(name==='Boulevard Lorrain'){
     if(type===2&&lorrainSouth.has(key))return lang==='fr'
       ?'Entre la rue Notre-Dame et le boulevard Maloney Est, le règlement municipal indique une limite de 40 km/h. Des entrées donnent sur les deux côtés du boulevard Lorrain.'
       :'Between Rue Notre-Dame and Boulevard Maloney Est, the city bylaw lists a 40 km/h limit. Driveways open onto both sides of Boulevard Lorrain.';
     // 1625 joins the two signalized carriageways. Neither approach limit carries over.
     if(type===3&&key==='309540,152347 309593,152514')return lang==='fr'
       ?'Aux feux, le boulevard Lorrain traverse les deux chaussées du boulevard Maloney Est. Des passages piétons traversent Maloney de chaque côté de Lorrain.'
       :'At the lights, Boulevard Lorrain crosses both carriageways of Boulevard Maloney Est. Crosswalks span Maloney on each side of Lorrain.';
     if(type===3&&lorrainNorth.has(key))return lang==='fr'
       ?'Du boulevard Maloney Est à la rue Beauchamp, la Ville indique une limite de 50 km/h. Le trottoir longe le côté ouest. Un passage piéton à bandes traverse Lorrain juste au sud de la rue Dumais.'
       :'From Boulevard Maloney Est to Rue Beauchamp, the city lists a 50 km/h limit. The sidewalk runs along the west side. A striped crosswalk spans Lorrain just south of Rue Dumais.';
   }
   // Cook 3981 only. By-law 303-2007, art. 2(3°) h) and i), changes at Vanier.
   if(name==='Chemin Cook'&&type===1&&
      key==='139311,118833 142709,119178 145094,119408 149060,119751 150861,119917 152775,120057 152883,120099')
     return lang==='fr'
       ?'Entre le chemin Vanier et le chemin de la Montagne, le règlement municipal indique une limite de 60 km/h. La route compte une voie par sens et des entrées des deux côtés.'
       :'Between Chemin Vanier and Chemin de la Montagne, the city bylaw lists a 60 km/h limit. The road has one lane each way and driveways on both sides.';
   if(name==='Boulevard Maloney Est'&&type===4){
     if(maloneyEast.has(key))return lang==='fr'
       ?'Vers l’est, de la rue Main à la rue Napoléon-Groulx, la Ville indique une limite de 50 km/h. À la bifurcation, la piste du côté sud suit la rue Notre-Dame.'
       :'Eastbound from Rue Main to Rue Napoléon-Groulx, the city lists a 50 km/h limit. At the fork, the path on the south side follows Rue Notre-Dame.';
     if(maloneyWest.has(key))return lang==='fr'
       ?'Vers l’ouest, de la rue Napoléon-Groulx à la rue Main, la Ville indique une limite de 50 km/h. Un passage piéton à bandes traverse le boulevard juste avant la rue East.'
       :'Westbound from Rue Napoléon-Groulx to Rue Main, the city lists a 50 km/h limit. A striped crosswalk spans the boulevard just before Rue East.';
   }
   if(name==='Chemin Pink'&&type===4){
     if(pinkWest.has(key))return lang==='fr'
       ?'Vers l’ouest, de la rue de la Sapinière à la rue de la Gravité, la Ville indique une limite de 50 km/h. La voie de virage à droite vers le chemin de la Montagne se sépare avant les feux.'
       :'Westbound from Rue de la Sapinière to Rue de la Gravité, the city lists a 50 km/h limit. The right turn onto Chemin de la Montagne branches off before the lights.';
     if(pinkEast.has(key))return lang==='fr'
       ?'Vers l’est, de la rue de la Gravité à la rue de la Sapinière, la Ville indique une limite de 50 km/h. À la rue de la Gravité, le sentier du côté sud bifurque vers la rue des Conifères.'
       :'Eastbound from Rue de la Gravité to Rue de la Sapinière, the city lists a 50 km/h limit. At Rue de la Gravité, the path on the south side bends toward Rue des Conifères.';
   }
   if(type!==2||name!=='Chemin de la Montagne'||!montagne.has(key))return '';
   return lang==='fr'
     ?'Entre le chemin Pink et la rue de la Brise, la Ville indique une limite de 50 km/h dans les deux sens. Juste après les feux, les véhicules qui tournent à droite depuis le chemin Pink rejoignent la voie en direction nord.'
     :'The city lists a 50 km/h limit in both directions between Chemin Pink and Rue de la Brise. Just past the lights, vehicles turning right from Chemin Pink merge into the northbound lane.';
 };
})();
if(typeof module!=='undefined')module.exports=VTCityRoadNote;
else (async()=>{
'use strict';
const $=id=>document.getElementById(id),params=new URLSearchParams(location.search);
const fr=params.get('lang')==='fr',lang=fr?'fr':'en',tr=(en,frText)=>fr?frText:en;
const {area,overlaps,geo,project,normalize,dist}=VTCity;
const types=tr(['Local road','Collector road','Collector road','Arterial road','Arterial road','Motorway','Road','Sidewalk','Shared trail','Shared path','Cycle path','Painted bike lane','On-street cycle path','Paved shoulder','Signed cycle route','Connector'],
 ['Rue locale','Collectrice secondaire','Collectrice principale','Artère secondaire','Artère principale','Autoroute','Voie publique','Trottoir','Sentier polyvalent','Piste polyvalente','Piste cyclable','Bande cyclable','Piste cyclable sur rue','Accotement asphalté','Chaussée désignée','Jointure']);
const districts=[['Aylmer',-75.845,45.395],['Hull',-75.709,45.44],['Gatineau',-75.65,45.481],['Masson-Angers',-75.42537,45.54328],['Buckingham',-75.412,45.59]];
const spots=[['Jacques-Cartier',-75.699,45.4568],...districts];
const canvas=$('bridgeCanvas'),map=$('areaMap'),ctx=map.getContext('2d'),search=$('streetName');
const label=(id,t)=>{$(id).title=t;$(id).setAttribute('aria-label',t)};
const sceneNames=tr(['Road','Sidewalk','Cycling'],['Rue','Trottoir','Vélo']);
const palette=['#5a7687','#b16921','#00866a'];
const instructions=tr('Tap a line to preview it. Pinch or double-tap to zoom.','Touchez une ligne pour l’explorer. Pincez ou touchez deux fois pour zoomer.');
$('kicker').textContent=tr('Gatineau · 3D explorer','Gatineau · Explorateur 3D');
$('message').textContent=tr('Loading street map…','Chargement du plan…');
$('back').textContent=tr('← Featured streets','← Rues en vedette');$('back').search='?lang='+lang;
$('language').onclick=()=>{params.set('lang',fr?'en':'fr');location.search=params.toString()};
let db;
try{db=await VTCity.load()}catch(err){
 $('message').textContent=tr('The map could not load. Refresh the page or open the featured streets.','Le plan n’a pas pu être chargé. Actualisez la page ou ouvrez les rues en vedette.');
 return;
}
$('rider').textContent=tr('Street level','Au sol');$('above').textContent=tr('Overview','Vue aérienne');
$('restore').textContent=tr('↺ Reset','↺ Réinitialiser');
$('reverse').textContent=tr('⇄ Reverse view','⇄ Sens inverse');
$('overlayText').textContent=tr('Show trace','Voir le tracé');
search.placeholder=tr('Find a street','Rechercher une rue');label('streetName',search.placeholder);
label('bridgeCanvas',tr('Drag or use the arrow keys to look around','Glissez ou utilisez les flèches pour tourner la vue'));
label('areaMap',tr('Drag to pan, tap to select. Use arrows and Enter with a keyboard.','Glissez pour déplacer, touchez pour choisir. Au clavier, flèches et Entrée.'));
label('distance',tr('Position in metres','Position en mètres'));label('zin',tr('Zoom in','Agrandir'));label('zout',tr('Zoom out','Réduire'));label('locate',tr('Centre on camera','Centrer sur la caméra'));
label('district',tr('Jump to a sector','Aller à un secteur'));
$('district').add(new Option(tr('Jump to a sector…','Aller à un secteur…'),''));
for(const [i,[name]] of spots.entries())$('district').add(new Option(name,String(i)));
$('district').add(new Option(tr('Whole city','Toute la ville'),'all'));
$('about').textContent=tr('Map sources and coverage','Sources et couverture de la carte');
$('caveat').textContent=tr('Automatic preview. Widths, trees, markings and building details are estimates. Always check access and current conditions.','Aperçu automatique. Les largeurs, arbres, marquages et détails des bâtiments sont estimés. Vérifiez les accès et les conditions sur place.');
const city=id=>'https://www.gatineau.ca/portail/default.aspx?id='+id+'&amp;p=publications_cartes_statistiques_donnees_ouvertes/donnees_ouvertes/jeux_donnees/details';
$('source').innerHTML='<a href="'+city(872107914)+'">Ville de Gatineau</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
const [roads,walks,cycles]=db.counts.map(x=>x.toLocaleString(fr?'fr-CA':'en-CA'));
$('counts').textContent=tr('The December 2026 snapshot contains '+roads+' road records, '+walks+' sidewalks and '+cycles+' cycling records, including connectors. Planned, unfinished, unclassified and hiking features are omitted from the cycling layer.',
 'L’instantané de décembre 2026 compte '+roads+' tronçons routiers, '+walks+' trottoirs et '+cycles+' éléments cyclables, dont des jointures. Les projets, travaux, éléments non classés et sentiers de randonnée sont exclus de la couche cyclable.');
$('geometry').textContent=tr('The camera follows map lines for up to 220 m. Nearby lines can connect automatically. Travel direction, grade changes, bridges and underpasses are unverified. The model is flat. Map lines can overlap. Street View may show a nearby road, especially beside a path. Google receives the viewpoint only when you open the link.',
 'La caméra suit des lignes cartographiques sur 220 m au maximum. Les lignes proches peuvent être raccordées automatiquement. Le modèle est plat. Le sens de circulation, les pentes et les passages dénivelés ne sont pas vérifiés. Les tracés peuvent se chevaucher. Street View peut afficher une rue voisine. Google reçoit le point de vue à l’ouverture du lien.');
$('sourcesList').innerHTML=tr('Simplified municipal geometry','Géométrie municipale simplifiée')+' · '+[872107914,1485981839,906945613].map((id,i)=>'<a href="'+city(id)+'">'+sceneNames[i]+'</a>').join(' / ')+'<br>'+tr('Partial building and water coverage','Couverture partielle des bâtiments et plans d’eau')+' · © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> · <a href="https://download.bbbike.org/osm/bbbike/Ottawa/">BBBike Ottawa</a> · <a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL 1.0</a>';
$('sourcesList').innerHTML+='<br><a href="https://docweb.gatineau.ca/Doc-Web/masson/reglements.asp?id=236">'+
 tr('Gatineau speed limits · By-law 303-2007','Limites de vitesse à Gatineau · Règlement 303-2007')+'</a>';
$('sourcesList').innerHTML+='<br>'+tr('Street and path details were cross-checked against aerial imagery from 9 November 2024.','Les détails sur les rues et les pistes ont été vérifiés à l’aide de photos aériennes du 9 novembre 2024.')+
    ' © Gouvernement du Québec · Orthomosaïque Outaouais (20 cm)';
let layer=[0,1,2].includes(Number(params.get('layer')))&&params.has('layer')?Number(params.get('layer')):2;
let contextBuildings=[];
let focus=project(spots[0].slice(1)),scale=.84,section,scene,render,serial=0,playing=false,last=0,frame=0,drag=null;
const state={position:0,overview:false,yaw:0,tilt:0};
const ride=VTRide.controls(tr,()=>play(false));
const current=()=>section.track.sample(state.position);
const mapPoint=([x,z])=>[map.clientWidth/2+(x-focus[0])*scale,map.clientHeight/2-(z-focus[1])*scale];
const world=([x,y])=>[focus[0]+(x-map.clientWidth/2)/scale,focus[1]-(y-map.clientHeight/2)/scale];
let backing=document.createElement('canvas');
function mapBase(){
 const w=map.clientWidth,h=map.clientHeight,dpr=Math.min(devicePixelRatio,2);
 if(!w||!h)return;
 map.width=backing.width=Math.round(w*dpr);map.height=backing.height=Math.round(h*dpr);
 const g=backing.getContext('2d');g.scale(dpr,dpr);
 const box=[...world([0,h]),...world([w,0])];
 const ways=scale<.04?db.all:db.index.get(box);
 const path=ps=>{g.moveTo(...mapPoint(ps[0]));for(let i=1;i<ps.length;i++)g.lineTo(...mapPoint(ps[i]))};
 g.fillStyle='#e8eee2';g.fillRect(0,0,w,h);
 g.fillStyle='#b3d9e2';
 for(const f of db.water)if(overlaps(f.box,box)){g.beginPath();f.rings.forEach(path);g.fill('evenodd')}
 g.lineJoin=g.lineCap='round';
 for(const l of [0,1,2,layer]){
   if(scale<.13&&l===1&&layer!==1)continue;
   g.beginPath();
   for(const obj of ways)if(obj.layer===l)path(obj.ps);
   g.lineWidth=Math.min(l===layer?5:3.6,Math.max(.6,scale*(l===0?6:3)));
   if(l===layer&&scale>.15)g.lineWidth=Math.max(2.8,g.lineWidth);
   g.strokeStyle=l===layer?palette[l]:['#acb8b9','#c8945f','#58ac93'][l];
   g.globalAlpha=l===layer?.91:.62;g.stroke();
 }
 g.globalAlpha=1;
 if(section){
   g.beginPath();path(section.track.points);
   g.strokeStyle='white';g.lineWidth=8;g.stroke();g.strokeStyle='#063e37';g.lineWidth=4.8;g.stroke();
 }
 const text=(s,x,y)=>{g.lineWidth=3.5;g.strokeStyle='#fffffff2';g.strokeText(s,x,y);g.fillStyle='#223b42';g.fillText(s,x,y)};
 g.font='600 12px system-ui';g.textAlign='center';
 if(scale<.065){
   for(const [name,lng,lat] of districts){const [x,y]=mapPoint(project([lng,lat]));text(name,Math.min(w-47,Math.max(31,x)),Math.max(16,y-6))}
 }else{
   const labels=[];
   for(const f of ways.filter(w=>w.name).sort((a,b)=>b.type-a.type)){
     const line=db.path(f),at=line.near(focus);
     const [x,y]=mapPoint(line.sample(at));
     if(x<33||x>w-33||y<17||y>h-11||labels.some(a=>a[0]===f.name||Math.hypot(x-a[1],y-a[2])<106))continue;
     const p=line.sample(at-4),q=line.sample(at+4);
     let a=Math.atan2(p[1]-q[1],q[0]-p[0]);if(Math.abs(a)>Math.PI/2)a+=Math.PI;
     g.save();g.translate(x,y);g.rotate(a);text(f.name,0,-9);g.restore();labels.push([f.name,x,y]);
   }
 }
 const unit=[10000,5000,2000,1000,500,200,100,50,25,10,5].find(k=>k*scale<94)||5;
 $('scale').style.width=unit*scale+'px';$('scale').textContent=unit>=1000?unit/1000+' km':unit+' m';
 marker();
}
function marker(){
 if(!map.width||!section||!scene)return;
 ctx.drawImage(backing,0,0);
 ctx.save();ctx.scale(map.width/map.clientWidth,map.height/map.clientHeight);ctx.translate(...mapPoint(current()));
 const dir=scene.camera({...state,overview:false,yaw:state.overview?0:state.yaw}).forward;
 ctx.rotate(Math.atan2(dir[0],dir[2]));ctx.beginPath();ctx.moveTo(0,-13);ctx.lineTo(8,8);ctx.lineTo(0,5);ctx.lineTo(-8,8);ctx.closePath();ctx.lineWidth=2.5;ctx.strokeStyle='white';ctx.fillStyle='#f17430';ctx.fill();ctx.stroke();ctx.restore();
}
function paint(){
 if(frame||!render)return;
 frame=requestAnimationFrame(t=>{
   frame=0;
   const L=section.track.length;
   if(playing){
     state.position=Math.min(L,state.position+ride.advance(last?t-last:0));last=t;
     if(state.position>=L)play(false);else paint();
   }
   const camera=scene.camera(state);
   ride.update(geo(current()),state.overview?scene.camera({position:state.position}).forward:camera.forward);
   $('distance').value=Math.round(state.position);$('progress').value=Math.round(state.position)+' / '+Math.round(L)+' m';
   render(camera,playing||!!drag,$('visibility').checked);marker();
 });
}
function play(on){
 playing=on;last=0;
 if(on&&state.position>=section.track.length-.01)state.position=0;
 $('play').textContent=playing?'Ⅱ  Pause':tr('▶  Play','▶  Lecture');paint();
}
function angle(above){
 state.overview=above;state.yaw=state.tilt=0;
 $('above').setAttribute('aria-pressed',above);$('rider').setAttribute('aria-pressed',!above);paint();
}
async function select(hit,reverse=false,at=null,zoom=true){
 if(!hit){$('notice').textContent=tr('No matching line here. Zoom out or try another layer.','Aucun tracé ici. Dézoomez ou essayez une autre couche.');return}
 const turn=++serial;
 play(false);
 const sel=db.section(hit,reverse);
 const buildings=await db.buildings(sel.center);
 if(turn!==serial)return;
 const model=VTCityScene.make(db,sel,buildings);
 if(render)render.dispose();
 contextBuildings=buildings;section=sel;scene=model;render=makeViewer(canvas,scene.mesh,scene.base);
 const {obj,point}=hit;
 layer=obj.layer;
 $('message').textContent=VTCityRoadNote(obj,lang);
 for(const button of $('layers').children)button.setAttribute('aria-pressed',layer===+button.dataset.layer);
 const near=obj.name||db.nearest(point,0,170)?.obj.name;
 const heading=obj.name||(near?tr('Near ','Près de ')+near:types[obj.type]);
 $('title').textContent=heading;document.title=heading+' · VéloTempo';
 $('feature').textContent=types[obj.type]+' · '+tr('Estimate','Estimation');
 $('notice').textContent=instructions+(scene.buildings?'':tr(' Building data unavailable here.',' Bâtiments indisponibles ici.'));
 state.position=Math.max(0,Math.min(section.track.length,at??section.at));
 $('distance').max=Math.round(section.track.length);
 focus=zoom?sel.center:current();scale=zoom?Math.min(1.3,Math.min(map.clientWidth,map.clientHeight)/290):Math.max(.46,scale);
 angle(state.overview);play(false);mapBase();
}
for(const b of $('layers').children){
 const l=+b.dataset.layer;b.textContent=sceneNames[l];
 b.onclick=async()=>{
   const hit=db.nearest(current(),l,450);
   await select(hit);
   if(hit&&hit.d>35)$('notice').textContent=tr('Nearest matching line is ','Le tracé le plus proche est à ')+Math.round(hit.d)+' m. '+instructions;
 };
}
$('district').onchange=e=>{
 const v=e.target.value;e.target.value='';
 if(v==='all'){focus=[29000,15500];scale=Math.min(map.clientWidth/48000,map.clientHeight/27200);mapBase()}
 else if(v!==''){
   search.value='';
   const p=project(spots[+v].slice(1));
   select(db.nearest(p,layer,950)||db.nearest(p,2,1600)||db.nearest(p,1,1600));
 }
};
function choose(street){
 const mid=street.ways.reduce((b,a)=>db.path(a).length>db.path(b).length?a:b);
 const p=db.path(mid).sample(db.path(mid).length/2);
 $('matches').hidden=true;search.value=street.name;
 select(db.nearest(p,0,2,street.ways));
}
function matches(){
 const q=normalize(search.value);if(!q)return [];
 return db.streets.filter(a=>a.key.includes(q)).sort((a,b)=>Number(b.key===q)-Number(a.key===q)||a.key.indexOf(q)-b.key.indexOf(q)||a.key.length-b.key.length).slice(0,8);
}
search.onfocus=()=>search.select();
search.oninput=()=>{
 const list=matches(),panel=$('matches');panel.replaceChildren();panel.hidden=!search.value;
 for(const s of list){const b=document.createElement('button');b.textContent=s.name;b.onclick=()=>choose(s);panel.append(b)}
 if(!list.length)panel.textContent=tr('No streets found.','Aucune rue trouvée.');
};
$('search').onsubmit=e=>{e.preventDefault();const s=matches()[0];if(s)choose(s);else search.oninput()};
document.addEventListener('click',e=>{if(!$('find').contains(e.target))$('matches').hidden=true});
$('find').onkeydown=e=>{if(e.key==='Escape')$('matches').hidden=true;if(e.key==='ArrowDown'&&e.target===search){e.preventDefault();$('matches').querySelector('button')?.focus()}};
let mapFrame=0;
function repaintMap(){
 if(!mapFrame)mapFrame=requestAnimationFrame(()=>{mapFrame=0;mapBase()});
}
const gestures=VTMapInput.bind(map,{
 move(from,to,ratio){
   const centre=[map.clientWidth/2,map.clientHeight/2];
   const next=Math.min(6,Math.max(map.clientWidth/52000,scale*ratio));
   focus=VTMapInput.reframe(focus,centre,from||centre,to||centre,scale,next,-1);
   scale=next;repaintMap();
 },
 end:repaintMap,
 tap(pixel){
   search.value='';
   select(db.nearest(world(pixel),layer,Math.min(2600,Math.max(45,24/scale))),false,null,scale<.2);
 }
});
$('zin').onclick=()=>gestures.zoom(1);$('zout').onclick=()=>gestures.zoom(-1);
$('locate').onclick=()=>{gestures.cancel();focus=current();scale=1;mapBase()};
map.onkeydown=e=>{
 if(['+','=','-'].includes(e.key)){e.preventDefault();gestures.zoom(e.key==='-'?-1:1);return}
 if(e.key==='Home'){e.preventDefault();$('locate').click();return}
 if(e.key==='Enter')return select(db.nearest(focus,layer,500));
 if(!e.key.startsWith('Arrow'))return;
 e.preventDefault();focus=[focus[0]+(e.key==='ArrowRight'?45:e.key==='ArrowLeft'?-45:0)/scale,focus[1]+(e.key==='ArrowUp'?45:e.key==='ArrowDown'?-45:0)/scale];mapBase();
};
$('play').onclick=()=>play(!playing);$('visibility').onchange=paint;$('above').onclick=()=>angle(true);$('rider').onclick=()=>angle(false);
$('restore').onclick=()=>{play(false);state.position=0;angle(false);focus=section.center;mapBase()};
$('reverse').onclick=()=>{
 play(false);
 const L=section.track.length;
 section.track=VTCorridors.curve(section.track.points.slice().reverse());
 section.reverse=!section.reverse;
 scene=VTCityScene.make(db,section,contextBuildings);
 render.dispose();render=makeViewer(canvas,scene.mesh,scene.base);
 state.position=L-state.position;angle(state.overview);paint();
};
$('distance').oninput=()=>{play(false);state.position=+$('distance').value===Math.round(section.track.length)?section.track.length:+$('distance').value;paint()};
function turn(x,y){state.yaw+=x;state.tilt=Math.max(-1,Math.min(1,state.tilt+y));paint()}
canvas.onpointerdown=e=>{if(e.isPrimary){canvas.setPointerCapture(e.pointerId);drag=e}};
canvas.onpointermove=e=>{if(drag&&e.isPrimary){turn((drag.clientX-e.clientX)*.006,(e.clientY-drag.clientY)*.005);drag=e}};
canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=()=>{drag=null;paint()};
canvas.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();turn(e.key==='ArrowLeft'?-.14:e.key==='ArrowRight'?.14:0,e.key==='ArrowUp'?.08:e.key==='ArrowDown'?-.08:0)}};
$('language').onclick=()=>{
 if(!section)return;
 const [x,y]=geo(current());
 location.search=new URLSearchParams({lang:fr?'en':'fr',lng:x,lat:y,layer,dir:+section.reverse,above:+state.overview});
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)play(false)});
window.addEventListener('resize',()=>{mapBase();paint()});
$('cityUI').hidden=false;
const p=project([+params.get('lng'),+params.get('lat')]);
const hit=params.has('lng')&&params.has('lat')&&p.every(Number.isFinite)&&p[0]>0&&p[0]<56000&&p[1]>0&&p[1]<30000?db.nearest(p,layer,900):null;
state.overview=params.get('above')==='1';
await select(hit||db.nearest(focus,layer),params.get('dir')==='1');
})();
