/* This tab owns the trimmed tracks. No upload, storage or route searches. */
const VTRideLayer=(()=>{
  const el=id=>document.getElementById(id);
  const button=el('myRides'),panel=el('onMapRides'),badge=button.querySelector('b');
  const colors=['#c11768','#2830b0','#7c2ea6','#aa4000','#133f49'];
  let fr=false,rides=[],sample=false,batch=0;
  const t=(en,french)=>fr?french:en;
  const number=n=>n.toLocaleString(fr?'fr-CA':'en-CA',{maximumFractionDigits:1});
  function name(r){return (sample?t('Example ','Exemple '):t('Ride ','Sortie '))+(r.id+1)}
  function draw(frame=false){
    VTMap.showRides(rides.filter(r=>r.visible),frame);
  }
  function render(){
    badge.hidden=panel.hidden=!rides.length;
    badge.textContent=rides.length;
    panel.replaceChildren();
    if(!rides.length)return;
    panel.innerHTML='<div class="netHeading"><h2>'+t('My rides','Mes trajets')+'</h2><button id="manageRides">'+t('Manage rides','Gérer les trajets')+'</button></div>'+
      '<p>'+t('Dashed lines show the retained parts of each ride. Select rides to compare them on the map.','Les pointillés indiquent les portions conservées. Sélectionnez des trajets pour les comparer sur la carte.')+'</p><div id="rideRows"></div>';
    el('manageRides').onclick=manage;
    for(const r of rides){
      const row=document.createElement('label');
      const speed=3600*r.km/r.seconds;
      row.style.setProperty('--line',r.color);
      row.innerHTML='<input type="checkbox" '+(r.visible?'checked':'')+'><i></i><strong>'+name(r)+'</strong><span>'+number(r.km)+' km · '+number(r.seconds/60)+' min · '+number(speed)+' km/h</span>';
      row.firstChild.onchange=e=>{r.visible=e.target.checked;draw()};
      el('rideRows').append(row);
    }
  }
  function apply(items,demo){
    sample=demo;
    rides=items.map((item,id)=>({...item,id,color:colors[id%colors.length],visible:true}));
    render();draw(true);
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
        valid.push(item);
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
      '</p><p class="small">'+t('Files stay in this tab. We hide the first and last 500 m. At least 500 m must remain. The map requests tiles for the area you view.',
      'Les fichiers restent dans cet onglet. Les 500 premiers et derniers mètres sont masqués. Le trajet doit conserver au moins 500 m. La carte demande des tuiles pour la zone affichée.')+'</p>'+
      '<label class="gpxPick">'+(rides.length?t('Replace rides with GPX files','Remplacer par des fichiers GPX'):t('Open GPX files','Ouvrir des fichiers GPX'))+'<input type="file" id="mapFiles" accept=".gpx,application/gpx+xml" multiple></label>'+
      '<button id="demoRide">'+t('Try two example rides','Essayer deux exemples')+'</button>'+
      '<div id="rideState" role="status"></div><button id="seeRides" '+(rides.length?'':'hidden')+'>'+t('Show rides on map','Afficher sur la carte')+'</button>'+
      (rides.length?'<button id="clearRides">'+t('Remove all rides','Retirer tous les trajets')+'</button>':'')+'</div>');
    el('mapFiles').onchange=e=>{const files=Array.from(e.target.files);e.target.value='';read(files)};
    el('demoRide').onclick=()=>{
      const demo=VTExamples.slice(0,2).map(r=>{
        let time=0,prev;
        const points=r.coordinates.map(([lon,lat])=>{
          if(prev)time+=Math.max(.2,Math.hypot((lon-prev.lon)*78000,(lat-prev.lat)*111195)/4.5);
          return prev={lat,lon,t:time};
        });
        return VTGPX.trace([points]);
      });
      el('drawer').close();apply(demo,true);
    };
    el('seeRides').onclick=()=>{el('drawer').close();rides.forEach(r=>r.visible=true);render();draw(true)};
    if(el('clearRides'))el('clearRides').onclick=()=>{el('drawer').close();apply([],false)};
  }
  button.onclick=manage;
  el('drawer').addEventListener('close',()=>{batch++});
  return {language(french){fr=french;render()}};
})();
