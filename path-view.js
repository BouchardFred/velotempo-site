/* The network and route comparison share the same projection and gestures.
   Keep the overlays separate so a parallel bike path never changes a route. */
const VTPathView=({by,geo,svg,repaint,go})=>{
  const {kinds,groups,bands,band,metres,lerp,nearest}=VTNetwork;
  const key=by('netKey'),tip=by('netTip'),status=by('netStatus');
  const source='https://www.gatineau.ca/portail/default.aspx?id=906945613&amp;p=publications_cartes_statistiques_donnees_ouvertes/donnees_ouvertes/jeux_donnees/details';
  let net,lookup,loadFailed=false,roadFailed=false,loading=false,loadingRoads=false;
  let refreshDetail,refreshChoices;
  let frame,filter=null,active=null,visible=[],lastKey='',lang='en',scores=false;
  const t=(en,fr)=>lang==='fr'?fr:en;
  const label=p=>kinds[p.kind][lang];
  // Cache by municipal rating, never mutate municipal or routing data.
  let rates=[];
  const rating=p=>p.rating?rates[p.rating.score]:null;
  const score=p=>rating(p)?.quality;
  const keyFor=p=>scores?band(score(p)):p.group;
  const scheme=()=>scores?bands:groups;
  const color=p=>lookup?scheme()[keyFor(p)].color:groups[p.group].color;
  const number=n=>n.toLocaleString(lang==='fr'?'fr-CA':'en-CA');
  const length=m=>m<1000?number(Math.max(1,Math.round(m)))+' m':number(Math.round(m/100)/10)+' km';
  const signed=n=>n>0?'+'+n:n<0?'−'+(-n):'0';
  const scoreText=p=>score(p)!=null?score(p)+'/100':p.group===5?t('Unrated','Sans note'):roadFailed?t('Unavailable','Indisponible'):'…';
  const credit=()=>'<a href="'+source+'" target="_blank" rel="noopener">Ville de Gatineau</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>';
  async function loadRoads(){
    if(!net||lookup||loadingRoads||roadFailed)return;
    loadingRoads=true;
    try{
      lookup=VTNetwork.roadIndex(await VTNetwork.roads());
      for(const p of net.paths)p.rating=VTNetwork.rate(p,lookup);
      overlaps=VTTrial.index(net.paths);offer();
    }catch{roadFailed=true;trialChoices()}
    loadingRoads=false;repaint();
    refreshDetail?.();refreshDetail=null;
    refreshChoices?.();refreshChoices=null;
    if(openExample&&demo&&featured&&by('segment').hidden&&!by('drawer').open){
      openExample=false;
      tryLane(featured.p,featured.longest.at);
    }
  }
  async function load(){
    if(net||loading||loadFailed)return;
    loading=true;
    try{
      net=VTNetwork.build(await VTNetwork.cycling());
      for(const p of net.paths){
        p.xy=p.coordinates.map(geo);
        const xs=p.xy.map(q=>q[0]),ys=p.xy.map(q=>q[1]);
        p.box=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
      }
    }catch{loadFailed=true;trialChoices()}
    loading=false;repaint();
    if(net)loadRoads();
  }
  function statusText(msg,retry){
    status.hidden=!msg;
    status.textContent=msg;
    if(retry){
      const b=document.createElement('button');b.textContent=t('Retry','Réessayer');
      b.onclick=()=>{loadFailed=roadFailed=false;load();loadRoads();repaint()};
      status.append(b);
    }
  }
  function legend(){
    const id=[lang,scores].join('-');
    if(id!==lastKey){
      key.classList.toggle('byScore',scores);
      key.setAttribute('aria-label',t('Filter bike paths','Filtrer les pistes'));
      key.innerHTML=scheme().map((g,i)=>'<button data-filter="'+i+'" style="--tone:'+g.color+'"><i></i>'+g[lang]+'</button>').join('')+
        '<button class="explain" aria-label="'+t('About paths and comfort scores','Pistes et notes de confort')+'">'+(scores?t('Comfort · 1 km ?','Confort · 1 km ?'):'?')+'</button>';
      key.querySelector('.explain').onclick=guide;
      for(const b of key.querySelectorAll('[data-filter]'))b.onclick=()=>{
        const i=Number(b.dataset.filter);
        VTSegment.close();filter=filter===i?null:i;active=null;repaint();
      };
      lastKey=id;
    }
    for(const b of key.querySelectorAll('[data-filter]')){
      b.setAttribute('aria-pressed',String(+b.dataset.filter===filter));
      b.classList.toggle('dim',filter!==null&&+b.dataset.filter!==filter);
    }
  }
  function guide(){
    const rows=kinds.map((k,i)=>[k[lang],k.base,i]).filter(([,base])=>base!==null).sort((a,b)=>b[1]-a[1]);
    open(t('Path comfort scores','Notes de confort'),'<div class="netDetail"><p>'+
      t('A thicker line means higher estimated comfort for 1 km. The colour shows facility type on Bike paths and comfort on Scores. Dashes mark unrated connectors. These estimates do not predict collisions.',
      'Un trait épais indique un confort estimé plus élevé sur 1 km. La couleur montre le type d’aménagement dans Pistes et le confort dans Notes. Les pointillés indiquent les jointures sans note. Ces estimations ne prédisent pas les collisions.')+
      '</p><p>'+stressHelp()+'</p><p>'+
      t('City paths use the details below. Planned routes use directional OpenStreetMap tags. A nearby line can describe the other side of the road.',
        'Les pistes de la Ville utilisent les détails ci-dessous. Les trajets utilisent les données directionnelles d’OpenStreetMap. Un tracé voisin peut décrire l’autre côté de la rue.')+
      '</p><h3>'+t('Starting points','Note de départ')+'</h3>'+
      rows.map(([title,base,i])=>'<div class="netRow"><span><i style="--tone:'+groups[kinds[i].group].color+'"></i>'+title+'</span><b>'+base+'</b></div>').join('')+
      '<p>'+t('We group paths and multi-use trails as separated based on their mapped type. The inventory does not confirm physical barriers. Connectors have no rating because their design is unknown.',
      'Les pistes et sentiers polyvalents sont classés comme séparés selon leur type. La présence de barrières physiques reste à vérifier. Les jointures sont sans note, car leur aménagement est inconnu.')+'</p><h3>'+
      t('Adjustments','Ajustements')+'</h3><p>'+t('We subtract up to 15 points in steps of 5 for the share within 20 m of an arterial or highway centreline. A bridge or barrier can change actual exposure.',
      'Nous retirons jusqu’à 15 points, par tranches de 5, selon la part située à 20 m ou moins de l’axe d’une artère ou autoroute. Un pont ou une barrière peut changer l’exposition réelle.')+'</p><p>'+
      t('Multi-use paths lose 5 points below 2.5 m wide and gain 5 at 3.5 m or more. Other facilities use 1.5 m and 2 m. Signed streets and missing widths get no width adjustment.',
      'Les voies polyvalentes perdent 5 points sous 2,5 m de largeur et en gagnent 5 à partir de 3,5 m. Les autres seuils sont 1,5 m et 2 m. Aucun ajustement pour les chaussées désignées ou les largeurs inconnues.')+
      '</p><p>'+t('The December 2026 snapshot includes mapped cycling facilities with status T.Q.C. Lengths count municipal lines, including parallel sides. Crossings, surface, closures, traffic volume and winter maintenance are unverified.',
      'Le relevé de décembre 2026 comprend les aménagements cyclables au statut T.Q.C. Les longueurs additionnent les tracés municipaux, y compris les deux côtés parallèles. Traversées, revêtement, fermetures, débit et entretien hivernal restent à vérifier.')+
      '</p><p class="small">'+credit()+' · PISTE_CYCLABLE + VOIE_PUBLIQUE</p></div>');
  }
  by('netGuide').onclick=guide;
  const areas={aylmer:[-75.837,45.398],hull:[-75.732,45.451],gatineau:[-75.65,45.485],
    masson:[-75.42,45.542],buckingham:[-75.416,45.587]};
  function selectArea(area='all'){
    for(const b of by('sectors').children)b.setAttribute('aria-pressed',String(b.dataset.area===area));
  }
  selectArea();
  for(const b of by('sectors').children)b.onclick=()=>{
    selectArea(b.dataset.area);
    VTSegment.close();filter=null;active=null;
    go(areas[b.dataset.area],13.6);
    by('map').scrollIntoView({block:'center'});
  };
  const hits=(x,y,radius)=>VTPathView.hits(visible,x,y,radius,{nearest,lerp});
  // Trial estimates stay in this panel. The map and planner always show the
  // original records, even while the extra 3D geometry is visible.
  let overlaps,routes=[],demo=false,featured;
  const pick=by('trialPick');
  // The shareable link contains only a public demonstration. Do not interrupt
  // a rider who has already started interacting while map layers load.
  let openExample=new URLSearchParams(location.search).get('scene')==='separation';
  if(openExample)for(const event of ['pointerdown','keydown','wheel'])
    document.addEventListener(event,()=>{openExample=false},{once:true,passive:true});
  let selected=0,options=[];
  const nearLane=hit=>lookup(metres(hit.longest.at))||t('Painted bike lane','Bande cyclable');
  function chooseTrial(i){
    selected=i;
    offer();
  }
  function offer(){
    const route=routes[selected];
    options=VTTrial.options(route,overlaps);
    featured=options[0];
    pick.hidden=!featured;
    if(featured){
      by('trialStreet').textContent=[name(route,selected),nearLane(featured),t('About ','Environ ')+length(featured.meters)+t(' on this ride',' sur ce trajet')].join(' · ');
    }
    if(by('drawer').open)trialChoices();
  }
  function trialChoices(){
    const box=by('routeTrials');
    if(!box)return;
    if(!options.length){
      box.textContent=overlaps?t('No clear match between this route and the city’s painted lanes.','Aucune correspondance claire avec les bandes cyclables de la Ville sur ce trajet.'):
        (loadFailed||roadFailed)?t('Lane comparison unavailable. Retry in Scores.','Comparaison indisponible. Réessayez dans Notes.'):
        t('Checking painted lanes…','Recherche des bandes cyclables…');
      return;
    }
    const heading=document.createElement('h3');
    heading.textContent=t('What if we separated a bike lane?','Et si on séparait une bande cyclable ?');
    const hint=document.createElement('p');
    hint.textContent=t('Extra distance on separated paths for the same trip. Try one lane at a time.','Distance supplémentaire en piste séparée sur le même trajet. Essayez une bande à la fois.');
    box.replaceChildren(heading,hint);
    let target=box;
    options.forEach((hit,i)=>{
      if(i===2){
        target=document.createElement('details');
        const more=document.createElement('summary');
        more.textContent=t('More lanes','Autres bandes')+' ('+(options.length-2)+')';
        target.append(more);box.append(target);
      }
      const b=document.createElement('button');
      const start=length(hit.runs[0].start);
      b.type='button';
      b.innerHTML='<span><strong></strong><small></small></span><b>+'+length(hit.meters)+' ›</b>';
      b.querySelector('strong').textContent=t('Near ','Secteur · ')+nearLane(hit);
      b.querySelector('small').textContent=hit.runs[0].start<1?t('From the start','Dès le départ'):
        t('Starts around ','Début vers ')+start;
      b.onclick=()=>{by('drawer').close();tryLane(hit.p,hit.longest.at)};
      target.append(b);
    });
  }
  function tryLane(p,at){
    // Keep the current route view and zoom until the rider asks to locate it.
    detail({p,at},[],false,true);
  }
  pick.onclick=()=>{if(featured)tryLane(featured.p,featured.longest.at)};
  function plan(next){
    routes=next.routes;demo=next.demo;lang=next.fr?'fr':'en';
    rates=Array.from({length:101},(_,q)=>q?VTUtility.density(q,next.preferences):null);
    chooseTrial(next.active??0);
  }
  function trialAt(route,distance){
    if(!overlaps)return;
    for(const hit of overlaps(route).values()){
      const run=hit.runs.find(s=>distance>=s.start&&distance<s.end);
      if(!run)continue;
      // Find the actual lane point at the tap, rather than the run midpoint.
      const point=metres(VTProfile.locate(route,distance).point);
      let d=Infinity,at;
      const p=hit.p;
      for(let i=1;i<p.points.length;i++){
        const near=nearest(point,p.points[i-1],p.points[i]);
        if(near.d<d){
          at=lerp(p.coordinates[i-1],p.coordinates[i],near.t);d=near.d;
        }
      }
      if(d<=10)return ()=>tryLane(p,at);
    }
  }
  function trialPanel(p,street,propose){
    const estimate=VTTrial.compare(p);
    if(!estimate)return;
    const before=rates[estimate.before].quality,after=rates[estimate.after].quality,gain=after-before;
    const pct=value=>number(Math.round(value*1000)/10)+t('%',' %');
    const matches=[];
    let noMatch='';
    const order=routes.map((_,i)=>i).sort((a,b)=>Number(b===selected)-Number(a===selected));
    for(const i of order){
      const r=routes[i],hit=overlaps(r).get(p);
      const title=esc(name(r,i));
      if(!hit){
        if(i===selected)noMatch='<p class="trialEmpty">'+title+t(' · No clear match on the selected route.',' · Aucune correspondance claire sur le trajet choisi.')+'</p>';
        continue;
      }
      const now=r.infra.totals[0]/r.meters,extra=hit.meters/r.meters;
      const trial=VTUtility.separation(r,hit.meters);
      const same=trial.score===r.utility.score;
      const resultText=same?t('Trip score still ','Note du trajet toujours de ')+trial.score+'/100'+t(' after rounding',' après arrondissement'):
        t('Trip score ','Note du trajet ')+r.utility.score+' → '+trial.score+'/100';
      const change=trial.score==null?'':'<small>'+(trial.saved?resultText+' · '+
        smallCost(trial.saved)+t(' equivalent min less stress',' min équiv. de stress en moins'):
        t('No change to the trip score with a zero detour allowance.','Note du trajet inchangée avec un détour accepté de zéro minute.'))+'</small>';
      const gap=r.profile.longest[2];
      const unchanged=i===selected&&gap?'<small>'+t('Longest mapped stretch without a lane stays at ','Plus longue portion cartographiée sans bande inchangée · ')+length(gap.meters)+'</small>':'';
      matches.push('<div class="trialRide">'+(i===selected?'<span class="trialChosen">'+t('Selected route','Trajet choisi')+'</span>':'')+'<div class="trialValues"><strong>'+title+'</strong><b>'+pct(now)+' → '+pct(now+extra)+'</b></div>'+
        '<div class="trialBar" aria-hidden="true"><i style="width:'+100*now+'%"></i><i style="width:'+100*extra+'%"></i></div>'+
        '<small>+'+length(hit.meters)+t(' separated',' en piste séparée')+' · '+minutes(r)+t(' min unchanged',' min, durée inchangée')+(r.utility.excluded?t(' · Excluded',' · Exclu'):'')+'</small>'+change+unchanged+'</div>');
    }
    const result=by('trialResult');
    result.innerHTML='<div class="netDetail"><div class="trialScore"><strong></strong><span>'+length(p.length)+t(' · One side of the street',' · Un côté de la rue')+'</span>'+
      '<div><span>'+t('Comfort for 1 km /100','Confort sur 1 km /100')+'</span><b>'+before+' → '+after+'</b><em>+'+gain+'</em></div></div>'+
      '<p>'+t('The model treats the lane with a curb and posts as a dedicated bike path. Width and road proximity stay the same.',
      'Le modèle assimile la bande avec bordure et balises à une piste cyclable. La largeur et la proximité des grandes routes restent identiques.')+'</p>'+
      (matches.length?'<h3>'+t(demo?'Examples · Share on separated paths':'Share on separated paths',demo?'Exemples · Part en piste séparée':'Part du trajet en piste séparée')+'</h3>'+noMatch+matches.join(''):
      '<p class="trialEmpty">'+(routes.length?t('No clear match with a painted lane on the planned routes.','Aucune correspondance claire avec une bande peinte sur les trajets calculés.'):t('Plan a ride to compare the share on separated paths.','Planifiez un trajet pour comparer la part en piste séparée.'))+'</p>')+
      '<p class="small">'+t('Illustration only. The original scores stay in the planner. Check available space, driveways and crossings on site.',
      'Simulation seulement. Les notes initiales restent dans le planificateur. Espace disponible, entrées et traversées à vérifier sur place.')+'</p>'+
      '<details><summary>'+t('How we compare','Méthode de comparaison')+'</summary><p class="small">'+
      t('We count only painted stretches that follow this side for at least 25 m, within 8 m of the lane. Street and route maps can disagree. Ambiguous matches and unmapped gaps are left out. For the trip estimate we switch just the matched metres from painted lane to cycle path, holding travel time fixed. The city score also accounts for width and road proximity. Comfort is an estimate out of 100 and does not predict collisions.',
      'Seules les bandes peintes suivant ce côté sur au moins 25 m à 8 m ou moins du tracé sont comptées. Les cartes peuvent différer. Les correspondances ambiguës et les lacunes sont exclues. Pour la note du trajet, seuls les mètres correspondants passent de bande à piste, à durée constante. La note municipale tient aussi compte de la largeur et des grandes routes. La note de confort sur 100 ne prédit pas les collisions.')+
      '</p></details><div class="netActions"><button id="trialZoom">'+t('Locate on map','Situer sur la carte')+'</button></div></div>';
    result.querySelector('strong').textContent=street;
    by('trialZoom').onclick=by('closer').onclick;
    VTSegment.compare(propose);
  }
  function detail(hit,nearby,refresh=false,propose=false){
    const {p,at}=hit,r=p.rating,value=rating(p);
    if(!refresh){
      VTMap.inline();active=p;repaint();
      if(!lookup&&!roadFailed)refreshDetail=()=>{
        if(active===p&&by('nearName'))detail(hit,nearby,true);
      };
    }
    const name=lookup?.(metres(at));
    const connection=VTPathView.connectionNote(p);
    const type=[
      t('Multi-use trail, shared with people walking.','Sentier polyvalent partagé avec les piétons.'),
      t('Multi-use path, shared with people walking.','Piste polyvalente partagée avec les piétons.'),
      t('Mapped as a dedicated bike path.','Tracé classé comme piste cyclable.'),
      t('Paint marks the lane on the road.','Un marquage délimite la bande sur la chaussée.'),
      t('Cycle track along the street. Barrier type unverified.','Piste sur rue. Type de séparation à vérifier.'),
      t('Paved shoulder alongside traffic.','Accotement asphalté en bordure de la circulation.'),
      t('Signs mark a route shared with motor vehicles.','La signalisation indique une voie partagée avec les véhicules.'),
      t('A short link with no recorded facility type.','Courte liaison dont l’aménagement est inconnu.')
    ][p.kind];
    const row=(label,value)=>'<div class="netRow"><span>'+label+'</span><b>'+value+'</b></div>';
    const width=p.width?number(p.width)+' m':t('Unknown','Inconnue');
    const others=nearby.filter(a=>a.p!==p).slice(0,4);
    const html='<div class="netDetail"><div class="netSummary" style="--tone:'+color(p)+'"><div><strong id="nearName"></strong><span>'+length(p.length)+t(' segment',' de tronçon')+'</span></div><b>'+scoreText(p)+'</b></div>'+
      '<p>'+type+'</p>'+
      (connection?'<p class="pathConnection">'+t(...connection)+'</p>':'')+
      (r?'<h3>'+t('Comfort for 1 km','Confort sur 1 km')+'</h3>'+
        row(t('Facility type','Type d’aménagement'),r.base)+
        row(t('Reported width','Largeur indiquée')+' · '+width,signed(r.space))+
        row(t('Near major roads','Près des grandes routes')+' · '+Math.round(r.share*100)+'%',signed(r.road))+
        row(t('Dry daylight → your conditions','Jour sec → vos conditions'),r.score+' → '+value.quality+'/100')+
        row(t('Stress per km','Stress par km'),smallCost(value.rate)+t(' equiv. min',' min équiv.'))+
        row(t('This segment · ','Ce tronçon · ')+length(p.length),smallCost(value.rate*p.length/1000)+t(' equiv. min',' min équiv.')):
        row(t('Reported width','Largeur indiquée'),width))+
      '<p class="small">'+t('Estimated from city data. Check barriers and crossings on site.','Estimation selon les données municipales. Vérifiez les séparations et les traversées sur place.')+
      ' <button id="pathWhy">'+t('How scores work','Calcul des notes')+'</button></p>'+
      '<div class="netActions"><button id="closer">'+t('Zoom here','Zoomer ici')+'</button></div>'+
      (others.length?'<h3>'+t('Other lines here','Autres tracés ici')+'</h3>'+others.map(({p},i)=>'<button class="netRow" data-other="'+i+'"><span><i style="--tone:'+color(p)+'"></i>'+label(p)+' · '+length(p.length)+'</span><b>'+scoreText(p)+' ›</b></button>').join(''):'')+
      (p.widthSource?'<p class="small"><a href="'+p.widthSource+'" target="_blank" rel="noopener">'+
        t('Jacques-Cartier path · City of Gatineau, 2022','Piste Jacques-Cartier · Ville de Gatineau, 2022')+
        '</a> · '+t('The reported width covers the whole shared path. Clear space can vary.',
        'La largeur indiquée comprend toute la piste partagée. L’espace libre peut varier.')+'</p>':'')+
      '<p class="small">'+credit()+
      (connection?' · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© '+t('OpenStreetMap contributors','les contributeurs d’OpenStreetMap')+'</a>':'')+
      '</p></div>';
    if(refresh)by('segmentDetails').innerHTML=html;
    else VTSegment.show(label(p),html,at,p.id,lang==='fr');
    by('nearName').textContent=name?t('Near ','À proximité · ')+name:t('Gatineau network','Réseau de Gatineau');
    by('closer').onclick=()=>{
      if(filter!==keyFor(p))filter=null;
      active=p;go(at,Math.min(19,Math.max(16,(frame?.zoom??15)+1)));
      VTSegment.back();
    };
    by('pathWhy').onclick=guide;
    trialPanel(p,by('nearName').textContent,propose);
    for(const b of by('segmentDetails').querySelectorAll('[data-other]'))b.onclick=()=>detail(others[b.dataset.other],nearby);
  }
  function choose(matches){
    const drawer=by('drawer'),canZoom=frame.zoom<19;
    const list=canZoom?matches.slice(0,5):matches;
    const extra=matches.length>list.length;
    const intro=extra?t('Five closest lines · Choose one for 3D.','Les cinq tracés les plus proches. Choisissez un tracé pour la 3D.'):
      t('Choose a line for its 3D preview.','Choisissez un tracé pour voir son aperçu 3D.');
    open(t('Nearby paths','Tracés à proximité'),
      '<div id="pathChoices"><p>'+intro+'</p>'+
      (canZoom?'<button id="zoomChoices">'+t('Zoom in here','Zoomer ici')+'</button>':'')+
      '<small>'+t('Comfort for 1 km /100 · Experimental estimate.',
      'Confort sur 1 km /100 · Note expérimentale, sans données de collision.')+'</small><div id="pathList"></div></div>');
    if(canZoom)by('zoomChoices').onclick=()=>{
      drawer.close();VTSegment.close();active=null;
      go(list[0].at,Math.min(19,Math.max(16,frame.zoom+2)));
      VTSegment.back();
    };
    // Draw each alternative against the same north-up crop. The dot marks
    // the snapped preview point, never an inferred junction or crossing.
    const points=list.map(hit=>metres(hit.at)),[x,y]=points[0];
    const scale=19/Math.max(24,...points.map(([u,v])=>Math.hypot(u-x,v-y)));
    const project=([u,v])=>[((u-x)*scale).toFixed(1),((y-v)*scale).toFixed(1)];
    const lines=list.map(({p})=>'M'+p.points.map(project).join('L'));
    const background=lines.join('');
    const updates=list.map(({p,at},i)=>{
      const [cx,cy]=project(points[i]);
      const b=document.createElement('button');
      b.type='button';b.className='pathChoice';
      b.innerHTML='<svg viewBox="-26 -26 52 52" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">'+
        '<path stroke="#bcccca" stroke-width="2.5" d="'+background+'"/>'+
        '<path stroke="currentColor" stroke-width="4" d="'+lines[i]+'"/>'+
        '<circle cx="'+cx+'" cy="'+cy+'" r="4.5" fill="currentColor" stroke="white" stroke-width="2"/></svg>'+
        '<span>'+label(p)+'<small></small></span><b></b>';
      b.onclick=()=>{drawer.close();detail(list[i],list)};
      by('pathList').append(b);
      return ()=>{
        const street=lookup?.(metres(at));
        b.style.setProperty('--tone',color(p));
        b.querySelector('small').textContent=length(p.length)+(street?t(' · Near ',' · Secteur · ')+street:'');
        b.querySelector('b').textContent=scoreText(p);
      };
    });
    const update=()=>updates.forEach(fn=>fn());
    update();
    if(!lookup&&!roadFailed){
      refreshChoices=update;
      drawer.addEventListener('close',()=>{if(refreshChoices===update)refreshChoices=null},{once:true});
    }
  }
  function tap(x,y,target){
    const id=target.closest('[data-path]')?.dataset.path;
    const chip=id!=null?by('tags').querySelector('[data-path="'+id+'"]'):null;
    if(chip){x=parseFloat(chip.style.left);y=parseFloat(chip.style.top)}
    const nearby=hits(x,y,14);
    const choices=VTPathView.choices(nearby,id);
    if(choices.length>1)choose(choices);
    else if(choices.length)detail(choices[0],nearby);
    else if(id!=null)return;
    else if(active){active=null;VTSegment.close();repaint()}
  }
  function showTip(e){
    if(!frame||e.pointerType!=='mouse'||e.buttons||e.target.closest('button,a,#netKey'))return;
    const rect=by('map').getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
    const hit=hits(x,y,7)[0];
    if(!hit||by('map').classList.contains('placing'))return;
    tip.textContent=label(hit.p)+' · '+scoreText(hit.p)+(rating(hit.p)?t(' for 1 km',' sur 1 km'):'');
    tip.hidden=false;
    tip.style.left=Math.max(frame.left+5,Math.min(frame.w-tip.offsetWidth-7,x+14))+'px';
    tip.style.top=(y>60?y-tip.offsetHeight-12:y+14)+'px';
    by('map').classList.add('overPath');
  }
  function hideTip(){tip.hidden=true;by('map').classList.remove('overPath')}
  for(const event of ['pointermove','pointerleave','pointerdown'])by('map').addEventListener(event,hideTip);
  by('map').addEventListener('pointermove',showTip);
  // Batch strokes by colour and thickness. Hit testing uses the original projected
  // vertices so even a very short connector can be inspected at high zoom.
  function draw({w,h,left,dx,dy,k,zoom}){
    const colors=scheme(),strokes=new Map(),chips=[];
    const width=Math.min(7,Math.max(1.8,2.8+(zoom-12)*.83));
    function path(d,color,size,dashed=false){
      svg('path',{d,fill:'none',stroke:color,'stroke-width':size,'stroke-linecap':'round','stroke-linejoin':'round',
        ...(dashed?{'stroke-dasharray':'2 5'}:{})});
    }
    let selected,selectedWidth;
    const top=70,bottom=h-key.offsetHeight-50;
    for(const p of net.paths){
      const [x,y,X,Y]=p.box;
      if(X*k+dx< -18||x*k+dx>w+18||Y*k+dy< -18||y*k+dy>h+18)continue;
      const index=keyFor(p);
      if(filter!=null&&filter!==index)continue;
      const xy=p.xy.map(([a,b])=>[a*k+dx,b*k+dy]);
      const d='M'+xy.map(([a,b])=>a.toFixed(1)+' '+b.toFixed(1)).join('L');
      const size=Math.max(1.65,width*VTUtility.thickness(score(p)));
      const key=index+'-'+size;
      if(!strokes.has(key))strokes.set(key,{index,size,lines:[]});
      strokes.get(key).lines.push(d);visible.push({p,xy});
      if(active===p){selected=d;selectedWidth=size}
      if(!scores||!p.rating)continue;
      let best,span=0;
      for(let i=1;i<xy.length;i++){
        const a=xy[i-1],b=xy[i];
        const steps=Math.min(60,Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/65)));
        for(let j=0;j<steps;j++){
          const [u,v]=lerp(a,b,(j+.5)/steps);
          if(u<left+27||u>w-27||v<top||v>bottom||(u>w-88&&v<239))continue;
          span++;
          const room=Math.min(u-left,w-u,v-top,bottom-v);
          if(!best||room>best.room)best={p,u,v,room};
        }
      }
      if(best)chips.push({...best,span});
    }
    const batches=[...strokes.values()].sort((a,b)=>b.size-a.size);
    for(const batch of batches){
      batch.d=batch.lines.join('');
      path(batch.d,'#ffffffdf',batch.size+1.9);
    }
    for(const {d,index,size} of batches)path(d,colors[index].color,size,index===colors.length-1);
    if(selected){path(selected,'#132f34',selectedWidth+5);path(selected,'white',selectedWidth+2);path(selected,color(active),selectedWidth)}
    // Reserve space for the controls and spread labels across the map.
    // Less prominent segments stay tappable at all zoom levels.
    const shown=[];
    for(const {p,u,v} of chips.sort((a,b)=>b.span-a.span||b.p.length-a.p.length)){
      if(shown.some(([x,y])=>Math.hypot((x-u)/91,(y-v)/57)<1))continue;
      if(shown.length>=Math.max(4,Math.floor((w-left)*(bottom-top)/17500)))break;
      shown.push([u,v]);
      const b=document.createElement('button');
      b.className='pathBadge';b.dataset.path=p.id;b.textContent=score(p);
      b.style.left=u+'px';b.style.top=v+'px';b.style.setProperty('--tone',band(score(p))===2?'#a45400':color(p));
      b.setAttribute('aria-label',label(p)+t(' · Estimated comfort for 1 km ',' · Confort estimé sur 1 km ')+score(p)+'/100 · '+length(p.length));
      b.setAttribute('aria-controls','segment');
      b.onclick=e=>{if(!e.detail)tap(u,v,b)};
      by('tags').append(b);
    }
    if(!visible.length)statusText(filter==null?t('No mapped paths here','Aucun tracé ici'):t('No matches here · Tap the filter to clear','Aucun résultat ici · Touchez le filtre pour le retirer'));
  }
  function paint(view,params,fr){
    lang=fr?'fr':'en';
    hideTip();visible=[];
    frame=view==='routes'?null:params;
    by('networkInfo').hidden=by('netCredit').hidden=key.hidden=!frame;
    by('routeCredit').hidden=!!frame;
    status.hidden=true;
    const holder=by(frame?'networkInfo':'results');
    if(pick.parentElement!==holder)holder.append(pick);
    if(!frame){
      if(by('drawer').open&&by('pathChoices'))by('drawer').close();
      active=null;filter=null;return;
    }
    if(scores!==(view==='scores')){scores=!scores;filter=null}
    if(!net){
      key.hidden=true;load();
      statusText(loadFailed?t('Path data unavailable','Tracés indisponibles'):t('Loading bike paths…','Chargement du réseau…'),loadFailed);
      return;
    }
    by('netTotal').textContent=number(Math.round(net.total/1000))+t(' km mapped',' km cartographiés');
    if(!lookup&&scores){
      key.hidden=true;scores=false;
      draw(params);
      statusText(roadFailed?t('Scores unavailable · Showing types','Notes indisponibles · Types affichés'):t('Calculating comfort scores…','Calcul des notes de confort…'),roadFailed);
      scores=true;return;
    }
    legend();draw(params);
  }
  return {paint,tap,hideTip,plan,trialAt,chooseTrial,trialChoices,selectArea,cyclingPaths:()=>net?.paths,reset(){active=null;filter=null;selectArea()},bounds:()=>net?.bounds};
};

