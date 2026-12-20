/* Rider preference scenarios. No local collision probabilities are assumed. */
const VTUtility = (()=>{
  const defaults = Object.freeze({bike:'town',pace:0,season:'summer',weather:'dry',day:'weekday',period:'midday',light:'day',load:'none',crowd:'auto',gapLimit:'any',comfort:15,device:'no',mode:'normal',content:'podcast',volume:'low',caution:false});
  // Per-km comfort under dry daylight, in the seven VTInfra.types slots.
  // These are preference assumptions. Do not impute a rating to an unknown edge.
  const base=Object.freeze([null,90,85,55,30,40,25]);
  const halfLife=25;
  const score=cost=>Math.round(100*2**(-cost/halfLife));
  // Keep unrated dashed lines visible. The pointer target stays independent.
  const thickness=q=>q==null ? .82 : .55+.009*q;
  function density(q,s=defaults){
    const caution=s.device!=='no'&&(s.caution||s.mode==='cancel'||s.volume==='high')?1.25:1;
    const conditions=(s.light==='dark' ? .4 : 0)+(s.weather==='rain'||s.weather==='snow' ? .25 : 0);
    // The slider is minutes traded for replacing 10 km of no lane by cycle path.
    // The log ratio makes that difference exact before weather and caution.
    const scale=s.comfort/10*caution;
    if(q==null)return {quality:null,rate:.6*scale,weather:0};
    const burden=-Math.log(q/100);
    const dry=burden*scale/Math.log(base[1]/base[4]);
    return {quality:Math.round(100*Math.exp(-burden*(1+conditions))),
      rate:dry*(1+conditions),weather:dry*conditions};
  }
  function exposure(r,s){
    // Older callers may supply only the five aggregate facility distances.
    const totals=r.infra?.totals||[0,0,0,0,r.meters];
    const shared=Math.min(totals[0],Math.max(0,r.infra?.shared||0));
    const metres=r.infra?.byCode||[totals[4],totals[0]-shared,shared,totals[1],totals[2],totals[3],0];
    let stress=0,conditions=0;
    const parts=metres.map((meters,code)=>{
      const {quality,rate,weather}=density(base[code],s);
      const penalty=rate*meters/1000;
      stress+=penalty;
      conditions+=weather*meters/1000;
      return {code,meters,quality,rate,penalty};
    });
    return {parts,stress,conditions,unmapped:metres[0]>=r.meters-.01};
  }
  // k is the number of minutes the rider would trade to remove a 10 min
  // standard deviation. Use the same variance price for either travel mode.
  const premium=(sd,k)=>k*(sd/10)**2;
  // Compute a sample SD from comparable door-to-door trips in minutes. Do
  // not attach individual observations to the route, settings or export.
  function variation(text){
    const values=text.trim().split(/\s+/);
    if(values.length<2||values.some(x=>!/^\d+(?:[.,]\d+)?$/.test(x)))return null;
    const times=values.map(x=>Number(x.replace(',','.')));
    if(times.some(t=>!(t>0&&t<=900)))return null;
    const count=times.length,mean=times.reduce((s,t)=>s+t,0)/count;
    const sd=Math.sqrt(times.reduce((s,t)=>s+(t-mean)**2,0)/(count-1));
    return {count,mean,sd};
  }
  function driving(input){
    if(!input)return null;
    const {free,delay,annoyance,drivers,carSD,bikeSD,weight}=input;
    if(![free,delay,annoyance,drivers,carSD,bikeSD,weight].every(v=>Number.isFinite(v)&&v>=0)
      ||free<.1||free>600||delay>300||annoyance>2||drivers>60||carSD>120||bikeSD>120||weight>30)return null;
    const minutes=free+delay,stress=delay*annoyance+drivers;
    const reliability=premium(carSD,weight),bikePremium=premium(bikeSD,weight);
    const cost=minutes+stress+reliability;
    return {minutes,stress,reliability,bikePremium,cost,score:score(cost)};
  }
  // Vary one input at a time, keeping the bike cost (including its own
  // variation) fixed. The comparison uses unrounded costs, even at 0/100.
  function breakEven(bike,input){
    const car=driving(input);
    if(!car||bike?.score==null||!Number.isFinite(bike.cost))return {};
    const delay=(bike.cost-input.free-input.drivers-car.reliability)/(1+input.annoyance);
    const margin=bike.cost-car.minutes-car.stress;
    const result={};
    if(delay>=0&&delay<=300)result.delay=delay;
    // Zero SD or weight means the rider opted out. Only report a crossing
    // inside the editor's range, with a strictly positive root.
    if(input.carSD&&input.weight&&margin>0){
      const sd=10*Math.sqrt(margin/input.weight);
      if(sd<=120)result.carSD=sd;
    }
    return result;
  }
  // Riding speed in km/h and effort in equivalent minutes per km.
  function speed(settings={}){
    const s={...defaults,...settings};
    return (s.pace||{town:16,road:21,electric:20}[s.bike])*
      ({winter:.75,summer:1,spring:.95,fall:.95}[s.season])*
      ({dry:1,rain:.9,snow:.68}[s.weather])*
      ({none:1,light:.96,heavy:s.bike==='electric'?.93:.84}[s.load]);
  }
  function effortRate(settings={}){
    const s={...defaults,...settings};
    return (s.bike==='electric'?.05:.22)*(s.load==='heavy'?1.7:1);
  }
  function evaluate(routes,settings={},baseline=null){
    const s={...defaults,...settings};
    const reliability=baseline?.bikePremium??0;
    const crowd=s.crowd==='auto' ? (s.weather==='rain'||s.weather==='snow'?'quiet':
      s.season==='summer'&&(s.day==='weekend'||s.period==='evening')?'busy':
      s.period==='evening'||s.season==='summer'?'moderate':'quiet') : s.crowd;
    const pace=speed(s);
    const pathPace=Math.min(pace,{quiet:20,moderate:16,busy:12}[crowd]);
    return routes.map(r=>{
      // Only the mapped shared portion is constrained by the crowd setting.
      const mix=Math.min(1,Math.max(0,(r.infra?.shared||0)/r.meters));
      const factor=(1-mix)*16/pace+mix*16/pathPace;
      const minutes=r.seconds/60*(.15+.85*factor);
      const longestGap=r.profile?.longest[2]?.meters||0;
      const overLimit=s.gapLimit!=='any' && longestGap>Number(s.gapLimit)+1e-6;
      const {unmapped,conditions,stress,parts}=exposure(r,s);
      const effort=r.meters/1000*effortRate(s);
      const cost=minutes+stress+effort+reliability;
      return {minutes,unmapped,excluded:overLimit,reason:overLimit?'gap':null,
        mix,stress,conditions,effort,reliability,cost,pace,pathPace,crowd,parts,
        score:overLimit||unmapped?null:score(cost)};
    });
  }
  // Sensitivity examples, holding time and eligibility fixed. These are
  // neither confidence bounds nor a claim about the unknown streets.
  function missingData(u){
    const unknown=u.parts[0];
    if(u.score==null||!unknown.meters||!u.parts[4].rate)return null;
    const costAs=code=>u.cost-unknown.penalty+unknown.meters/1000*u.parts[code].rate;
    return {meters:unknown.meters,path:costAs(1),road:costAs(4)};
  }
  // Reclassify only matched painted metres for a hypothetical preview.
  function separation(ride,meters){
    const u=ride.utility;
    const saved=Math.min(u.parts[3].meters,Math.max(0,meters))/1000*
      (u.parts[3].rate-u.parts[1].rate);
    return {saved,score:u.score==null?null:score(u.cost-saved)};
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
  return Object.freeze({defaults,base,halfLife,score,thickness,density,speed,effortRate,variation,driving,breakEven,evaluate,missingData,separation,rank,threshold});
})();
if(typeof module!=='undefined')module.exports=VTUtility;
