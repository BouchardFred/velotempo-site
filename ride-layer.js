/* This tab owns the trimmed tracks. No upload, storage or route searches. */
const VTRideLayer=(()=>{
  const el=id=>document.getElementById(id);
  const button=el('myRides'),panel=el('onMapRides'),badge=button.querySelector('b');
  const colors=['#c11768','#2830b0','#7c2ea6','#aa4000','#133f49'];
  let fr=false,rides=[],sample=false,batch=0;
  const t=(en,french)=>fr?french:en;
  const number=n=>n.toLocaleString(fr?'fr-CA':'en-CA',{maximumFractionDigits:1});
  function name(r){return sample?VTExamples[r.id].corridor:t('Ride ','Sortie ')+r.fileNumber}
  function visible(){return rides.filter(r=>r.visible)}
  function draw(frame=false){
    VTMap.showRides(visible(),frame);
  }
  function duration(seconds){
    const n=Math.round(Math.abs(seconds)),m=Math.floor(n/60),s=n%60;
    return [m&&m+' min',(!m||s)&&s+' s'].filter(Boolean).join(' ');
  }
  function signed(n,format,threshold){
    return Math.abs(n)<threshold?format(0):(n>0?'+':'−')+format(Math.abs(n));
  }
  function compare(){
    const list=visible(),out=el('rideComparison');
    const clear=el('toggleRides');
    if(clear)clear.textContent=list.length?t('Deselect all','Tout désélectionner'):t('Select all','Tout sélectionner');
    // A selected pair may otherwise share a colour in a batch of six or more.
    for(const r of rides){
      r.color=colors[r.id%colors.length];
      if(list.length===2&&r===list[1]&&r.color===list[0].color)r.color=colors[(r.id+1)%colors.length];
      el('rideRows').children[r.id].style.setProperty('--line',r.color);
    }
    const [a,b]=list,delta=list.length===2?VTGPX.compare(a,b):null;
    const incomplete=list.length===2?!delta:list.some(r=>r.excluded);
    out.classList.toggle('warning',incomplete);
    if(incomplete){
      out.textContent=t('Recording gaps or invalid intervals were omitted. Totals may be incomplete, so differences are hidden.',
        'Des interruptions ou intervalles invalides ont été exclus. Les totaux peuvent être incomplets. Les écarts sont masqués.');
    }else if(delta){
      const title=document.createElement('strong');
      title.textContent=name(b)+t(' vs ',' par rapport à ')+name(a);
      const diff=document.createElement('span');
      diff.textContent=signed(delta.seconds,duration,.5)+' · '+signed(delta.km,number,.05)+' km';
      out.replaceChildren(title,diff);
    }else{
      out.textContent=rides.length===1?'':t('Select two rides to compare time and distance.','Sélectionnez deux sorties pour comparer la durée et la distance.');
    }
    out.hidden=!out.textContent;
  }
  function render(){
    badge.hidden=panel.hidden=!rides.length;
    badge.textContent=rides.length;
    panel.replaceChildren();
    if(!rides.length)return;
    const note=sample?t('Simulated at 16.2 km/h on the two example routes. Times and distances exclude the hidden ends.',
      'Trajets simulés à 16,2 km/h. Les durées et distances excluent les extrémités masquées.'):
      t('Only the dashed sections count. Slow time includes pauses and riding at 3 km/h or less.',
      'Seules les portions en pointillés comptent. Le temps au ralenti inclut les pauses et les déplacements à 3 km/h ou moins.');
    panel.innerHTML='<div class="netHeading"><h2 tabindex="-1">'+t('My rides','Mes trajets')+'</h2><button id="manageRides">'+t('Manage rides','Gérer les trajets')+'</button>'+
      (rides.length>2?'<button id="toggleRides"></button>':'')+'</div>'+
      '<p>'+note+'</p><div id="rideComparison" role="status" aria-atomic="true"></div><div id="rideRows"></div>';
    el('manageRides').onclick=manage;
    for(const r of rides){
      const row=document.createElement('label');
      const speed=3600*r.km/r.seconds;
      row.innerHTML='<input type="checkbox" '+(r.visible?'checked':'')+'><i></i><strong></strong><span>'+number(r.km)+' km · '+duration(r.seconds)+' · '+number(speed)+' km/h</span>'+
        (sample?'':'<small>'+t('Slow time','Au ralenti')+' · '+duration(r.slowSec)+'</small>')+
        (r.excluded?'<small class="rideWarning">'+t('Omitted intervals','Intervalles exclus')+' · '+r.excluded+'</small>':'');
      row.querySelector('strong').textContent=name(r);
      row.firstChild.onchange=e=>{r.visible=e.target.checked;compare();draw()};
      el('rideRows').append(row);
    }
    if(el('toggleRides'))el('toggleRides').onclick=()=>{
      const all=!visible().length;
      rides.forEach(r=>{r.visible=all;el('rideRows').children[r.id].firstChild.checked=all});
      compare();draw();
    };
    compare();
  }
  function show(){
    draw(true);
    const title=panel.querySelector('h2');
    title.focus({preventScroll:true});
    // Keep the selection controls visible even for a long batch.
    panel.scrollIntoView({block:panel.offsetHeight>window.innerHeight*.8?'start':'end'});
  }
  function apply(items,demo){
    sample=demo;
    // Keep only the trimmed metrics, overlay and original file number.
    rides=items.map(({lines,km,seconds,slowSec,excluded,fileNumber},id)=>
      ({lines,km,seconds,slowSec,excluded,fileNumber,id,visible:true}));
    render();
    if(rides.length&&!el('drawer').open)show();
    else draw(!!rides.length);
  }
  function examples(){
    apply(VTExamples.slice(0,2).map(r=>VTGPX.simulate(r.coordinates)),true);
  }
  async function read(files){
    const id=++batch;
    const status=el('rideState');
    if(files.length>20){status.textContent=t('Select up to 20 rides.','Choisissez au plus 20 trajets.');return}
    if(!files.length)return;
    const valid=[],errors=[];
    status.textContent=t('Reading rides…','Lecture des trajets…');
    for(const [i,file] of files.entries()){
      try{
        if(file.size>10*1024*1024)throw Error('size');
        const text=await file.text();
        if(id!==batch||!el('drawer').open)return;
        const item=VTGPX.trace(VTGPX.parse(text));
        if(item.lines.some(line=>line.some(([x,y])=>x< -76.4||x> -75.1||y<44.9||y>45.8)))throw Error('area');
        valid.push({...item,fileNumber:i+1});
      }catch(error){
        const why={
          size:t('over 10 MB','plus de 10 Mo'),short:t('too short after trimming','trop court après retrait des extrémités'),
          time:t('missing usable times','horodatage inutilisable'),area:t('outside Gatineau–Ottawa','hors de Gatineau–Ottawa')
        };
        errors.push(t('File ','Fichier ')+(i+1)+' · '+(why[error.message]||t('invalid GPX','GPX invalide')));
      }
    }
    if(id!==batch)return;
    if(!errors.length)el('drawer').close();
    if(valid.length)apply(valid,false);
    if(errors.length){
      status.textContent=t('Rides added to map','Trajets sur la carte')+' · '+valid.length+' / '+files.length+'\n'+errors.join('\n');
      if(valid.length)el('seeRides').hidden=false;
    }
  }
  function manage(){
    open(t('My rides','Mes trajets'),'<div class="netDetail" id="rideManager"><p>'+
      t('Compare recorded rides with bike paths and comfort scores. Choose up to 20 timed GPX tracks from Gatineau–Ottawa, up to 10 MB each.',
        'Comparez vos sorties au réseau cyclable et aux notes de confort. Choisissez jusqu’à 20 traces GPX horodatées de Gatineau–Ottawa, de 10 Mo chacune.')+
      '</p><p class="small">'+t('Files stay in this tab. We hide the first and last 500 m and anything within 500 m of either end. At least 500 m must remain. The map requests tiles for the area you view.',
      'Les fichiers restent dans cet onglet. Les 500 premiers et derniers mètres et les zones à moins de 500 m de chaque extrémité sont masqués. Le trajet doit conserver au moins 500 m. La carte demande des tuiles pour la zone affichée.')+'</p>'+
      '<label class="gpxPick">'+(rides.length?t('Replace rides with GPX files','Remplacer par des fichiers GPX'):t('Open GPX files','Ouvrir des fichiers GPX'))+'<input type="file" id="mapFiles" accept=".gpx,application/gpx+xml" multiple></label>'+
      '<button id="demoRide">'+t('Try two example rides','Essayer deux exemples')+'</button>'+
      '<div id="rideState" role="status"></div><button id="seeRides" '+(rides.length?'':'hidden')+'>'+t('Show rides on map','Afficher sur la carte')+'</button>'+
      (rides.length?'<button id="clearRides">'+t('Remove all rides','Retirer tous les trajets')+'</button>':'')+'</div>');
    el('mapFiles').onchange=e=>{const files=Array.from(e.target.files);e.target.value='';read(files)};
    el('demoRide').onclick=()=>{el('drawer').close();examples()};
    el('seeRides').onclick=()=>{
      el('drawer').close();
      if(!visible().length){rides.forEach(r=>r.visible=true);render()}
      draw(true);el('map').focus({preventScroll:true});
    };
    if(el('clearRides'))el('clearRides').onclick=()=>{el('drawer').close();apply([],false)};
  }
  button.onclick=manage;
  el('drawer').addEventListener('close',()=>{batch++});
  return {examples,language(french){fr=french;render()}};
})();
