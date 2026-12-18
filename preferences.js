/* Event handlers use the planner's language and modal. */
const prefFields=[
 ['bike','Bicycle','Vélo',[['town','Town bike','Ville'],['road','Road bike','Route'],['electric','E-bike','Électrique']]],
 ['load','Load','Charge',[['none','No cargo','Aucune'],['light','Light bag','Sac léger'],['heavy','Heavy load','Charge lourde']]],
 ['season','Season','Saison',[['spring','Spring','Printemps'],['summer','Summer','Été'],['fall','Fall','Automne'],['winter','Winter','Hiver']]],
 ['weather','Weather','Météo',[['dry','Dry','Sec'],['rain','Rain','Pluie'],['snow','Snow','Neige']]],
 ['period','Departure','Départ',[['morning','Morning','Matin'],['midday','Midday','Midi'],['evening','After work','Fin de journée'],['late','Late','Soirée']]],
 ['light','Light','Luminosité',[['day','Daylight','Jour'],['dark','After dark','Nuit']]],
 ['day','Day','Jour',[['weekday','Weekday','En semaine'],['weekend','Weekend','Fin de semaine']]],
 ['crowd','Shared path','Sentier partagé',[['auto','Auto','Auto'],['quiet','Quiet','Calme'],['moderate','Moderate','Modéré'],['busy','Busy','Achalandé']]],
 ['device','Listening device','Écoute',[['no','None','Aucun'],['one','One earbud','Un écouteur'],['two','Two earbuds','Deux écouteurs'],['headset','Headphones','Casque audio'],['open','Open-ear','Oreilles libres'],['speaker','Speaker','Haut-parleur'],['other','Other','Autre']]],
 ['mode','Mode','Mode',[['normal','Standard','Normal'],['transparent','Transparency','Transparence'],['cancel','Noise cancellation','Réduction du bruit']]],
 ['content','Content','Contenu',[['music','Music','Musique'],['podcast','Podcast','Balado'],['book','Audiobook','Livre audio'],['nav','Navigation','Navigation'],['call','Call','Appel'],['other','Other','Autre']]],
 ['volume','Volume','Volume',[['low','Low','Faible'],['medium','Medium','Moyen'],['high','High','Élevé'],['unknown','Unsure','Incertain']]]
];
const fieldLabel=(key,value)=>{
  const o=prefFields.find(e=>e[0]===key)[3].find(e=>e[0]===value);
  return tr(o[1],o[2]);
};
function updateSummary(){
  const p=preferences;
  $('summary').textContent=['bike','weather','light'].map(key=>fieldLabel(key,p[key])).join(' · ');
  if(p.gapLimit!=='any')$('summary').textContent+=' · '+tr('Lane limit ','Limite ')+distance(Number(p.gapLimit));
  $('notice').hidden=true;
  const notices=[];
  if(p.device!=='no'&&p.mode==='cancel')notices.push(tr('Turn noise cancellation off before riding.','Désactivez la réduction du bruit avant de rouler.'));
  if(['one','two','headset'].includes(p.device))notices.push(tr('In Québec, remove earphones and headphones covering either ear, even in transparency mode.','Au Québec, retirez les écouteurs qui couvrent une oreille ou les deux, même en mode transparence.'));
  if(p.weather==='snow'||p.season==='winter')notices.push(tr('Winter access is unverified. Check path conditions.','Accès hivernal non vérifié. Vérifiez l’état des sentiers.'));
  if(notices.length){$('notice').textContent=notices.join(' ');$('notice').hidden=false}
}
function editPreferences(){
  const opt=(s,from,to)=>prefFields.slice(from,to).map(([key,en,fr,options])=>'<label>'+tr(en,fr)+'<select name="'+key+'">'+options.map(([k,a,b])=>'<option value="'+k+'" '+(s[key]===k?'selected':'')+'>'+tr(a,b)+'</option>').join('')+'</select></label>').join('');
  const draw=s=>{
    const checkbox=(key,en,f)=>'<label class="tick"><input type="checkbox" name="'+key+'" '+(s[key]?'checked':'')+'>'+tr(en,f)+'</label>';
    const html='<form id="prefs"><div class="options">'+opt(s,0,2)+'</div><label class="pace">'+tr('Usual moving speed · km/h','Vitesse habituelle en mouvement · km/h')+'<input name="pace" type="number" inputmode="decimal" min="5" max="40" step="0.5" value="'+(s.pace||'')+'"></label><div class="options">'+opt(s,2,8)+'</div>'+
      '<small class="limitHint weatherHint">'+tr('Darkness, rain and snow weigh more on stretches without a bike lane than on separated paths. We don’t know local lighting or surface conditions.','La nuit, la pluie et la neige pèsent plus sur les portions sans bande que sur les pistes séparées. L’éclairage et l’état de la chaussée restent à vérifier.')+'</small>'+
      '<label class="limitSelect">'+tr('Longest stretch I’ll ride without a bike lane','Distance maximale sans bande d’un seul trait')+'<select name="gapLimit">'+['any','0','100','250','500','1000'].map(x=>'<option value="'+x+'" '+(s.gapLimit===x?'selected':'')+'>'+(x==='any'?tr('No limit','Sans limite'):distance(Number(x)))+'</option>').join('')+'</select></label>'+
      '<small class="limitHint">'+tr('Applies to mapped stretches only. Unknowns and crossings stay visible.','Seules les portions connues sont filtrées. Les traversées et les portions inconnues restent affichées.')+'</small>'+
      '<label class="trade">'+tr('Extra time to swap 10 km without a lane for 10 km of cycle path','Détour accepté pour remplacer 10 km sans bande par 10 km de piste cyclable')+'<strong id="willing"></strong><input type="range" name="comfort" value="'+s.comfort+'" min="0" max="30"></label>'+
      '<details id="listening" '+(s.device!=='no'?'open':'')+'><summary>'+tr('Listening','Écoute')+' · <span id="deviceLabel"></span></summary><div class="options">'+opt(s,8,9)+'</div><div id="audio"><div class="options">'+opt(s,9)+'</div>'+checkbox('caution','Give conflicts more weight','Donner plus de poids aux conflits')+
      '<p class="small">'+tr('Avoid noise cancellation. In Québec remove earphones or headphones covering either ear before riding. Transparency does not change the rule. High volume or cancellation raises our caution setting automatically.','Évitez la réduction du bruit. Au Québec, retirez les écouteurs qui couvrent une ou deux oreilles, même en mode transparence. Un volume élevé ou la réduction du bruit augmente automatiquement le poids accordé aux conflits.')+' <a target="_blank" rel="noopener" href="https://saaq.gouv.qc.ca/'+'en/road-safety/modes-transportation/bicycle/what-the-law-says'+'">SAAQ</a></p></div></details>'+
      '<div class="saveprefs"><button type="button" id="prefreset">'+tr('Reset','Réinitialiser')+'</button><button class="primary" type="submit">'+tr('Apply to all routes','Appliquer aux trajets')+'</button></div></form>';
    if(!$('drawer').open)open(tr('Ride settings','Paramètres du trajet'),html);else $('body').innerHTML=html;
    const form=$('prefs'), e=form.elements;
    const refresh=()=>{
      $('willing').textContent=e.comfort.value+' min';e.pace.placeholder=tr('Auto · ','Auto · ')+({town:16,road:21,electric:20})[e.bike.value];
      $('audio').hidden=e.device.value==='no';$('deviceLabel').textContent=fieldLabel('device',e.device.value);
    };
    refresh();form.oninput=refresh;e.bike.onchange=()=>{e.pace.value='';refresh()};
    $('prefreset').onclick=()=>{draw(VTUtility.defaults);$('drawer').scrollTop=0};
    form.onsubmit=event=>{
      event.preventDefault();
      preferences=Object.fromEntries(new FormData(form));preferences.pace=+e.pace.value;preferences.comfort=+e.comfort.value;
      preferences.caution=e.caution.checked;
      $('drawer').close();render(true);
    };
  };
  draw(preferences);
}
function costText(r){
  const u=r.utility;
  if(u.reason==='gap')return tr('Over lane limit','Limite dépassée');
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
  return tr('Comfort /100 describes 1 km. Lower comfort adds more stress per kilometre. The model multiplies each rate by the distance ridden, then adds riding time, effort and any allowance for variability. Every 25 equivalent minutes halves the trip score. ',
    'Le confort sur 100 décrit 1 km. Un confort moindre ajoute plus de stress par kilomètre. Le modèle multiplie chaque taux par la distance parcourue, puis ajoute durée, effort et éventuelle pénalité de variabilité. Chaque tranche de 25 minutes équivalentes divise la note du trajet par deux. ')+
    tr('Darkness adds 40% and rain or snow adds 25% to the stress estimate on known sections. Extra listening caution adds 25%.',
      'La nuit ajoute 40 % et la pluie ou la neige 25 % au stress estimé sur les portions connues. La prudence audio ajoute 25 %.');
}
function unknownNote(u,car){
  const test=VTUtility.missingData(u);
  if(!test)return '';
  const path=VTUtility.score(test.path),road=VTUtility.score(test.road);
  const flips=car&&test.path<car.cost&&test.road>car.cost;
  if(!flips&&(car||path===road))return '';
  return '<p class="small missingNote">'+(flips?tr('Missing data could reverse this comparison. ','Des données manquantes pourraient inverser ce résultat. '):'')+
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
    (u.reliability?tr(' + variability ',' + variabilité ')+amount(u.reliability):'')+' ≈ <b>'+amount(u.cost)+tr(' equivalent min',' min équiv.')+'</b></p>'+unknownNote(u);
}
function renderComparison({quickest,top}){
  const list=state.routes;
  $('comparison').hidden=!list.length;
  if(!list.length){$('comparison').innerHTML='';return}
  const number=x=>x.toLocaleString(fr?'fr-CA':'en-CA',{maximumFractionDigits:1});
  const candidates=VTProfile.scored(list);
  const header=[tr('Route','Trajet'),tr('Time','Temps'),tr('Avg. speed','Vitesse moy.'),tr('Stress*','Stress*'),tr('Effort*','Effort*'),...(state.drive?[tr('Variability*','Variabilité*')]:[]),tr('Total*','Total*'),tr('Route score','Note du trajet')];
  let html='<details class="compareDetails"><summary>'+tr('Compare scores and assumptions','Comparer les notes et les hypothèses')+'</summary><div class="heading"><button id="weights">'+tr('Edit preferences','Mes préférences')+'</button></div>';
  if(!quickest)html+='<p>'+tr('All the routes found exceed your limits.','Tous ces trajets dépassent vos limites.')+'</p>';
  if(list.some(r=>r.utility.unmapped))html+='<p>'+tr('A route with no classified infrastructure can set the quickest time but receives no score.','Un trajet sans données sur les aménagements peut servir de référence pour la durée minimale, mais ne reçoit aucune note.')+'</p>';
  if(candidates.length>1){
    if(!top)html+='<p>'+tr('The two leading options are within one equivalent minute. Treat them as a tie.','Moins d’une minute équivalente sépare les deux premiers trajets. Considérez-les à égalité.')+'</p>';
    else html+='<p>'+tr('Top route score','Meilleure note du trajet')+' · <b>'+esc(name(top,list.indexOf(top)))+'</b> · '+(quickest===top?tr('Quickest','Le plus rapide'):timeDifference(top,quickest)+tr(' vs. quickest',' par rapport au plus rapide'))+'</p>';
  }
  html+='<div class="tablewrap"><table><thead><tr>'+header.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>';
  const car=VTUtility.driving(state.drive);
  if(car)html+='<tr class="driveRow"><th scope="row">'+tr('Car','Auto')+'</th><td>'+number(car.minutes)+' min</td><td>—</td><td>'+number(car.stress)+'</td><td>—</td><td>'+number(car.reliability)+'</td><td>'+number(car.cost)+'</td><td><b>'+car.score+'/100</b></td></tr>';
  list.forEach((r,i)=>{
    const u=r.utility;
    const note=u.unmapped?tr('Infrastructure unknown','Aménagements inconnus'):conditionNote(u);
    const score=u.excluded?tr('Excluded','Exclu'):u.unmapped?costText(r):u.score+'/100';
    const estimate=x=>u.unmapped?'—':number(x);
    html+='<tr><td><button data-n="'+i+'">'+esc(name(r,i))+'</button><small>'+note+'</small></td><td>'+minutes(r)+' min</td><td>'+number(r.meters*.06/u.minutes)+' km/h</td><td>'+estimate(u.stress)+'</td><td>'+estimate(u.effort)+'</td>'+(car?'<td>'+number(u.reliability)+'</td>':'')+'<td>'+estimate(u.cost)+'</td><td><b>'+score+'</b></td></tr>';
  });
  html+='</tbody></table></div><p class="fine">'+tr('* Minute equivalents. Higher scores reflect your preferences. These are illustrative weights. Injury probabilities are unknown.','* Équivalents en minutes. Une note élevée traduit vos préférences. Les poids sont illustratifs. Les probabilités de blessure sont inconnues.')+'</p>';
  html+='<details><summary>'+tr('How the score works','Calcul de la note')+'</summary><p>'+stressHelp()+'</p><p>'+
    tr('Trip score = 100 × 2^(−total / 25). A trip that costs 25 equivalent minutes scores 50. At 50 minutes it scores 25. Cost breaks ties before rounding. The scale is experimental.',
       'Note du trajet = 100 × 2^(−total / 25). Un trajet de 25 minutes équivalentes vaut 50. À 50 minutes, la note passe à 25. Le coût avant arrondissement départage les égalités. Cette échelle est expérimentale.')+
    '</p><p>'+tr('For a 1 km comfort rating q out of 100, the stress rate is −ln(q / 100) times your 10 km detour setting divided by 10 ln(3). Extra caution multiplies this by 1.25. Calculations use unrounded values. Unknowns use 60% of your per-km allowance.',
       'Pour un confort q sur 100 sur 1 km, le taux de stress vaut −ln(q / 100) multiplié par votre détour sur 10 km et divisé par 10 ln(3). La prudence accrue multiplie ce taux par 1,25. Les calculs précèdent l’arrondissement. Les portions inconnues utilisent 60 % de votre budget par km.')+
    '</p><p>'+tr('The route uses the type mapped in your direction by OpenStreetMap. The city layer also considers reported width and proximity to major roads. Their ratings can differ.',
      'Le trajet utilise le type indiqué par OpenStreetMap dans votre direction. La carte municipale tient aussi compte de la largeur et de la proximité des grandes routes. Les notes peuvent donc différer.')+'</p>';
  if(candidates.length>1){
    const benefit=candidates[1].utility.cost-candidates[0].utility.cost;
    html+='<h3>'+tr('When could the ranking change?','Quand le classement pourrait-il changer ?')+'</h3><p>'+tr('The first two scored options differ by ','L’écart entre les deux premières options notées est de ')+number(benefit)+tr(' equivalent minutes. Suppose one severe outcome costs a hypothetical 1,000,000 equivalent minutes. An additional ',' minutes équivalentes. Supposons qu’un événement grave coûte 1 000 000 de minutes équivalentes. Un surplus de ')+number(VTUtility.threshold(benefit,1e6))+tr(' such events per million trips on the higher-ranked route would erase its advantage. This is a break-even calculation only. We do not know those rates.',' événements de ce type par million de trajets sur le parcours favorisé annulerait son avantage. Ce seuil théorique ne prédit pas les taux réels.')+'</p>';
  }
  html+='</details></details>';$('comparison').innerHTML=html;
  $('weights').onclick=editPreferences;
  $('comparison').querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>showRoute(+b.dataset.n));
}
document.getElementById('settings').onclick=editPreferences;

