/* Event handlers use the planner's language and modal. */
const prefFields=[
 ['bike','Bicycle','Vélo',[['town','Town bike','Ville'],['road','Road bike','Route'],['electric','E-bike','Électrique'],['fat','Fat bike','Pneus larges']]],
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
  if(p.season==='winter')notices.push(tr('Winter follows the cities’ winter networks: an uncleared lane counts as no lane, an uncleared path as walking. Groomed snow trails are for fat bikes only. Conditions change daily.','L’hiver suit les réseaux hivernaux des villes : une bande non déneigée compte comme sans bande, un sentier non déneigé comme à pied. Les sentiers damés sont pour les vélos à pneus larges seulement. Les conditions varient chaque jour.'));
  else if(p.weather==='snow')notices.push(tr('Snow on paths is unverified. Check path conditions.','État des sentiers non vérifié. Vérifiez avant de partir.'));
  if(notices.length){$('notice').textContent=notices.join(' ');$('notice').hidden=false}
}
// The quick conditions on the map. Each choice re-scores the routes and
// recolours the network at once, without a new search.
const conditionFields=[
  ['bike',['town','road','electric','fat']],
  ['season',['summer','winter']],
  ['weather',['dry','rain','snow']],
  ['light',['day','dark']]
];
const conditionRows=keys=>conditionFields.filter(([key])=>keys.includes(key)).map(([key,values])=>{
  // Beside winter, offer the season chosen or the one it is.
  if(key==='season')values=[preferences.season==='winter'?VTToday.mild():preferences.season,'winter'];
  const [,en,french,options]=prefFields.find(f=>f[0]===key);
  return '<div class="condRow" role="group" aria-label="'+tr(en,french)+'"><span>'+tr(en,french)+'</span><div>'+
    values.map(v=>{const o=options.find(x=>x[0]===v);return '<button type="button" data-key="'+key+'" data-value="'+v+'" aria-pressed="'+(preferences[key]===v)+'">'+tr(o[1],o[2])+'</button>'}).join('')+'</div></div>';
}).join('');
// On the map before a search and with the bike paths; inside the results
// after one, where the departure hour sets the light.
function drawConditions(){
  $('condPanel').innerHTML=conditionRows(['bike','season','weather','light'])+(VTToday.own?'<button type="button" class="textLink" data-forecast>'+tr('Use the forecast again','Reprendre les prévisions')+'</button>':'');
  $('setRows').innerHTML=conditionRows(['season','weather','bike']);
}
// New conditions start again from the best route.
function changePreferences(change){
  preferences=VTResult.atHour({...preferences,...change});
  state.followRank=true;
  render(true);
}
for(const id of ['condPanel','setRows'])document.getElementById(id).onclick=e=>{
  if(e.target.closest('[data-forecast]')){VTToday.choose(false);changePreferences({});return}
  const b=e.target.closest('button[data-key]');
  if(!b||preferences[b.dataset.key]===b.dataset.value)return;
  const {key,value}=b.dataset;
  if(key==='light')setHour(VTResult.hourFor(value,preferences.hour,preferences.season,undefined,preferences.exact));
  else{
    if(key!=='bike')VTToday.choose();
    changePreferences({[key]:value,...(key==='bike'?{pace:0}:{})});
  }
  $(id).querySelector('[data-key="'+key+'"][data-value="'+value+'"]')?.focus();
};
document.getElementById('condToggle').onclick=()=>{
  const open=document.getElementById('condToggle').getAttribute('aria-expanded')!=='true';
  document.getElementById('condToggle').setAttribute('aria-expanded',String(open));document.getElementById('condPanel').hidden=!open;
};
// Start folded where the panel would cover much of a small map.
if(matchMedia('(max-width:760px),(max-height:560px)').matches){document.getElementById('condToggle').setAttribute('aria-expanded','false');document.getElementById('condPanel').hidden=true}
const hourOptions=hour=>VTResult.hours.map(h=>'<option value="'+h+'"'+(h===hour?' selected':'')+'>'+VTResult.clock(h,fr)+'</option>').join('');
function editPreferences(){
  const opt=(s,...keys)=>prefFields.filter(f=>keys.includes(f[0])).map(([key,en,fr,options])=>'<label>'+tr(en,fr)+'<select name="'+key+'">'+options.map(([k,a,b])=>'<option value="'+k+'" '+(s[key]===k?'selected':'')+'>'+tr(a,b)+'</option>').join('')+'</select></label>').join('');
  const draw=(s,again=false)=>{
    const html='<form id="prefs"><div class="options">'+opt(s,'bike','load')+'</div><label class="pace">'+tr('Usual moving speed · km/h','Vitesse habituelle en mouvement · km/h')+'<input name="pace" type="number" inputmode="decimal" min="5" max="40" step="0.5" value="'+(s.pace||'')+'"></label><div class="options">'+opt(s,'season','weather')+'<label>'+tr('Departure','Départ')+'<select name="hour">'+hourOptions(s.hour)+'</select></label>'+opt(s,'crowd')+'</div>'+
      '<small class="limitHint weatherHint">'+tr('Darkness, rain and snow weigh more on stretches without a bike lane than on separated paths. We don’t know local lighting or surface conditions.','La nuit, la pluie et la neige pèsent plus sur les portions sans bande que sur les pistes séparées. L’éclairage et l’état de la chaussée restent à vérifier.')+'</small>'+
      '<label class="limitSelect">'+tr('Longest stretch I’ll ride without a bike lane','Distance maximale sans bande d’un seul trait')+'<select name="gapLimit">'+['any','0','100','250','500','1000'].map(x=>'<option value="'+x+'" '+(s.gapLimit===x?'selected':'')+'>'+(x==='any'?tr('No limit','Sans limite'):distance(Number(x)))+'</option>').join('')+'</select></label>'+
      '<small class="limitHint">'+tr('Applies to mapped stretches only. Unknowns and crossings stay visible.','Seules les portions connues sont filtrées. Les traversées et les portions inconnues restent affichées.')+'</small>'+
      '<div class="saveprefs"><button type="button" id="prefreset">'+tr('Reset','Réinitialiser')+'</button><button class="primary" type="submit">'+tr('Apply to all routes','Appliquer aux trajets')+'</button></div></form>';
    if(!$('drawer').open)open(tr('Ride settings','Paramètres du trajet'),html);else $('body').innerHTML=html;
    const form=$('prefs'), e=form.elements;
    const refresh=()=>{
      e.pace.placeholder=tr('Auto · ','Auto · ')+VTUtility.bikes[e.bike.value].pace;
    };
    refresh();form.oninput=refresh;e.bike.onchange=()=>{e.pace.value='';refresh()};
    $('prefreset').onclick=()=>{{
      const plain={...VTUtility.defaults,hour:way==='home'?17:8},mine=VTToday.own;
      VTToday.choose(false);const s=VTToday.apply(plain);VTToday.choose(mine);
      draw(s,true);
    }$('drawer').scrollTop=0};
    form.onsubmit=event=>{
      event.preventDefault();
      const chosen={...VTUtility.defaults,...Object.fromEntries(new FormData(form))};
      chosen.pace=+e.pace.value;chosen.hour=+e.hour.value;
      // A season or weather the rider changes replaces the forecast. Reset brings
      // it back.
      if(chosen.season!==s.season||chosen.weather!==s.weather)VTToday.choose();else if(again)VTToday.choose(false);
      $('drawer').close();VTToday.keepDay();hours[way]=chosen.hour;changePreferences(chosen);
    };
  };
  draw(preferences);
}
function costText(r){
  const u=r.utility;
  if(u.reason==='gap')return tr('Over lane limit','Limite dépassée');
  if(u.score==null)return tr('No score','Sans note');
  return tr('Safety score ','Note de sécurité ')+u.score+'/100';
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
  return tr('Each km costs stress plus the expected cost of injury, both in equivalent minutes and the same for every rider. A calm street or a separated path costs little; a busy arterial with no lane costs about five times more. ',
    'Chaque km coûte du stress et le coût attendu des blessures, en minutes équivalentes, les mêmes pour tous. Une rue calme ou une piste séparée coûte peu; une artère achalandée sans bande coûte environ cinq fois plus. ')+
    tr('Darkness adds 40% and rain or snow adds 25%.','La nuit ajoute 40 % et la pluie ou la neige 25 %.');
}
const levelName=level=>level?tr('level ','niveau ')+level:'';
function unknownNote(u,meters){
  const test=VTUtility.missingData(u,meters,preferences);
  if(!test||test.path===test.road)return '';
  return '<p class="small missingNote">'+
    tr('If the unknown ','Si les ')+distance(test.meters)+tr(' were all cycle path, this route would score ',' sans données étaient entièrement sur piste, ce trajet obtiendrait ')+test.path+
    tr('/100, versus ','/100, contre ')+test.road+tr('/100 on a busy street with no lane.','/100 sur une rue achalandée sans bande.')+'</p>';
}
function costBreakdown(u,meters){
  const rows=[];
  for(const p of u.parts)for(const l of p.levels||[]){
    const ride=VTInfra.rides[VTInfra.rideOf(p.code,l.sub||0)];
    const label=ride.emoji+' '+ride[fr?'fr':'en']+(l.level&&[0,3,4].includes(p.code)?' · '+levelName(l.level):'');
    const harm=l.riskRate,cost=(l.rate+harm)*l.meters/1000;
    rows.push([cost,'<div><span>'+label+' · '+l.quality+'/100<small>'+distance(l.meters)+' × ('+smallCost(l.rate)+tr(' stress + ',' stress + ')+smallCost(harm)+tr(' injury) min/km',' blessures) min/km')+'</small></span><b>'+smallCost(cost)+' min</b></div>']);
  }
  rows.sort((a,b)=>b[0]-a[0]);
  return '<div class="exposure"><strong>'+tr('Safety cost by type · comfort for 1 km','Coût de sécurité par type · confort sur 1 km')+'</strong>'+rows.map(r=>r[1]).join('')+
    '<div><span>'+tr('Stress ','Stress ')+amount(u.stress)+tr(' + injury ',' + blessures ')+amount(u.risk)+'</span><b>'+smallCost(u.safety)+' min</b></div></div>'+
    '<p>'+tr('Safety score ','Note de sécurité ')+'<b>'+(u.score??'—')+'/100</b>'+tr(' for the average km. Ranking: time ',' pour le km moyen. Classement : durée ')+amount(u.minutes)+tr(' + safety ',' + sécurité ')+amount(u.safety)+tr(' + effort ',' + effort ')+amount(u.effort)+
(u.stretch?tr(' + long busy stretch ',' + long tronçon achalandé ')+amount(u.stretch):'')+(u.nice?tr(' − nicer ride ',' − trajet agréable ')+amount(u.nice):'')+
' ≈ <b>'+amount(u.cost)+tr(' equivalent min',' min équiv.')+'</b></p>'+unknownNote(u,meters);
}
// The folded explanation at the bottom of the planner: how the selected ride
// was scored, then what 1 km counts for. Its numbers follow the current ride
// settings, so the Conditions panel changes them at once. The full page is
// score.html.
let drawScoring=()=>{};
function renderScoring(){
  const body=document.getElementById('scoringBody');
  if(!body)return;
  const p=preferences,U=VTUtility,types=VTInfra.types,S=U.safety;
  const n=(x,d=1)=>x.toLocaleString(fr?'fr-CA':'en-CA',{minimumFractionDigits:d,maximumFractionDigits:d});
  // One row per surface and street level, in the current conditions.
  const row=(label,code,level=0,sub=0)=>{
    const d=U.stressFor(code,level,p,sub),harm=U.injury(code,level,p,sub);
    return '<tr><td>'+label+'</td><td>'+d.quality+'/100</td><td>'+n(d.rate,2)+'</td><td>'+n(harm,2)+'</td><td><b>'+U.safetyScore(d.rate+harm,1000)+'</b></td></tr>';
  };
  const R=VTInfra.rides,kindLabel=(j,extra='')=>R[j].emoji+' '+tr(R[j].en,R[j].fr)+extra;
  const rows=[row(kindLabel(1,tr(' · bike only',' · vélos seulement')),1),row(kindLabel(1,tr(' · shared',' · partagé')),2),row(kindLabel(2,tr(' · bike only',' · vélos seulement')),1,0,5),row(kindLabel(3,tr(' · bike only',' · vélos seulement')),1,0,6),
    ...[2,3,4].map(l=>row(kindLabel(4,' · '+levelName(l)),3,l)),row(kindLabel(5,' · '+levelName(3)),3,3,3),
    ...[1,2].map(l=>row(kindLabel(6,' · '+levelName(l)),4,l,1)),row(kindLabel(6,' · '+levelName(1)+tr(' · no parking',' · sans stationnement')),4,1,7),
    ...[2,3,4].map(l=>row(kindLabel(7,' · '+levelName(l)),4,l,2)),
    ...[2,3,4].map(l=>row(kindLabel(8,' · '+levelName(l)),4,l)),
    row(kindLabel(9),5),row(kindLabel(10),6),row(kindLabel(0,tr(' (counted as level 3)',' (compté comme niveau 3)')),0)];
  const table='<div class="tablewrap"><table class="scoringTable"><thead><tr><th>'+tr('What you ride on','Aménagement')+'</th><th>'+
    tr('Comfort for 1 km','Confort sur 1 km')+'</th><th>'+tr('Stress','Stress')+'</th><th>'+tr('Injury','Blessures')+'</th><th>'+
    tr('Score','Note')+'</th></tr></thead><tbody>'+rows.join('')+'</tbody></table></div>'+
    '<p class="fine">'+tr('Stress and injury in equivalent minutes per km. Stress includes a surcharge for riding with cars: high with no lane, smaller in a painted lane. Score: the safety score of a route made only of that kilometre.',
      'Stress et blessures en minutes équivalentes par km. Le stress comprend un supplément pour rouler avec les autos : élevé sans bande, plus petit dans une bande peinte. Note : la note de sécurité d’un trajet fait seulement de ce kilomètre.')+'</p>';
  const perKm=(code,level)=>U.perKm(code,level,p);
  const minute=S.hourValue/60,millionth=1e-6*S.vsl/minute;
  const ride=['bike','season','weather','light'].map(key=>fieldLabel(key,p[key])).join(' · ');
  // The long tables stay one tap away.
  const F=VTFigures,L=tr,whole=F.number(fr),r=state.routes[selection],u=r?.utility;
  const wasOpen=body.querySelector('details')?.open;
  const tables=table+
    '<h3>'+tr('Kinds of riding','Types d’aménagement')+'</h3><p>'+
    tr('🌳 A path away from traffic, like the Voyageurs Pathway, is the calmest. 🛤️ A path along the curb, like the one beside Rue Jacques-Cartier, keeps you off the road but near it. 🚗 A path crossed by many driveways, like Boulevard de la Cité south of Maloney, means cars turning across it. 🖌️ A painted lane is better than nothing; 🚪 one beside parked cars puts you in the door zone. 🏡 A residential street is calm, but parked cars add the door risk unless the map shows no parking; a local street with a bus route counts as a busier street, not a residential one. 🛣️ A paved shoulder gives some room; 😬 no lane and no shoulder gives none. The speed limit and traffic set each street’s level.',
      '🌳 Un sentier loin de la circulation, comme le sentier des Voyageurs, est le plus calme. 🛤️ Une piste en bordure de rue, comme celle le long de la rue Jacques-Cartier, vous sort de la chaussée mais reste près des autos. 🚗 Une piste coupée de nombreuses entrées charretières, comme sur le boulevard de la Cité au sud de Maloney, est traversée par des autos qui tournent. 🖌️ Une bande peinte vaut mieux que rien; 🚪 à côté d’autos stationnées, elle vous place dans l’ouverture des portières. 🏡 Une rue résidentielle est calme, mais les autos stationnées ajoutent le risque des portières, sauf si la carte n’indique aucun stationnement; une rue locale où passe un autobus compte comme une rue plus achalandée, pas comme une rue résidentielle. 🛣️ Un accotement asphalté donne un peu d’espace; 😬 sans bande ni accotement, aucun. La limite de vitesse et la circulation fixent le niveau de chaque rue.')+'</p>'+
    '<h3>'+tr('Street levels','Niveaux de rue')+'</h3><p>'+
    tr('Streets get a level of traffic stress from 1 (calm local street) to 4 (fast, busy arterial), from the speed limit, the number of lanes, traffic volume and parking in city and OpenStreetMap data. ',
      'Chaque rue reçoit un niveau de stress de 1 (rue locale calme) à 4 (artère rapide et achalandée), selon la limite de vitesse, le nombre de voies, le débit et le stationnement dans les données des villes et d’OpenStreetMap. ')+
    tr('For example, 1 km on Boulevard Gréber (no lane, level 4) costs ','Par exemple, 1 km sur le boulevard Gréber (sans bande, niveau 4) coûte ')+'<b>'+n(perKm(4,4),2)+' min</b>'+
    tr(', 1 km on Rue Saint-Antoine (painted lane, level 2) ',', 1 km sur la rue Saint-Antoine (bande peinte, niveau 2) ')+'<b>'+n(perKm(3,2),2)+' min</b>'+
    tr(' and 1 km on the Voyageurs Pathway ',' et 1 km sur le sentier des Voyageurs ')+'<b>'+n(perKm(1),2)+' min</b>.</p>'+
    '<h3>'+tr('Expected cost of injury','Coût attendu des blessures')+'</h3><p>'+
    tr('In Canada, about 74 people die each year while cycling, and about 622 riders are hospitalised per 100 million trips, about half of them in traffic. We value a statistical life at $8.2 million, as federal regulatory analyses do, and an hour of travel at $18.79. A one-in-a-million chance of death is therefore worth ',
      'Au Canada, environ 74 cyclistes meurent chaque année, et environ 622 cyclistes sont hospitalisés par 100 millions de déplacements, dont environ la moitié dans la circulation. Nous fixons la valeur d’une vie statistique à 8,2 millions $, comme les analyses réglementaires fédérales, et une heure de déplacement à 18,79 $. Un risque de décès d’un sur un million vaut donc ')+
    '<b>'+n(millionth,0)+' min</b>. '+
    tr('Injury risk changes with the facility: a Vancouver and Toronto study found cycle tracks far safer than major streets, and calm local streets about half as risky. Deaths are weighted more on fast, busy streets. At night the cost rises by 40%, in rain or snow by 25%.',
      'Le risque change avec l’aménagement : une étude de Vancouver et Toronto montre que les pistes séparées sont bien plus sûres que les grandes rues, et que les rues locales calmes présentent environ la moitié du risque. Les décès pèsent davantage sur les rues rapides et achalandées. La nuit, le coût augmente de 40 %; sous la pluie ou la neige, de 25 %.')+'</p>'+
    '<h3>'+tr('Time and effort','Durée et effort')+'</h3><p>'+
    tr('Riding time comes from the OSRM bike route, adjusted to your bike and the conditions: ','La durée vient du trajet vélo d’OSRM, ajustée à votre vélo et aux conditions : ')+
    '<b>'+n(U.speed(p))+' km/h</b> '+tr('right now. Busy summer paths can slow you down. Effort adds ','en ce moment. Les sentiers achalandés l’été peuvent vous ralentir. L’effort ajoute ')+
    '<b>'+n(U.effortRate(p),2)+' min</b> '+tr('per km; an e-bike takes much less. In winter, a lane the city does not clear counts as no lane, and an uncleared path counts as walking.',
      'par km; un vélo électrique en demande bien moins. L’hiver, une bande que la ville ne déneige pas compte comme sans bande, et un sentier non déneigé compte comme de la marche.')+'</p>'+
    '<h3>'+tr('Unknown streets','Rues inconnues')+'</h3><p>'+
    tr('Where no data says what is there, a named street counts as busy as the known streets it touches on your route; anything else counts as a level-3 street with no lane, so missing data does not make a route look safer. Each card shows its unknown share.',
      'Là où aucune donnée ne décrit la rue, une rue nommée compte comme aussi achalandée que les rues connues qu’elle touche sur votre trajet; le reste compte comme une rue de niveau 3 sans bande : une donnée manquante ne rend pas un trajet plus sûr. Chaque carte indique sa part inconnue.')+'</p>'+
    '<h3>💀 '+tr('Daredevil','Casse-cou')+' · 🫧 '+tr('Bubble wrap','Papier bulle')+'</h3><p>'+
    tr('Daredevil is the quickest line found, including walking and driving lines, with no thought for risk or rules. It is for fun, not advice. Bubble wrap is the bike route with the best safety score, up to three times the shortest distance.',
      'Casse-cou est le trajet le plus rapide trouvé, y compris à pied ou en voiture, sans égard au risque ni aux règles. C’est pour s’amuser, pas un conseil. Papier bulle est le trajet à vélo avec la meilleure note de sécurité, jusqu’à trois fois la distance la plus courte.')+'</p>'+
    '<p class="fine">'+tr('Sources: Teschke et al. 2012 (American Journal of Public Health) and 2015 (BMJ Open), Statistics Canada, federal regulatory analyses and Metrolinx. The average trip length, the cost of a hospital stay, the extra weight on fast streets and the comfort ratings are VéloTempo’s working assumptions. Street types come from OpenStreetMap, the cities of Gatineau and Ottawa, and the NCC.',
      'Sources : Teschke et coll. 2012 (American Journal of Public Health) et 2015 (BMJ Open), Statistique Canada, analyses réglementaires fédérales et Metrolinx. La longueur moyenne d’un trajet, le coût d’une hospitalisation, le poids accru des rues rapides et les notes de confort sont des hypothèses de travail de VéloTempo. Les types de rue viennent d’OpenStreetMap, des villes de Gatineau et d’Ottawa, et de la CCN.')+
    ' <button id="weights">'+tr('More ride settings','Autres réglages')+'</button></p>';
  body.replaceChildren();
  const add=(tag,cls,html)=>{const e=F.h(tag,cls);e.innerHTML=html;body.append(e);return e};
  add('p','',tr('Each kilometre counts its riding time, plus stress and injury risk turned into minutes. The route with the lowest total comes first. The safety score rates the average kilometre out of 100, whatever the length of the trip.',
    'Chaque kilomètre compte son temps de trajet, plus le stress et le risque de blessure convertis en minutes. Le trajet dont le total est le plus bas vient en premier. La note de sécurité évalue le kilomètre moyen sur 100, peu importe la longueur du trajet.'));
  add('p','scoringNow',tr('Numbers below use your current settings: ','Les valeurs ci-dessous suivent vos réglages : ')+'<b>'+esc(ride)+'</b>. '+
    tr('Change them in Conditions on the map.','Changez-les dans Conditions sur la carte.'));
  let plot=null;
  if(u&&u.score!=null&&!u.unmapped){
    const c=u.safety/(r.meters/1000);
    add('h3','',esc(name(r,selection))+' · '+whole(u.minutes)+' min');
    body.append(F.legend(F.rideParts(L)));
    const sum=F.h('div','sum',F.rideRow(u,F.gross(u),tr('Counts for','Compte pour'),L,whole));body.append(sum);
    add('h3','',tr('Safety score: ','Note de sécurité : ')+u.score+tr(' out of 100',' sur 100'));
    body.append(F.equation(...F.scoreParts(whole,c,u.score)));
    const svg=F.el('svg',{class:'plot',role:'img'});body.append(svg);
    plot=()=>F.curve(svg,{cost:c,label:tr('This ride: ','Ce trajet : ')+u.score,L,n:whole});
  }
  add('h3','',tr('What 1 km counts for','Ce que compte 1 km'));
  const kms=F.kinds(L).map(([,label,,code,level,sub])=>[label,F.kilometre(code,level,sub,p)]),max=Math.max(...kms.map(x=>F.total(x[1])));
  body.append(F.legend(F.parts(L)),...kms.map(([label,k])=>F.h('div','mini',F.h('span','',label),F.bar(k,max),F.h('strong','',whole(F.total(k),1)+' min'))));
  add('p','scoringMore','<a href="./score.html?lang='+(fr?'fr':'en')+'">'+tr('See the full explanation','Voir l’explication complète')+'</a>');
  const more=add('details','','<summary>'+tr('Every kind of riding, with its numbers','Tous les types d’aménagement, avec leurs valeurs')+'</summary>'+tables);more.open=!!wasOpen;
  drawScoring=()=>plot?.();drawScoring();
  document.getElementById('weights').onclick=editPreferences;
}
document.getElementById('scoringFold').ontoggle=()=>drawScoring();
addEventListener('resize',()=>drawScoring());
document.getElementById('settings').onclick=editPreferences;

