'use strict';
const $=id=>document.getElementById(id);
let fr=new URLSearchParams(location.search).get('lang')==='fr';
const tr=(en,french)=>fr?french:en;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fields=[$('origin'),$('destination')];
const colors=['#00755a','#315dbb','#a4491a','#7546a9','#ad2d61'];
const example=['855 de la Gappe, Gatineau','Rideau Falls Park, Ottawa'];
// The hour each way leaves at. It sets the light and the part of the day.
const hours={go:8,home:17};
let preferences=VTResult.atHour({...VTUtility.defaults,hour:hours.go});
// A trip and its ride home are two searches: one-way streets change the way
// back. The fields and "confirmed" always hold the trip there.
let way='go',legs={},editing=false;
const ends=()=>way==='home'?confirmed.slice().reverse():confirmed;
let state,confirmed=[null,null],work,selecting,selection=0;
const landmarks=example.map((label,i)=>{
  const [lon,lat]=VTExamples[0].coordinates.at(i===0?0:-1);
  return {label,lon,lat};
});
const suggestions=VTSuggestions.attach(fields,tr,landmarks,(i,item,submitted,keyboard)=>{
  confirmed[i]=item;fields[i].value=item.label;
  if(submitted){find();return}
  status();state=pending();render();
  if(!confirmed[1-i]&&!fields[1-i].value)fields[1-i].focus();
  else if(!keyboard)fields[i].blur();
});
function examples(){
  return VTExamples.map((r,i)=>({...r,color:colors[i],example:i}));
}
function status(text=''){
  for(const id of ['status','resultStatus']){$(id).textContent=text;$(id).hidden=!text}
}
function cancel(keepPreview=false){
  if(work)work.abort();
  suggestions.close(keepPreview);
  work=null;$('compare').disabled=false;$('results').removeAttribute('aria-busy');$('choice').hidden=true;$('choice').replaceChildren();
  $('submit').disabled=false;status();
}
// A new trip starts with the way there.
function newTrip(){
  way='go';legs={};editing=false;VTToday.newTrip();
  if(preferences.hour!==hours.go)preferences=VTResult.atHour({...preferences,hour:hours.go});
}
function examplePoints(){
  cancel();newTrip();selection=0;selecting=null;confirmed=landmarks.slice();
  fields.forEach((f,i)=>f.value=example[i]);
}
function reset(){
  examplePoints();
  state={demo:true,routes:examples(),points:[VTExamples[0].coordinates[0],VTExamples[0].coordinates.at(-1)]};
  render();
}
function updateLanguage(){
  document.documentElement.lang=fr?'fr':'en';
  document.querySelectorAll('[data-en]').forEach(el=>el.textContent=el.dataset[fr?'fr':'en']);
  $('language').textContent=tr('FR','EN');$('language').lang=tr('fr','en');
  VTNav.sync(fr);
  const labels={language:['Français','English'],plus:['Zoom in','Agrandir'],minus:['Zoom out','Réduire'],fit:['Recenter routes','Recentrer'],map:['Route map','Carte des trajets'],swap:['Swap points','Inverser les points'],close:['Close','Fermer'],origin:['Starting address','Adresse de départ'],destination:['Destination address','Adresse d’arrivée'],leaveDay:['Day','Jour'],strip:['Departure hours','Heures de départ']};
  Object.entries(labels).forEach(([id,words])=>{
    const el=$(id);el.setAttribute('aria-label',tr(...words));el.title=tr(...words);
    if(el.tagName==='INPUT')el.placeholder=tr(...words);
  });
}
function setMap(keep=false){
  const pick=selecting===2?tr('Tap a street for a different route','Touchez une rue pour comparer'):selecting==null?'':selecting===0?tr('Select a starting point','Choisir le départ'):tr('Select a destination','Choisir l’arrivée');
  VTMap.show({...state,active:selection,fr,pick,preferences},tapRoute,pickPoint,keep);
}
function km(m){
  return new Intl.NumberFormat(fr?'fr-CA':'en-CA',{minimumFractionDigits:1,maximumFractionDigits:1}).format(m/1000)+' km';
}
const minutes=r=>Math.max(1,Math.round(r.utility?.minutes??r.seconds/60));
// The ranked routes, without the 💀 and 🫧 picks (extremes.js).
const ranked=()=>state.routes.filter(r=>!r.special);
const name=(r,i)=>(r.corridor||r.via) ? tr('Via ','Par ')+(r.corridor||r.via):tr('Route ','Trajet ')+(i+1);
const badge=r=>'<span class="grade g'+(r.utility.grade||'0')+'" role="img" aria-label="'+tr('Grade ','Cote ')+(r.utility.grade||tr('unknown','inconnue'))+'">'+(r.utility.grade||'?')+'</span>';
function values(r){
  return '<span class="values">'+badge(r)+'<b>'+minutes(r)+' min</b><span>'+km(r.meters)+'</span><em class="score'+(r.utility.excluded?' excluded':r.utility.unmapped?' unmapped':'')+'">'+costText(r)+'</em></span>';
}
function percent(r,m){
  const pct=100*m/r.meters;
  const text=pct>0&&pct<1?'&lt;1':pct<100&&pct>99?'&gt;99':Math.round(pct);
  return text+tr('%',' %');
}
function distance(m){return m<1000?Math.max(m>0?1:0,Math.round(m))+' m':km(m)}
// Bar of riding types, best first, unknown last.
const rideOrder=[1,2,3,4,5,6,7,8,9,10,0];
function mix(r){
  const by=r.infra.byRide||[];
  return '<span aria-hidden="true" class="mix">'+rideOrder.map(j=>{
    const d=VTInfra.rides[j],m=by[j];
    return m?'<i class="'+d.key+'" style="--c:'+d.color+';flex:'+m+'"></i>':'';
  }).join('')+'</span>';
}
// Each riding type opens the longest stretch of its broader kind.
const rideKind=j=>j===0?4:j<=3?0:j<=5?1:j<=8?2:3;
function reviewCaption(kind){
  if(kind===2)return tr('Longest gap','Plus longue interruption');
  if(kind===3)return tr('Longest crossing / walk','Plus longue traversée ou marche');
  return tr('Longest unknown stretch','Plus longue portion inconnue');
}
function reviewOnMap(i,point){
  if(selecting!=null){cancel();selecting=null;render(true)}
  markRoute(i);
  VTMap.inspect(i,point.distance,{frameSpan:true});
  $('map').scrollIntoView({block:'center'});
}
function scoreHelp(){
  return tr('The safety score rates the average km of a route, from 100 (separated path) to 20 (busy arterial with no lane). Routes are ranked by time plus the price of safety, which is the same for everyone. Streets without data count as an average busy street.','La note de sécurité évalue le km moyen d’un trajet, de 100 (piste séparée) à 20 (artère achalandée sans bande). Les trajets sont classés selon la durée et le prix de la sécurité, le même pour tous. Les rues sans données comptent comme une rue moyennement achalandée.');
}
function breakdown(r,highlight){
  const data=r.infra, label=fr?'fr':'en';
  const by=data.byRide||[];
  const rows=rideOrder.map(j=>{
    const ride=VTInfra.rides[j],m=by[j],k=rideKind(j);
    return m?'<button type="button" data-explore="'+k+'" class="category'+(highlight===k?' pointed':'')+'"><span><i class="key '+ride.key+'" style="--c:'+ride.color+'"></i>'+ride.emoji+' '+ride[label]+'</span><span>'+distance(m)+'</span><b>'+percent(r,m)+'</b></button>':'';
  }).join('');
  const shared=data.shared?tr('Includes ','Inclut ')+distance(data.shared)+tr(' of paths shared with pedestrians. ',' de sentiers partagés avec des piétons. '):'';
  const gap=data.totals[4]?tr('Unknown means the map lacks clear information.','Les portions inconnues manquent de données précises.'):'';
  return '<h3>'+tr('Bike infrastructure','Aménagements cyclables')+'</h3>'+mix(r)+'<div class="breakdown">'+rows+'</div><p class="small">'+tr('Choose a row to see its longest stretch on the map. ','Choisissez une ligne pour voir sa plus longue portion sur la carte. ')+shared+gap+'</p>';
}
// Winter clearing changes which facilities a route keeps, and a fat bike keeps
// groomed trails. Cache each case.
const seasonal=(r,season)=>(r.seasons??={})[season]??=(()=>{const infra=VTInfra.analyze(r,undefined,season);return {infra,profile:VTProfile.build({...r,infra})}})();
function render(keep=false){
  // The forecast for the departure hour, unless the rider chose conditions.
  preferences=VTToday.apply(preferences);
  const season=VTInfra.seasonFor(preferences);
  // The best route comes first and is the one shown, unless the rider is
  // looking at another one. A 💀 or 🫧 pick is matched by its kind.
  const chosen=state.followRank===false?state.routes[selection]:null;
  state.routes=ranked();
  state.routes.forEach(r=>{
    Object.assign(r,seasonal(r,season));
  });
  const all=VTUtility.evaluate(state.routes,preferences);
  state.routes.forEach((r,i)=>{r.utility=all[i]});
  state.routes.sort(VTUtility.rank);
  // The picks follow the ranked routes and are chosen again for the current conditions.
  if(!state.demo&&state.pool)state.routes.push(...VTExtremes.pick(state.routes,state.pool,preferences));
  selection=Math.max(0,state.routes.findIndex(r=>chosen&&!r.utility.excluded&&(r===chosen||r.special&&r.special===chosen.special)));
  drawResult();setMap(keep);updateSummary();
}
// The route's name on the result screen: a street or a path.
const label=(r,i)=>VTResult.label(r)||tr('Route ','Trajet ')+(i+1);
// The start of an address, or a point picked on the map.
const place=p=>!p?'':/^-?\d+[.,]\d+/.test(p.label)?tr('Point on the map','Point sur la carte'):p.label.split(',')[0];
const bikeName=()=>fr?{town:'vélo de ville',road:'vélo de route',electric:'vélo électrique',fat:'vélo à pneus larges'}[preferences.bike]:fieldLabel('bike',preferences.bike).toLowerCase();
function drawResult(){
  const list=ranked(),best=list[0],found=!!best;
  const showing=found&&!editing;
  $('results').hidden=!showing;$('plan').hidden=showing;
  $('workspace').classList.toggle('found',showing);
  $('backToRoutes').hidden=!found;
  $('compare').hidden=!found||state.demo;
  globalThis.VTFix?.sync();
  if(!found)return;
  const r=state.routes[selection],isBest=r===best,{hour,light}=preferences;
  const [from,to]=ends().map(place);
  $('title').replaceChildren(from,Object.assign(document.createElement('span'),{textContent:tr(' to ',' à ')}),to);
  for(const [id,w] of [['wayGo','go'],['wayHome','home']])$(id).setAttribute('aria-pressed',String(way===w));
  $('ways').setAttribute('aria-label',tr('Direction','Direction'));
  $('hour').innerHTML=hourOptions(hour);$('hour').value=String(hour);
  $('daylight').textContent=light==='dark'?tr('In the dark','À la noirceur'):tr('In daylight','En plein jour');
  VTToday.draw();
  // The least bad route is still shown, with a warning.
  const none=best.utility.limits.length>0;
  $('alert').hidden=!none;
  if(best.utility.limits.includes('ice'))$('alert').innerHTML=VTToday.iceAlert(VTResult.problem(best,fr));
  else if(none)$('alert').innerHTML='<b>'+tr('No good route for this ride','Aucun bon trajet')+'</b>'+
    tr('This is the least bad one. It has ','Voici le moins mauvais. Il compte ')+esc(VTResult.problem(best,fr))+'.';
  $('grade').textContent=r.utility.grade||'?';$('grade').className='grade g'+(r.utility.grade||'0');
  $('grade').setAttribute('role','img');$('grade').setAttribute('aria-label',tr('Grade ','Cote ')+(r.utility.grade||tr('unknown','inconnue')));
  const pick=r.special&&VTExtremes.kinds[r.special];
  $('role').textContent=pick?pick.emoji+' '+tr(pick.en,pick.fr):r.utility.excluded?tr('Over your lane limit','Au-delà de votre limite'):
    isBest?none?tr('Least bad route','Le moins mauvais trajet'):tr('Best route','Meilleur trajet'):tr('Not our pick','Pas notre choix');
  $('routeName').textContent=label(r,selection);
  $('routeTime').textContent=minutes(r)+' min · '+tr('arrive ','arrivée ')+VTResult.clock(hour+minutes(r)/60,fr);
  $('why').innerHTML=(pick?'<li>'+tr(pick.noteEn,pick.noteFr)+'</li>':'')+VTResult.reasons(r,list,preferences,fr)
    .map(([kind,text])=>'<li style="--c:'+VTResult.kinds[kind].color+'">'+esc(text)+'</li>').join('');
  $('backToBest').hidden=isBest;$('backToBest').textContent=none?tr('Back to the least bad route','Revenir au moins mauvais trajet'):tr('Back to the best route','Revenir au meilleur trajet');
  $('others').replaceChildren(...state.routes.map((x,i)=>[x,i]).filter(([x])=>x!==r).map(([x,i])=>{
    const row=document.createElement('button'),extra=x.special&&VTExtremes.kinds[x.special];
    row.type='button';row.className='other';
    const also=(x.also||[]).map(k=>' '+VTExtremes.kinds[k].emoji).join('');
    const note=extra?tr(extra.noteEn,extra.noteFr):x.utility.excluded?tr('Over your lane limit.','Au-delà de votre limite.'):x===best?none?tr('The least bad route','Le moins mauvais trajet'):tr('The best route','Le meilleur trajet'):VTResult.tradeoff(x,best,fr);
    row.innerHTML=badge(x)+'<span><b>'+(extra?extra.emoji+' '+tr(extra.en,extra.fr):esc(label(x,i))+also)+'</b><small>'+esc(note)+'</small></span><strong>'+minutes(x)+' min</strong>';
    row.onclick=()=>chooseRoute(i);
    return row;
  }));
  $('othersTitle').hidden=state.routes.length<2;
  const limited=preferences.gapLimit!=='any';
  $('limits').hidden=!limited;
  $('limits').textContent=!limited?'':(best.utility.excluded?tr('All routes exceed your limit. ','Tous les trajets dépassent votre limite. '):'')+
    tr('Maximum mapped stretch without a bike lane','Limite par portion cartographiée sans bande')+' · '+distance(Number(preferences.gapLimit))+'. '+
    tr('Check unknown stretches before deciding.','Vérifiez les portions inconnues avant de choisir.');
  $('compare').textContent=selecting===2?tr('Cancel','Annuler'):tr('Try a route through a point on the map','Essayer un trajet par un point sur la carte');
  const G=VTUtility.grades,D=VTUtility.dealbreakers;
  $('gradeText').innerHTML='<p>'+tr('The grade rates the average kilometre. A path away from cars is an A and a busy road with no lane is an F. Rain, snow and darkness lower it. Time does not change the grade, only which route comes first.',
      'La cote évalue le kilomètre moyen. Un sentier loin des autos obtient un A et une rue achalandée sans bande un F. La pluie, la neige et la noirceur la font baisser. La durée ne change pas la cote, seulement l’ordre des trajets.')+'</p><p>'+
    tr('Three things limit a route to a D and put it after the routes that avoid them: more than '+D.long+' m in a row on a busy road with no lane, more than '+D.dark/1000+' km in traffic after dark, or more than '+D.snow/1000+' km not cleared in winter. Groomed snow trails count as not cleared, except on a fat bike. After 5 cm of new snow, paths and lanes count as not cleared until the city’s deadline. When freezing rain may have left ice, every route gets a D at best.',
      'Trois choses limitent un trajet à un D et le placent après ceux qui les évitent : plus de '+D.long+' m de suite sur une rue achalandée sans bande, plus de '+D.dark/1000+' km dans la circulation à la noirceur, ou plus de '+D.snow/1000+' km non déneigés l’hiver. Les sentiers damés comptent comme non déneigés, sauf avec des pneus larges. Après 5 cm de neige, les sentiers et les bandes comptent comme non déneigés jusqu’au délai de la Ville. Quand de la pluie verglaçante a pu laisser de la glace, tous les trajets obtiennent au mieux un D.')+'</p><p>'+
    Object.entries(G).map(([g,min])=>g+' '+(min?min+'+':tr('below ','sous ')+G.D)).join(' · ')+' / 100. <a href="./score.html?lang='+(fr?'fr':'en')+'">'+tr('See the full explanation','Voir l’explication complète')+'</a></p>';
}
const small=()=>matchMedia('(max-width:760px)').matches;
// Show another route: its grade, its reasons and its colours on the map.
function chooseRoute(i){
  markRoute(i);VTMap.highlight(i);
  if(small())$('map').scrollIntoView({block:'start'});else $('results').scrollTop=0;
}
// A tap on another route shows it. A tap on the route shown follows it street
// by street.
function tapRoute(i,kind,at){
  if(i!==selection){chooseRoute(i);return}
  if(at===undefined)return;
  VTMap.inline();VTMap.inspect(i,at);
}
function open(title,html){
  $('subject').textContent=title;$('body').innerHTML=html;
  $('drawer').showModal();$('drawer').scrollTop=0;
}
function markRoute(i){
  VTMap.choose(i);
  if(selection!==i){selection=i;renderScoring()}
  state.followRank=false;
  drawResult();
}
function stressComparison(r,points,expanded){
  if(!points.length)return '';
  let html='<details id="stressPoints" class="explainer"'+(expanded?' open':'')+'><summary>'+
    tr('Where does the safety cost add up?','Où le coût de sécurité s’accumule-t-il ?')+'</summary>';
  points.forEach(({section,quality,rate,penalty,street,at},i)=>{
    const title=points.length===1?tr('Highest cost per km and in total','Coût maximal par km et au total'):
      i?tr('Highest cost per km','Coût maximal par km'):tr('Highest cost over one stretch','Coût maximal sur une portion');
    const ride=VTInfra.rides[section.ride??0],color=ride.color;
    const location=street?tr('Near ','À proximité · ')+esc(street):distance(at)+tr(' from start',' du départ');
    html+='<button data-stress="'+i+'" style="--tone:'+color+'"><strong>'+title+'</strong>'+
      '<span>'+location+' ›</span><span>'+ride.emoji+' '+ride[fr?'fr':'en']+(section.level&&[0,3,4].includes(section.code)?' · '+levelName(section.level):'')+' · '+quality+tr('/100 for 1 km','/100 sur 1 km')+'</span>'+
      '<i aria-hidden="true"><i style="width:'+100*penalty/points[0].penalty+'%"></i></i>'+
      '<small>'+distance(section.meters)+' × '+smallCost(rate)+' min/km ≈ <b>'+smallCost(penalty)+' min</b></small></button>';
  });
  return html+'<p class="small">'+tr('Equivalent minutes of stress plus expected injury cost, on continuous stretches of one type and street level. Tap to inspect the midpoint. ',
    'Minutes équivalentes de stress et de coût attendu des blessures, sur chaque portion continue du même type et du même niveau de rue. Touchez pour voir le milieu sur la carte. ')+
    (r.infra.totals[4]?tr('Unknown distance omitted here · ','Distance inconnue exclue ici · ')+distance(r.infra.totals[4]):'')+'</p></details>';
}
function exploreStreet(i,note){
  markRoute(i);
  VTMap.inspect(i,VTProfile.middle(state.routes[i],note),{frameNote:true});
  $('map').scrollIntoView({block:'center'});
}
function streetNotes(r){
  if(!r.profile.notes.length)return '';
  return '<section class="streetNotes"><h3>'+tr('Street details','Détails des rues')+'</h3>'+
    r.profile.notes.map((note,j)=>{
      const metres=r.infra.offsets[note.to]-r.infra.offsets[note.from];
      return '<button type="button" data-street-note="'+j+'" aria-controls="map"><span><b>'+note.street+
        ' · '+distance(metres)+'</b><small>'+note[fr?'fr':'en'][0]+'</small></span><span>'+
        tr('Map','Carte')+' ›</span></button>';
    }).join('')+'<p class="small">Ville de Gatineau · CC BY 4.0 · © OpenStreetMap · '+
    tr('Dec 2026','Déc. 2026')+'</p></section>';
}
// Everything about one route, in a window.
function showRoute(i,highlight,expanded=false){
  const r=state.routes[i];
  if(!r)return;
  markRoute(i);
  VTMap.highlight(i);$('body').style.setProperty('--route',r.color);
  let inspectAt;
  const points=VTProfile.stressPoints(r);
  const mapLabel=tr('Map of this route only','Carte de ce trajet seulement');
  let content='<div id="routeMap" class="routeMap" role="img" aria-label="'+mapLabel+'"></div>'+
    '<p class="routeKey">'+VTRouteMap.legend(r,!fr)+'</p>'+(r.sidepath?'<p class="specialNote">'+tr('🛤️ The router first drew this ride on the street. VéloTempo asked again through the path beside it, which takes ','🛤️ Le calculateur traçait d’abord ce trajet sur la rue. VéloTempo l’a relancé par la piste qui la longe, ce qui retire ')+distance(r.sidepath.streets)+tr(' off the street.',' de la rue.')+'</p>':'')+(r.special?'<p class="specialNote">'+tr(VTExtremes.kinds[r.special].noteEn,VTExtremes.kinds[r.special].noteFr)+'</p>':'')+
    values(r);
  if(r.infra.spans.length){
    const point=VTProfile.reviewPoint(r)||VTProfile.locate(r,VTProfile.middle(r,r.profile.longest[1]||r.infra.spans[0]));
    inspectAt=point.distance;
    const caption=point.span.kind===2?tr('Longest stretch without a bike lane','Plus longue portion sans bande'):
      point.span.kind>=3?reviewCaption(point.span.kind):
      point.span.kind===1?tr('Longest painted lane','Plus longue bande peinte'):tr('Explore this ride','Explorer ce trajet');
    const chip=VTInfra.kinds[point.span.kind];
    content+='<button id="explore" type="button"><span><strong>'+caption+'</strong><small><i class="key '+chip.key+'" style="--c:'+chip.color+'"></i>'+distance(point.span.meters)+' · '+(esc(point.street)||chip[fr?'fr':'en'])+'</small></span><span>'+tr('Explore','Explorer')+'</span></button>';
    content+=streetNotes(r)+stressComparison(r,points,expanded)+breakdown(r,highlight);
  }else content+='<p>'+tr('Infrastructure unknown','Aménagements inconnus')+'</p>';
  const effect=conditionNote(r.utility);
  if(effect)content+='<p class="tip">'+effect+'</p>';
  content+='<details class="explainer"><summary>'+tr('How is the route scored?','Comment la note est-elle calculée ?')+'</summary>'+costBreakdown(r.utility,r.meters)+'<p>'+scoreHelp()+'</p><p>'+stressHelp()+'</p><p>'+tr('Assumed pace','Allure estimée')+' '+r.utility.pace.toLocaleString(fr?'fr-CA':'en-CA',{maximumFractionDigits:1})+' km/h · '+tr('Crowding','Achalandage')+' '+fieldLabel('crowd',r.utility.crowd)+'</p><p>'+tr('The crowd setting affects only mapped shared paths.','L’achalandage agit seulement sur les sentiers partagés cartographiés.')+'</p></details>';
  if(!state.demo){
    content+='<details class="explainer"><summary>'+tr('Trip and export','Trajet et exportation')+'</summary><p>'+ends().map(p=>esc(p.label)).join(' → ')+'</p><p>'+tr('Check access, signs and closures. Each endpoint can be up to 250 m from your selected point.','Vérifiez les accès, les panneaux et les fermetures. Les extrémités du tracé peuvent être à 250 m des points choisis.')+'</p><button id="export">'+tr('Save route as GeoJSON','Enregistrer le trajet en GeoJSON')+'</button></details>';
  }
  content+='<div class="backToMap"><button id="locate">'+tr('View on map','Voir sur la carte')+'</button>';
  content+='</div>';
  open(name(r,i),content);
  VTRouteMap.draw($('routeMap'),r,{en:!fr});
  function explore(at,sectionOnly=false){
    $('drawer').close();
    VTMap.inspect(i,at,{frameSpan:sectionOnly,sectionOnly});
    $('map').scrollIntoView({block:'center'});
  }
  if($('explore'))$('explore').onclick=()=>explore(inspectAt);
  $('body').querySelectorAll('[data-street-note]').forEach(button=>{
    button.onclick=()=>{
      $('drawer').close();
      exploreStreet(i,r.profile.notes[+button.dataset.streetNote]);
    };
  });
  $('body').querySelectorAll('[data-stress]').forEach(button=>{
    button.onclick=()=>explore(points[+button.dataset.stress].at,true);
  });
  if(expanded&&$('stressPoints')){
    $('stressPoints').querySelector('summary').focus({preventScroll:true});
    $('drawer').scrollTop=$('stressPoints').offsetTop-$('close').parentElement.offsetHeight-8;
  }
  $('body').querySelectorAll('[data-explore]').forEach(button=>{
    button.onclick=()=>explore(VTProfile.middle(r,r.profile.longest[+button.dataset.explore]));
  });
  $('locate').onclick=()=>{
    $('drawer').close();setMap();$('map').scrollIntoView({block:'center'});$('map').focus({preventScroll:true});
  };
  if(!state.demo)$('export').onclick=()=>{
    const feature={type:'Feature',properties:{source:'OSRM / FOSSGIS, © OpenStreetMap contributors (ODbL)',meters:r.meters,seconds:r.seconds},geometry:{type:'LineString',coordinates:r.coordinates}};
    const url=URL.createObjectURL(new Blob([JSON.stringify(feature)],{type:'application/geo+json'}));
    const a=document.createElement('a');a.href=url;a.download='velotempo-'+(i+1)+'.geojson';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
  };
}
function privacy(){
  open(tr('Data & privacy','Données et confidentialité'),
    '<p>'+tr('Try example searches between public landmarks. Three saved OSRM routes are available offline with the loaded page. Map colours use local OpenStreetMap data from 13 December 2026. Street names along the distance slider are approximate. A separated path can include pedestrians. Road conditions and access may have changed.','L’exemple lance une recherche entre deux lieux publics. Trois trajets OSRM enregistrés restent accessibles une fois la page chargée. Les couleurs reposent sur les données locales d’OpenStreetMap du 13 décembre 2026. Les noms de rue le long du parcours sont approximatifs. Une piste séparée peut accueillir des piétons. Les conditions et les accès peuvent changer.')+'</p><p>'+
    tr('Matching runs on your device. Unmarked or unmatched roads appear as unknown, including outside the Ottawa extract.','La comparaison a lieu sur votre appareil. Les tronçons sans données ou sans correspondance apparaissent comme inconnus, y compris hors de la région couverte.')+'</p><p class="segments"><a href="https://download.bbbike.org/osm/bbbike/Ottawa/">BBBike Ottawa</a><a href="./facilities.js" download>'+tr('Map data','Données cartographiques')+'</a><a href="https://www.openstreetmap.org/copyright">© OpenStreetMap · ODbL</a></p><p>'+
    tr('The path from Rue du Vison toward Chemin Klock uses the city’s shared path classification. The Voyageurs Pathway crossing at Rue Pine is mapped separately from the path on either side. We used the city’s bike lane inventory to fill a short gap on northbound Boulevard de la Cité-des-Jeunes near Saint-Raymond. On Rue de Cannes, the northbound lane between Céline and Stéphane is distinct from the shared path alongside it.','Le sentier qui relie la rue du Vison au chemin Klock reprend la classification de piste polyvalente de la Ville. La traversée de la rue Pine sur le sentier des Voyageurs est distincte des tronçons du sentier de chaque côté. Les données de la Ville ont permis de compléter le tracé de la bande cyclable vers le nord sur une courte section du boulevard de la Cité-des-Jeunes, près de Saint-Raymond. Sur la rue de Cannes, la bande cyclable vers le nord entre les rues Céline et Stéphane est distincte de la piste polyvalente qui la longe.')+
    ' <a href="https://www.gatineau.ca/portail/default.aspx?id=906945613&amp;p=publications_cartes_statistiques_donnees_ouvertes/donnees_ouvertes/jeux_donnees/details">Ville de Gatineau</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></p><p>'+
    tr('Street and path details were cross-checked against aerial imagery from 9 November 2024.','Les détails sur les rues et les pistes ont été vérifiés à l’aide de photos aériennes du 9 novembre 2024.')+
    ' <a href="https://www.donneesquebec.ca/recherche/dataset/imagerie-orthorectifiee-du-quebec">Orthomosaïque Outaouais (20 cm)</a> · © MRC des Collines-de-l’Outaouais · Gouvernement du Québec · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>'+'</p><p>'+
    tr('Street suggestions marked as approximate use a point on the street from the municipal road network. Enter a house number for a specific address.','Les suggestions marquées comme approximatives indiquent un point sur la rue tiré du réseau routier municipal. Ajoutez le numéro pour préciser l’adresse.')+' <a href="https://www.gatineau.ca/portail/default.aspx?id=872107914&amp;p=publications_cartes_statistiques_donnees_ouvertes/donnees_ouvertes/jeux_donnees/details">Ville de Gatineau</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></p><p>'+
    tr('After three characters and a short pause, Natural Resources Canada’s Geolocator receives your partial search text. Find routes also looks up addresses you haven’t selected. Map selection and coordinate entry skip address lookup. The OSRM bicycle service operated by FOSSGIS receives your two coordinates and intermediate points for alternative routes. Its walking and driving services receive the same two points for the 💀 pick. It logs requests. Street maps request tiles from OpenStreetMap.','Après trois caractères et une courte pause, le service de géolocalisation de Ressources naturelles Canada reçoit le texte saisi. Trouver des trajets vérifie aussi les adresses non sélectionnées. La sélection sur carte et les coordonnées évitent la recherche d’adresse. Le service vélo OSRM de FOSSGIS reçoit les coordonnées et les points intermédiaires pour comparer des trajets. Ses services piéton et auto reçoivent les deux mêmes points pour le choix 💀. Il journalise les requêtes. Le fond de carte provient d’OpenStreetMap.')+'</p><p>'+
    tr('When the page opens, Environment and Climate Change Canada receives a request for the Gatineau forecast and the readings of one Ottawa station. It holds nothing about you or your trip. We work out ice, fresh snow and clearing times ourselves from that data; the department does not endorse them.','À l’ouverture de la page, Environnement et Changement climatique Canada reçoit une demande pour les prévisions de Gatineau et les relevés d’une station d’Ottawa. Elle ne contient rien sur vous ni sur votre trajet. Nous déduisons nous-mêmes de ces données la glace, la neige fraîche et les délais de déneigement; le ministère ne les approuve pas.')+' <a href="https://eccc-msc.github.io/open-data/licence/readme_'+tr('en','fr')+'/">'+tr('Licence','Licence')+'</a> · <a href="https://www.gatineau.ca/docs/guichet_municipal/administration_municipale/politiques_vision/politique_viabilite_hivernale.fr-CA.pdf">'+tr('Gatineau’s clearing times','Délais de déneigement de Gatineau')+'</a></p><p>'+
    tr('These services may log requests. Try nearby intersections for more privacy. A downloaded GeoJSON contains your route.','Ces services peuvent journaliser les requêtes. Utilisez des intersections proches pour plus de confidentialité. Le fichier GeoJSON contient votre trajet.')+'</p><p class="segments"><a href="https://github.com/Canadian-Geospatial-Platform/GeoView-API-Geolocator">GEO.ca</a><a href="https://routing.openstreetmap.de/about.html">OSRM</a><a href="https://www.openstreetmap.org/fixthemap">'+tr('Fix the map','Corriger la carte')+'</a></p>');
}
function pending(){
  const valid=confirmed.filter(Boolean);
  return {demo:false,routes:[],points:valid.map(p=>[p.lon,p.lat]),letters:confirmed.map((p,i)=>p?'AB'[i]:'').join('')};
}
function pickPoint([lon,lat]){
  if(selecting==null)return;
  if(lon< -76.4||lon> -75.1||lat<44.9||lat>45.8){status(tr('Choose a point near Gatineau or Ottawa.','Choisir un point près de Gatineau ou d’Ottawa.'));return}
  if(selecting===2){viaPoint({lon,lat});return}
  const idx=selecting;
  const label=lat.toFixed(5)+', '+lon.toFixed(5);
  fields[idx].value=label;confirmed[idx]={lat,lon,label};
  selecting=idx===0&&!confirmed[1]&&!fields[1].value?1:null;
  state=pending();status();render(true);
  if(selecting==null) $('submit').focus();
}
$('compare').onclick=()=>{
  cancel();selecting=selecting===2?null:2;render(true);
  if(selecting===2) $('map').focus();
};
async function viaPoint(point){
  cancel();selecting=null;
  const controller=new AbortController(),signal=controller.signal;
  work=controller;
  render(true);$('compare').disabled=true;
  status(tr('Comparing your route…','Comparaison en cours…'));
  try{
    const [extra]=await VTRouter.routes(...ends(),tr('en','fr'),signal,point);
    if(signal.aborted)return;
    if(!extra){status(tr('Try another point closer to a street.','Choisir un autre point plus près d’une rue.'));return}
    const isSame=state.routes.some(r=>{
      if(Math.abs(r.meters-extra.meters)>80)return false;
      const reference=new Set(r.coordinates.map(p=>p.map(n=>n.toFixed(4)).join(',')));
      return extra.coordinates.filter(p=>reference.has(p.map(n=>n.toFixed(4)).join(','))).length>.95*extra.coordinates.length;
    });
    if(isSame){status(tr('That follows a route already shown. Pick a point farther away.','Ce trajet est déjà affiché. Choisissez un point plus éloigné.'));return}
    state.routes=ranked();
    if(state.routes.length>=VTAlternatives.limit)state.routes.pop();
    selection=state.routes.length;state.followRank=false;
    extra.color=colors.find(color=>!state.routes.some(r=>r.color===color));extra.waypoint=[point.lon,point.lat];
    state.routes.push(extra);VTRouter.labelRoutes(state.routes);render();
    status(tr('New route added through your point.','Nouveau trajet par votre point.'));
  }catch(err){
    if(!signal.aborted)status(tr('Could not add this route. The original is still shown.','Trajet indisponible. Le trajet initial reste affiché.'));
  }finally{
    if(work===controller){work=null;$('compare').disabled=false}
  }
}
function savedFallback(){
  const show=()=>{
    reset();
    status(tr('Live search unavailable. Showing 3 saved routes.','Recherche en direct indisponible. Voici 3 trajets enregistrés.'));
  };
  if(VTInfra.loaded())show();
  else VTInfra.load().then(show,infraUnavailable);
}
// A rider who starts entering a trip will need the facility table soon.
function warmInfra(){VTInfra.load().catch(()=>{})}
function infraUnavailable(){
  status(tr('Bike infrastructure data could not load. Check the connection and try again.','Les données des aménagements cyclables n’ont pas pu être chargées. Vérifiez la connexion et réessayez.'));
}
// The routes between two points, best paths included, then the picks.
async function search(a,b,signal,infra){
  status(tr('Finding bike routes…','Calcul des trajets à vélo…'));
  const base=await VTRouter.routes(a,b,tr('en','fr'),signal);
  if(signal.aborted)return null;
  const progress=count=>status(tr('Checking more routes… ','Recherche en cours… ')+count+' / '+VTAlternatives.limit);
  const pool=[];
  const routes=await VTAlternatives.expand(a,b,base,tr('en','fr'),signal,VTMap.cyclingPaths(),progress,pool);
  if(signal.aborted||!routes.length)return {routes:[],pool};
  routes.forEach((r,i)=>r.color=colors[i]);
  await infra;
  if(signal.aborted)return null;
  status(tr('Following paths beside streets…','Recherche des pistes le long des rues…'));
  try{await VTSidepath.follow(routes,a,b,tr('en','fr'),signal,VTMap.cyclingPaths(),VTInfra.seasonFor(preferences))}catch{}
  return signal.aborted?null:{routes,pool};
}
// The 💀 and 🫧 picks need a few more router calls. The ranked routes are
// already on screen; a new search or another action cancels this part.
async function findPicks(a,b,signal,note){
  const {pool,routes}=state;
  status(tr('Looking for the 💀 and 🫧 picks…','Recherche des choix 💀 et 🫧…'));
  try{await VTExtremes.search(a,b,tr('en','fr'),signal,{network:VTMap.cyclingPaths(),routes:ranked(),pool})}
  catch{if(signal.aborted)return}
  if(signal.aborted||state.pool!==pool)return;
  status(note);render(true);
}
async function find(exampleSearch=false){
  cancel(true);newTrip();selection=0;selecting=null;
  const controller=new AbortController(), signal=controller.signal;
  work=controller;$('submit').disabled=true;
  let geocoding=true,infraFailed=false;
  // Fetch the facility table alongside the address and route lookups.
  const infra=VTInfra.load();infra.catch(()=>{infraFailed=true});
  try{
    state=pending();render();
    for(let i=0;i<2;i++){
      const query=fields[i].value.trim();
      if(confirmed[i]?.label===query)continue;
      confirmed[i]=null;
      if(!/^[\d.,;+ \-−]+$/.test(query)){
        suggestions.start(i,true);
        return;
      }
      status(tr('Looking up address…','Recherche de l’adresse…'));
      const items=await VTRouter.search(query,tr('en','fr'),signal);
      if(signal.aborted)return;
      if(!items.length){
        status((i===0?tr('Start','Départ'):tr('Destination','Arrivée'))+tr(' not found. Include the city or pick a point on the map.',' introuvable. Ajoutez la ville ou choisissez un point sur la carte.'));
        fields[i].focus();return;
      }
      confirmed[i]=items[0];fields[i].value=items[0].label;
    }
    geocoding=false;state=pending();render();
    const found=await search(...confirmed,signal,infra);
    if(!found)return;
    if(!found.routes.length&&exampleSearch){savedFallback();return}
    if(!found.routes.length){status(tr('No bike route found. Try two different points closer to streets.','Aucun trajet trouvé. Essayez deux points différents près des rues.'));return}
    const inForm=$('plan').contains?.(document.activeElement);
    state={demo:false,points:state.points,routes:found.routes,followRank:true,pool:found.pool};
    const note=found.routes.length===1?tr('Only one distinct route found. Try a point on a different street.','Un seul trajet distinct. Essayez un point sur une autre rue.'):'';
    status(note);render();
    // The form is gone: the keyboard continues from the result.
    if(inForm)$('title').focus({preventScroll:true});
    if(small())$('map').scrollIntoView({block:'start'});
    $('submit').disabled=false;
    await findPicks(...confirmed,signal,note);
  }catch(error){
    if(signal.aborted)return;
    if(infraFailed){infraUnavailable();return}
    if(exampleSearch){savedFallback();return}
    status(geocoding?tr('Address search unavailable. Pick on the map or enter coordinates.','Recherche indisponible. Choisissez sur la carte ou entrez des coordonnées.'):
      tr('The bike routing service is unavailable. Try again or use the example.','Le calcul est indisponible. Réessayez ou revenez à l’exemple.'));
  }finally{
    if(work===controller){work=null;$('submit').disabled=false}
  }
}
function setHour(hour){VTToday.keepDay();hours[way]=hour;changePreferences({hour})}
// Switch between the trip and the ride home. The first switch searches the
// way back; after that both are ready. The routes shown stay until then.
async function turn(next){
  if(next===way)return;
  cancel();selecting=null;legs[way]={state,selection};
  const show=leg=>{
    way=next;state=leg.state;selection=leg.selection;
    preferences=VTResult.atHour({...preferences,hour:hours[way]});
    render();
  };
  if(legs[next]){show(legs[next]);return}
  const controller=new AbortController(),signal=controller.signal;
  work=controller;$('results').setAttribute('aria-busy','true');
  const [b,a]=ends(),failed=tr('The ride home could not be found. Try again in a moment.','Le retour n’a pas été trouvé. Réessayez dans un instant.');
  try{
    const found=await search(a,b,signal,VTInfra.load());
    if(!found)return;
    if(!found.routes.length){status(failed);return}
    show({selection:0,state:{demo:false,points:[a,b].map(p=>[p.lon,p.lat]),routes:found.routes,followRank:true,pool:found.pool}});
    await findPicks(a,b,signal,'');
  }catch{
    if(!signal.aborted)status(failed);
  }finally{
    if(work===controller){work=null;$('results').removeAttribute('aria-busy')}
  }
}
$('plan').onsubmit=e=>{e.preventDefault();find()};
fields.forEach((el,i)=>{
  el.oninput=e=>{
    const redraw=state.demo||state.routes.length||confirmed[i]||selecting!=null;
    cancel();selecting=null;confirmed[i]=null;
    if(redraw){newTrip();state=pending();render(true)}
    if(!e.isComposing)suggestions.start(i);
  };
  el.oncompositionend=()=>suggestions.start(i);
  el.onfocus=()=>{
    warmInfra();
    if(el.value===example[i])el.select();
    if(!work&&!confirmed[i]&&el.value)suggestions.start(i);
  };
});
$('swap').onclick=()=>{
  cancel();newTrip();selecting=null;confirmed.reverse();
  [fields[0].value,fields[1].value]=[fields[1].value,fields[0].value];
  state=pending();render();status(tr('Find routes to calculate the reverse trip.','Lancez la recherche pour calculer le retour.'));
};
$('pick').onclick=()=>{
  warmInfra();
  cancel();selecting=null;
  const panel=$('choice');panel.textContent=tr('Which point?','Quel point ?');panel.hidden=false;
  [tr('A · Start','A · Départ'),tr('B · Destination','B · Arrivée'),tr('Both points','Les deux points')].forEach((s,i)=>{
    const b=document.createElement('button');b.type='button';b.textContent=s;
    b.onclick=()=>{
      cancel();selecting=i===1?1:0;
      newTrip();fields.forEach((el,j)=>{if(j===i||i===2){confirmed[j]=null;el.value=''}});
      state=pending();render(true);
      $('map').focus({preventScroll:true});
      if(matchMedia('(max-width:760px)').matches)$('map').scrollIntoView({block:'center'});
    };
    panel.append(b);
  });
};
$('language').onclick=()=>{
  const street=VTMap.inspectedStreet();
  cancel();fr=!fr;updateLanguage();render(true);
  if(street){
    markRoute(street.index);
    VTMap.inspect(street.index,street.at,{frameNote:true});
    $('map').scrollIntoView({block:'center'});
  }
};
$('reset').onclick=()=>{
  examplePoints();
  return find(true);
};
$('wayGo').onclick=()=>turn('go');$('wayHome').onclick=()=>turn('home');
$('hour').onchange=e=>setHour(+e.target.value);
$('today').onclick=()=>{const open=$('set').hidden;$('set').hidden=!open;$('today').setAttribute('aria-expanded',String(open));VTToday.draw()};
$('allSettings').onclick=()=>editPreferences();
$('details').onclick=()=>showRoute(selection);
$('backToBest').onclick=()=>{chooseRoute(0);$('title').focus({preventScroll:true})};
$('edit').onclick=()=>{cancel();selecting=null;editing=true;render(true);fields[1].focus()};
$('backToRoutes').onclick=()=>{suggestions.close();editing=false;drawResult();VTMap.highlight(selection);$('title').focus({preventScroll:true})};
$('info').onclick=$('how').onclick=privacy;
$('close').onclick=()=>$('drawer').close();
$('drawer').onclick=e=>{if(e.target===$('drawer')){
  const b=e.target.getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)e.target.close();
}};
// "Fix this" is for people with the password. Its files load only when someone
// asks for it, or on a device where it was unlocked before.
let fixing;
function loadFix(){
  const {fix,fixStyle}=$('fixDoor').dataset;
  return fixing??=new Promise((resolve,reject)=>{
    const style=Object.assign(document.createElement('link'),{rel:'stylesheet',href:fixStyle});
    const script=Object.assign(document.createElement('script'),{src:fix,onload:()=>{VTFix.setup();resolve()},onerror:()=>{fixing=null;script.remove();reject(Error('Fix this unavailable'))}});
    document.head.append(style,script);
  });
}
$('fixDoor').onclick=()=>loadFix().then(()=>VTFix.door(),()=>{});
updateLanguage();
VTToday.start();
try{if(localStorage['vt-fix'])loadFix().catch(()=>{})}catch{}

// A shared link can open the saved example, never a user's search.
{
  const params=new URLSearchParams(location.search);
  const scene=params.get('scene');
  const route=/^[1-3]$/.test(params.get('route'))?Number(params.get('route'))-1:null;
  const saved=['example','gap','density'].includes(scene)||location.hash==='#results';
  const open=()=>{
    if(!saved){
      fields.forEach(f=>f.value='');
      state=pending();render();
      return;
    }
    reset();
    // The links number the saved routes, whatever their rank.
    const at=state.routes.findIndex(r=>r.example===(route??2));
    if(scene==='density')showRoute(at,undefined,true);
    else if(scene==='gap'&&route!=null){
      const point=VTProfile.reviewPoint(state.routes[at]);
      if(point?.span.kind===2)reviewOnMap(at,point);
    }
  };
  if(!saved||VTInfra.loaded())open();
  else{
    // Saved examples need the facility table. Show the blank planner while
    // it loads and leave it alone if the rider has already started a search.
    fields.forEach(f=>f.value='');
    state=pending();render();
    status(tr('Loading the saved example…','Chargement de l’exemple…'));
    VTInfra.load().then(()=>{if(!work&&!confirmed.some(Boolean)){status();open()}},infraUnavailable);
  }
}
