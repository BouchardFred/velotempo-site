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
function renderComparison({quickest,top}){
  const list=state.routes;
  $('comparison').hidden=!list.length;
  if(!list.length){$('comparison').innerHTML='';return}
  const number=x=>x.toLocaleString(fr?'fr-CA':'en-CA',{maximumFractionDigits:1});
  const candidates=VTProfile.scored(list);
  const header=[tr('Route','Trajet'),tr('Time','Temps'),tr('Avg. speed','Vitesse moy.'),tr('Stress*','Stress*'),tr('Effort*','Effort*'),tr('Total*','Total*'),tr('Route score','Note du trajet')];
  let html='<details class="compareDetails"><summary>'+tr('Compare scores and assumptions','Comparer les notes et les hypothèses')+'</summary><div class="heading"><button id="weights">'+tr('Edit preferences','Mes préférences')+'</button></div>';
  if(!quickest)html+='<p>'+tr('All the routes found exceed your limits.','Tous ces trajets dépassent vos limites.')+'</p>';
  if(list.some(r=>r.utility.unmapped))html+='<p>'+tr('A route with no classified infrastructure can set the quickest time but receives no score.','Un trajet sans données sur les aménagements peut servir de référence pour la durée minimale, mais ne reçoit aucune note.')+'</p>';
  if(candidates.length>1){
    if(!top)html+='<p>'+tr('The two leading options are within one equivalent minute. Treat them as a tie.','Moins d’une minute équivalente sépare les deux premiers trajets. Considérez-les à égalité.')+'</p>';
    else html+='<p>'+tr('Top route score','Meilleure note du trajet')+' · <b>'+esc(name(top,list.indexOf(top)))+'</b> · '+(quickest===top?tr('Quickest','Le plus rapide'):timeDifference(top,quickest)+tr(' vs. quickest',' par rapport au plus rapide'))+'</p>';
  }
  html+='<div class="tablewrap"><table><thead><tr>'+header.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>';
  list.forEach((r,i)=>{
    const u=r.utility;
    const note=u.unmapped?tr('Infrastructure unknown','Aménagements inconnus'):conditionNote(u);
    const score=u.excluded?tr('Excluded','Exclu'):u.unmapped?costText(r):u.score+'/100';
    const estimate=x=>u.unmapped?'—':number(x);
    html+='<tr><td><button data-n="'+i+'">'+esc(name(r,i))+'</button><small>'+note+'</small></td><td>'+minutes(r)+' min</td><td>'+number(r.meters*.06/u.minutes)+' km/h</td><td>'+estimate(u.stress)+'</td><td>'+estimate(u.effort)+'</td><td>'+estimate(u.cost)+'</td><td><b>'+score+'</b></td></tr>';
  });
  html+='</tbody></table></div><p class="fine">'+tr('* Minute equivalents. Higher scores reflect your preferences, not measured safety.','* Équivalents en minutes. Une note élevée traduit vos préférences, pas une mesure de la sécurité.')+'</p>';
  html+='<details><summary>'+tr('How the score works','Calcul de la note')+'</summary><p>'+stressHelp()+'</p><p>'+
    tr('Trip score = 100 × 2^(−total / 25). A trip that costs 25 equivalent minutes scores 50. At 50 minutes it scores 25. Cost breaks ties before rounding. The scale is experimental.',
       'Note du trajet = 100 × 2^(−total / 25). Un trajet de 25 minutes équivalentes vaut 50. À 50 minutes, la note passe à 25. Le coût avant arrondissement départage les égalités. Cette échelle est expérimentale.')+
    '</p><p>'+tr('For a 1 km comfort rating q out of 100, the stress rate is −ln(q / 100) times your 10 km detour setting divided by 10 ln(3). Calculations use unrounded values. Unknowns use 60% of your per-km allowance.',
       'Pour un confort q sur 100 sur 1 km, le taux de stress vaut −ln(q / 100) multiplié par votre détour sur 10 km et divisé par 10 ln(3). Les calculs précèdent l’arrondissement. Les portions inconnues utilisent 60 % de votre budget par km.')+
    '</p><p>'+tr('The route uses the type mapped in your direction by OpenStreetMap. The city layer also considers reported width and proximity to major roads. Their ratings can differ.',
      'Le trajet utilise le type indiqué par OpenStreetMap dans votre direction. La carte municipale tient aussi compte de la largeur et de la proximité des grandes routes. Les notes peuvent donc différer.')+'</p>';
  html+='</details></details>';$('comparison').innerHTML=html;
  $('weights').onclick=editPreferences;
  $('comparison').querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>showRoute(+b.dataset.n));
}
document.getElementById('settings').onclick=editPreferences;

