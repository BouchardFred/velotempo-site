/* Rider preference scenarios. No local collision probabilities are assumed. */
const VTUtility = (()=>{
  const defaults = Object.freeze({bike:'town',pace:0,season:'summer',weather:'dry',day:'weekday',period:'midday',light:'day',load:'none',crowd:'auto',gapLimit:'any',comfort:15,device:'no',mode:'normal',content:'podcast',volume:'low',caution:false});
  // Provisional shares of the rider's detour budget in VTInfra category order.
  // Missing tags get a neutral placeholder, never a claim of protection.
  const weights=Object.freeze([.15,.55,1,.8,.6]);
  function comfort(r,s,cautious){
    const totals=r.infra?.totals||[0,0,0,0,r.meters];
    const known=totals.slice(0,4).reduce((sum,m,i)=>sum+m*weights[i],0)/r.meters;
    const unknown=totals[4]/r.meters;
    const budget=s.comfort*(cautious?1.25:1);
    const conditions=budget*known*((s.light==='dark' ? .4 : 0)+(s.weather==='dry' ? 0 : .25));
    return {unmapped:totals[4]>=r.meters-.01,conditions,
      stress:budget*(known+unknown*weights[4])+conditions};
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
      // Only the mapped shared portion is constrained by the crowd setting.
      const mix=Math.min(1,Math.max(0,(r.infra?.shared||0)/r.meters));
      const factor=(1-mix)*16/pace+mix*16/pathPace;
      const minutes=r.seconds/60*(.15+.85*factor);
      const longestGap=r.profile?.longest[2]?.meters||0;
      const overLimit=s.gapLimit!=='any' && longestGap>Number(s.gapLimit)+1e-6;
      const {unmapped,conditions,stress}=comfort(r,s,cautious);
      const effort=r.meters/1000*(s.bike==='electric'?.05:.22)*(s.load==='heavy'?1.7:1);
      // Keep the time baseline even when the map cannot classify any of this trip.
      return {minutes,unmapped,excluded:overLimit,reason:overLimit?'gap':null,
        mix,stress,conditions,effort,cost:minutes+stress+effort,pace,pathPace,crowd};
    });
    const allowed=items.filter(x=>!x.excluded);
    const fastest=Math.min(...(allowed.length?allowed:items).map(x=>x.minutes));
    for(const x of items){
      x.extra=x.cost-fastest;
      x.score=x.excluded||x.unmapped?null:Math.max(0,Math.round(100+55*Math.log(Math.max(.01,1-x.extra/60))));
    }
    return items;
  }
  // Same unrounded cost as the score, including when displayed scores tie.
  // Keep unclassified routes and limit violations inspectable, below scored rides.
  function rank(a,b){
    const x=a.utility,y=b.utility;
    return Number(x.excluded)-Number(y.excluded)||Number(x.unmapped)-Number(y.unmapped)||
      (x.unmapped?x.minutes-y.minutes:x.cost-y.cost)||x.minutes-y.minutes;
  }
  // Additional adverse events per million trips that would erase a given benefit.
  function threshold(benefitMinutes,lossMinutes){return Math.abs(benefitMinutes)*1e6/lossMinutes}
  return Object.freeze({defaults,weights,evaluate,rank,threshold});
})();
if(typeof module!=='undefined')module.exports=VTUtility;
