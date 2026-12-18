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
      '<label class="trade">'+tr('Extra time I’d ride for more separation','Détour accepté pour rouler à l’écart des voitures')+'<strong id="willing"></strong><input type="range" name="comfort" value="'+s.comfort+'" min="0" max="30"></label>'+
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
function stressHelp(){
  const weights=VTUtility.weights.map((w,i)=>VTInfra.kinds[i][fr?'fr':'en']+' '+Math.round(100*w)+tr('%',' %'));
  return tr('Each stretch uses a share of your detour allowance, weighted by distance. ',
    'Chaque portion utilise une part du détour accepté, selon sa longueur. ')+weights.join(' · ')+'. '+
    tr('Darkness adds 40% and rain or snow adds 25% to the stress estimate for classified stretches. Extra listening caution adds 25%.',
      'La nuit ajoute 40 % et la pluie ou la neige 25 % au stress estimé sur les portions connues. La prudence audio ajoute 25 %.');
}
function renderComparison({quickest,top}){
  const list=state.routes;
  $('comparison').hidden=!list.length;
  if(!list.length)return;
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
  html+='</tbody></table></div><p class="fine">'+tr('* Minute equivalents. Higher scores reflect your preferences. These are illustrative weights. Injury probabilities are unknown.','* Équivalents en minutes. Une note élevée traduit vos préférences. Les poids sont illustratifs. Les probabilités de blessure sont inconnues.')+'</p>';
  html+='<details><summary>'+tr('How utility and severe outcomes work','Calcul de l’utilité et conséquences graves')+'</summary><p>'+tr('Time + stress + effort gives the total cost. The score starts at 100 for the fastest eligible time with no penalties. Each extra minute consumes a 60-minute margin. A logarithm makes later losses count more. Score = max(0, 100 + 55 × ln(max(0.01, 1 − extra / 60))). Compare costs if scores tie.','Le coût additionne temps, stress et effort. La note part de 100 pour le temps admissible minimal sans pénalité. Chaque minute de plus consomme une marge de 60 minutes. Le logarithme pénalise davantage les dernières pertes. Note = max(0, 100 + 55 × ln(max(0,01, 1 − surplus / 60))). Comparez les coûts en cas d’égalité.')+'</p><p>'+
    stressHelp()+'</p>';
  if(candidates.length>1){
    const benefit=candidates[1].utility.cost-candidates[0].utility.cost;
    html+='<h3>'+tr('When could the ranking change?','Quand le classement pourrait-il changer ?')+'</h3><p>'+tr('The first two scored options differ by ','L’écart entre les deux premières options notées est de ')+number(benefit)+tr(' equivalent minutes. Suppose one severe outcome costs a hypothetical 1,000,000 equivalent minutes. An additional ',' minutes équivalentes. Supposons qu’un événement grave coûte 1 000 000 de minutes équivalentes. Un surplus de ')+number(VTUtility.threshold(benefit,1e6))+tr(' such events per million trips on the higher-ranked route would erase its advantage. This is a break-even calculation only. We do not know those rates.',' événements de ce type par million de trajets sur le parcours favorisé annulerait son avantage. Ce seuil théorique ne prédit pas les taux réels.')+'</p>';
  }
  html+='</details></details>';$('comparison').innerHTML=html;
  $('weights').onclick=editPreferences;
  $('comparison').querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>showRoute(+b.dataset.n));
}
document.getElementById('settings').onclick=editPreferences;
