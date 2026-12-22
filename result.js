/* What the result screen says about a route: its hardest part, the reasons
   under its grade, how it compares with the best one, and the daylight at the
   chosen hour. The grade, the limits and the ranking are VTUtility's. */
const VTResult=(()=>{
  'use strict';
  // The map and the reasons use four plain kinds. The detailed kinds of riding
  // (VTInfra.rides) stay in the route details.
  const kinds={
    path:{color:'#00846a',en:'Path',fr:'Sentier ou piste'},
    street:{color:'#3b78c4',en:'Lane, quiet or unknown street',fr:'Bande, rue calme ou inconnue'},
    traffic:{color:'#e4531f',en:'In traffic',fr:'Dans la circulation'},
    snow:{color:'#8a5bd0',en:'Not cleared',fr:'Non déneigé'}
  };
  const level=s=>s.level||s.assumed||0;
  const isPath=s=>s.code===1||s.code===2;
  // No lane, and no shoulder either.
  const open=s=>s.code===4&&s.sub!==2;
  const kindOf=(s,winter)=>isPath(s)?'path':open(s)&&level(s)>1?'traffic':s.code===6?(winter?'snow':'path'):'street';
  const short=n=>(n||'').replace(/^(Sentier .*) Pathway$/,'$1').replace(/^Boulevard /,'Boul. ').replace(/ Bridge Bridge$/,' Bridge').replace(/^(Pont .*) Bridge$/,'$1');
  const label=r=>short(r.corridor||r.via);
  // The street that carries most of a stretch.
  function street(r,from,to){
    const by={};let at=0;
    for(const {end,label} of r.profile.streets){
      const m=Math.min(end,to)-Math.max(at,from);at=end;
      if(m>0&&label)by[label]=(by[label]||0)+m;
    }
    return short(Object.entries(by).sort((a,b)=>b[1]-a[1])[0]?.[0]);
  }
  // The longest run of a kind of section. A break of up to 60 m, such as a
  // crossing, does not end it.
  function longest(r,test){
    let best=null,run=null,rest=0;
    for(const s of r.infra.sections){
      if(!test(s)){rest+=s.meters;continue}
      if(!run||rest>60)run={meters:0,from:s.from};
      run.meters+=s.meters;run.to=s.to;rest=0;
      if(!best||run.meters>best.meters)best={...run};
    }
    if(best)best.street=street(r,r.infra.offsets[best.from],r.infra.offsets[best.to]);
    return best;
  }
  const cache=new WeakMap();
  function facts(r){
    if(cache.has(r.infra))return cache.get(r.infra);
    const sum=test=>r.infra.sections.reduce((m,s)=>m+(test(s)?s.meters:0),0);
    const f={path:sum(isPath),away:sum(s=>isPath(s)&&!s.sub),traffic:sum(s=>kindOf(s)==='traffic'),
      dark:sum(s=>open(s)&&level(s)>=3),unknown:sum(s=>s.code===0),off:sum(s=>s.code===6),
      hard:longest(r,s=>open(s)&&level(s)===4)||longest(r,s=>open(s)&&level(s)===3)||longest(r,s=>kindOf(s)==='traffic'),
      snow:longest(r,s=>s.code===6)};
    cache.set(r.infra,f);return f;
  }
  // 1.2 km or 340 m, in the page's language.
  const tens=m=>Math.max(10,Math.round(m/10)*10);
  const distance=(m,fr)=>tens(m)<1000?tens(m)+'\u00a0m':
    (m/1000).toLocaleString(fr?'fr-CA':'en-CA',{minimumFractionDigits:1,maximumFractionDigits:1})+'\u00a0km';
  const minutes=r=>Math.max(1,Math.round(r.utility.minutes));
  const capital=s=>s[0].toUpperCase()+s.slice(1);
  // Why a route is limited to a D. The street is left out when the sentence
  // already names the route after it.
  function problem(r,fr,named=false){
    const f=facts(r),[over]=r.utility.limits,on=x=>x?.street&&!(named&&x.street===label(r))?(fr?', '+x.street:' on '+x.street):'';
    if(over==='long')return distance(r.infra.busy,fr)+(fr?' de suite dans la circulation dense':' in a row in busy traffic')+on(f.hard);
    if(over==='uncleared'){
      const by=r.infra.byCode;
      return distance(by[1]+by[2]+by[3]+by[6],fr)+(fr?' de sentiers et de bandes peut-être pas encore déneigés':' of paths and lanes that may not be cleared yet');
    }
    if(over==='snow')return distance(f.off,fr)+(fr?' non déneigés l’hiver':' not cleared in winter');
    if(over==='dark')return distance(f.dark,fr)+(fr?' dans la circulation à la noirceur':' in traffic after dark');
    return '';
  }
  // Up to six short reasons, each with the kind it is about.
  function reasons(r,list,settings,fr){
    const f=facts(r),L=(en,french)=>fr?french:en,d=m=>distance(m,fr),out=[];
    const winter=settings.season==='winter',dark=settings.light==='dark';
    const number=m=>(m/1000).toLocaleString(fr?'fr-CA':'en-CA',{minimumFractionDigits:1,maximumFractionDigits:1});
    if(r.utility.unmapped)return [['street',L('We have no information about the streets on this route.','Nous n’avons aucune donnée sur les rues de ce trajet.')]];
    out.push(['path',number(f.path)+L(' of ',' des ')+number(r.meters)+L('\u00a0km on paths','\u00a0km sur des sentiers ou des pistes')+(f.away>f.path*.6&&f.path>500?L(', mostly away from cars',', surtout loin des autos'):'')+'.']);
    if(f.traffic<100)out.push(['path',L('Almost no riding in traffic.','Presque pas de circulation.')]);
    else if(f.hard)out.push(['traffic',L('Hardest part: ','Partie la plus difficile : ')+d(f.hard.meters)+(f.hard.street?L(' on ',', ')+f.hard.street:'')+L(', in traffic with no lane.',', dans la circulation sans bande.')]);
    if(winter&&f.off>150)out.push(['snow',d(f.off)+L(' not cleared in winter',' non déneigés l’hiver')+(f.snow?.street?L(', longest on ',', surtout ')+f.snow.street:'')+'.']);
    if(dark&&f.dark>200)out.push(['traffic',d(f.dark)+L(' in traffic in the dark.',' dans la circulation à la noirceur.')]);
    if(f.unknown>.15*r.meters)out.push(['street',d(f.unknown)+L(' we have no information about.',' sans données.')]);
    const quick=list.reduce((a,b)=>minutes(b)<minutes(a)?b:a);
    if(r===list[0]&&minutes(quick)<minutes(r)){
      const why=problem(quick,fr,true)||d(facts(quick).traffic)+L(' in traffic',' dans la circulation');
      out.push(['street',(minutes(r)-minutes(quick))+L(' min longer than ',' min de plus que ')+(label(quick)||L('the quickest route','le trajet le plus rapide'))+L(', which has ',', qui compte ')+why+'.']);
    }
    return out;
  }
  // One line for the short list: time and traffic against the best route.
  function tradeoff(r,best,fr){
    const L=(en,french)=>fr?french:en,delta=minutes(r)-minutes(best);
    const time=delta?Math.abs(delta)+' min '+(delta<0?L('faster','de moins'):L('longer','de plus')):L('Same time','Même durée');
    const more=facts(r).traffic-facts(best).traffic,why=problem(r,fr,true);
    return time+'. '+(why?capital(why):Math.abs(more)<150?L('About as much traffic','Autant de circulation'):
      distance(Math.abs(more),fr)+(more>0?L(' more',' de plus'):L(' less',' de moins'))+L(' in traffic',' dans la circulation'))+'.';
  }
  // Sunrise and sunset in Gatineau as local hours. Uses today when it falls in
  // the season or the weather is today's (exact), otherwise a day in the middle
  // of the season.
  const middle={spring:[3,20],summer:[6,5],fall:[9,15],winter:[0,15]};
  const seasonOf=month=>['winter','winter','spring','spring','spring','summer','summer','summer','fall','fall','fall','winter'][month];
  const local=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Toronto',hour:'numeric',minute:'numeric',hourCycle:'h23'});
  function sun(season,today=new Date(),exact=false){
    let [y,m,d]=[today.getFullYear(),today.getMonth(),today.getDate()];
    if(!exact&&seasonOf(m)!==season)[m,d]=middle[season];
    const D=Math.PI/180,noon=Date.UTC(y,m,d,17),n=(noon-Date.UTC(2000,0,1,12))/864e5;
    const M=(357.5291+.98560028*n)*D,C=1.9148*Math.sin(M)+.02*Math.sin(2*M);
    const l=(280.459+.98564736*n+C)*D,declination=Math.asin(Math.sin(l)*Math.sin(23.44*D));
    const equation=(4*(-C)+4*(2.466*Math.sin(2*l)-.053*Math.sin(4*l)));
    const middayUTC=720+4*75.7-equation;
    const half=4/D*Math.acos((Math.sin(-.833*D)-Math.sin(45.45*D)*Math.sin(declination))/(Math.cos(45.45*D)*Math.cos(declination)));
    const hour=minute=>{
      const [h,min]=local.format(new Date(Date.UTC(y,m,d)+minute*6e4)).split(':').map(Number);
      return h+min/60;
    };
    return {rise:hour(middayUTC-half),set:hour(middayUTC+half)};
  }
  // Dark when the ride starts before sunrise or within half an hour of sunset.
  const isDark=(hour,{rise,set})=>hour<rise||hour+.5>set;
  const hours=Array.from({length:33},(_,i)=>6+i/2);
  // The departure hour nearest the current one with the light asked for.
  function hourFor(light,hour,season,today,exact){
    const s=sun(season,today,exact);
    return hours.filter(h=>isDark(h,s)===(light==='dark')).sort((a,b)=>Math.abs(a-hour)-Math.abs(b-hour)||b-a)[0]??hour;
  }
  // The hour sets the light and the part of the day the model uses.
  function atHour(settings,today){
    const h=settings.hour;
    return {...settings,light:isDark(h,sun(settings.season,today,settings.exact))?'dark':'day',period:h<10?'morning':h<15?'midday':h<19?'evening':'late'};
  }
  function clock(hour,fr){
    const total=((Math.round(hour*60)%1440)+1440)%1440,h=Math.floor(total/60),m=String(total%60).padStart(2,'0');
    return fr?h+'\u00a0h'+(m==='00'?'':'\u00a0'+m):(h%12||12)+':'+m+(h<12?'\u00a0am':'\u00a0pm');
  }
  return Object.freeze({kinds,kindOf,facts,label,distance,minutes,problem,reasons,tradeoff,sun,isDark,hours,hourFor,atHour,clock});
})();
if(typeof module!=='undefined')module.exports=VTResult;
