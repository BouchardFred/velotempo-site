/* Today's conditions on the screen (docs/today.md). The forecast for the
   departure hour sets the season, the weather and the ice; a rider can set
   their own instead. The numbers come from weather.js. The planner calls
   apply() before scoring and draw() after showing a result. */
const VTToday=(()=>{
  'use strict';
  const blank=()=>VTWeather.build({});
  let W=blank(),phase='loading',asked=0,own=false,day={},going=null;
  const L=(en,french)=>fr?french:en;
  const degrees=t=>(t<0?'−':'')+Math.abs(Math.round(t))+'°';
  const clock=h=>VTResult.clock(((h%24)+24)%24,fr);
  const now=()=>VTWeather.now(W);
  // An hour that has passed today means tomorrow, unless the rider chose.
  const gone=hour=>hour<now()-.25;
  const dayOf=hour=>{const d=day[way]??(gone(hour)?1:0);return d===0&&gone(hour)?1:d};
  const names=[['Sunday','dimanche'],['Monday','lundi'],['Tuesday','mardi'],['Wednesday','mercredi'],['Thursday','jeudi'],['Friday','vendredi'],['Saturday','samedi']];
  const dayName=h=>{
    const d=Math.floor(h/24);
    return d===0?L('today','aujourd’hui'):d===1?L('tomorrow','demain'):d===-1?L('yesterday','hier'):L('on ','')+names[((W.weekday+d)%7+7)%7][fr?1:0];
  };
  // The conditions of a ride leaving at an hour of the chosen day.
  function settings(p,hour=p.hour,d=dayOf(hour)){
    const c=VTWeather.at(W,d*24+hour);
    const s={...p,hour,day:[0,6].includes((W.weekday+d)%7)?'weekend':'weekday',exact:!own,ice:!own&&!!c.ice,uncleared:!own&&c.uncleared};
    if(!own)Object.assign(s,{season:c.season,weather:c.weather});
    return VTResult.atHour(s);
  }
  const shapes={
    sun:'<circle cx="16" cy="16" r="6"/><path d="M16 4v3M16 25v3M4 16h3M25 16h3M7.5 7.5l2.1 2.1M22.4 22.4l2.1 2.1M7.5 24.5l2.1-2.1M22.4 9.6l2.1-2.1"/>',
    moon:'<path d="M21.5 19.5A9 9 0 0 1 12.5 7a9.6 9.6 0 1 0 9 12.5z"/>',
    cloud:'<path d="M10 23h12a5 5 0 0 0 .6-10A7 7 0 0 0 9.3 14.5 4.3 4.3 0 0 0 10 23z"/>',
    rain:'<path d="M10 19h12a4.5 4.5 0 0 0 .6-9A6.5 6.5 0 0 0 9.5 11 4 4 0 0 0 10 19z"/><path d="M11 23l-1.5 4M16.5 23L15 27M22 23l-1.5 4"/>',
    snow:'<path d="M10 19h12a4.5 4.5 0 0 0 .6-9A6.5 6.5 0 0 0 9.5 11 4 4 0 0 0 10 19z"/><path d="M11 23v4M9 25h4M20 23v4M18 25h4"/>',
    ice:'<path d="M10 17h12a4.5 4.5 0 0 0 .6-9A6.5 6.5 0 0 0 9.5 9 4 4 0 0 0 10 17z"/><path d="M12 21l-1.3 3M18 21l-1.3 3M6 29h20"/>'
  };
  const icon=(x,dark)=>'<svg class="wx" viewBox="0 0 32 32" aria-hidden="true">'+shapes[x.kind!=='dry'?x.kind:/sun|clear|few/i.test(x.en)&&!/mix/i.test(x.en)?dark?'moon':'sun':'cloud']+'</svg>';
  const sky=x=>x.kind==='ice'?L('Freezing rain possible','Pluie verglaçante possible'):x.kind==='snow'?L('Snow','Neige'):x.kind==='rain'?L('Rain','Pluie'):esc(fr?x.fr:x.en);
  // The best route's grade for another departure hour.
  function gradeAt(hour,d){
    const s=settings(preferences,hour,d),season=s.season==='winter'?'winter':'summer';
    const list=ranked().map(r=>({...r,...seasonal(r,season)}));
    const u=VTUtility.evaluate(list,s);list.forEach((r,i)=>{r.utility=u[i]});list.sort(VTUtility.rank);
    return {hour,grade:list[0]?.utility.grade,s,x:VTWeather.slot(W,d*24+hour)};
  }
  function ground(c,h){
    if(W.depth===null)return '';
    if(c.season!=='winter')return W.month>=11||W.month<=4?L('No snow on the ground.','Pas de neige au sol.'):'';
    const head=W.depth?L(W.depth+' cm of snow on the ground.',W.depth+' cm de neige au sol.'):'';
    const f=c.fall;
    if(!f)return head+' '+L('The city’s winter bike network should be clear of snow.','Le réseau cyclable d’hiver de la Ville devrait être déneigé.');
    const by=clock(c.ready)+(Math.floor(c.ready/24)!==Math.floor(h/24)?' '+dayName(c.ready):''),end=clock(f.to)+' '+dayName(f.to);
    return head+' '+(f.to<=now()?L('Snow stopped at '+end+'.','La neige a cessé à '+end+'.'):L('Snow should stop at '+end+'.','La neige devrait cesser à '+end+'.'))+' '+
      L('The city aims to clear its winter bike network by '+by+'.','La Ville vise à déneiger son réseau cyclable d’hiver avant '+by+'.');
  }
  // Why every route is limited to a D, and when that should end.
  function iceAlert(also){
    const h=dayOf(preferences.hour)*24+preferences.hour,c=VTWeather.at(W,h),last=Math.max(...c.ice.map(x=>x.h));
    const wet=W.ice.filter(x=>x.h<=last&&x.h>last-24),seen=wet.every(x=>x.seen);
    const next=VTResult.hours.find(q=>q>preferences.hour&&Number.isInteger(q)&&VTWeather.at(W,h-preferences.hour+q).x&&!VTWeather.at(W,h-preferences.hour+q).ice);
    const from=clock(wet[0].h),to=clock(last+1);
    return '<b>'+L('No good route: it may be icy','Aucun bon trajet : risque de glace')+'</b>'+
      (last>=Math.floor(h)?L('Freezing rain is possible during this ride or soon after.','De la pluie verglaçante est possible pendant ce trajet ou peu après.'):
      (seen?L('Freezing rain probably fell between '+from+' and '+to+', and it has not been above zero since.','De la pluie verglaçante est probablement tombée entre '+from+' et '+to+', et le mercure n’a pas dépassé zéro depuis.'):
        L('Freezing rain is possible from '+from+' to '+to+', and it does not get above zero before you leave.','De la pluie verglaçante est possible de '+from+' à '+to+', et le mercure ne dépassera pas zéro avant votre départ.'))+
      (next?L(' The ice should be less likely from '+clock(next)+'.',' Le risque de glace devrait diminuer à partir de '+clock(next)+'.'):''))+
      (also?' '+L('The least bad route also has ','Le moins mauvais trajet compte aussi ')+esc(also)+'.':'');
  }
  function drawDay(c,h){
    const dark=preferences.light==='dark',chosen=[fieldLabel('season',preferences.season),fieldLabel('weather',preferences.weather).toLowerCase(),bikeName()].join(', ')+'.';
    const say=(title,text,picture='')=>{$('day').innerHTML=picture+'<span><b>'+title+'</b><small>'+text+'</small></span>'};
    if(own)say(L('Your own conditions','Vos propres conditions'),chosen);
    else if(!c.x)say(phase==='loading'?L('Loading the forecast…','Chargement des prévisions…'):L('Forecast not available','Prévisions non disponibles'),
      L('Using ','Selon ')+(W.depth===null?L('the usual conditions for the season: ','les conditions habituelles de la saison : '):L('the snow on the ground: ','la neige au sol : '))+chosen[0].toLowerCase()+chosen.slice(1));
    else{
      const x=c.x,cold=x.feels!==null&&Math.abs(x.feels-x.t)>=3?L(', feels like ',', ressenti ')+degrees(x.feels):'';
      say((x.about?L('About ','Environ '):'')+degrees(x.t)+cold+'. '+sky(x)+(x.kind!=='dry'&&x.pop?' ('+x.pop+(fr?'\u00a0':'')+'%)':'')+'.',
        [ground(c,h),preferences.hour>=13?L('Sunset ','Coucher du soleil ')+clock(VTResult.sun(preferences.season,undefined,preferences.exact).set)+'.':''].filter(Boolean).join(' '),icon(x,dark));
    }
  }
  // A better grade, or a dry ride with the same grade, within two hours.
  function betterHour(hours,d){
    const here=gradeAt(preferences.hour,d),worth=g=>'ABCDF'.indexOf(g.grade||'F'),wet=g=>!!g.x&&g.x.kind!=='dry';
    const best=hours.filter(g=>!g.s.ice&&g.hour!==preferences.hour&&Math.abs(g.hour-preferences.hour)<=2&&
      (worth(g)<worth(here)&&!(wet(g)&&!wet(here))||worth(g)<=worth(here)&&wet(here)&&!wet(g)))
      .sort((a,b)=>worth(a)-worth(b)||Math.abs(a.hour-preferences.hour)-Math.abs(b.hour-preferences.hour))[0];
    if(!best)return null;
    const sooner=best.hour<preferences.hour,snowy=here.x?.kind==='snow';
    return {...best,why:here.s.ice?sooner?L('before the freezing rain','avant la pluie verglaçante'):L('when ice is less likely','quand le risque de glace diminue'):
      wet(here)&&!wet(best)?snowy?sooner?L('before the snow','avant la neige'):L('after the snow','après la neige'):sooner?L('before the rain','avant la pluie'):L('after the rain','après la pluie'):
      here.s.uncleared&&!best.s.uncleared?sooner?L('before the snow builds up','avant que la neige s’accumule'):L('once paths should be cleared','quand les sentiers devraient être déneigés'):
      here.s.light!==best.s.light?sooner&&here.s.light==='dark'?L('before dark','avant la noirceur'):L('in daylight','en plein jour'):''};
  }
  function draw(){
    const hour=preferences.hour,d=dayOf(hour),h=d*24+hour,c=VTWeather.at(W,h),live=!own&&!!c.x;
    $('leaveDay').innerHTML=[L('today','aujourd’hui'),L('tomorrow','demain')].map((t,i)=>'<option value="'+i+'"'+(i===0&&gone(22)?' disabled':'')+'>'+t+'</option>').join('');
    $('leaveDay').value=String(d);
    for(const o of $('hour').options||[])o.disabled=d===0&&gone(+o.value);
    drawDay(c,h);
    $('useForecast').hidden=!own;$('useForecast').textContent=L('Use the forecast again','Reprendre les prévisions');
    // The whole day when the details are open, otherwise only the hours near.
    const opened=!$('set').hidden,hours=[];
    if(live)for(let k=6;k<=22;k++){
      if((opened||Math.abs(k-hour)<=2)&&(d>0||!gone(k))&&VTWeather.slot(W,d*24+k))hours.push(gradeAt(k,d));
    }
    const tip=live?betterHour(hours,d):null;
    $('better').hidden=!tip;
    if(tip){
      const at=clock(tip.hour);
      $('better').innerHTML='<i class="grade g'+tip.grade+'" aria-hidden="true">'+tip.grade+'</i><span>'+L('Leave at <b>'+at+'</b>','Partez à <b>'+at+'</b>')+(tip.why?', '+tip.why:'')+'</span>';
      $('better').onclick=()=>{setHour(tip.hour);$('title').focus({preventScroll:true})};
    }
    const strip=$('strip');strip.hidden=$('stripTitle').hidden=!live||!opened;
    if(!strip.hidden){
      $('stripTitle').textContent=L('Best route’s grade by departure hour','Cote du meilleur trajet selon l’heure de départ');
      strip.replaceChildren(...hours.map(g=>{
        const b=document.createElement('button'),grade=g.grade||'?';b.type='button';
        b.setAttribute('aria-pressed',String(g.hour===Math.floor(hour)));
        b.setAttribute('aria-label',clock(g.hour)+', '+degrees(g.x.t)+', '+sky(g.x)+', '+L('grade ','cote ')+grade);
        b.innerHTML='<span>'+clock(g.hour).replace(/:00/,'')+'</span>'+icon(g.x,g.s.light==='dark')+'<span>'+degrees(g.x.t)+'</span><i class="grade g'+(g.grade||'0')+'">'+grade+'</i>';
        b.onclick=()=>{setHour(g.hour);$('strip').querySelector('[aria-pressed=true]')?.focus({preventScroll:true})};
        return b;
      }));
      const on=strip.querySelector('[aria-pressed=true]');
      if(on)strip.scrollLeft=on.offsetLeft-strip.clientWidth/2+on.clientWidth/2;
    }
    const known=W.hours||W.depth!==null;
    $('source').hidden=!known;
    if(known)$('source').innerHTML=(W.hours?L('Gatineau forecast issued at ','Prévisions pour Gatineau émises à ')+clock(W.issued)+(W.depth===null?'. ':L(', snow measured at the Central Experimental Farm. ',', neige mesurée à la Ferme expérimentale centrale. ')):'')+
      '<a href="https://eccc-msc.github.io/open-data/licence/readme_'+L('en','fr')+'/">'+L('Data Source: Environment and Climate Change Canada','Source des données : Environnement et Changement climatique Canada')+'</a>';
  }
  // Ask again when the answer is half an hour old or from another day, or two
  // minutes after a failure. The last answer stays until a new one arrives.
  function refresh(){
    const age=Date.now()-asked,wait=phase==='ready'&&now()<24?30:2;
    if(going||asked&&age<wait*6e4)return going;
    asked=Date.now();
    return going=VTWeather.load().then(found=>{
      if(found.today!==W.today)day={};
      if(found.hours||!W.hours||Date.now()-W.at>3*36e5)W=found;
      phase=W.hours?'ready':'failed';
    },()=>{phase='failed';if(Date.now()-W.at>3*36e5||now()>=24)W=blank()}).then(()=>{going=null;render(true)});
  }
  function start(){
    $('leaveDay').onchange=e=>{
      day[way]=+e.target.value;
      // An hour that has passed becomes the next one.
      if(day[way]===0&&gone(preferences.hour))hours[way]=Math.min(22,Math.ceil(now()*2)/2);
      changePreferences({hour:hours[way]});
    };
    $('useForecast').onclick=()=>{choose(false);changePreferences({});$('today').focus()};
    document.addEventListener?.('visibilitychange',()=>{if(document.visibilityState==='visible')refresh()});
    refresh();
  }
  const choose=(mine=true)=>{own=mine};
  // Another hour stays on the day shown.
  const keepDay=()=>{day[way]=dayOf(preferences.hour)};
  return Object.freeze({apply:p=>settings(p),keepDay,draw,iceAlert,start,refresh,choose,newTrip(){day={}},
    // The season to offer beside winter: the one it is, or summer.
    mild:()=>W.month===12||W.month<=2?'summer':VTWeather.mild(W.month),get own(){return own}});
})();