// Only an explicit public demo or a rider action sets these numbers. Keep the
// baseline in the current trip object so a new destination cannot inherit it.
const driveExample=Object.freeze({free:20,delay:10,annoyance:.5,drivers:1,carSD:15,bikeSD:2,weight:5,example:true});
function modeCosts(car,bike,input,carSD){
  const balance=carSD>=.05?'<p class="balance">'+
    tr('With other inputs fixed, the costs match at a driving time standard deviation of about ',
       'Si les autres paramètres restent fixes, les coûts se valent pour un écart-type du temps en auto d’environ ')+
    amount(carSD)+tr(' min. More variation favours cycling.',' min. Au-delà, le vélo a l’avantage.')+'</p>':'';
  const row=(title,a,b,unit='')=>'<tr><th scope="row">'+title+'</th><td>'+amount(a)+unit+'</td><td>'+amount(b)+unit+'</td></tr>';
  return '<details id="driveCosts" class="modeCosts"><summary>'+tr('Compare the calculation','Comparer les calculs')+'</summary>'+
    '<table><thead><tr><th scope="col">'+tr('Equivalent min','Min équiv.')+'</th><th scope="col">'+tr('Car','Auto')+'</th><th scope="col">'+tr('Bike','Vélo')+'</th></tr></thead><tbody>'+
    row(tr('Time','Durée'),car.minutes,bike.minutes)+row(tr('Stress','Stress'),car.stress,bike.stress)+
    row(tr('Effort','Effort'),0,bike.effort)+row(tr('Variability','Variabilité'),car.reliability,bike.reliability)+
    row('Total',car.cost,bike.cost)+row(tr('Score','Note'),car.score,bike.score,'/100')+
    (car.reliability||bike.reliability?row(tr('Score without variability','Note sans variabilité'),VTUtility.score(car.cost-car.reliability),VTUtility.score(bike.cost-bike.reliability),'/100'):'')+
    '</tbody></table><p>'+tr('Car stress','Stress en auto')+' · '+amount(input.delay)+tr(' min delay × ',' min de retard × ')+amount(input.annoyance)+' + '+amount(input.drivers)+
    tr(' min for other drivers.',' min pour les autres conducteurs.')+'</p><p>'+tr('Variability cost in minutes','Coût de la variabilité en minutes')+' = '+amount(input.weight)+
    tr(' × (SD in min / 10)².',' × (écart-type en min / 10)².')+' '+tr('Every 25 equivalent minutes halves either score.','Chaque tranche de 25 minutes équivalentes divise chaque note par deux.')+'</p>'+balance+'</details>';
}
function driveSummary(r,input,details=false){
  const car=VTUtility.driving(input);
  if(!r||!car)return '';
  const [bike]=VTUtility.evaluate([r],preferences,car);
  const rank=state.routes.indexOf(r);
  const mode=(label,u,sd)=>'<div><span>'+label+'</span><b>'+(u.score==null?'—':u.score+'/100')+'</b>'+
    '<strong>'+amount(u.minutes)+' min</strong><small>'+(sd?tr('Variation (SD) ','Variation (écart-type) ')+amount(sd)+' min':tr('Variation ignored','Variation ignorée'))+'</small></div>';
  let html='<div class="driveModes">'+mode(tr('Car','Auto'),car,input.carSD)+mode(tr('Bike','Vélo')+' · '+(rank+1),bike,input.bikeSD)+'</div>';
  html+='<p>'+(details&&state.routes.length>1?'':'<b>'+esc(name(r,rank))+'</b> · ');
  if(bike.score==null)return html+costText(r)+'</p>';
  const time=bike.minutes-car.minutes;
  html+=(Math.abs(time)<.05?tr('Same average time','Même durée moyenne'):
    amount(Math.abs(time))+(time>0?tr(' min longer by bike',' min de plus à vélo'):tr(' min faster by bike',' min de moins à vélo')))+'. ';
  const delta=car.cost-bike.cost;
  html+=(Math.abs(delta)<1?tr('Close in your model.','Quasi-égalité selon vos critères.'):
    (delta>0?tr('Bike leads by ','Avantage vélo de '):tr('Car leads by ','Avantage auto de '))+
    amount(Math.abs(delta))+tr(' equivalent min.',' min équiv.'))+'</p>';
  if(car.reliability||bike.reliability){
    html+='<p>'+tr('Variation adds ','La variabilité ajoute ')+amount(car.reliability)+tr(' equivalent min by car and ',' min équiv. en auto et ')+amount(bike.reliability)+tr(' by bike.',' à vélo.');
    const before=delta-car.reliability+bike.reliability;
    if(Math.abs(delta)>=1&&before*delta<0)html+=' '+tr('Without it, the order reverses.','Sans elle, le classement s’inverse.');
    html+='</p>';
  }
  const {delay,carSD}=VTUtility.breakEven(bike,input);
  if(delay!=null)html+='<p class="balance">'+tr('The two options break even at about ','Les deux options se valent à environ ')+amount(delay)+
    tr(' min of average traffic delay, all else equal.',' min de retard moyen dû au trafic, à conditions égales.')+'</p>';
  return html+unknownNote(bike,car)+(details?modeCosts(car,bike,input,carSD):'');
}
function renderDrive(){
  const r=state.routes[selection];
  $('drive').hidden=!r;
  const input=state.drive;
  const picker=$('driveRoute'),variance=$('countVariance'),expanded=$('driveCosts')?.open;
  picker.hidden=!input||state.routes.length<2;
  picker.setAttribute('aria-label',tr('Bike route to compare with the car','Trajet à vélo à comparer avec l’auto'));
  picker.innerHTML=picker.hidden?'':state.routes.map((item,i)=>
    '<option value="'+i+'">'+(i+1)+' · '+esc(name(item,i))+' · '+minutes(item)+' min</option>').join('');
  picker.value=String(selection);
  variance.checked=!!input?.weight;
  $('varianceControl').hidden=!input||!(input.carSD||input.bikeSD)||!(input.weight||input.restoreWeight);
  $('driveControls').hidden=picker.hidden&&$('varianceControl').hidden;
  $('driveResult').hidden=!input;
  $('driveResult').innerHTML=input?driveSummary(r,input,true):'';
  if(expanded&&$('driveCosts'))$('driveCosts').open=true;
  $('driveEdit').innerHTML='<span>'+tr('Bike vs car','Vélo ou auto')+'<small>'+
    (input?.example?tr('Illustrative example','Exemple fictif'):input?tr('Your estimates','Vos estimations'):tr('Compare traffic and reliability','Comparer le trafic et la variabilité'))+
    '</small></span><span>'+(input?tr('Edit','Modifier'):tr('Compare','Comparer'))+' ›</span>';
}
// Stay beside the baseline while comparing alternatives. Keep the map,
// highlighted card, model and detailed calculation on the same choice.
document.getElementById('driveRoute').onchange=event=>{
  const i=Number(event.target.value);
  if(!state.drive||!state.routes[i])return;
  markRoute(i);VTMap.highlight(i);event.target.focus?.({preventScroll:true});
};
document.getElementById('countVariance').onchange=event=>{
  const input=state.drive;
  if(!input)return;
  const restoreWeight=input.weight||input.restoreWeight;
  if(!restoreWeight)return;
  // Only remember a value while paused. A later explicit zero in the
  // editor must not silently inherit an old nonzero weight.
  state.drive={...input,weight:event.target.checked?restoreWeight:0,
    restoreWeight:event.target.checked?0:restoreWeight};
  render(true,{keepChoice:true});
};
function editDrive(){
  const input=state.drive||{free:'',delay:0,annoyance:0,drivers:0,carSD:0,bikeSD:0,weight:5};
  const numeric=(key,en,f,max,min=0)=>'<label>'+tr(en,f)+'<input name="'+key+'" type="number" inputmode="decimal" step="any" required min="'+min+'" max="'+max+'" value="'+input[key]+'"></label>';
  const html='<form id="driveForm" autocomplete="off">'+
    '<p class="small">'+tr('Use minutes for this trip. Estimates stay in this tab and clear on a new search. No live traffic data.',
      'Entrez les minutes pour ce trajet. Vos estimations restent dans cet onglet et s’effacent à la prochaine recherche. Aucune donnée de trafic en direct.')+
    ' <button type="button" id="sampleDrive">'+tr('Try sample values','Essayer un exemple')+'</button></p>'+
    '<h3>'+tr('Driving time','Durée en auto')+'</h3><div class="options">'+
    numeric('free','Without traffic','Sans trafic',600,.1)+numeric('delay','Average delay','Retard moyen',300)+'</div>'+
    '<p class="small">'+tr('Include parking and walking in the first number. Add congestion only in the second.',
       'Incluez stationnement et marche dans la première case. Ajoutez les bouchons uniquement dans la seconde.')+'</p>'+
    '<h3>'+tr('How much does driving bother you?','Qu’est-ce qui vous gêne en auto ?')+'</h3>'+
    '<label>'+tr('Frustration per 10 min in traffic','Irritation par 10 min de bouchon')+'<select name="annoyance">'+
    [0,.5,1,2].map(x=>'<option value="'+x+'" '+(x===input.annoyance?'selected':'')+'>'+(!x?tr('No extra cost','Aucun coût de plus'):'+'+(10*x)+tr(' equivalent min',' min équiv.'))+'</option>').join('')+'</select></label>'+
    numeric('drivers','Minutes I’d trade to avoid dealing with other drivers','Minutes que je céderais pour éviter le stress des autres conducteurs',60)+
    '<h3>'+tr('Travel time variation','Variabilité de la durée')+'</h3>'+
    '<p class="small">'+tr('Enter the standard deviation in minutes for similar trips. Zero ignores variation. The same bike estimate applies to all routes.',
      'Entrez l’écart-type en minutes pour des trajets semblables. Zéro ignore la variation. Une seule estimation s’applique à tous les trajets à vélo.')+'</p>'+
    '<div class="options">'+numeric('carSD','Car · SD','Auto · écart-type',120)+numeric('bikeSD','Bike · SD','Vélo · écart-type',120)+'</div>'+
    '<details class="durationHelp"><summary>'+tr('Calculate from recent trips','Calculer à partir de trajets récents')+'</summary>'+
    '<label for="recentMinutes">'+tr('Enter at least two similar trip times in minutes, separated by spaces.','Entrez les durées en minutes d’au moins deux trajets semblables, séparées par des espaces.')+'</label>'+
    '<input id="recentMinutes" type="text" maxlength="600" placeholder="26 30 27 35" spellcheck="false" autocomplete="off">'+
    '<div id="recentStats" role="status" class="small"></div><div id="useSD" hidden>'+
    '<button type="button" data-sd="carSD">'+tr('Use car SD','Écart-type auto')+'</button><button type="button" data-sd="bikeSD">'+tr('Use bike SD','Écart-type vélo')+'</button></div>'+
    '<p class="small">'+tr('Only the variation is copied. Keep the average time above consistent with your trips. Small samples are uncertain.',
      'Seul l’écart-type est copié. Vérifiez la durée moyenne en haut. Un petit échantillon donne une estimation incertaine.')+'</p></details>'+
    numeric('weight','Minutes I’d trade for a predictable trip if the standard deviation was 10 min','Minutes que je céderais pour éliminer un écart-type de 10 min',30)+
    '<p class="small">'+tr('Double the standard deviation, quadruple the penalty. Set this preference to 0 to compare without it.',
      'Doubler l’écart-type quadruple la pénalité. Mettez cette préférence à 0 pour comparer sans elle.')+'</p>'+
    '<section id="drivePreview" aria-live="polite"></section>'+
    '<div class="saveprefs"><button type="button" id="clearDrive">'+tr('Clear','Effacer')+'</button><button type="submit" class="primary">'+tr('Apply','Appliquer')+'</button></div></form>';
  open(tr('Bike vs car','Vélo ou auto'),html);
  const form=$('driveForm');
  let example=!!input.example;
  const read=()=>{
    const values=Object.fromEntries([...new FormData(form)].map(([key,v])=>[key,v===''?NaN:Number(v)]));
    values.example=example;
    if(values.weight===0&&input.restoreWeight)values.restoreWeight=input.restoreWeight;
    return values;
  };
  function preview(){
    const v=read();
    $('drivePreview').innerHTML=VTUtility.driving(v)?
      '<h3>'+(v.example?tr('Illustrative example','Exemple fictif'):tr('Your comparison','Votre comparaison'))+'</h3>'+driveSummary(state.routes[selection],v):'';
  }
  $('sampleDrive').onclick=()=>{
    example=true;
    for(const [key,v] of Object.entries(driveExample))if(key!=='example')form.elements[key].value=v;
    preview();
    $('drivePreview').scrollIntoView({block:'center'});
  };
  const recent=$('recentMinutes');
  function stats(){
    const sample=VTUtility.variation(recent.value);
    $('recentStats').textContent=!recent.value.trim()?'':!sample?tr('Try times like 26 30 27 35.','Essayez des durées comme 26 30 27 35.'):
      sample.count+tr(' trips · mean ',' trajets · moyenne ')+amount(sample.mean)+tr(' min · SD ',' min · écart-type ')+amount(sample.sd)+' min'+
        (sample.sd>120?tr(' · exceeds 120 min',' · dépasse 120 min'):'');
    $('useSD').hidden=!sample||sample.sd>120;
    return sample;
  }
  for(const button of form.querySelectorAll('[data-sd]'))button.onclick=()=>{
    const sample=stats();
    if(!sample||sample.sd>120)return;
    const field=form.elements[button.dataset.sd];
    field.value=sample.sd.toFixed(2);
    recent.value='';stats();preview();field.focus();
  };
  form.oninput=event=>event.target===recent?stats():preview();
  function apply(v){
    state.drive=v;
    $('drawer').close();render(true,{keepChoice:true});
    $('driveEdit').focus({preventScroll:true});
    $('drive').scrollIntoView({block:'center'});
  }
  $('clearDrive').onclick=()=>apply(null);
  form.onsubmit=e=>{e.preventDefault();const v=read();if(VTUtility.driving(v))apply(v)};
  preview();
}
document.getElementById('driveEdit').onclick=editDrive;
// A prior close event can arrive after another dialog has opened.
document.getElementById('drawer').addEventListener('close',event=>{
  if(!event.target.open)document.getElementById('driveForm')?.remove();
});
