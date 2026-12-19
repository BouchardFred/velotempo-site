/* One reusable viewer below the map. Load the city scene only on selection.
   No URL parameters or history entries are created for a selected point. */
const VTSegment=(()=>{
  const el=id=>document.getElementById(id);
  const panel=el('segment'),canvas=el('segmentCanvas'),slider=el('modelAt'),button=el('modelPlay');
  const notice=el('modelNotice'),status=el('modelStatus'),retry=el('retryModel');
  let dbPromise,version=0,scene,render,frame=0,last,playing=false,drag,fr=false;
  const tr=(en,french)=>fr?french:en;
  let proposed=false;
  const state={position:0,yaw:0,tilt:0,overview:false};
  const advance=VTRide.speed(button,tr);
  function play(on){
    if(on&&state.position>=scene.track.length-.02)state.position=0;
    playing=on;last=0;
    button.textContent=on?tr('Ⅱ Pause','Ⅱ Pause'):tr('▶ Play','▶ Lecture');
    paint();
  }
  function paint(){
    if(!render||frame)return;
    frame=requestAnimationFrame(now=>{
      frame=0;
      const end=scene.track.length;
      if(playing){
        state.position=Math.min(end,state.position+advance(last?now-last:0));last=now;
        if(state.position>=end)play(false);else paint();
      }
      slider.value=Math.round(state.position);
      el('modelProgress').value=Math.round(state.position)+' / '+Math.round(end)+' m';
      render(scene.camera(state),playing||!!drag,proposed);
    });
  }
  function angle(above){
    state.overview=above;state.yaw=state.tilt=0;
    el('streetLevel').setAttribute('aria-pressed',!above);el('bird').setAttribute('aria-pressed',above);
    paint();
  }
  function close(){
    version++;cancelAnimationFrame(frame);frame=0;playing=false;drag=null;
    render?.dispose();render=scene=null;panel.hidden=true;
    retry.onclick=null;retry.hidden=notice.hidden=true;
    status.textContent='';
    el('segmentDetails').replaceChildren();
    el('segmentDetails').hidden=proposed=false;
    el('trialResult').replaceChildren();
    el('trialSwitch').hidden=el('trialResult').hidden=true;
  }
  function compare(on){
    proposed=on;
    el('trialSwitch').hidden=false;
    el('laneOptions').setAttribute('aria-label',tr('Compare lane designs','Comparer les aménagements'));
    el('segmentTitle').textContent=on?tr('What if we separated the lane?', 'Et si on séparait la bande ?'):tr('Painted bike lane','Bande cyclable');
    el('asMapped').setAttribute('aria-pressed',!on);
    el('separate').setAttribute('aria-pressed',on);
    el('segmentDetails').hidden=on;
    el('trialResult').hidden=!on;
    paint();
  }
  el('asMapped').onclick=()=>compare(false);
  el('separate').onclick=()=>compare(true);
  function back(){
    el('map').scrollIntoView({block:'center'});el('map').focus({preventScroll:true});
  }
  el('endSegment').onclick=()=>{close();back()};
  el('bird').onclick=()=>angle(true);el('streetLevel').onclick=()=>angle(false);
  button.onclick=()=>play(!playing);
  slider.oninput=()=>{play(false);state.position=Math.min(+slider.value,scene.track.length);paint()};
  function turn(x,y){
    state.yaw+=x;state.tilt=Math.max(-1,Math.min(1,state.tilt+y));paint();
  }
  canvas.onpointerdown=e=>{if(e.isPrimary){canvas.setPointerCapture(e.pointerId);drag=e}};
  canvas.onpointermove=e=>{
    if(!drag||!e.isPrimary)return;
    turn((drag.clientX-e.clientX)*.006,(e.clientY-drag.clientY)*.005);drag=e;
  };
  canvas.onpointercancel=canvas.onpointerup=canvas.onlostpointercapture=()=>{drag=null;paint()};
  canvas.onkeydown=e=>{
    if(!e.key.startsWith('Arrow'))return;
    e.preventDefault();turn(e.key==='ArrowLeft'?-.14:e.key==='ArrowRight'?.14:0,e.key==='ArrowUp'?.08:e.key==='ArrowDown'?-.08:0);
  };
  new ResizeObserver(paint).observe(canvas);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)play(false)});
  function show(title,content,at,pathId,french){
    close();fr=french;
    const id=version;
    el('segmentTitle').textContent=title;
    el('segmentDetails').innerHTML=content;
    canvas.setAttribute('aria-label',tr('3D preview. Drag to look around.','Aperçu 3D. Glissez pour regarder autour.'));
    slider.setAttribute('aria-label',tr('Distance in metres','Distance en mètres'));
    el('speed').title=tr('Playback speed','Vitesse de lecture');
    el('speed').setAttribute('aria-label',el('speed').title);
    panel.hidden=false;
    retry.textContent=tr('Retry 3D preview','Réessayer l’aperçu 3D');
    el('segmentTitle').focus({preventScroll:true});
    // Let the lane controls settle before positioning the phone viewport.
    queueMicrotask(()=>{if(id===version)panel.scrollIntoView({block:'start'})});
    return build(id,at,pathId);
  }
  // Retry only the scene. Reopening the panel would discard the rider's
  // selected design, comparison and route actions.
  function message(text,canRetry=false){
    const focused=document.activeElement===retry;
    status.textContent=text;
    notice.hidden=!text;
    el('modelBar').hidden=el('modelAngles').hidden=canvas.hidden=!!text;
    if(focused&&!canRetry)(text?status:canvas).focus({preventScroll:true});
    retry.hidden=!canRetry;
  }
  async function build(id,at,pathId){
    if(id!==version)return;
    // Keep keyboard focus on the button during a retry, but ignore repeat taps.
    retry.onclick=null;
    retry.setAttribute('aria-disabled','true');
    message(tr('Building the 3D preview…','Création de l’aperçu 3D…'),!retry.hidden);
    try{
      dbPromise??=VTCity.load().catch(err=>{dbPromise=null;throw err});
      const db=await dbPromise;
      if(id!==version)return;
      const pos=VTCity.project(at);
      // Use the selected inventory line even where several lines meet.
      let hit;
      if(pathId!=null){
        const exact=db.all.filter(o=>o.layer===2)[pathId];
        if(exact)hit=db.nearest(pos,2,2,[exact]);
      }else{
        // Route lines use a different source. Only model a nearby feature.
        hit=[db.nearest(pos,2,14),db.nearest(pos,0,14)].filter(Boolean).sort((a,b)=>a.d-b.d)[0];
      }
      if(!hit){message(tr('No nearby 3D coverage here.','Aucun modèle 3D à proximité.'));return}
      const lane=pathId!=null&&hit.obj.type===11;
      const section=db.section(hit,lane&&hit.at>db.path(hit.obj).length*.5);
      const buildings=await db.buildings(section.center).catch(()=>[]);
      if(id!==version)return;
      scene=VTCityScene.make(db,section,buildings,lane);
      render=makeViewer(canvas,scene.mesh,scene.original);
      message('');slider.max=Math.round(scene.track.length);
      state.position=Math.min(section.at,scene.track.length);
      angle(false);play(false);
    }catch{
      if(id!==version)return;
      retry.setAttribute('aria-disabled','false');
      retry.onclick=()=>build(id,at,pathId);
      message(tr('3D preview unavailable. The segment details are still here.',
        'Aperçu 3D indisponible. Les détails du tronçon restent accessibles.'),true);
    }
  }
  function route(index,here,french,trial,part){
    fr=french;
    const kind=VTInfra.kinds[here.span.kind];
    const type=VTInfra.types[part.code];
    const title=here.street||kind[fr?'fr':'en'];
    const note=here.note?.[fr?'fr':'en'];
    const html='<div class="netDetail"><div class="netSummary" style="--tone:'+kind.color+'"><strong>'+type[fr?'fr':'en']+'</strong><b>'+distance(here.section.meters)+'</b></div>'+
      (note?'<div class="streetNote"><strong>'+note[0]+'</strong><br>'+note[1]+'</div>':'')+
      '<div class="netRow"><span>'+tr('Comfort for 1 km','Confort sur 1 km')+'</span><b>'+(part.quality==null?tr('Unrated','Sans note'):part.quality+'/100')+'</b></div>'+
      '<div class="netRow"><span>'+tr('Stress','Stress')+' · '+smallCost(part.rate)+' min/km</span><b>'+smallCost(part.rate*here.section.meters/1000)+tr(' equiv. min',' min équiv.')+'</b></div><p class="small">'+
      (part.quality==null?tr('A provisional weight covers this unknown section. ','Cette portion inconnue a un poids provisoire. '):'')+
      tr('The length follows the same mapped type and can cross street boundaries.','La longueur couvre le même type d’aménagement et peut inclure plusieurs rues.')+'</p><p>'+
      tr('At ','À ')+distance(here.distance)+tr(' along this route. The preview uses the nearest mapped path or street in Gatineau.',' du départ. L’aperçu utilise la piste ou la rue cartographiée la plus proche à Gatineau.')+
      '</p><div class="netActions"><button id="walkRoute">'+tr('Explore route','Explorer le trajet')+'</button>'+
      (trial?'<button id="trialHere">'+tr('What if we separated this lane?','Et si on séparait cette bande ?')+'</button>':'')+'</div></div>';
    show(title,html,here.point,null,fr);
    if(trial)el('trialHere').onclick=trial;
    el('walkRoute').onclick=()=>{VTMap.inspect(index,here.distance);back()};
  }
  return {close,show,route,back,compare};
})();
