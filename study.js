(()=>{
'use strict';
const $=id=>document.getElementById(id),params=new URLSearchParams(location.search);
let fr=params.get('lang')==='fr',traffic=params.get('view')==='signals';
const tr=(en,local)=>fr?local:en;
const {estimate,defaults,baseline,ride,run,best,fit,fmt,pc}=VTLab;
const clock=x=>Math.floor(Math.round(x)/60)+':'+String(Math.round(x)%60).padStart(2,'0');
const decimal=x=>x.toFixed(1).replace('.',tr('.',','));
const fields=[
 ['bike','Bicycle','Vélo',['Town bike','Road bike','E-bike'],['Ville','Route','Électrique'],2],
 ['season','Season','Saison',['Spring','Summer','Fall','Winter'],['Printemps','Été','Automne','Hiver'],1],
 ['weather','Weather','Météo',['Dry','Light rain','Heavy rain'],['Sec','Pluie fine','Forte pluie'],0],
 ['time','Time of day','Moment',['Morning','Midday','After work','Evening'],['Matin','Midi','Fin de journée','Soir'],2],
 ['crowd','Path traffic','Achalandage',['Auto','Quiet','Moderate','Busy'],['Auto','Faible','Moyen','Élevé'],0]
];
const ranges=[
 ['i0','Moving speed','Vitesse en mouvement',3,40,.1,18],
 ['i1','Departure','Départ',0,89,1,16],
 ['i2','Signal 2 offset','Décalage du feu 2',0,89,1,baseline[1]],
 ['i3','Signal 3 offset','Décalage du feu 3',0,89,1,baseline[2]]
];
const inputs=[
 ['gap','Extra minutes on A','Minutes de plus sur A',0,60,8,.5],
 ['limit','Extra minutes accepted','Minutes de plus acceptées',0,60,7,.5],
 ['trips','One-way trips on A per year','Allers simples sur A par an',0,1e7,500,1],
 ['value','Value of time (CAD/h)','Valeur du temps (CAD/h)',0,500,15,.5]
];
let personal=[],current,data;
const v=id=>Math.max(+$(id).min,Math.min(+$(id).max,+$(id).value));
const index=id=>$(id).selectedIndex;
function number([id,en,local,min,max,val,step]){
  return '<label>'+tr(en,local)+'<input required type="number" id="'+id+'" min="'+min+'" max="'+max+'" value="'+val+'" step="'+step+'"></label>';
}
function range([id,en,local,min,max,step,val]){
  return '<label for="'+id+'">'+tr(en,local)+'<output id="out'+id+'"></output><input type="range" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+val+'"></label>';
}
function build(){
 VTNav.sync(fr);document.title=tr('Ride lab','Labo vélo')+' · VéloTempo';
 $('lab').innerHTML=`
  <div class="pageHeading"><div><div id="context" class="eyebrow"></div><h1 id="title"></h1></div>
    <div class="tabs"><button id="tripTab">${tr('Ride time','Durée du trajet')}</button><button id="signalTab">${tr('Traffic lights','Feux de circulation')}</button></div>
  </div>
  <div id="ride">
    <div class="grid rideGrid">
      <section class="panel">
        <div id="hero"><div id="art" aria-hidden="true"></div><span class="tag">Jacques-Cartier · ${tr('3.2','3,2')} km</span></div>
        <div class="stack pad">
          <div id="timeGrid">
            <div aria-live="polite"><div class="eyebrow">${tr('Estimated time','Durée estimée')}</div><div id="eta"></div></div>
            <div id="avgs"><div><small>${tr('Moving','En mouvement')}</small><b id="moving"></b></div><div><small>${tr('With stops','Avec les arrêts')}</small><b id="average"></b></div></div>
          </div>
          <p id="crowdtext"></p>
        </div>
      </section>
      <aside id="settings" class="stack panel pad">
        <div class="row"><h2>${tr('Your ride','Votre trajet')}</h2><button class="plain" id="clear">${tr('Reset','Réinitialiser')}</button></div>
        <div id="choices">${fields.map(([id,en,local,a,b,i])=>'<label>'+tr(en,local)+'<select id="'+id+'">'+tr(a,b).map((n,j)=>'<option value="'+j+'" '+(j===i?'selected':'')+'>'+n+'</option>').join('')+'</select></label>').join('')}</div>
        <hr>
        ${range(['pace','Usual speed','Vitesse habituelle',5,40,.5,20])}
        <div class="row"><small id="prior"></small><button id="calbtn" class="plain">${tr('Use a past ride','Utiliser un trajet passé')}</button></div>
        ${range(['stopped','Time stopped','Temps à l’arrêt',0,480,15,0])}
        <button id="send" class="primary"></button>
        <small>${tr('Try this moving speed on a separate 1 km simulation with three lights.','Testez cette vitesse en mouvement sur un parcours fictif de 1 km avec trois feux.')}</small>
      </aside>
      <section class="panel pad" id="comparison">
        <div class="row"><h2>${tr('Compare conditions','Comparer les conditions')}</h2><small>min ∶ s</small></div>
        <div id="chart"></div><p id="difference"></p>
      </section>
    </div>
    <details id="model"><summary>${tr('How the estimate works','Calcul de la durée')}</summary>
      <p id="math"></p>
      <p>${tr('The example uses the length of the','La distance correspond à la longueur du')} <a href="https://www.gatineau.ca/portail/default.aspx?c=fr-CA&p=guichet_municipal%2Fparticipation_citoyenne%2Fconsultations_publiques%2Fconsultations_publiques_2022%2Freduction_circulation_transit_rue_jacques_cartier">${tr('Jacques-Cartier corridor','corridor Jacques-Cartier')}</a>. ${tr('For the shared path we assume a maximum of','Pour le sentier polyvalent, nous supposons une vitesse maximale de')} <a href="https://www.gatineau.ca/portail/default.aspx?p=guichet_municipal/mobilite_securite_stationnement/securite/partage_pistes_sentiers_polyvalents">20 km/h</a>.</p>
      <p>${tr('The examples start at 17 km/h for a town bike, 21 for a road bike and 20 for an e-bike. Spring and fall reduce that pace by 5% and winter by 25%. We then cap speed at 20, 16 or 12 km/h for quiet, moderate or busy paths. Light rain reduces the result by 10% and heavy rain by 25%. Winter assumes a cleared, open path.','Les vitesses initiales sont de 17 km/h en vélo de ville, 21 sur route et 20 à vélo électrique. La vitesse baisse de 5 % au printemps et en automne, de 25 % en hiver. Ensuite, la limite est de 20, 16 ou 12 km/h selon l’achalandage. La pluie fine réduit le résultat de 10 % et la forte pluie de 25 %. En hiver, le sentier est supposé ouvert et déneigé.')}</p>
      <p>${tr('Auto assumes busy summer afternoons after work, moderate summer mornings and middays, and moderate spring and fall commutes after work. Other times are quiet. Rain lowers crowding by one or two levels. Comparison rows use Auto, except for your ride. These scenarios use assumptions. There are no live counts or weather feeds. Your inputs stay in this tab.','En mode auto, le sentier est très fréquenté en été après le travail. L’achalandage est moyen en été le matin et à midi, ainsi qu’au printemps et en automne après le travail. Il est faible autrement. La pluie réduit l’achalandage d’un ou deux niveaux. Les comparaisons utilisent le mode auto, sauf pour votre trajet. Ces hypothèses ne reposent sur aucune mesure en direct. Vos données restent dans cet onglet.')}</p>
      <p>${tr('Background research','Études de référence')} · <a href="https://pubmed.ncbi.nlm.nih.gov/31560212/">${tr('Shared paths','Sentiers polyvalents')}</a> · <a href="https://link.springer.com/article/10.1007/s11116-024-10477-6">${tr('Cycling and rain','Vélo et pluie')}</a></p>
    </details>
    <dialog id="cal"><form class="stack" id="fitform">
      <h2>${tr('Use a past ride','Utiliser un trajet passé')}</h2><p>${tr('Choose a dry, flat ride with little traffic. Include stops in elapsed time.','Choisissez un trajet plat et sec avec peu de circulation. Incluez les arrêts dans la durée totale.')}</p>
      ${[['km','Distance (km)','Distance (km)',.1,500,'','any'],['elapsed','Elapsed minutes','Durée totale en minutes',.1,2000,'','any'],['idle','Minutes stopped','Minutes à l’arrêt',0,2000,0,'any']].map(number).join('')}
      <p id="fit" aria-live="polite"></p>
      <div class="row"><button type="button" id="back">${tr('Cancel','Annuler')}</button><button class="primary">${tr('Use speed','Appliquer')}</button></div>
    </form></dialog>
  </div>
  <div id="signals">
    <div class="grid">
      <div class="stack">
        <section class="panel pad" id="plotArea">
          <div class="row"><h2>${tr('One departure','Un départ')}</h2><span id="demoTime"></span></div>
          <div class="scroll" id="plot"></div>
          <div class="key"><span style="--c:#c6f57b">${tr('Trial','Essai')}</span><span style="--c:#fff">${tr('Baseline','Référence')}</span><span style="--c:#45bda0">${tr('Green','Vert')}</span><span style="--c:#d48373">${tr('Red','Rouge')}</span></div>
          <small id="plotHint"></small><small>${tr('Time runs left to right. Flat sections show waiting. Signal colours follow the trial offsets.','Le temps s’écoule de gauche à droite. Les traits horizontaux indiquent l’attente. Les couleurs correspondent aux feux de l’essai.')}</small>
        </section>
        <section class="panel pad stack" aria-live="polite"><h2>${tr('Average wait over 90 departures','Attente moyenne sur 90 départs')}</h2><div id="metrics"></div><small>${tr('One start per second over a full cycle. Changing the departure only moves the two lines above.','Un départ par seconde sur un cycle complet. Le réglage du départ modifie seulement les deux lignes du graphique.')}</small></section>
      </div>
      <aside class="panel pad stack">
        <div class="row"><h2>${tr('Signal timing','Réglage des feux')}</h2><button class="plain" id="reset">${tr('Reset','Réinitialiser')}</button></div>
        <p>${tr('Three lights, 500 m apart. Each stays green for 30 seconds every 90 seconds. Move the start of green for lights 2 and 3.','Trois feux espacés de 500 m. Chacun reste vert 30 secondes par cycle de 90 secondes. Décalez le début du vert aux feux 2 et 3.')}</p>
        ${ranges.map(range).join('')}
        <button class="primary" id="opt">${tr('Find best offsets','Optimiser les décalages')}</button>
        <small id="optHint"></small>
      </aside>
    </div>
    <section class="panel pad" id="scores">
      <div class="row"><h2>${tr('Wait at each signal','Attente à chaque feu')}</h2><button id="csv">${tr('Export CSV','Exporter en CSV')}</button></div>
      <div class="scroll"><table><thead><tr>${tr(['Signal','Baseline score','Trial score','Trial mean','95th percentile','Stop rate'],['Feu','Score de référence','Score de l’essai','Attente moyenne','95ᵉ centile','Taux d’arrêt']).map(n=>'<th>'+n+'</th>').join('')}</tr></thead><tbody id="rows"></tbody></table></div>
      <p id="repeat"></p><small>${tr('A score of 100 means no wait. Stops count from one second.','Un score de 100 indique une attente nulle. Un arrêt compte à partir d’une seconde.')}</small>
    </section>
    <details id="routePref"><summary>${tr('Would you switch routes?','Changeriez-vous de trajet ?')}</summary>
      <p>${tr('A follows Jacques-Cartier. B follows Saint-Antoine. Apply just the change in average wait to A. Decide how much extra time you accept for that route. This comparison cannot estimate injury risk.','A passe par Jacques-Cartier et B par Saint-Antoine. Seule la variation de l’attente moyenne est appliquée à A. Indiquez le temps supplémentaire acceptable pour ce trajet. Cette comparaison ne mesure pas le risque de blessure.')}</p>
      <div class="fields">${inputs.map(number).join('')}</div>
      <label><input id="dark" type="checkbox"> ${tr('Exclude B for my ride after dark','Exclure B pour mon retour après la tombée de la nuit')}</label>
      <p id="result"></p><p id="cost"></p>
    </details>
    <details id="signalMethod"><summary>${tr('How this simulation works','Fonctionnement de la simulation')}</summary>
      <p>${tr('This fictional corridor uses a constant speed. Baseline green begins at 0, 65 and 40 seconds. A score is 100 × (1 − mean wait / 60 seconds). The search tests 324 offset pairs in five-second steps, minimizing mean wait and breaking ties by fewer consecutive stops.','Ce trajet fictif suppose une vitesse constante. Les feux de référence passent au vert à 0, 65 et 40 secondes. Le score vaut 100 × (1 − attente moyenne / 60 secondes). La recherche compare 324 paires de décalages par pas de cinq secondes et minimise l’attente moyenne, puis les arrêts consécutifs en cas d’égalité.')}</p>
      <p>${tr('Queues, acceleration, crossing clearance and bus priority are outside the model. Changing real signals would require field data and a review of pedestrian, cycling and vehicle movements.','Le modèle exclut les files d’attente, l’accélération, le dégagement des intersections et la priorité aux autobus. Modifier de vrais feux exigerait des mesures sur place et une analyse des mouvements à pied, à vélo et en voiture.')}</p>
    </details>
  </div>`;
}
function refresh(){
 const [b,s,w,t,c]=fields.map(([id])=>index(id)),pace=v('pace'),wait=v('stopped');
 const A=current=estimate(pace,s,w,t,c?c-1:null,wait);
 $('eta').innerHTML=clock(A.total).split(':').join(' <span>min</span> ')+' <span>s</span>';
 $('moving').textContent=decimal(A.speed)+' km/h';$('average').textContent=decimal(A.avg)+' km/h';
 $('outpace').value=decimal(pace)+' km/h';$('outstopped').value=clock(wait)+' min';
 $('prior').textContent=personal[b]!=null?tr('Your speed','Votre vitesse'):tr('Example speed','Vitesse type');
 $('send').textContent=tr('Test lights at ','Tester les feux à ')+decimal(A.speed)+' km/h →';
 const added=Math.round(A.rideTime-11520/A.open);
 $('crowdtext').textContent=tr(['Quiet path','Moderate traffic','Busy path'],['Achalandage faible','Achalandage moyen','Achalandage élevé'])[A.c]+' · '+
   (added?tr('Sharing the path adds ','Le partage du sentier ajoute ')+clock(added)+tr(' min at this pace.',' min à cette vitesse.'):tr('No extra delay at this pace.','Aucun délai supplémentaire à cette vitesse.'))+
   (s===3?tr(' Assumes a cleared path.',' Sentier supposé déneigé.'):'');
 const others=[[1,0,tr('Dry summer','Été sec')],[1,1,tr('Rainy summer','Été pluvieux')],[2,0,tr('Dry fall','Automne sec')],[2,1,tr('Rainy fall','Automne pluvieux')],[3,0,tr('Cleared winter','Hiver déneigé')]];
 const rows=[[tr('Your ride','Votre trajet'),A],...others.filter(([a,d])=>c||a!==s||d!==w).map(([a,d,n])=>[n,estimate(pace,a,d,t,null,wait)])];
 const max=Math.max(...rows.map(r=>r[1].total));
 $('chart').innerHTML=rows.map(([name,r],i)=>'<div class="comprow '+(i?'':'mine')+'"><span>'+name+'</span><div class="track"><div style="width:'+100*r.total/max+'%"></div></div><b>'+clock(r.total)+'</b></div>').join('');
 const dry=estimate(pace,1,0,t,null,wait),fall=estimate(pace,2,1,t,null,wait),same=estimate(pace,2,1,t,dry.c,wait);
 const delta=x=>{const n=Math.round(x.total)-Math.round(dry.total);return !n?tr('takes the same time','dure aussi longtemps'):tr('takes ','dure ')+clock(Math.abs(n))+tr(n>0?' min longer':' min less',n>0?' min de plus':' min de moins')};
 $('difference').textContent=tr('Compared with dry summer, a ride in light fall rain ','Par rapport à l’été sec, un trajet sous une pluie fine en automne ')+delta(fall)+tr(' with automatic path traffic. At the same crowd level, it ',' en mode auto. À achalandage égal, il ')+delta(same)+'.';
 $('math').textContent=clock(A.rideTime)+tr(' min moving and ',' min en mouvement et ')+clock(wait)+tr(' min stopped.',' min à l’arrêt.');
 view(s,w,A.c,t);
}
function update(optimized=false){
 const leg=1800/v('i0'),o=[0,v('i2'),v('i3')],dep=v('i1'),a=run(baseline,leg),b=run(o,leg),saved=a.mean-b.mean;
 ranges.forEach(([id],i)=>$('out'+id).value=i?v(id)+' s':decimal(v(id))+' km/h');
 const t=ride(o,dep,leg);
 const ref=ride(baseline,dep,leg);
 draw(ref,t,o,tr);
 const sameTrip=t.w.every((d,i)=>Math.abs(d-ref.w[i])<1e-6);
 $('plotHint').hidden=!sameTrip;
 $('plotHint').textContent=tr('The two rides overlap at this departure time.','Les deux courbes se superposent pour ce départ.');
 $('demoTime').textContent=tr('Trial wait · ','Attente · ')+decimal(t.total)+' s';
 $('metrics').innerHTML=[tr('Baseline','Référence'),tr('Trial','Essai'),saved>=0?tr('Time saved','Gain'):tr('Time added','Perte')].map((n,i)=>'<div><small>'+n+'</small><strong class="'+(saved<0?'loss':'')+'">'+decimal([a.mean,b.mean,Math.abs(saved)][i])+' s</strong></div>').join('');
 $('optHint').textContent=optimized?tr('Best pair on the five-second grid','Meilleure paire par pas de cinq secondes')+' · '+o[1]+' s / '+o[2]+' s':tr('Search 324 pairs of offsets for the lowest average wait.','Comparer 324 paires pour minimiser l’attente moyenne.');
 data=b.stats.map((r,i)=>[i+1,a.stats[i][0],...r]);
 $('rows').innerHTML=data.map(r=>'<tr>'+r.map((x,i)=>'<td>'+(i===0?tr('Signal ','Feu '):'')+String(x).replace('.',tr('.',','))+([3,4].includes(i)?' s':'')+'</td>').join('')+'</tr>').join('');
 $('repeat').textContent=tr('Consecutive stops','Arrêts consécutifs')+' · '+pc(a.repeat)+' → '+pc(b.repeat);
 const gap=v('gap'),after=gap-saved/60,choose=g=>g<=v('limit')?'A':'B',hours=saved*v('trips')/3600;
 $('result').textContent=($('dark').checked?tr('A only','A seulement'):tr('Preferred route','Trajet préféré')+' · '+choose(gap)+' → '+choose(after))+
   tr('. Time difference (A − B) after the trial · ','. Écart (A − B) après l’essai · ')+decimal(after)+' min.';
 $('cost').textContent=decimal(Math.abs(hours))+tr(hours>=0?' rider-hours saved per year on A':' rider-hours added per year on A',hours>=0?' heures gagnées par an sur A':' heures ajoutées par an sur A')+' · '+Math.round(Math.abs(hours)*v('value')).toLocaleString(tr('en-CA','fr-CA'))+tr(' CAD in equivalent time value.',' CAD en valeur du temps.');
}
function switchLab(signal,scroll=false){
 traffic=signal;
 $('ride').hidden=traffic;$('signals').hidden=!traffic;
 $('tripTab').setAttribute('aria-pressed',String(!signal));$('signalTab').setAttribute('aria-pressed',String(signal));
 $('context').textContent=signal?tr('Ride lab · Simulated 1 km corridor','Labo vélo · Parcours fictif de 1 km'):tr('Ride lab · Gatineau','Labo vélo · Gatineau');
 $('title').textContent=signal?tr('Catch the green','Passer au vert'):tr('How long will it take?','Combien de temps à vélo ?');
 params.set('lang',tr('en','fr'));if(traffic)params.set('view','signals');else params.delete('view');
 history.replaceState(null,'','?'+params);
 if(scroll)window.scrollTo(0,0);
}
function setup(){
 $('tripTab').onclick=()=>switchLab(false,true);$('signalTab').onclick=()=>switchLab(true,true);
 $('settings').oninput=e=>{
  const b=index('bike');
  if(e.target.id==='bike')$('pace').value=personal[b]??defaults[b];
  if(e.target.id==='pace')personal[b]=v('pace');
  refresh();
 };
 $('clear').onclick=()=>{personal=[];fields.forEach(([id,,,,,i])=>$(id).selectedIndex=i);$('pace').value=defaults[index('bike')];$('stopped').value=0;$('fitform').reset();refresh()};
 $('send').onclick=()=>{$('i0').value=fmt(current.speed);update();switchLab(true,true)};
 $('calbtn').onclick=()=>{$('fit').textContent='';$('cal').showModal()};
 $('back').onclick=()=>$('cal').close();
 const calibrate=()=>fit(+$('km').value,+$('elapsed').value,+$('idle').value);
 const invalid=tr('Check the time and distance. Use a speed from 5 to 40 km/h.','Vérifiez les durées et la distance. Utilisez une vitesse de 5 à 40 km/h.');
 $('fitform').oninput=()=>{const x=calibrate();$('fit').textContent=x?decimal(x)+' km/h':invalid};
 $('fitform').onsubmit=e=>{e.preventDefault();const x=calibrate();if(x==null){$('fit').textContent=invalid;return}
   personal[index('bike')]=x;$('pace').value=x;$('cal').close();refresh();
 };
 $('signals').oninput=()=>update();
 $('opt').onclick=()=>{const r=best(1800/v('i0'));$('i2').value=r.i;$('i3').value=r.j;update(true)};
 $('reset').onclick=()=>{$('signals').querySelectorAll('input').forEach(e=>{e.value=e.defaultValue;e.checked=false});update()};
 $('csv').onclick=()=>{
   const a=document.createElement('a'),csv=['illustrative_signal,baseline_score,trial_score,mean_s,p95_s,stop_rate,speed_kmh,offset2_s,offset3_s',...data.map(r=>[...r,v('i0'),v('i2'),v('i3')].join(','))].join('\n');
   a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='signal-study.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 };
 $('language').onclick=()=>{
   const values=Array.from($('lab').querySelectorAll('input[id],select[id],details[id]')).map(x=>[x.id,x.value,x.checked,x.open]);
   fr=!fr;build();
   values.forEach(([id,val,check,open])=>{if(val!=null)$(id).value=val;if(check!=null)$(id).checked=check;if(open!=null)$(id).open=open});
   setup();$('language').focus();
 };
 refresh();update();switchLab(traffic);
}
build();setup();
})();
