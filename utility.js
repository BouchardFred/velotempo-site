/* Rider preference scenarios. No local collision probabilities are assumed. */
const VTUtility = (()=>{
  const defaults = Object.freeze({bike:'town',pace:0,season:'summer',weather:'dry',day:'weekday',period:'midday',light:'day',load:'none',crowd:'auto',avoid:true,gapLimit:'any',comfort:15,device:'no',mode:'normal',content:'podcast',volume:'low',caution:false});
  function identify(r){
    const names=[r.via,r.corridor,...(r.steps||[]).map(s=>s.name)].filter(Boolean).join(' / ').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
    if(/\b(?:Saint|St)[.\s‐‑–-]*Antoine\b/i.test(names))return 'sa';
    if(r.corridor==='Lac-Leamy'||/Lac[ -]Leamy|Pont Noir/i.test(names))return 'lake';
    if(r.corridor==='Jacques-Cartier'||/^(?:Jacques-Cartier)$/i.test(r.via)||/Rue Jacques[ -]Cartier/i.test(names))return 'jc';
    if(/de la Cite\b/i.test(names))return 'cite';
    return 'unknown';
  }
  function evaluate(routes,settings={}){
    const s={...defaults,...settings};
    const crowd=s.crowd==='auto' ? (s.weather==='rain'||s.weather==='snow'?'quiet':
      s.season==='summer'&&(s.day==='weekend'||s.period==='evening')?'busy':
      s.period==='evening'||s.season==='summer'?'moderate':'quiet') : s.crowd;
    const pace=(s.pace||{town:16,road:21,electric:20}[s.bike])*
      ({winter:.75,summer:1,spring:.95,fall:.95}[s.season])*
      ({dry:1,rain:.9,snow:.68}[s.weather])*
      ({none:1,light:.96,heavy:s.bike==='electric'?.93:.84}[s.load]);
    const pathPace=Math.min(pace,{quiet:20,moderate:16,busy:12}[crowd]);
    const cautious=s.device!=='no'&&(s.caution||s.mode==='cancel'||s.volume==='high');
    const items=routes.map(r=>{
      const kind=identify(r);
      // Only the mapped shared portion is constrained by the crowd setting.
      const mix=Math.min(1,Math.max(0,(r.infra?.shared||0)/r.meters));
      const factor=(1-mix)*16/pace+mix*16/pathPace;
      const minutes=r.seconds/60*(.15+.85*factor);
      const dark=s.avoid&&kind==='sa'&&s.light==='dark';
      const longestGap=r.profile?.longest[2]?.meters||0;
      const overLimit=s.gapLimit!=='any' && longestGap>Number(s.gapLimit)+1e-6;
      const excluded=dark||overLimit;
      const reason=dark?'dark':overLimit?'gap':null;
      const weight={sa:1,jc:.52,cite:.77,lake:.38,unknown:.6}[kind];
      const scenario=weight*s.comfort*(s.light==='dark'?1.3:1)*
        (s.weather==='dry'?1:kind==='sa'?1.4:1.15)*(cautious?1.25:1);
      const effort=r.meters/1000*(s.bike==='electric'?.05:.22)*(s.load==='heavy'?1.7:1);
      // Keep the time baseline even when the map cannot classify any of this trip.
      const unmapped=r.infra?.totals?.[4]>=r.meters-.01;
      return {kind,minutes,unmapped,excluded,reason,mix,stress:scenario,effort,cost:minutes+scenario+effort,pace,pathPace,crowd};
    });
    const allowed=items.filter(x=>!x.excluded);
    const fastest=Math.min(...(allowed.length?allowed:items).map(x=>x.minutes));
    for(const x of items){
      x.extra=x.cost-fastest;
      x.score=x.excluded||x.unmapped?null:Math.max(0,Math.round(100+55*Math.log(Math.max(.01,1-x.extra/60))));
    }
    return items;
  }
  // Additional adverse events per million trips that would erase a given benefit.
  function threshold(benefitMinutes,lossMinutes){return Math.abs(benefitMinutes)*1e6/lossMinutes}
  return Object.freeze({defaults,evaluate,threshold});
})();
if(typeof module!=='undefined')module.exports=VTUtility;
