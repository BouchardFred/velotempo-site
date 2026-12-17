'use strict';
function mountCrossing({id,$,params,tr,lang,route,changeLanguage}){
  const scene=VTCorridors.scene(id);
  const {track,stops,roads,hazards,origin}=scene;
  const L=track.length,archive=id==='quay';
  const places={
    quay:{
      direction:tr('Toward Lady-Aberdeen','Vers le pont Lady-Aberdeen'),
      title:tr('From the waterfront to the bridge','Des berges au pont'),
      lead:tr('The path runs beside the river, past the Quai des Artistes. At Gréber it crosses two separate roadways.','Le sentier longe la rivière et passe devant le quai des Artistes. À Gréber, il traverse deux chaussées distinctes.'),
      detail:tr('The saved Jacques-Cartier example uses de la Cité. The two Paiement crossings are on a different approach.','Le trajet enregistré par Jacques-Cartier emprunte la Cité. Les deux traversées de Paiement appartiennent à une autre approche.'),
      names:tr(['First roadway','Bridge approach'],['Première chaussée','Accès au pont']),
      notes:tr(['The path bends left as it reaches the first roadway. Look left toward the steel span, then rotate the overview to see the connection between the two decks.','The second roadway leads onto the deck toward Hull. The next scene follows the painted lane across Lady-Aberdeen.'],['Le sentier oblique vers la gauche à la première chaussée. Regardez vers le pont en acier à gauche, puis faites pivoter la vue aérienne pour voir le lien entre les tabliers.','La seconde chaussée mène au tablier vers Hull. La scène suivante suit la bande cyclable sur le pont Lady-Aberdeen.']),
      source:'<a href="https://www.gatineau.ca/portail/default.aspx?id=1473182101&amp;p=nouvelles_annonces%2Fcommuniques%2Fcommunique_2015">'+tr('City of Gatineau · waterfront project, 2016','Ville de Gatineau · aménagement des berges, 2016')+'</a> · <a href="https://www.gatineau.ca/upload/newsreleases/201696132733_1473182101_28601454114_79a9dcc4a5_k.jpg">'+tr('City photo','Photo de la Ville')+' ↗</a>'
    },
    antoine:{
      direction:tr('South of chemin de la Savane','Au sud du chemin de la Savane'),
      title:tr('Four entrances along one painted lane','Quatre accès sur une même bande'),
      lead:tr('Four mapped parking or service connections approach the lane from the right. The middle pair is only about 11 m apart.','Quatre accès de stationnement ou de service rejoignent la bande par la droite. Environ 11 m séparent les deux accès du milieu.'),
      detail:tr('A rider described difficulty seeing vehicles leaving parking areas along this street. These are mapped examples. No incident was assigned to a specific entrance.','Un cycliste a signalé la difficulté de voir les voitures qui sortent des stationnements sur cette rue. Ces accès cartographiés servent d’exemples. Aucun incident n’est attribué à une entrée précise.'),
      names:tr(['Parking exit','Paired entrances','Service access','Last parking exit'],['Sortie du stationnement','Accès rapprochés','Accès de service','Dernière sortie']),
      notes:tr(['A vehicle leaving the parking area crosses the painted lane before reaching the traffic lane. Drag right to see the example car.','The two accesses are close together. In the overhead view, follow both orange lines across the rider’s path.','This service connection follows the previous entrance by about 11 m. Its width and the position of parked cars are estimates.','This is the fourth mapped vehicle connection from the right in this section. The separate driveway demonstration lets you move a car across a bike lane.'],['Une voiture sortant du stationnement traverse la bande avant d’atteindre la voie de circulation. Tournez la vue vers la droite pour voir la voiture.','Les accès sont rapprochés. En vue aérienne, suivez les deux lignes orange qui traversent la trajectoire du cycliste.','Cet accès de service suit l’entrée précédente d’environ 11 m. Sa largeur et la position des voitures sont estimées.','Il s’agit du quatrième accès automobile à droite sur ce tronçon. La démonstration de sortie permet de déplacer une voiture à travers une bande cyclable.'])
    },
    louis:{
      direction:tr('Tecumseh path · southbound','Sentier Tecumseh · vers le sud'),
      title:tr('Where the path crosses Saint-Louis','Le sentier traverse Saint-Louis'),
      lead:tr('The Tecumseh path crosses two lanes, then bends right toward Jacques-Cartier. Use the overview to see both approaches.','Le sentier Tecumseh traverse deux voies, puis tourne à droite vers Jacques-Cartier. La vue aérienne permet de voir les deux approches.'),
      detail:tr('This is the mapped crossing on the Paiement approach. Its match to the rider’s account is provisional. Signs, vehicle speeds and priority still need a field check.','Il s’agit de la traversée cartographiée sur l’approche Paiement. La correspondance avec le témoignage du cycliste reste à confirmer, tout comme la signalisation, les vitesses et la priorité.'),
      names:tr(['Saint-Louis'],['Saint-Louis']),
      notes:tr(['The rider described abrupt braking here and concern about a following driver. The cars illustrate the sight lines from either side. Their spacing is hypothetical.'],['Le cycliste a décrit des freinages brusques et une inquiétude concernant les véhicules qui suivent. Les voitures illustrent les lignes de vue des deux côtés. Leur espacement est fictif.'])
    },
    paiement:{
      direction:tr('Montée Paiement · southbound','Montée Paiement · vers le sud'),
      title:tr('One approach, three crossings','Une approche, trois traversées'),
      lead:tr('The east-side path reaches the Rapibus lanes first, then the two sides of Maloney. Switch to the overview to see how the turns meet the crossing.','Le sentier du côté est atteint le corridor du Rapibus, puis les deux chaussées de Maloney. Passez en vue aérienne pour voir les virages qui coupent le passage.'),
      detail:tr('A rider reported turning traffic during a crossing indication. The turns illustrate that concern. The model leaves signals dark because their actual timing is unverified.','Un cycliste a signalé des véhicules qui tournent pendant la traversée. Les virages illustrent cette observation. Les feux restent éteints, car leur séquence réelle reste à vérifier.'),
      names:tr(['Rapibus','Maloney westbound','Maloney eastbound'],['Rapibus','Maloney vers l’ouest','Maloney vers l’est']),
      notes:tr(['The busway runs parallel to Maloney. The white grid shows the approximate area where the busway intersects Paiement.','The first roadway carries westbound traffic. The orange curve illustrates a vehicle turning from Maloney onto Paiement.','The second roadway carries eastbound traffic. The curve shows a possible left turn from Paiement across the path.'],['Le corridor du Rapibus longe Maloney. Le quadrillage blanc situe approximativement son croisement avec Paiement.','La première chaussée accueille la circulation vers l’ouest. La courbe orange illustre un véhicule qui quitte Maloney pour tourner sur Paiement.','La deuxième chaussée accueille la circulation vers l’est. La courbe représente un virage à gauche depuis Paiement qui coupe le sentier.']),
      source:'<a href="https://www.gatineau.ca/portail/default.aspx?p=guichet_municipal%2Fmobilite_securite_stationnement%2Fsecurite%2Fsignalisation_intersections_corridor_rapibus">'+tr('City of Gatineau · Rapibus intersection signs','Ville de Gatineau · signalisation du corridor du Rapibus')+' ↗</a>'
    }
  };
  const info=places[id],onExample=archive||id==='antoine';
  const mapUrl=onExample?'./index.html?scene='+id+'&amp;route='+route+'&amp;lang='+lang:'https://www.openstreetmap.org/?mlat='+origin[1]+'&amp;mlon='+origin[0]+'#map=18/'+origin[1]+'/'+origin[0];
  const photoUrl='https://commons.wikimedia.org/wiki/File:Rue_Jacques-Cartier_(Gatineau,_Qu%C3%A9bec).jpg';
  const deck=tr('Rider view','À vélo'),bird=tr('Overview','Vue aérienne');
  const mapLabel=onExample?tr('Find on route','Voir sur le trajet'):tr('OpenStreetMap ↗','OpenStreetMap ↗');
  $('corridor').innerHTML=`
  <div class="grid">
    <div>
      <section class="panel">
        <div id="stage">
          <canvas id="bridgeCanvas" tabindex="0" aria-label="${tr('Look around using drag or the arrow keys','Glissez ou utilisez les flèches pour tourner la vue')}"></canvas>
          ${archive?'<img hidden id="historical" src="jacques-cartier-2012.jpg" alt="'+tr('Tree-lined bend in Jacques-Cartier beside the water in 2012','Courbe bordée d’arbres sur Jacques-Cartier au bord de l’eau en 2012')+'">':''}
          <div id="angles"><button id="rider">${deck}</button><button id="above">${bird}</button>${archive?'<button id="photo">Photo 2012</button>':''}</div>
          <span id="focusInfo"></span><button id="restore">↺ &nbsp;${tr('Reset','Réinitialiser')}</button>
        </div>
        <div id="tripControls">
          <div id="playback"><button class="primary" id="play"></button><input id="distance" aria-label="${tr('Distance in metres','Distance en mètres')}" type="range" min="0" max="${Math.round(L)}" step="1" value="0"><output id="progress" for="distance"></output></div>
          <div id="choices3d">
            <label><input id="pauseAt" type="checkbox" checked>${tr('Pause before crossings','Pause avant les traversées')}</label>
            <label><input id="guides" type="checkbox" checked>${tr('Show paths','Voir les trajectoires')}</label>
          </div>
        </div>
        ${archive?`<div id="photoLabel" hidden>
          <p>${tr('Looking east at Saint-Antoine, before the waterfront redevelopment. The model travels in the opposite direction.','Vue vers l’est à Saint-Antoine avant le réaménagement des berges. Le modèle va dans l’autre sens.')}</p>
          <small><a href="${photoUrl}">Rue Jacques-Cartier</a> · © Melelina, 2012 · Wikimedia Commons · <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a></small></div>`:''}
      </section>
      <section id="sceneText" class="panel pad">
        <h2 id="captionTitle"></h2><p id="caption" aria-live="polite"></p>
        ${archive?'<a class="action primary" id="toDeck" hidden href="./scene3d.html?scene=aberdeen&amp;route=2&amp;lang='+lang+'">'+tr('Continue on the bridge','Continuer sur le pont')+' →</a>':''}
        <p class="caption">${info.detail}</p>
      </section>
    </div>
    <aside class="stack panel pad">
      <div class="infoHead"><div class="eyebrow">${info.direction}</div><h2>${tr('Crossing preview','Aperçu des traversées')}</h2></div>
      <div class="stack">
        <div id="sceneMap"></div>
        <div id="overlayKey"><span>${tr('Rider','Cycliste')}</span><span>${tr('Possible traffic','Circulation possible')}</span></div>
        <p class="caption">${tr('Drag to look around. Choose a point to jump ahead.','Glissez pour regarder autour de vous. Sélectionnez un point pour avancer.')}</p>
      </div>
      <div class="stack">
        <div id="jump">${stops.map((s,i)=>'<button data-stop="'+i+'"><b>'+(i+1)+'</b>'+info.names[i]+'<small>'+Math.round(s.at)+' m</small></button>').join('')}</div>
        <a class="action" href="${mapUrl}">${mapLabel}${onExample?' →':''}</a>
        <p class="caption">${onExample?tr('On the saved example route.','Sur le trajet enregistré.'):tr('Paiement approach, separate from the saved de la Cité route.','Approche Paiement, distincte du trajet enregistré par la Cité.')} <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a></p>
      </div>
    </aside>
  </div>
  <details><summary>${tr('Sources and model limits','Sources et limites du modèle')}</summary>
    <p>${tr('Road and path centrelines come from the 13 December 2026 Ottawa map extract. Distances follow the modelled path. Lane widths, markings, traffic, sight lines, signs and buildings are illustrative. The preview does not establish current access, priority or signal phases.','Les axes des rues et des sentiers proviennent de l’extrait cartographique d’Ottawa du 13 décembre 2026. Les distances suivent la trajectoire modélisée. Les largeurs, le marquage, les véhicules, la visibilité, la signalisation et les bâtiments sont illustratifs. Cet aperçu ne confirme ni l’accès actuel, ni la priorité, ni les phases des feux.')}</p>
    ${archive?'<p>'+tr('The 2016 municipal photo informed the railing and lamps. The 2012 archive shows the older street.','La photo municipale de 2016 a guidé la représentation de la glissière et des lampadaires. La photo de 2012 montre la rue avant les travaux.')+'</p>':''}
    ${info.source?'<p>'+info.source+'</p>':''}
    <p>© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> · <a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL</a> · <a href="street-axes.js">${tr('Local geometry and way IDs','Géométrie locale et identifiants')}</a></p>
  </details>`;
  // The same track drives the map, camera, distance scale and automatic pauses.
  // Rotate the plan to keep the route legible, including the curve after Saint-Louis.
  const start=track.points[0],end=track.points.at(-1);
  const azimuth=Math.atan2(end[0]-start[0],end[1]-start[1]),c=Math.cos(azimuth),s=Math.sin(azimuth);
  const scale=234/Math.hypot(end[0]-start[0],end[1]-start[1]);
  function plot([x,z]){const u=x-start[0],v=z-start[1];return [25+scale*(u*s+v*c),74+scale*(u*c-v*s)]}
  const path=(pts,color,width,dash='')=>'<polyline fill="none" stroke-linecap="round" stroke-linejoin="round" stroke="'+color+'" stroke-width="'+width+'" stroke-dasharray="'+dash+'" points="'+pts.map(p=>plot(p).map(n=>n.toFixed(1)).join(',')).join(' ')+'"/>';
  const lines=roads.map(r=>path(r.ps,r.type==='path'?'#b8cdbf':r.type==='bus'?'#c6aca2':'#c5cfcc',r.width*scale)).join('');
  const pins=stops.map(({at},i)=>{
    const [x,y]=plot(track.sample(at)),dy=y<40?25:y>106?-25:i%2===0?-25:25;
    return '<g transform="translate('+x+' '+y+')"><path stroke="#214f46" d="M0 0v'+dy+'"/><circle cy="'+dy+'" r="11" fill="#17483f"/><text y="'+(dy+4.8)+'" text-anchor="middle" fill="white" font-size="14" font-weight="700">'+(i+1)+'</text></g>';
  }).join('');
  $('sceneMap').innerHTML='<svg viewBox="0 0 284 146" aria-hidden="true">'+lines+path(track.points,'white',8)+path(track.points,'#007f66',4)+hazards.map(h=>path(h,'#cd600b',3,'4 4')).join('')+pins+'<circle id="marker" cx="0" cy="0" r="6.4" fill="#0d3f39" stroke="white" stroke-width="2.4"/></svg>';
  const canvas=$('bridgeCanvas'),render=makeViewer(canvas,scene.mesh,scene.base);
  const state={position:Math.min(L,Math.max(0,Number(params.get('at'))||0)),side:0,yaw:0,tilt:0,overview:false};
  const buttons=[...$('jump').querySelectorAll('button')];
  const ride=VTRide.controls(tr,()=>play(false));
  let frame=0,playing=false,pointer=null,photo=false,last=0,highlight=-2;
  const round=()=>Math.round(state.position);
  function label(){
    let i=stops.findIndex(a=>state.position>=a.pause-.05&&state.position<a.at+1.8);
    if(archive)$('toDeck').hidden=state.position<stops[1].pause-.1||photo;
    if(i===highlight)return;
    highlight=i;
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    $('captionTitle').textContent=i<0?info.title:info.names[i];
    $('caption').textContent=i<0?info.lead:info.notes[i];
    $('focusInfo').textContent=photo?tr('Archive · 2012','Archives · 2012'):i<0?tr('Approximate model','Modèle approximatif'):(i+1)+' · '+info.names[i];
  }
  function paint(){
    if(frame||photo)return;
    frame=requestAnimationFrame(t=>{
      frame=0;if(photo)return;
      if(playing){
        const next=$('pauseAt').checked?stops.find(a=>a.pause>state.position+.00051):null;
        const limit=next?next.pause:L;
        state.position=Math.min(limit,state.position+ride.advance(last?t-last:0));
        last=t;
        if(state.position>=limit)play(false);else paint();
      }
      label();
      $('distance').value=round();$('progress').value=round()+' / '+Math.round(L)+' m';
      const p=plot(track.sample(state.position));
      $('marker').setAttribute('cx',p[0]);$('marker').setAttribute('cy',p[1]);
      const camera=scene.camera(state);
      ride.update(VTRide.coords(origin,scene.bearing,track.sample(state.position)),state.overview?scene.camera({position:state.position}).forward:camera.forward,scene.bearing);
      render(camera,playing||!!pointer,$('guides').checked);
    });
  }
  function play(on){
    playing=on;last=0;
    if(on&&state.position>=L-.01)state.position=0;
    const word=on?'Pause':state.position>=L-.01?tr('Replay','Revoir'):tr('Ride','Rouler');
    $('play').innerHTML='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="'+(on?'M3 2h4v12H3zM9 2h4v12H9z':'M3 1v14l11-7Z')+'"/></svg>'+word;
    paint();
  }
  function angle(mode){
    photo=mode==='photo';state.overview=mode==='above';
    state.tilt=0;state.yaw=0;
    canvas.hidden=$('tripControls').hidden=$('restore').hidden=photo;
    if(archive)$('historical').hidden=$('photoLabel').hidden=!photo;
    for(const x of ['rider','above','photo'])if($(x))$(x).setAttribute('aria-pressed',String(mode===x));
    highlight=-2;label();play(false);
  }
  $('play').onclick=()=>play(!playing);
  $('rider').onclick=()=>angle('rider');
  $('above').onclick=()=>angle('above');
  if(archive)$('photo').onclick=()=>angle('photo');
  $('restore').onclick=()=>{state.position=0;angle('rider')};
  $('distance').oninput=()=>{const d=+$('distance').value;state.position=d===Math.round(L)?L:d;play(false)};
  $('guides').onchange=paint;
  buttons.forEach((b,i)=>b.onclick=()=>{
    state.position=stops[i].pause;angle(state.overview?'above':'rider');
    if($('stage').getBoundingClientRect().top<0)$('stage').scrollIntoView({block:'center'});
  });
  function turn(x,y){
    state.yaw+=x;state.tilt=Math.max(-.78,Math.min(state.overview?.46:1.24,state.tilt+y));paint();
  }
  canvas.onpointerdown=e=>{if(e.isPrimary){canvas.setPointerCapture(e.pointerId);pointer=e}};
  canvas.onpointermove=e=>{if(pointer&&e.pointerId===pointer.pointerId){turn((pointer.clientX-e.clientX)*.006,(e.clientY-pointer.clientY)*.005);pointer=e}};
  canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=()=>{pointer=null;paint()};
  canvas.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();turn(e.key==='ArrowRight'?.14:e.key==='ArrowLeft'?-.14:0,e.key==='ArrowUp'?.08:e.key==='ArrowDown'?-.08:0)}};
  $('language').onclick=()=>{
    params.set('at',state.position.toFixed(6));params.set('angle',photo?'photo':state.overview?'above':'rider');
    params.set('guides',Number($('guides').checked));params.set('pause',Number($('pauseAt').checked));changeLanguage();
  };
  $('pauseAt').checked=params.get('pause')!=='0';$('guides').checked=params.get('guides')!=='0';
  document.addEventListener('visibilitychange',()=>{if(document.hidden)play(false)});
  if(window.ResizeObserver)new ResizeObserver(paint).observe(canvas);
  window.addEventListener('resize',paint);
  angle(params.get('angle')==='above'?'above':archive&&params.get('angle')==='photo'?'photo':'rider');
}
