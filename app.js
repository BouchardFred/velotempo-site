'use strict';
const $=id=>document.getElementById(id);
let fr=new URLSearchParams(location.search).get('lang')==='fr';
const tr=(en,french)=>fr?french:en;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fields=[$('origin'),$('destination')];
const colors=['#00755a','#315dbb','#a4491a','#7546a9','#ad2d61'];
const example=['855 de la Gappe, Gatineau','Rideau Falls Park, Ottawa'];
let preferences={...VTUtility.defaults};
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
  return VTExamples.map((r,i)=>({...r,color:colors[i]}));
}
function status(text=''){
  $('status').textContent=text;$('status').hidden=!text;
}
function cancel(keepPreview=false){
  if(work)work.abort();
  suggestions.close(keepPreview);
  work=null;$('compare').disabled=false;$('choice').hidden=true;$('choice').replaceChildren();
  $('submit').disabled=false;status();
}
function examplePoints(){
  cancel();selection=0;selecting=null;confirmed=landmarks.slice();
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
  const labels={language:['Français','English'],plus:['Zoom in','Agrandir'],minus:['Zoom out','Réduire'],fit:['Recenter routes','Recentrer'],map:['Route map','Carte des trajets'],swap:['Swap points','Inverser les points'],close:['Close','Fermer'],origin:['Starting address','Adresse de départ'],destination:['Destination address','Adresse d’arrivée']};
  Object.entries(labels).forEach(([id,words])=>{
    const el=$(id);el.setAttribute('aria-label',tr(...words));el.title=tr(...words);
    if(el.tagName==='INPUT')el.placeholder=tr(...words);
  });
}
function setMap(keep=false){
  const pick=selecting===2?tr('Tap a street for a different route','Touchez une rue pour comparer'):selecting==null?'':selecting===0?tr('Select a starting point','Choisir le départ'):tr('Select a destination','Choisir l’arrivée');
  VTMap.show({...state,active:selection,fr,pick,preferences},showRoute,pickPoint,keep);
}
function km(m){
  return new Intl.NumberFormat(fr?'fr-CA':'en-CA',{minimumFractionDigits:1,maximumFractionDigits:1}).format(m/1000)+' km';
}
const minutes=r=>Math.max(1,Math.round(r.utility?.minutes??r.seconds/60));
// The ranked routes, without the 💀 and 🫧 picks (extremes.js).
const ranked=()=>state.routes.filter(r=>!r.special);
const name=(r,i)=>(r.corridor||r.via) ? tr('Via ','Par ')+(r.corridor||r.via):tr('Route ','Trajet ')+(i+1);
function values(r){
  return '<span class="values"><b>'+minutes(r)+' min</b><span>'+km(r.meters)+'</span><em class="score'+(r.utility.excluded?' excluded':r.utility.unmapped?' unmapped':'')+'">'+costText(r)+'</em></span>';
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
function infraSummary(r){
  const [sep,,,,unknown]=r.infra.totals;
  if(r.utility.unmapped)return '<span class="desc">'+tr('Infrastructure unknown','Aménagements inconnus')+'</span>';
  return '<span class="desc"><strong>'+percent(r,sep)+tr(' separated',' sur piste séparée')+'</strong><span>'+percent(r,unknown)+tr(' unknown',' inconnu')+'</span></span>';
}
function timeDifference(r,fastest){
  const delta=r.utility.minutes-fastest.utility.minutes;
  if(delta<=-.5)return '−'+Math.round(-delta)+' min';
  return delta<.5?tr('Similar time','Durée similaire'):'+'+Math.round(delta)+' min';
}
function tradeoff(fastest){
  const other=VTProfile.shorterGap(ranked(),fastest);
  if(!other)return '';
  const gap=r=>'<span>'+distance(r.profile.longest[2]?.meters??0)+'</span>';
  if(gap(fastest)===gap(other))return '';
  const label=r=>r.corridor||r.via;
  const route=r=>{
    const unique=label(r)&&state.routes.filter(item=>label(item)===label(r)).length===1;
    return unique?esc(label(r)):tr('Route ','Trajet ')+(state.routes.indexOf(r)+1);
  };
  const from=route(fastest),to=route(other);
  const heading='<strong>'+to+' · '+timeDifference(other,fastest)+'</strong>'+tr(' compared with ',' par rapport à ')+from+'. ';
  const text=tr('The longest mapped gap without a bike lane drops from '+gap(fastest)+' to '+gap(other)+'.',
    'La plus longue portion cartographiée sans bande cyclable passe de '+gap(fastest)+' à '+gap(other)+'.');
  const unknown=(label,r)=>'<span>'+label+' <span>'+percent(r,r.infra.totals[4])+'</span></span>';
  const coverage=fastest.infra.totals[4]||other.infra.totals[4]?
    '<small>'+tr('Unknown','Part inconnue')+' · '+unknown(from,fastest)+' · '+unknown(to,other)+'</small>':'';
  return heading+text+coverage;
}
function difference(r,fastest){
  if(!fastest||r===fastest||r.utility.excluded)return '';
  return '<span class="timeDelta">'+timeDifference(r,fastest)+'</span>';
}
function compareRide(r,fastest){
  if(r.utility.excluded){
    const text=tr('Longest mapped stretch without a lane','Plus longue portion cartographiée sans bande')+' · '+distance(r.profile.longest[2].meters);
    return '<p class="limitNote">'+text+'</p>';
  }
  if(!fastest||r===fastest)return '';
  const delta=r.utility.minutes-fastest.utility.minutes;
  const via=esc(fastest.corridor||fastest.via||name(fastest,state.routes.indexOf(fastest)));
  const time=delta<.5?tr('About as fast as ','Durée semblable à celle de '):
    Math.round(delta)+tr(' min longer than ',' min de plus que ');
  let text=time+'<strong>'+via+'</strong>.';
  const gap=fastest.infra.totals[2]-r.infra.totals[2];
  if(Math.abs(gap)>=1 && !r.utility.unmapped&&!fastest.utility.unmapped){
    const d=distance(Math.abs(gap));
    text+=gap>0?tr(' The map shows '+d+' less riding in total without a bike lane.',' La carte indique '+d+' de moins au total sans bande cyclable.'):
      tr(' The map shows '+d+' more riding in total without a bike lane.',' La carte indique '+d+' de plus au total sans bande cyclable.');
  }
  if(r.infra.totals[4]||fastest.infra.totals[4])text+='<small>'+tr('Unclassified','Données manquantes')+' · '+distance(r.infra.totals[4])+tr(' vs ',' contre ')+distance(fastest.infra.totals[4])+'</small>';
  return '<p class="rideDelta">'+text+'</p>';
}
function cardCaption(r,comparison,count){
  if(r.utility.excluded)return tr('Outside your limits','Hors limites');
  if(preferences.gapLimit!=='any'&&r.utility.unmapped)return tr('Limit unverified','Limite non vérifiée');
  if(count===1)return tr('Route details','Détails du trajet');
  const lead=r===comparison.top,fast=r===comparison.quickest;
  if(fast&&lead)return tr('Quickest · Best balance','Le plus rapide · Meilleur compromis');
  if(fast)return tr('Quickest','Le plus rapide');
  if(lead)return tr('Best balance','Meilleur compromis');
  return tr('Alternative','Autre trajet');
}
function gapSummary(r){
  if(r.utility.unmapped)return '';
  const gap=r.infra.totals[2];
  return '<span class="noLane">'+(gap?distance(gap)+tr(' total without a bike lane',' au total sans bande cyclable'):
    tr('No lane gaps mapped','Aucune interruption signalée'))+'</span>';
}
function reviewCaption(kind){
  if(kind===2)return tr('Longest gap','Plus longue interruption');
  if(kind===3)return tr('Longest crossing / walk','Plus longue traversée ou marche');
  return tr('Longest unknown stretch','Plus longue portion inconnue');
}
function reviewButton(r,i,point){
  const {span,street,distance:at}=point;
  const length=distance(span.meters),caption=reviewCaption(span.kind);
  const where=street?tr('Near ','Secteur · ')+street:tr('At ','À ')+distance(at)+tr(' from start',' du départ');
  const button=document.createElement('button');
  button.type='button';button.className='reviewSpan';
  button.setAttribute('aria-controls','map');
  const context=span.kind===2?tr(' without a bike lane',' sans bande cyclable'):'';
  button.setAttribute('aria-label',tr('Map','Carte')+' · '+name(r,i)+' · '+caption+context+' · '+length+' · '+where);
  const kind=VTInfra.kinds[span.kind];
  button.innerHTML='<i aria-hidden="true" class="key '+kind.key+'" style="--c:'+kind.color+'"></i>'+
    '<span><strong>'+caption+'<span class="reviewLength"> · '+length+'</span></strong><small>'+esc(where)+'</small></span>'+
    '<span class="reviewMap"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.4"/></svg>'+tr('Map','Carte')+'</span>';
  button.onclick=()=>reviewOnMap(i,point);
  return button;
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
function render(keep=false,{keepChoice=false}={}){
  // Winter clearing changes which facilities a route keeps. Cache both seasons.
  const season=preferences.season==='winter'?'winter':'summer';
  state.routes=ranked();
  state.routes.forEach(r=>{
    const s=(r.seasons??={})[season]??=(()=>{const infra=VTInfra.analyze(r,undefined,season);return {infra,profile:VTProfile.build({...r,infra})}})();
    r.infra=s.infra;r.profile=s.profile;
  });
  const all=VTUtility.evaluate(state.routes,preferences);
  state.routes.forEach((r,i)=>{r.utility=all[i]});
  // Public example numbers are stable deep links. Searches follow the
  // current scores. Keep an inspected route selected when it changes rank.
  if(!state.demo){
    const chosen=state.followRank?null:state.routes[selection];
    state.routes.sort(VTUtility.rank);
    selection=chosen?state.routes.indexOf(chosen):selection>=state.routes.length?selection:0;
  }
  const comparison=VTProfile.comparison(state.routes);
  // The picks follow the ranked routes and are chosen again for the current conditions.
  const rankedCount=state.routes.length;
  if(!state.demo&&state.pool)state.routes.push(...VTExtremes.pick(state.routes,state.pool,preferences));
  if(selection>=state.routes.length)selection=0;
  if(!keepChoice&&state.routes[selection]?.utility.excluded&&comparison.quickest)selection=state.routes.indexOf(comparison.top||comparison.quickest);
  setMap(keep);updateSummary();
  const count=rankedCount;
  $('compare').hidden=state.demo||!count;
  $('compare').textContent=selecting===2?tr('Cancel comparison','Annuler la comparaison'):count===VTAlternatives.limit?tr('Replace route 5 via the map','Remplacer le 5ᵉ trajet sur la carte'):tr('Compare via a point on the map','Comparer en passant par un point');
  $('title').textContent=state.demo?tr('Three ways to Ottawa','Trois trajets vers Ottawa'):
    count? count+' '+(count===1?tr('bike route','trajet à vélo'):tr('bike routes','trajets à vélo')):tr('Gatineau & Ottawa','Gatineau et Ottawa');
  $('note').textContent=state.demo?tr('3 saved routes · Use Find routes for a live search.','3 trajets enregistrés · Lancez une recherche pour en voir plus.'):
    count<VTAlternatives.limit?tr('Fewer than 5 distinct routes found. Try a point on another street.','Moins de 5 trajets distincts trouvés. Essayez un point sur une autre rue.'):
    tr('Ranked by time and safety · Estimated times','Classés selon la durée et la sécurité · Durées estimées');
  $('results').hidden=!count;
  $('tradeoff').innerHTML=tradeoff(comparison.quickest);
  $('tradeoff').hidden=!$('tradeoff').textContent;
  $('scoreHelp').textContent=count?scoreHelp():'';
  const limited=preferences.gapLimit!=='any';
  $('limits').hidden=!count||(!limited&&comparison.quickest!==null);
  $('limits').textContent=(!comparison.quickest?tr('All routes exceed your limits. ','Tous les trajets dépassent vos limites. '):'')+
    (limited?tr('Maximum mapped stretch without a bike lane','Limite par portion cartographiée sans bande')+' · '+distance(Number(preferences.gapLimit))+'. '+
      tr('Check unknown stretches before deciding.','Vérifiez les portions inconnues avant de choisir.'):'');
  // The map deliberately omits overlapping labels. Keep every option within
  // reach without adding markers over the streets or hiding lower-ranked rides.
  const strip=$('routeStrip');
  strip.replaceChildren();strip.hidden=state.routes.length<4;
  strip.setAttribute('aria-label',tr('Compare time and route score','Comparer les durées et les notes'));
  $('cards').replaceChildren();
  state.routes.forEach((r,i)=>{
    if(!strip.hidden){
      const option=document.createElement('button');
      option.type='button';
      option.setAttribute('aria-haspopup','dialog');
      option.setAttribute('aria-pressed',String(i===selection));
      option.setAttribute('aria-label',(i+1)+' · '+name(r,i)+' · '+minutes(r)+' min · '+costText(r));
      const score=r.utility.score==null?'—':r.utility.score+'/100';
      option.innerHTML='<b>'+(i+1)+'</b><span>'+minutes(r)+' min</span><strong>'+score+'</strong>';
      option.onclick=()=>showRoute(i);
      strip.append(option);
    }
    const card=document.createElement('div'),details=document.createElement('button');
    details.type='button';details.className='routeDetails';
    card.className='card'+(i===selection?' on':'');
    card.style.setProperty('--route',r.color);card.style.setProperty('--wash',r.color+'08');
    details.setAttribute('aria-haspopup','dialog');
    const pick=r.special&&VTExtremes.kinds[r.special];
    if(pick)card.classList.add('special');
    const caption=pick?pick.emoji+' '+tr(pick.en,pick.fr):cardCaption(r,comparison,count)+
      (r.also||[]).map(k=>' · '+VTExtremes.kinds[k].emoji+' '+tr(VTExtremes.kinds[k].en,VTExtremes.kinds[k].fr)).join('');
    details.innerHTML='<span class="cardTop"><strong>'+caption+'</strong>'+difference(r,comparison.quickest)+'</span><span class="line"><span class="ordinal">'+(i+1)+'</span>'+esc(name(r,i))+'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></span>'+values(r)+mix(r)+infraSummary(r)+gapSummary(r)+
      (pick?'<span class="specialNote">'+tr(pick.noteEn,pick.noteFr)+'</span>':'');
    details.onclick=()=>showRoute(i);
    card.append(details);
    const point=VTProfile.reviewPoint(r);
    if(point)card.append(reviewButton(r,i,point));
    card.onmouseenter=()=>VTMap.highlight(i);card.onmouseleave=()=>VTMap.highlight(selection);
    $('cards').append(card);
  });
}
function open(title,html){
  $('subject').textContent=title;$('body').innerHTML=html;
  $('drawer').showModal();$('drawer').scrollTop=0;
}
function markRoute(i){
  VTMap.choose(i);
  selection=i;state.followRank=false;
  [...$('routeStrip').children].forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)));
  [...$('cards').children].forEach((el,j)=>el.classList.toggle('on',i===j));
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
function showRoute(i,highlight,tapped,expanded=false){
  const r=state.routes[i];
  if(!r)return;
  markRoute(i);
  VTMap.highlight(i);$('body').style.setProperty('--route',r.color);
  if(tapped!==undefined){
    // A tap on a route line follows it street by street on the map.
    VTMap.inline();
    VTMap.inspect(i,tapped);
    return;
  }
  let inspectAt;
  const points=VTProfile.stressPoints(r);
  const mapLabel=tr('Map of this route only','Carte de ce trajet seulement');
  let content='<div id="routeMap" class="routeMap" role="img" aria-label="'+mapLabel+'"></div>'+
    '<p class="routeKey">'+VTRouteMap.legend(r,!fr)+'</p>'+(r.sidepath?'<p class="specialNote">'+tr('🛤️ The router first drew this ride on the street. VéloTempo asked again through the path beside it, which takes ','🛤️ Le calculateur traçait d’abord ce trajet sur la rue. VéloTempo l’a relancé par la piste qui la longe, ce qui retire ')+distance(r.sidepath.streets)+tr(' off the street.',' de la rue.')+'</p>':'')+(r.special?'<p class="specialNote">'+tr(VTExtremes.kinds[r.special].noteEn,VTExtremes.kinds[r.special].noteFr)+'</p>':'')+
    values(r)+compareRide(r,VTProfile.comparison(ranked()).quickest);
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
    content+='<details class="explainer"><summary>'+tr('Trip and export','Trajet et exportation')+'</summary><p>'+esc(confirmed[0].label)+' → '+esc(confirmed[1].label)+'</p><p>'+tr('Check access, signs and closures. Each endpoint can be up to 250 m from your selected point.','Vérifiez les accès, les panneaux et les fermetures. Les extrémités du tracé peuvent être à 250 m des points choisis.')+'</p><button id="export">'+tr('Save route as GeoJSON','Enregistrer le trajet en GeoJSON')+'</button></details>';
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
    const [extra]=await VTRouter.routes(...confirmed,tr('en','fr'),signal,point);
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
async function find(exampleSearch=false){
  cancel(true);selection=0;selecting=null;
  const controller=new AbortController(), signal=controller.signal;
  work=controller;$('submit').disabled=true;
  let geocoding=true;
  // Fetch the facility table alongside the address and route lookups.
  const infra=VTInfra.load();infra.catch(()=>{});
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
    status(tr('Finding bike routes…','Calcul des trajets à vélo…'));
    const base=await VTRouter.routes(...confirmed,tr('en','fr'),signal);
    if(signal.aborted)return;
    const progress=count=>status(tr('Checking more routes… ','Recherche en cours… ')+count+' / '+VTAlternatives.limit);
    const pool=[];
    const routes=await VTAlternatives.expand(...confirmed,base,tr('en','fr'),signal,VTMap.cyclingPaths(),progress,pool);
    if(signal.aborted)return;
    if(!routes.length&&exampleSearch){savedFallback();return}
    if(!routes.length){status(tr('No bike route found. Try two different points closer to streets.','Aucun trajet trouvé. Essayez deux points différents près des rues.'));return}
    routes.forEach((r,i)=>r.color=colors[i]);
    try{await infra}catch{infraUnavailable();return}
    if(signal.aborted)return;
    status(tr('Following paths beside streets…','Recherche des pistes le long des rues…'));
    try{await VTSidepath.follow(routes,...confirmed,tr('en','fr'),signal)}catch{if(signal.aborted)return}
    if(signal.aborted)return;
    state={demo:false,points:state.points,routes,followRank:true,pool};
    const note=routes.length===1?tr('Only one distinct route found. Try a point on a different street.','Un seul trajet distinct. Essayez un point sur une autre rue.'):'';
    status(note);render();
    if(matchMedia('(max-width:760px)').matches)$('map').scrollIntoView({block:'start'});
    // The 💀 and 🫧 picks need a few more router calls. Show the ranked
    // routes first; a new search or another action cancels this part.
    $('submit').disabled=false;
    status(tr('Looking for the 💀 and 🫧 picks…','Recherche des choix 💀 et 🫧…'));
    try{await VTExtremes.search(...confirmed,tr('en','fr'),signal,{network:VTMap.cyclingPaths(),routes,pool})}
    catch(error){if(signal.aborted)return}
    if(signal.aborted||state.pool!==pool)return;
    status(note);render(true);
  }catch(error){
    if(signal.aborted)return;
    if(exampleSearch){savedFallback();return}
    status(geocoding?tr('Address search unavailable. Pick on the map or enter coordinates.','Recherche indisponible. Choisissez sur la carte ou entrez des coordonnées.'):
      tr('The bike routing service is unavailable. Try again or use the example.','Le calcul est indisponible. Réessayez ou revenez à l’exemple.'));
  }finally{
    if(work===controller){work=null;$('submit').disabled=false}
  }
}
$('plan').onsubmit=e=>{e.preventDefault();find()};
fields.forEach((el,i)=>{
  el.oninput=e=>{
    const redraw=state.demo||state.routes.length||confirmed[i]||selecting!=null;
    cancel();selecting=null;confirmed[i]=null;
    if(redraw){state=pending();render(true)}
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
  cancel();selecting=null;confirmed.reverse();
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
      fields.forEach((el,j)=>{if(j===i||i===2){confirmed[j]=null;el.value=''}});
      state=pending();render(true);
      $('map').focus({preventScroll:true});
      if(matchMedia('(max-width:760px)').matches)$('map').scrollIntoView({block:'center'});
    };
    panel.append(b);
  });
};
$('language').onclick=()=>{
  const street=VTMap.inspectedStreet();
  cancel();fr=!fr;updateLanguage();if(state.demo)state.routes=examples();render(true);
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
$('info').onclick=$('how').onclick=privacy;
$('close').onclick=()=>$('drawer').close();
$('drawer').onclick=e=>{if(e.target===$('drawer')){
  const b=e.target.getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)e.target.close();
}};
updateLanguage();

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
    if(scene==='density')showRoute(route??2,undefined,undefined,true);
    else if(scene==='gap'&&route!=null){
      const point=state.routes[route]&&VTProfile.reviewPoint(state.routes[route]);
      if(point?.span.kind===2)reviewOnMap(route,point);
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
