/* Event handlers use the planner's language and modal. */
const prefFields=[
 ['bike','Bicycle','Vélo',[['town','Town bike','Ville'],['road','Road bike','Route'],['electric','E-bike','Électrique']]],
 ['load','Load','Charge',[['none','No cargo','Aucune'],['light','Light bag','Sac léger'],['heavy','Heavy load','Charge lourde']]],
 ['season','Season','Saison',[['spring','Spring','Printemps'],['summer','Summer','Été'],['fall','Fall','Automne'],['winter','Winter','Hiver']]],
 ['weather','Weather','Météo',[['dry','Dry','Sec'],['rain','Rain','Pluie'],['snow','Snow','Neige']]],
 ['period','Departure','Départ',[['morning','Morning','Matin'],['midday','Midday','Midi'],['evening','After work','Fin de journée'],['late','Late','Soirée']]],
 ['light','Light','Luminosité',[['day','Daylight','Jour'],['dark','After dark','Nuit']]],
 ['day','Day','Jour',[['weekday','Weekday','En semaine'],['weekend','Weekend','Fin de semaine']]],
 ['crowd','Shared path','Sentier partagé',[['auto','Auto','Auto'],['quiet','Quiet','Calme'],['moderate','Moderate','Modéré'],['busy','Busy','Achalandé']]]
];
const fieldLabel=(key,value)=>{
  const o=prefFields.find(e=>e[0]===key)[3].find(e=>e[0]===value);
  return tr(o[1],o[2]);
};
function updateSummary(){
  const p=preferences;
  $('summary').textContent=['bike','weather','light'].map(key=>fieldLabel(key,p[key])).join(' · ');
  if(p.gapLimit!=='any')$('summary').textContent+=' · '+tr('Lane limit ','Limite ')+distance(Number(p.gapLimit));
  drawConditions();
  renderScoring();
  $('notice').hidden=true;
  const notices=[];
  if(p.season==='winter')notices.push(tr('Winter follows the cities’ winter networks: an uncleared lane counts as no lane, an uncleared path as walking. Conditions change daily.','L’hiver suit les réseaux hivernaux des villes : une bande non déneigée compte comme sans bande, un sentier non déneigé comme à pied. Les conditions varient chaque jour.'));
  else if(p.weather==='snow')notices.push(tr('Snow on paths is unverified. Check path conditions.','État des sentiers non vérifié. Vérifiez avant de partir.'));
  if(notices.length){$('notice').textContent=notices.join(' ');$('notice').hidden=false}
}
// The quick conditions on the map. Each choice re-scores the routes and
// recolours the network at once, without a new search.
const conditionFields=[
  ['bike',['town','road','electric']],
  ['season',['summer','winter']],
  ['weather',['dry','rain','snow']],
  ['light',['day','dark']]
];
function drawConditions(){
  const panel=$('condPanel');
  panel.innerHTML=conditionFields.map(([key,values])=>{
    const [,en,french,options]=prefFields.find(f=>f[0]===key);
    return '<div class="condRow" role="group" aria-label="'+tr(en,french)+'"><span>'+tr(en,french)+'</span><div>'+
      values.map(v=>{const o=options.find(x=>x[0]===v);return '<button type="button" data-key="'+key+'" data-value="'+v+'" aria-pressed="'+(preferences[key]===v)+'">'+tr(o[1],o[2])+'</button>'}).join('')+'</div></div>';
  }).join('');
}
document.getElementById('condPanel').onclick=e=>{
  const b=e.target.closest('button[data-key]');
  if(!b||preferences[b.dataset.key]===b.dataset.value)return;
  preferences={...preferences,[b.dataset.key]:b.dataset.value};
  if(b.dataset.key==='bike')preferences.pace=0;
  render(true);
};
document.getElementById('condToggle').onclick=()=>{
  const open=document.getElementById('condToggle').getAttribute('aria-expanded')!=='true';
  document.getElementById('condToggle').setAttribute('aria-expanded',String(open));document.getElementById('condPanel').hidden=!open;
};
// Start folded where the panel would cover much of a small map.
if(matchMedia('(max-width:760px),(max-height:560px)').matches){document.getElementById('condToggle').setAttribute('aria-expanded','false');document.getElementById('condPanel').hidden=true}
function editPreferences(){
  const opt=(s,from,to)=>prefFields.slice(from,to).map(([key,en,fr,options])=>'<label>'+tr(en,fr)+'<select name="'+key+'">'+options.map(([k,a,b])=>'<option value="'+k+'" '+(s[key]===k?'selected':'')+'>'+tr(a,b)+'</option>').join('')+'</select></label>').join('');
  const draw=s=>{
    const html='<form id="prefs"><div class="options">'+opt(s,0,2)+'</div><label class="pace">'+tr('Usual moving speed · km/h','Vitesse habituelle en mouvement · km/h')+'<input name="pace" type="number" inputmode="decimal" min="5" max="40" step="0.5" value="'+(s.pace||'')+'"></label><div class="options">'+opt(s,2,8)+'</div>'+
      '<small class="limitHint weatherHint">'+tr('Darkness, rain and snow weigh more on stretches without a bike lane than on separated paths. We don’t know local lighting or surface conditions.','La nuit, la pluie et la neige pèsent plus sur les portions sans bande que sur les pistes séparées. L’éclairage et l’état de la chaussée restent à vérifier.')+'</small>'+
      '<label class="limitSelect">'+tr('Longest stretch I’ll ride without a bike lane','Distance maximale sans bande d’un seul trait')+'<select name="gapLimit">'+['any','0','100','250','500','1000'].map(x=>'<option value="'+x+'" '+(s.gapLimit===x?'selected':'')+'>'+(x==='any'?tr('No limit','Sans limite'):distance(Number(x)))+'</option>').join('')+'</select></label>'+
      '<small class="limitHint">'+tr('Applies to mapped stretches only. Unknowns and crossings stay visible.','Seules les portions connues sont filtrées. Les traversées et les portions inconnues restent affichées.')+'</small>'+
      '<label class="trade">'+tr('Extra time to swap 10 km without a lane for 10 km of cycle path','Détour accepté pour remplacer 10 km sans bande par 10 km de piste cyclable')+'<strong id="willing"></strong><input type="range" name="comfort" value="'+s.comfort+'" min="0" max="30"></label>'+
      '<div class="saveprefs"><button type="button" id="prefreset">'+tr('Reset','Réinitialiser')+'</button><button class="primary" type="submit">'+tr('Apply to all routes','Appliquer aux trajets')+'</button></div></form>';
    if(!$('drawer').open)open(tr('Ride settings','Paramètres du trajet'),html);else $('body').innerHTML=html;
    const form=$('prefs'), e=form.elements;
    const refresh=()=>{
      $('willing').textContent=e.comfort.value+' min';e.pace.placeholder=tr('Auto · ','Auto · ')+({town:16,road:21,electric:20})[e.bike.value];
    };
    refresh();form.oninput=refresh;e.bike.onchange=()=>{e.pace.value='';refresh()};
    $('prefreset').onclick=()=>{draw(VTUtility.defaults);$('drawer').scrollTop=0};
    form.onsubmit=event=>{
      event.preventDefault();
      preferences={...VTUtility.defaults,...Object.fromEntries(new FormData(form))};preferences.pace=+e.pace.value;preferences.comfort=+e.comfort.value;
      $('drawer').close();render(true);
    };
  };
  draw(preferences);
}
function costText(r){
  const u=r.utility;
  if(u.reason==='gap')return tr('Over lane limit','Limite dépassée');
  if(u.unrated)return tr('Not rated','Sans note');
  if(u.unmapped)return tr('No score','Sans note');
  return tr('Route score ','Note du trajet ')+u.score+'/100';
}
function conditionNote(u){
  if(u.unmapped||!u.conditions)return '';
  const minutes=Math.max(.1,u.conditions).toLocaleString(fr?'fr-CA':'en-CA',{maximumFractionDigits:1});
  const factors=['light','weather'].filter(k=>preferences[k]!==VTUtility.defaults[k])
    .map(k=>fieldLabel(k,preferences[k])).join(' · ');
  return factors+' · '+(u.conditions<.1?'&lt;':'+')+minutes+tr(' equivalent min of stress compared with dry daylight.',' min équiv. de stress par rapport au jour par temps sec.');
}
const amount=(n,digits=1)=>n.toLocaleString(fr?'fr-CA':'en-CA',{maximumFractionDigits:digits});
function smallCost(n){
  return n>0&&n<.01?'&lt;'+amount(.01,2):amount(n,2);
}
function stressHelp(){
  return tr('Comfort /100 describes 1 km. Lower comfort adds more stress per kilometre. The model multiplies each rate by the distance ridden, then adds riding time and effort. Every 25 equivalent minutes halves the trip score. ',
    'Le confort sur 100 décrit 1 km. Un confort moindre ajoute plus de stress par kilomètre. Le modèle multiplie chaque taux par la distance parcourue, puis ajoute durée et effort. Chaque tranche de 25 minutes équivalentes divise la note du trajet par deux. ')+
    tr('Darkness adds 40% and rain or snow adds 25% to the stress estimate on known sections.',
      'La nuit ajoute 40 % et la pluie ou la neige 25 % au stress estimé sur les portions connues.');
}
function unknownNote(u){
  const test=VTUtility.missingData(u);
  if(!test)return '';
  const path=VTUtility.score(test.path),road=VTUtility.score(test.road);
  if(path===road)return '';
  return '<p class="small missingNote">'+
    tr('If the unknown ','Si les ')+distance(test.meters)+tr(' were all cycle path, the bike would score ',' sans données étaient entièrement sur piste, le vélo obtiendrait ')+path+
    tr('/100, versus ','/100, contre ')+road+tr('/100 with no lane. Time and limits held fixed.','/100 sans bande. Durée et limites inchangées.')+'</p>';
}
function costBreakdown(u){
  if(u.unmapped)return '<p>'+tr('No mapped infrastructure to score.','Aucun aménagement connu à noter.')+'</p>';
  const rows=u.parts.filter(p=>p.meters).sort((a,b)=>b.penalty-a.penalty).map(p=>{
    const label=VTInfra.types[p.code][fr?'fr':'en'];
    const value=p.quality==null?tr('provisional','provisoire'):p.quality+'/100';
    return '<div><span>'+label+' · '+value+'<small>'+distance(p.meters)+' × '+smallCost(p.rate)+' min/km</small></span><b>'+smallCost(p.penalty)+' min</b></div>';
  });
  return '<div class="exposure"><strong>'+tr('Stress by type · comfort for 1 km','Stress par type · confort sur 1 km')+'</strong>'+rows.join('')+
    '<div><span>'+tr('Total stress','Stress total')+'</span><b>'+smallCost(u.stress)+' min</b></div></div>'+
    '<p>'+tr('Time ','Durée ')+amount(u.minutes)+tr(' + stress ',' + stress ')+amount(u.stress)+tr(' + effort ',' + effort ')+amount(u.effort)+
' ≈ <b>'+amount(u.cost)+tr(' equivalent min',' min équiv.')+'</b></p>'+unknownNote(u);
}
// The folded explanation at the bottom of the planner. Its numbers follow
// the current ride settings, so the Conditions panel changes them at once.
function renderScoring(){
  const body=document.getElementById('scoringBody');
  if(!body)return;
  const p=preferences,U=VTUtility,types=VTInfra.types;
  const n=(x,d=1)=>x.toLocaleString(fr?'fr-CA':'en-CA',{minimumFractionDigits:d,maximumFractionDigits:d});
  const rate=q=>U.density(q,p).rate,comfort=q=>U.density(q,p).quality;
  const name=code=>tr(types[code].en,types[code].fr);
  const rows=[1,2,3,4,5,6].map(code=>[name(code),comfort(U.base[code]),rate(U.base[code])]);
  rows.push([tr('Unknown','Inconnu'),null,rate(null)]);
  const table='<div class="tablewrap"><table class="scoringTable"><thead><tr><th>'+tr('What you ride on','Aménagement')+'</th><th>'+
    tr('Comfort for 1 km','Confort sur 1 km')+'</th><th>'+tr('Stress per km','Stress par km')+'</th></tr></thead><tbody>'+
    rows.map(([label,q,r])=>'<tr><td>'+label+'</td><td>'+(q==null?'—':q+'/100')+'</td><td>'+n(r,2)+' min</td></tr>').join('')+'</tbody></table></div>';
  const path=rate(U.base[1]),road=rate(U.base[4]),unknown=rate(null);
  const ride=['bike','season','weather','light'].map(key=>fieldLabel(key,p[key])).join(' · ');
  body.innerHTML=
    '<p>'+tr('Each route gets a cost in equivalent minutes: riding time, plus stress, plus effort. The score turns that cost into a number out of 100:',
      'Chaque trajet reçoit un coût en minutes équivalentes : la durée, plus le stress, plus l’effort. La note convertit ce coût sur 100 :')+
    ' <b>'+tr('score','note')+' = 100 × 2<sup>−'+tr('cost','coût')+' / 25</sup></b>. '+
    tr('A route that costs 25 equivalent minutes scores 50; at 50 minutes it scores 25. A higher score means a better fit with your settings. It does not measure safety.',
      'Un trajet de 25 minutes équivalentes obtient 50; à 50 minutes, il obtient 25. Une note plus haute correspond mieux à vos réglages. Elle ne mesure pas la sécurité.')+'</p>'+
    '<p class="scoringNow">'+tr('Numbers below use your current settings: ','Les valeurs ci-dessous suivent vos réglages : ')+'<b>'+esc(ride)+'</b>. '+
    tr('Change them in Conditions on the map.','Changez-les dans Conditions sur la carte.')+'</p>'+
    '<h3>'+tr('Time','Durée')+'</h3><p>'+
    tr('Riding time comes from the OSRM bike route, adjusted to your bike and the conditions: ','La durée vient du trajet vélo d’OSRM, ajustée à votre vélo et aux conditions : ')+
    '<b>'+n(U.speed(p))+' km/h</b> '+tr('right now. Busy summer paths can slow you down.','en ce moment. Les sentiers achalandés l’été peuvent vous ralentir.')+'</p>'+
    '<h3>'+tr('Stress','Stress')+'</h3><p>'+
    tr('Every kilometre adds stress, depending on what you ride on. A comfort rating for 1 km sets the rate.',
      'Chaque kilomètre ajoute du stress selon l’aménagement. Un confort noté pour 1 km fixe le taux.')+'</p>'+table+
    '<p>'+tr('For example, 1 km on the Voyageurs Pathway adds ','Par exemple, 1 km sur le sentier des Voyageurs ajoute ')+'<b>'+n(path,2)+' min</b>'+
    tr(' of stress; 1 km on Boulevard Maloney Ouest, where there is no bike lane, adds ',' de stress; 1 km sur le boulevard Maloney Ouest, sans bande cyclable, ajoute ')+'<b>'+n(road,2)+' min</b>. '+
    tr('In dry daylight the gap is set by your comfort preference: you would ride ','Par temps sec et de jour, l’écart découle de votre préférence de confort : vous feriez ')+
    p.comfort+tr(' extra minutes to swap 10 km without a lane for a separated path.',' minutes de plus pour remplacer 10 km sans bande par une piste séparée.')+'</p>'+
    '<p>'+tr('After dark adds 40% to stress and rain or snow adds 25%. In winter, a lane the city does not clear counts as no lane, and an uncleared path counts as walking.',
      'La nuit ajoute 40 % au stress, la pluie ou la neige 25 %. L’hiver, une bande que la ville ne déneige pas compte comme sans bande, et un sentier non déneigé compte comme de la marche.')+'</p>'+
    '<h3>'+tr('Effort','Effort')+'</h3><p><b>'+n(U.effortRate(p),2)+' min</b> '+
    tr('per km. An e-bike takes much less; a heavy load takes more.','par km. Un vélo électrique en demande bien moins; une lourde charge, davantage.')+'</p>'+
    '<h3>'+tr('Unknown streets','Rues inconnues')+'</h3><p>'+
    tr('Where no data says what is there, the model uses ','Là où aucune donnée ne décrit la rue, le modèle utilise ')+'<b>'+n(unknown,2)+' min</b>'+
    tr(' per km, whatever the light or weather. That is less than a street with no lane, so a route with many unknown stretches can look better than it is. Each card shows its unknown share.',
      ' par km, peu importe la lumière ou la météo. C’est moins qu’une rue sans bande : un trajet avec beaucoup de portions inconnues peut donc paraître meilleur qu’il ne l’est. Chaque carte indique sa part inconnue.')+'</p>'+
    '<h3>💀 '+tr('Daredevil','Casse-cou')+' · 🫧 '+tr('Bubble wrap','Papier bulle')+'</h3><p>'+
    tr('Daredevil is the quickest line found, including walking and driving lines, with no thought for risk or rules. It is for fun, not advice. Bubble wrap is the route with the least riding beside traffic, up to three times the shortest distance.',
      'Casse-cou est le trajet le plus rapide trouvé, y compris à pied ou en voiture, sans égard au risque ni aux règles. C’est pour s’amuser, pas un conseil. Papier bulle est le trajet qui roule le moins à côté de la circulation, jusqu’à trois fois la distance la plus courte.')+'</p>'+
    '<p class="fine">'+tr('Street types come from OpenStreetMap, the cities of Gatineau and Ottawa, and the NCC. The comfort ratings are working assumptions.',
      'Les types de rue viennent d’OpenStreetMap, des villes de Gatineau et d’Ottawa, et de la CCN. Les notes de confort sont des hypothèses de travail.')+
    ' <button id="weights">'+tr('More ride settings','Autres réglages')+'</button></p>';
  document.getElementById('weights').onclick=editPreferences;
}
document.getElementById('settings').onclick=editPreferences;

