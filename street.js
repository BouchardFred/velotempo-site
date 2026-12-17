(()=>{
'use strict';
const $=id=>document.getElementById(id),params=new URLSearchParams(location.search);
const fr=params.get('lang')==='fr',tr=(en,frText)=>fr?frText:en,lang=tr('en','fr');
$('exploreCity').textContent=tr('Explore Gatineau →','Explorer Gatineau →');
$('exploreCity').search='?lang='+lang;
const names={
  aberdeen:tr('Lady-Aberdeen Bridge','Pont Lady-Aberdeen'),
  quay:tr('Jacques-Cartier waterfront','Berges de Jacques-Cartier'),
  antoine:tr('Saint-Antoine entrances','Accès sur Saint-Antoine'),
  louis:tr('Saint-Louis crossing','Traversée de Saint-Louis'),
  paiement:'Maloney × Paiement',
  driveway:tr('Driveway demonstration','Démonstration de sortie')
};
const id=Object.hasOwn(names,params.get('scene'))?params.get('scene'):'aberdeen';
const driveway=id==='driveway',route=id==='quay'?2:id==='antoine'||driveway?1:params.get('route')==='2'?2:1;
const link=key=>'./scene3d.html?lang='+lang+'&scene='+key+'&route='+(key==='quay'?2:key==='antoine'||key==='driveway'?1:route);
$('pickLabel').textContent=tr('Location','Lieu');
for(const key in names)$('places').add(new Option(names[key],key,false,key===id));
$('places').onchange=()=>location.assign(link($('places').value));
$('eyebrow').textContent=tr('3D streets · Gatineau','Rues en 3D · Gatineau');
$('heading').textContent=names[id];
document.title=names[id]+' · VéloTempo';
$('driveway').hidden=!driveway;$('bridge').hidden=id!=='aberdeen';
const changeLanguage=()=>{params.set('lang',fr?'en':'fr');location.search=params.toString()};
$('language').onclick=changeLanguage;
const related={aberdeen:['quay','antoine','louis','paiement'],quay:['aberdeen','antoine','louis'],antoine:['driveway','quay','aberdeen'],driveway:['antoine','quay'],louis:['paiement','quay'],paiement:['louis','quay']};
$('also').setAttribute('aria-label',tr('Explore more streets','Explorer d’autres rues'));
$('also').innerHTML='<h3>'+tr('Explore more','À explorer')+'</h3>'+related[id].map(key=>'<a href="'+link(key)+'">'+names[key]+' →</a>').join('');
if(driveway)return;
if(id!=='aberdeen'){
  $('corridor').hidden=false;
  mountCrossing({id,$,params,fr,tr,lang,route,changeLanguage});
  return;
}
const photos=[
 ['deck',tr('Roadway','Chaussée'),tr('A painted lane and raised sidewalk on the right, with a steel bridge to the left.','Bande cyclable peinte et trottoir surélevé à droite, pont en acier à gauche.'),'Gatineau-Pont_Lady-Aberdeen-Vue_de_la_rue_Jacques-Cartier-2018-10-07.jpg'],
 ['river',tr('Riverbank','Rive'),tr('Two parallel spans across the Gatineau River, seen from the bank.','Les deux tabliers du pont vus de la rive de la rivière Gatineau.'),'Gatineau-Riv.Gatineau-vue_vers_l%27aval_%28pont_Lady-Aberdeen%29_%C3%A0_partir_de_la_rive_gauche-2018-10-07.jpg']
];
const original=i=>'<a href="https://commons.wikimedia.org/wiki/File:'+photos[i][3]+'" target="_blank" rel="noopener">'+photos[i][1]+' ↗</a>';
const crossing=VTBridge.crossing;
$('bridge').innerHTML=`
<div class="grid">
  <div>
    <section class="panel">
      <div id="stage">
        <canvas id="bridgeCanvas" tabindex="0" aria-label="${tr('Drag or use arrow keys to look around the bridge','Glissez ou utilisez les flèches pour regarder autour du pont')}"></canvas>
        <img hidden id="historical" alt="">
        <div id="angles"><button id="rider">${tr('Rider view','À vélo')}</button><button id="above">${tr('Overview','Vue aérienne')}</button><button id="photo">Photos</button></div>
        <span id="dateTag" class="tag"></span><button id="restore">↺ &nbsp;${tr('Reset','Réinitialiser')}</button>
      </div>
      <div id="playback"><button id="play" class="primary"></button><input type="range" id="distance" aria-label="${tr('Distance along bridge in metres','Distance sur le pont en mètres')}" min="0" max="${crossing}" step="1" value="0"><output id="progress" for="distance"></output></div>
      <div id="photoLabel" hidden class="row"><p id="photoDescription"></p><button id="swap"></button></div>
    </section>
    <section class="pad panel" id="features">
      <div><h3>${tr('At street level','Au niveau de la rue')}</h3><p>${tr('A white stripe separates the bike lane from traffic. Look right to see the curb between the lane and the sidewalk.','Une ligne blanche sépare la bande cyclable de la circulation. À droite, une bordure la sépare du trottoir.')}</p></div>
      <div><h3>${tr('Above the river','Au-dessus de la rivière')}</h3><p>${tr('Switch to the overview and drag to orbit. The green steel truss carries the opposite direction of travel on a separate deck.','Passez en vue aérienne et glissez pour tourner. Le treillis vert supporte le tablier réservé au sens opposé.')}</p></div>
    </section>
  </div>
  <aside class="stack panel pad">
    <div><div class="eyebrow">${tr('Gatineau River','Rivière Gatineau')}</div><h2>${tr('Toward Hull','Vers Hull')}</h2><p id="info">${tr('Both the Saint-Antoine and Jacques-Cartier routes cross here.','Les trajets par Saint-Antoine et Jacques-Cartier passent par ce pont.')}</p></div>
    <a class="action" href="./index.html?scene=aberdeen&route=${route}&lang=${lang}">${tr('Find on map','Voir sur la carte')} →</a>
    <hr>
    <div id="actions">
      <label for="side">${tr('Lane position','Position dans la bande')} <output id="shift"></output>
      <input type="range" min="-55" max="55" step="5" value="0" id="side">
      <span class="ends"><span>${tr('Traffic','Circulation')}</span><span>${tr('Curb','Bordure')}</span></span></label>
      <small id="hint"></small>
    </div>
    <hr>
    <div><h3>${tr('Reference photos','Photos de référence')}</h3><small>${tr('7 October 2018','7 octobre 2018')}</small></div>
    <div id="sources" class="stack">${photos.map(([id,label],i)=>'<button id="'+id+'"><img src="aberdeen-'+id+'.jpg" alt="">'+label+'</button>').join('')}</div>
    <p id="credit">${original(0)} · ${original(1)}<br>© Veillg1 · Wikimedia Commons<br><a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a></p>
  </aside>
</div>
<details><summary>${tr('How we modelled the bridge','Comment nous avons modélisé le pont')}</summary>
<p>${tr('The two photos guided the design of the pavement, sidewalks, railings and steelwork. The mapped road centrelines set the direction, span length and spacing. We estimated the remaining dimensions, including lane width and height above water. Trees and lighting are illustrative.','Les deux photos ont guidé le dessin de la chaussée, des trottoirs, des garde-corps et du treillis. Les axes cartographiés donnent la direction, la longueur et l’écart entre les deux tabliers. Nous avons estimé les autres dimensions, dont la largeur de la bande et la hauteur au-dessus de l’eau. Les arbres et l’éclairage sont illustratifs.')}</p>
<p>${tr('This historical sketch cannot confirm current access or clearances.','Cette reconstitution historique ne permet pas de confirmer l’accès actuel ni les dégagements.')} <a href="https://iaac-aeic.gc.ca/050/evaluations/proj/90499">${tr('Bridge project notice','Avis de projet sur le pont')} ↗</a></p>
<p>© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> · <a href="https://www.openstreetmap.org/way/39451352">39451352</a> / <a href="https://www.openstreetmap.org/way/39451331">39451331</a></p></details>`;
const canvas=$('bridgeCanvas'),render=makeViewer(canvas,VTBridge.make());
const state={position:Math.max(0,Math.min(crossing,Number(params.get('at'))||0)),side:0,overview:false,yaw:-.14,tilt:0};
const ride=VTRide.controls(tr,()=>play(false));
const bearing=Math.atan2((VTBridge.end[0]-VTBridge.start[0])*Math.cos(VTBridge.start[1]*Math.PI/180),VTBridge.end[1]-VTBridge.start[1])*180/Math.PI;
let frame=0,playing=false,last=0,pointer=null,photo=-1,latest=0;
function paint(){
  if(!frame&&photo<0)frame=requestAnimationFrame(t=>{
    frame=0;if(photo>=0)return;
    if(playing){
      state.position=Math.min(crossing,state.position+ride.advance(last?t-last:0));
      last=t;if(state.position>=crossing)play(false);else paint();
    }
    $('distance').value=Math.round(state.position);
    $('progress').value=Math.round(state.position)+' / '+crossing+' m';
    const camera=VTBridge.camera(state);
    ride.update(VTRide.coords(VTBridge.start,bearing,[4.22+state.side,state.position-5.5]),state.overview?[0,0,1]:camera.forward,bearing);
    render(camera,playing||!!pointer);
  });
}
function play(on){
  playing=on;last=0;
  if(on&&state.position>=crossing)state.position=0;
  $('play').innerHTML='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="'+(on?'M3 2h4v12H3zM9 2h4v12H9z':'M3 1v14l11-7Z')+'"/></svg>'+(on?'Pause':tr('Ride','Rouler'));
  paint();
}
function changeView(mode){
  play(false);
  const show=mode>=0;
  photo=show?mode:-1;
  ride.bar.hidden=canvas.hidden=$('restore').hidden=$('playback').hidden=show;
  $('historical').hidden=$('photoLabel').hidden=!show;
  $('actions').hidden=show||mode===-2;
  $('dateTag').textContent=show?tr('Photo · October 2018','Photo · Octobre 2018'):tr('Approx. model · 2018','Modèle approximatif · 2018');
  for(const [id,active] of [['rider',mode===-1],['above',mode===-2],['photo',show],['deck',mode===0],['river',mode===1]])$(id).setAttribute('aria-pressed',String(active));
  if(show){
    latest=mode;
    $('historical').src='aberdeen-'+photos[mode][0]+'.jpg';
    $('historical').alt=$('photoDescription').textContent=photos[mode][2];
    $('swap').textContent=photos[1-mode][1]+' →';
  }else{
    state.overview=mode===-2;
    state.yaw=state.overview?0:-.14;state.tilt=0;
    $('hint').textContent=tr('Drag to look around. Choose a playback speed beside Ride.','Glissez pour regarder autour de vous. Choisissez la vitesse à côté de Rouler.');
    paint();
  }
}
$('play').onclick=()=>play(!playing);
$('distance').oninput=e=>{play(false);state.position=+e.target.value;paint()};
$('side').oninput=()=>{state.side=+$('side').value/100;$('shift').value=state.side?Math.abs(+$('side').value)+' cm '+(state.side>0?'→':'←'):tr('Centre','Centre');paint()};
$('restore').onclick=()=>{state.position=0;$('side').value=0;$('side').oninput();changeView(state.overview?-2:-1)};
$('rider').onclick=()=>changeView(-1);$('above').onclick=()=>changeView(-2);
$('photo').onclick=()=>changeView(photo>=0?1-photo:latest);
function openPhoto(i){
  changeView(i);
  if($('stage').getBoundingClientRect().top<0)$('stage').scrollIntoView({block:'center'});
}
$('deck').onclick=()=>openPhoto(0);$('river').onclick=()=>openPhoto(1);$('swap').onclick=()=>changeView(1-photo);
function turn(x,y){
  state.yaw+=x;
  state.tilt=Math.max(-.82,Math.min(state.overview?.39:.85,state.tilt+y));paint();
}
canvas.onpointerdown=e=>{if(!e.isPrimary)return;canvas.setPointerCapture(e.pointerId);pointer=e};
canvas.onpointermove=e=>{if(pointer&&pointer.pointerId===e.pointerId){turn((pointer.clientX-e.clientX)*.006,(e.clientY-pointer.clientY)*.005);pointer=e}};
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=()=>{pointer=null;paint()};
canvas.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();turn(e.key==='ArrowRight'?.14:e.key==='ArrowLeft'?-.14:0,e.key==='ArrowUp'?.08:e.key==='ArrowDown'?-.08:0)}};
$('language').onclick=()=>{params.set('at',Math.round(state.position));params.set('lane',$('side').value);params.set('angle',photo<0?(state.overview?'above':'ride'):photos[photo][0]);changeLanguage()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)play(false)});
if(window.ResizeObserver)new ResizeObserver(paint).observe(canvas);
window.addEventListener('resize',paint);
$('side').value=Number(params.get('lane'))||0;
$('side').oninput();changeView(({above:-2,deck:0,river:1})[params.get('angle')]??-1);
})();
