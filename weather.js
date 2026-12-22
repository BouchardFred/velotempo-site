/* Today's conditions (docs/today.md): the Gatineau forecast, the snow on the
   ground and what fell lately, from Environment and Climate Change Canada.
   Hours count from midnight today in Gatineau, so tomorrow at 8 is 32. */
const VTWeather=(()=>{
  'use strict';
  const api='https://api.weather.gc.ca/collections/';
  // Ottawa CDA RCS, at the Central Experimental Farm: the department's own
  // station. The airport records belong to NAV CANADA and are not used.
  const station=api+'swob-realtime/items?f=json&skipGeometry=true&clim_id-value=6105978&sortby=-date_tm-value&_is-minutely_obs-value=';
  const urls={
    forecast:api+'citypageweather-realtime/items/qc-126?f=json',
    hourly:station+'false&limit=54&properties=date_tm-value,air_temp,pcpn_amt_pst1hr',
    depth:station+'true&limit=5&properties=date_tm-value,snw_dpth'
  };
  const rules=Object.freeze({
    chance:50,      // rain or snow counts from this chance
    ground:2,       // cm of snow on the ground that make it winter
    fresh:2,        // cm of new snow that count as snow on the way
    uncleared:5,    // cm of new snow that count as paths not cleared
    ice:12,         // hours that freezing rain stays on the ground below zero
    gap:6           // hours without snow that end a snowfall
  });
  // Gatineau clears its winter bike network this long after the snow ends
  // (policy PO-058, section 11.2).
  const clearing=cm=>cm>25?24:cm>=15?16:12;
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Toronto',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',hourCycle:'h23'});
  function local(date){
    const p=Object.fromEntries(parts.formatToParts(date).map(x=>[x.type,+x.value]));
    return {day:Date.UTC(p.year,p.month-1,p.day)/864e5,hour:p.hour+p.minute/60,month:p.month};
  }
  // Hours since midnight today for any moment.
  const since=(date,today)=>{const l=local(date);return (l.day-today)*24+l.hour};
  const value=(x,l='en')=>x?.value?.[l]??null;
  // What a description means: ice when it names freezing rain at any chance.
  function kindOf(text,t,chance=100){
    if(/freezing|ice pellets/i.test(text))return 'ice';
    if(chance<rules.chance)return 'dry';
    const snow=/snow|flurr/i.test(text),rain=/rain|shower|drizzle|thunder/i.test(text);
    return snow&&(!rain||t<=0)?'snow':rain?t<0?'ice':'rain':snow?'snow':'dry';
  }
  // The hourly forecast covers a day. After it, the text forecast gives the
  // sky, a high or a low, and the hours of rain or snow.
  function forecast(city,today){
    const p=city?.properties,group=p?.forecastGroup,out={hours:[],snow:[],issued:null};
    for(const x of p?.hourlyForecastGroup?.hourlyForecasts||[]){
      const t=value(x.temperature),h=Math.round(since(new Date(x.timestamp),today));
      if(t===null||!Number.isFinite(h))continue;
      const pop=value(x.lop)??0;
      out.hours.push({h,t,feels:value(x.windChill)??value(x.humidex),pop,kind:kindOf(x.condition?.en||'',t,pop),en:x.condition?.en||'',fr:x.condition?.fr||''});
    }
    const stamp=group?.timestamp?.en;
    if(!stamp)return out;
    const issue=new Date(stamp),from=local(issue),items=[];
    out.issued=since(issue,today);
    let day=from.day-today;
    if(/night/i.test(group.forecasts?.[0]?.period?.textForecastName?.en||'')&&from.hour<6)day--;
    for(const f of group.forecasts||[]){
      const night=/night/i.test(f.period?.textForecastName?.en||''),a=day*24+(night?18:6);
      items.push({f,night,a,b:a+12,t:value(f.temperatures?.temperature?.[0])});
      if(night)day++;
    }
    const midnight=since(new Date(issue.toISOString().slice(0,10)+'T00:00:00Z'),today),known=out.hours.at(-1)?.h??-1;
    items.forEach((item,i)=>{
      const {f,night,a,b,t}=item,sky=f.cloudPrecip?.en||'';
      // Periods of rain or snow count from midnight UTC on the day of issue.
      // Around midnight that day is ambiguous: keep the one that fits.
      const spans=(f.precipitation?.precipPeriods||[]).map(q=>{
        const [s,e]=[q.start?.en,q.end?.en],overlap=k=>Math.min(b,midnight+k+e)-Math.max(a,midnight+k+s);
        const k=[0,-24,24].sort((x,y)=>overlap(y)-overlap(x))[0];
        return {from:midnight+k+s,to:midnight+k+e,text:value(q)||sky};
      });
      const chances=[...sky.matchAll(/(\d+) percent chance/g)].map(m=>+m[1]),chance=chances.length?Math.max(...chances):100;
      const before=items[i-1]?.t??t;
      for(let h=Math.max(a,known+1);h<b&&t!==null;h++){
        const at=Math.round(before+(t-before)*Math.min(1,(h-a)/(night?11:7))),span=spans.find(s=>h>=s.from&&h<s.to);
        // The text is for the whole day: a dry hour of a rainy day is just dry.
        const text=f.abbreviatedForecast?.textSummary,wet=kindOf(text?.en||'',at)!=='dry';
        const icy=span&&/freezing/i.test(sky)&&at<=1;
        out.hours.push({h,t:at,feels:null,pop:null,about:true,kind:span?icy?'ice':kindOf(span.text,at,chance):'dry',
          en:wet?'Dry':text?.en||'',fr:wet?'Sec':text?.fr||''});
      }
      // Snow amounts are given in cm for the whole period.
      const amount=f.precipitation?.accumulation;
      if(amount?.name?.en==='snow'&&amount.amount?.units?.en==='cm'){
        const hours=spans.flatMap(s=>Array.from({length:Math.max(0,s.to-s.from)},(_,j)=>s.from+j));
        for(const h of hours)out.snow.push({h,cm:value(amount.amount)/hours.length});
      }
    });
    return out;
  }
  const records=(answer,today)=>(answer?.features||[]).map(f=>f.properties).filter(Boolean)
    .map(p=>({at:new Date(p['date_tm-value']),...p})).filter(p=>!isNaN(p.at)).map(p=>({...p,h:since(p.at,today)})).sort((a,b)=>a.h-b.h);
  // Group hours into falls: a break of six hours ends one.
  function falls(hours){
    const out=[];
    for(const x of hours.slice().sort((a,b)=>a.h-b.h)){
      const last=out.at(-1);
      if(last&&x.h-last.at(-1).h<=rules.gap)last.push(x);else out.push([x]);
    }
    return out;
  }
  // The hours when something fell in the cold. An hourly record covers the
  // hour before it. The weighing gauge is used: the rain gauge also counts
  // snow melting inside it.
  const cold=hourly=>falls(hourly.filter(p=>p.pcpn_amt_pst1hr>=.1&&p.air_temp!==null&&p.air_temp<=.5).map(p=>({h:Math.round(p.h)-1,mm:p.pcpn_amt_pst1hr,t:p.air_temp})));
  // The station does not say what fell. When the snow gets deeper it was
  // snow. When water fell below zero and the depth did not change it was
  // freezing rain or ice pellets.
  function fallen(hourly,minutes){
    const snow=[],ice=[],depth=h=>{
      const near=minutes.filter(p=>p.snw_dpth!=null&&Math.abs(p.h-h)<=.5).sort((a,b)=>Math.abs(a.h-h)-Math.abs(b.h-h))[0];
      return near?Math.max(0,near.snw_dpth):null;
    };
    for(const fall of cold(hourly)){
      const read=list=>{
        const mm=list.reduce((m,x)=>m+x.mm,0),[a,b]=[depth(list[0].h),depth(list.at(-1).h+1)];
        return {mm,rise:a===null||b===null?null:b-a};
      };
      const icy=({mm,rise})=>rise!==null&&mm>=1&&rise<Math.max(.5,.3*mm);
      const whole=read(fall),all=icy(whole);
      // Three hours at a time, since snow can turn to freezing rain.
      for(let i=0;i<fall.length;){
        const block=fall.filter((x,j)=>j>=i&&x.h<fall[i].h+3),part=read(block);i+=block.length;
        const frozen=(part.mm>=2&&part.rise!==null?icy(part):all)&&block.every(x=>x.t>=-10);
        for(const x of block){
          if(!frozen)snow.push({h:x.h,cm:part.rise===null?x.mm:Math.max(0,part.rise)*x.mm/part.mm,seen:true});
          else if(x.t<=0)ice.push({h:x.h,seen:true});
        }
      }
    }
    return {snow,ice};
  }
  // Put the answers together. A missing answer leaves its part empty.
  function build({city,hourly,depth,minutes},date=new Date()){
    const l=local(date),today=l.day,now=l.hour,f=forecast(city,today);
    const seen=records(hourly,today),fell=fallen(seen,records(minutes,today));
    // An old forecast is no forecast.
    const hours=f.issued!==null&&now-f.issued<=18?f.hours.filter(x=>x.h>=Math.floor(now)&&x.h<=48):[];
    const last=records(depth,today).filter(p=>p.snw_dpth!=null&&now-p.h<=6).at(-1);
    const snow=falls([...fell.snow,...(hours.length?f.snow.filter(x=>x.h>=Math.floor(now)):[])]).map(list=>({from:list[0].h,to:list.at(-1).h+1,cm:list.reduce((m,x)=>m+x.cm,0),hours:list}));
    return {at:+date,today,now,month:l.month,weekday:new Date(today*864e5).getUTCDay(),issued:f.issued,hours:hours.length?hours:null,
      depth:last?Math.max(0,Math.round(last.snw_dpth)):null,snow,
      ice:[...fell.ice,...hours.filter(x=>x.kind==='ice').map(x=>({h:x.h,seen:false}))],
      temps:[...seen.filter(p=>p.air_temp!==null).map(p=>({h:p.h,t:p.air_temp})),...hours.map(x=>({h:x.h,t:x.t}))]};
  }
  // Without snow on the ground. A bare winter day rides like the fall.
  const mild=month=>month>=3&&month<=5?'spring':month>=6&&month<=8?'summer':'fall';
  // The usual season for the month, without any weather.
  const usual=month=>month===12||month<=3?'winter':mild(month);
  const slot=(W,h)=>W.hours?.find(x=>x.h===Math.floor(h))||W.hours?.find(x=>x.h>h)||null;
  // Freezing rain in the hours before the ride or just after it starts, and
  // no time above zero since.
  function ice(W,h){
    const near=W.ice.filter(x=>x.h>h-rules.ice&&x.h<=h+1);
    if(!near.length)return null;
    const last=Math.max(...near.map(x=>x.h));
    return last>=Math.floor(h)||W.temps.every(x=>x.h<=last||x.h>h||x.t<=0)?near:null;
  }
  // What it means for a ride that leaves at an hour. Without a forecast, x is
  // null and the season and the snow still count.
  function at(W,h){
    const x=slot(W,h);
    const fall=W.snow.filter(s=>s.from<h).at(-1),sofar=fall?fall.hours.reduce((m,y)=>m+(y.h<h?y.cm:0),0):0;
    const ready=fall?fall.to+clearing(fall.cm):null,waiting=ready!==null&&h<ready;
    const coming=W.snow.flatMap(s=>s.hours).reduce((m,y)=>m+(!y.seen&&y.h<h?y.cm:0),0),depth=W.depth===null?null:W.depth+coming;
    const season=depth===null?usual(W.month):depth>=rules.ground?'winter':mild(W.month),fresh=waiting&&sofar>=rules.fresh;
    return {x,season,weather:x?.kind==='snow'||fresh&&(!x||x.kind==='dry')?'snow':!x||x.kind==='dry'?'dry':'rain',
      ice:x&&ice(W,h),fall:fresh?fall:null,ready,uncleared:season==='winter'&&waiting&&sofar>=rules.uncleared};
  }
  async function get(url,signal){
    const r=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer'});
    if(!r.ok)throw Error('Weather '+r.status);
    return r.json();
  }
  // Three small requests, and a fourth only after something fell in the cold.
  // None holds anything about the rider or the trip.
  async function load(date=new Date()){
    const signal=AbortSignal.timeout(9000),ask=url=>get(url,signal).catch(()=>null);
    const [city,hourly,depth]=await Promise.all([urls.forecast,urls.hourly,urls.depth].map(ask));
    const today=local(date).day,recent=cold(records(hourly,today)).filter(f=>f.at(-1).h>=local(date).hour-26);
    let minutes=null;
    if(recent.length){
      const start=recent[0][0].h,hour=k=>new Date(+date+(k-local(date).hour)*36e5).toISOString().slice(0,19)+'Z';
      const from=Math.max(start-1,local(date).hour-42);
      minutes=await ask(station+'true&limit=2600&properties=date_tm-value,snw_dpth&datetime='+hour(from)+'/'+hour(Math.min(local(date).hour,recent.at(-1).at(-1).h+2)));
    }
    if(!city&&!hourly&&!depth)throw Error('No weather');
    return build({city,hourly,depth,minutes},date);
  }
  return Object.freeze({rules,clearing,usual,mild,kindOf,build,slot,at,load,urls,now:W=>since(new Date(),W.today)});
})();
if(typeof module!=='undefined')module.exports=VTWeather;