// Search only the lines drawn by the active layer and filter, once per municipal part.
VTPathView.hits=(visible,x,y,radius,{nearest,lerp})=>{
  const found=[];
  for(const {p,xy} of visible){
    let d=radius,at;
    for(let j=1;j<xy.length;j++){
      const near=nearest([x,y],xy[j-1],xy[j]);
      if(near.d<d){
        d=near.d;at=lerp(p.coordinates[j-1],p.coordinates[j],near.t);
      }
    }
    if(at)found.push({p,at,d});
  }
  return found.sort((a,b)=>a.d-b.d);
};

// A badge already identifies a specific path. Otherwise only ask about
// lines within five screen pixels of the nearest hit, regardless of score.
VTPathView.choices=(hits,id)=>{
  if(id!=null)return hits.filter(hit=>hit.p.id===Number(id));
  return hits.filter(hit=>hit.d<=hits[0].d+5);
};
// December 2026. Ville de Gatineau PISTE_CYCLABLE (CC BY 4.0) and
// © OpenStreetMap contributors (ODbL). Connection details apply only to
// the selected municipal line, never to a nearby road or its rating.
VTPathView.connectionNote=(()=>{
  // Full ordered geometry at the public layer's six-decimal precision.
  const exit=[
    [-75745314,45423445],[-75745249,45423358],[-75745197,45423260],
    [-75745145,45423145],[-75745104,45423038],[-75745083,45422950],
    [-75745078,45422842],[-75745088,45422725],[-75745124,45422573],
    [-75745163,45422478],[-75745212,45422389],[-75745360,45422158],
    [-75745464,45422005],[-75745600,45421828],[-75745665,45421759]
  ];
  const exitNote=[
    'This path follows the west side of the exit ramp to the lights at Boulevard Alexandre-Taché.',
    'Ce sentier longe le côté ouest de la bretelle de sortie jusqu’aux feux du boulevard Alexandre-Taché.'
  ];
  // 1659 leads away from Pink. The public layer retains seven vertices.
  const coniferes=[
    [-75779614,45444585],[-75779577,45444570],[-75779535,45444565],
    [-75779492,45444568],[-75779488,45444569],[-75779446,45444573],
    [-75779404,45444570],[-75779364,45444560],[-75779244,45444518],
    [-75779210,45444509],[-75779174,45444505],[-75779138,45444507]
  ];
  const coniferesNote=[
    'This short path links the southeast corner of Chemin Pink and Rue de la Gravité to the shared roadway on Rue des Conifères.',
    'Ce court sentier relie le coin sud-est du chemin Pink et de la rue de la Gravité à la chaussée désignée de la rue des Conifères.'
  ];
  // 1837 ends where 1836 turns away from Maloney. Match both published
  // simplifications without extending the path label to either roadway.
  const maloney=[
    [-75650794,45483666],[-75650697,45483676],[-75650529,45483694],
    [-75650397,45483710],[-75650296,45483723],[-75650095,45483751],
    [-75650038,45483760],[-75649845,45483788],[-75649721,45483806],
    [-75649663,45483810],[-75649605,45483805],[-75649550,45483793]
  ];
  const maloneyNote=[
    'Several driveways cross the path on the south side of Boulevard Maloney Est. East of Rue Main, the path turns to follow Rue Notre-Dame.',
    'Plusieurs entrées traversent la piste du côté sud du boulevard Maloney Est. À l’est de la rue Main, la piste bifurque vers la rue Notre-Dame.'
  ];
  const notreDame=[
    [-75649550,45483793],[-75649531,45483786],[-75649512,45483778],
    [-75649494,45483769],[-75649385,45483708],[-75649159,45483584],
    [-75649026,45483511],[-75648806,45483389],[-75648567,45483257],
    [-75648482,45483209],[-75648412,45483170],[-75648195,45483073],
    [-75648019,45482976],[-75647999,45482965]
  ];
  const notreDameNote=[
    'This path follows the southwest side of Rue Notre-Dame toward Rue Jean-René-Monette. A marked pedestrian crossing cuts across the path.',
    'Cette piste longe le côté sud-ouest de la rue Notre-Dame vers la rue Jean-René-Monette. Un passage piéton marqué traverse la piste.'
  ];
  // 2034 runs east from the Paquette crossing to the near corner at Main.
  const verendrye=[
    [-75657415,45500557],[-75657047,45500620],[-75656582,45500670],
    [-75656185,45500711],[-75655614,45500749],[-75655312,45500764],
    [-75654747,45500796],[-75654417,45500818],[-75653894,45500857],
    [-75653574,45500863],[-75653185,45500890]
  ];
  const verendryeNote=[
    'This two-way shared path follows the north side of Boulevard La Vérendrye Ouest from Rue Paquette to the northwest corner of Rue Main.',
    'Cette piste polyvalente à double sens longe le côté nord du boulevard La Vérendrye Ouest, de la rue Paquette jusqu’au coin nord-ouest de la rue Main.'
  ];
  const notes=[
    [1,verendrye,verendryeNote],
    [1,[0,1,3,4,6,8,9,10].map(i=>verendrye[i]),verendryeNote],
    // 2033 crosses Paquette, distinct from the crossing of the boulevard.
    [7,[[-75657638,45500484],[-75657415,45500557]],
      ['The path crosses Rue Paquette at the lights and continues west on the north side of Boulevard La Vérendrye Ouest.',
       'La piste traverse la rue Paquette aux feux et continue vers l’ouest du côté nord du boulevard La Vérendrye Ouest.']],
    [1,maloney,maloneyNote],
    [1,[0,4,8,9,10,11].map(i=>maloney[i]),maloneyNote],
    [1,notreDame,notreDameNote],
    [1,[0,3,10,11,13].map(i=>notreDame[i]),notreDameNote],
    // 1983 crosses the side street, separate from the two path segments.
    [7,[[-75647999,45482965],[-75647895,45482907]],
      ['The path crosses Rue Jean-René-Monette on the southwest side of Rue Notre-Dame.',
       'La piste traverse la rue Jean-René-Monette du côté sud-ouest de la rue Notre-Dame.']],
    // 1769, 1770 and 1773 are distinct crossings at the same junction.
    [7,[[-75779642,45444786],[-75779614,45444585]],
      ['The crossing at the lights east of Rue de la Gravité spans both carriageways of Chemin Pink. The path toward Rue des Conifères starts at its south end.',
       'Ce passage aux feux traverse les deux chaussées du chemin Pink à l’est de la rue de la Gravité. Le sentier vers la rue des Conifères commence à son extrémité sud.']],
    [7,[[-75779828,45444549],[-75779871,45444759]],
      ['Just west of Rue de la Gravité, a marked crossing at the lights connects the south path to the north sidewalk across Chemin Pink.',
       'Ce passage aux feux traverse le chemin Pink à l’ouest de la rue de la Gravité. Il rejoint le trottoir du côté nord.']],
    [7,[[-75779614,45444585],[-75779828,45444549]],
      ['This crossing links the two sides of Rue de la Gravité just south of Chemin Pink. The path continues west along Pink and east toward Rue des Conifères.',
       'Ce passage traverse la rue de la Gravité du côté sud du chemin Pink. La piste longe le chemin Pink vers l’ouest et le sentier mène à la rue des Conifères vers l’est.']],
    [0,coniferes,coniferesNote],
    [0,[0,1,2,5,6,9,11].map(i=>coniferes[i]),coniferesNote],
    // 1040, east of the crossing.
    [0,[[-75745147,45423788],[-75745217,45423644],[-75745256,45423536]],
      ['This short path connects Trail 5 to the crossing on Promenade de la Gatineau.',
       'Ce court tronçon relie le sentier 5 à la traversée de la promenade de la Gatineau.']],
    // 1041, the crossing itself. Keep the municipal connector unrated.
    [7,[[-75745256,45423536],[-75745314,45423445]],
      ['This link crosses Promenade de la Gatineau. Trail 5 is on the east side.',
       'Cette liaison traverse la promenade de la Gatineau. Le sentier 5 est du côté est.']],
    // 457, west of the exit ramp. The public geometry omits one vertex.
    [0,exit,exitNote],
    [0,exit.filter((_,i)=>i!==11),exitNote]
  ];
  return ({kind,coordinates})=>{
    for(const [type,points,text] of notes){
      if(kind!==type||coordinates.length!==points.length)continue;
      if(points.every(([x,y],i)=>Math.round(coordinates[i][0]*1e6)===x&&
         Math.round(coordinates[i][1]*1e6)===y))return text;
    }
  };
})();
if(typeof module!=='undefined')module.exports=VTPathView;
