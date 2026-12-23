/* Route cost: time, a fixed price of safety (stress plus expected injury,
   docs/safety-price.md) and effort. No local collision counts are used. */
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
    // defaults.comfort is the minutes traded for replacing 10 km of no lane
    // by cycle path. The log ratio makes that difference exact before weather
    // and caution. The weight is fixed for everyone (Fred, 20 December 2026):
    // riders no longer set their own price for stress.
    const scale=defaults.comfort/10*caution;
    if(q==null)return {quality:null,rate:.6*scale,weather:0};
    const burden=-Math.log(q/100);
    const dry=burden*scale/Math.log(base[1]/base[4]);
    return {quality:Math.round(100*Math.exp(-burden*(1+conditions))),
      rate:dry*(1+conditions),weather:dry*conditions};
  }
  // Comfort for 1 km on a street, by its level of traffic stress (1 calm to
  // 4 high, docs/street-scores.md). A road edge with no city record is
  // treated as a level-3 street, never as something calmer than no lane.
  const levelComfort=Object.freeze([35,75,55,35,20]);
  // Kinds of riding (VTInfra.kindFor): a path along the curb or crossed by
  // driveways is closer to cars than a path away from streets (proposals).
  // A kind only ever makes a path worse: a shared path along the curb keeps
  // its pedestrians and gains the cars.
  const kindComfort=Object.freeze({5:80,6:60});
  function comfortFor(code,level=0,sub=0){
    if((code===1||code===2)&&kindComfort[sub])return Math.min(base[code],kindComfort[sub]);
    if(code===3)return levelComfort[level||2];
    if(code===4||code===0)return levelComfort[level||(sub===2?2:3)];
    return base[code];
  }
  // Extra stress of riding on a street with cars, in minutes per km by street
  // level, without and with a painted lane. Calibrated on Fred's own choices
  // (tools/known-trips.cjs, 22 December 2026): the comfort ratings alone priced
  // traffic too low, and gave a painted lane no value on a busy street.
  const traffic=Object.freeze({open:Object.freeze([3,0,1,3,7]),lane:Object.freeze([0,0,0,2,4])});
  function stressFor(code,level=0,s=defaults,sub=0){
    const d=density(comfortFor(code,level,sub),s);
    const painted=code===3||code===4&&sub===2;
    if(!painted&&code!==4&&code!==0)return d;
    const extra=painted?traffic.lane[level||2]:traffic.open[level||3];
    return {quality:d.quality,rate:d.rate+extra*(1+conditionsOf(s)),weather:d.weather+extra*conditionsOf(s)};
  }
  // Expected cost of injury, priced the same for every rider and converted
  // to minutes. Sources and choices: docs/safety-price.md.
  const safety=Object.freeze({
    vsl:8.2e6,              // value of a statistical life, 2021 CAD (federal regulatory analyses)
    hourValue:18.79,        // value of travel time, 2021 CAD per hour (Metrolinx)
    deathsPerTrip:74/593e6, // 74 cyclist deaths a year (Statistics Canada, 2006–2017) over 593 M trips a year
    hospitalPerTrip:622e-8, // 622 hospitalisations per 100 M trips (Teschke et al. 2015)
    trafficShare:.53,       // adult hospitalisations that were traffic-related (same study)
    tripKm:5,               // assumed average bike trip (proposal)
    hospitalShare:.07,      // cost of a hospital stay as a share of a statistical life (proposal, MAIS 2–3)
    average:.68,            // mean odds ratio over the control sites of Teschke et al. 2012
    // Injury odds by facility (Teschke et al. 2012, adjusted), and by street
    // level for lanes and no lane: calm local streets 0.51, bike lanes and
    // designated routes about 0.55, major streets without parking 0.63, the
    // busiest streets the reference 1.0.
    odds:Object.freeze([null,.59,.79,null,null,1,.87]),
    levelOdds:Object.freeze([.65,.51,.55,.65,1]),
    // Deaths follow exposure to motor vehicles and their speed (proposal):
    // paths meet cars only at crossings, like cycle tracks (0.11 of the
    // reference); fatal risk climbs steeply with traffic speed and volume.
    motor:Object.freeze([null,.16,.16,null,null,2,.2]),
    levelMotor:Object.freeze([1.5,.4,.8,1.5,3]),
    // Paths beside a street (proposals), never better than the path itself:
    // along the curb, falls as on a bike path (0.59) but cars close by;
    // crossed by driveways, like a sidewalk (0.87). A lane beside parked
    // cars: 0.69 / 0.54 = 1.28 times the same lane without them, on major
    // streets in the same study.
    kindOdds:Object.freeze({5:.59,6:.87}),
    kindMotor:Object.freeze({5:.5,6:1}),
    // Door zone: a lane beside parked cars, and a residential street where
    // parked cars are mapped or not mapped either way (Fred: usually there).
    // A residential street that OSM maps without parking (kind 7) is spared.
    doorZone:1.28,
    precaution:1            // weight above expected value (proposal: 1)
  });
  const conditionsOf=s=>(s.light==='dark'?.4:0)+(s.weather==='rain'||s.weather==='snow'?.25:0);
  function injury(code,level=0,s=defaults,sub=0){
    const roadLike=code===0||code===3||code===4;
    const lvl=roadLike?(level||(code===3||sub===2?2:3)):0;
    const path=(code===1||code===2)&&safety.kindOdds[sub]!=null;
    const odds=(roadLike?safety.levelOdds[lvl]:path?Math.max(safety.odds[code],safety.kindOdds[sub]):safety.odds[code])*(code===3&&sub===3||code===4&&sub===1?safety.doorZone:1);
    const motor=roadLike?safety.levelMotor[lvl]:path?Math.max(safety.motor[code],safety.kindMotor[sub]):safety.motor[code];
    const minutes=rate=>rate/safety.tripKm*safety.vsl/(safety.hourValue/60);
    const death=minutes(safety.deathsPerTrip)*motor;
    const hospital=minutes(safety.hospitalPerTrip*safety.trafficShare)*safety.hospitalShare*odds/safety.average;
    return (death+hospital)*(1+conditionsOf(s))*safety.precaution;
  }
  // Safety cost per km (stress + expected injury) for one code and level.
  function perKm(code,level=0,s=defaults,sub=0){
    return stressFor(code,level,s,sub).rate+injury(code,level,s,sub);
  }
  // The safety score rates each km, not the trip length: 100 is separated
  // path in dry daylight, 20 a level-4 arterial with no lane. Time is ranked
  // separately, so a longer, calmer route can score higher.
  const bestKm=perKm(1),worstKm=perKm(4,4);
  const safetyHalf=(worstKm-bestKm)/Math.log2(5);
  const safetyScore=(cost,meters)=>meters>0?Math.min(100,Math.round(100*2**(-(cost/(meters/1000)-bestKm)/safetyHalf))):null;
  // Letter grade of a safety score (proposal, docs/direction.md). A route that
  // breaks one of the rider's dealbreakers gets a D at best.
  const grades=Object.freeze({A:80,B:70,C:55,D:40,F:0});
  const grade=(score,limited=false)=>score==null?null:Object.keys(grades).find(g=>score>=grades[g]&&!(limited&&grades[g]>grades.D));
  function exposure(r,s){
    // Older callers may supply only the five aggregate facility distances.
    const totals=r.infra?.totals||[0,0,0,0,r.meters];
    const shared=Math.min(totals[0],Math.max(0,r.infra?.shared||0));
    const metres=r.infra?.byCode||[totals[4],totals[0]-shared,shared,totals[1],totals[2],totals[3],0];
    const byLevel=r.infra?.byLevel||metres.map(m=>[m,0,0,0,0]);
    // Pieces by code, level and kind; older callers have levels only.
    const pieces=metres.map(()=>[]);
    if(r.infra?.byPiece)for(const [k,m] of Object.entries(r.infra.byPiece)){
      const [code,level,sub]=k.split('.').map(Number);
      if(m&&pieces[code])pieces[code].push([level,sub,m]);
    }else byLevel.forEach((row,code)=>row.forEach((m,level)=>{if(m)pieces[code].push([level,0,m])}));
    let stress=0,conditions=0,risk=0;
    // A walking or driving line may use sidewalks, ramps or highways the bike
    // data never describes: its unknown edges count as a level-4 street.
    const offBike=r.router==='foot'||r.router==='car';
    const parts=metres.map((meters,code)=>{
      let penalty=0,harm=0,weather=0;
      const levels=pieces[code].map(([raw,sub,m])=>{
        const level=!code&&!raw&&offBike?4:raw;
        const d=stressFor(code,level,s,sub),hurt=injury(code,level,s,sub)*m/1000;
        penalty+=d.rate*m/1000;weather+=d.weather*m/1000;harm+=hurt;
        return {level,sub,meters:m,quality:d.quality,rate:d.rate,riskRate:hurt*1000/m};
      });
      // A code's rate is its metre-weighted average over street levels.
      const km=meters/1000,d=stressFor(code,0,s);
      const rate=km?penalty/km:d.rate,riskRate=km?harm/km:injury(code,0,s);
      stress+=penalty;risk+=harm;conditions+=weather;
      return {code,meters,quality:km&&levels.length>1?levels.reduce((a,l)=>a+l.quality*l.meters,0)/meters|0:levels[0]?.quality??d.quality,rate,penalty,riskRate,risk:harm,levels};
    });
    return {parts,stress,risk,conditions,unmapped:metres[0]>=r.meters-.01};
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
  // Each bike's dry moving pace in km/h, effort in equivalent minutes per km,
  // and share of its pace kept in winter and on snow. All are estimates: no
  // study found gives speeds by bike and winter surface (docs/utility.md).
  // Narrow tires lose the most on snow, wide tires and a motor the least.
  const bikes=Object.freeze(Object.fromEntries(Object.entries({
    town:{pace:16,effort:.22,winter:.75,snow:.68},
    road:{pace:21,effort:.22,winter:.65,snow:.5},
    electric:{pace:20,effort:.05,winter:.8,snow:.72},
    fat:{pace:14,effort:.3,winter:.9,snow:.85}
  }).map(([k,v])=>[k,Object.freeze(v)])));
  // Riding speed in km/h and effort in equivalent minutes per km.
  function speed(settings={}){
    const s={...defaults,...settings};
    const b=bikes[s.bike];
    return (s.pace||b.pace)*
      ({winter:b.winter,summer:1,spring:.95,fall:.95}[s.season])*
      ({dry:1,rain:.9,snow:b.snow}[s.weather])*
      ({none:1,light:.96,heavy:s.bike==='electric'?.93:.84}[s.load]);
  }
  function effortRate(settings={}){
    const s={...defaults,...settings};
    return bikes[s.bike].effort*(s.load==='heavy'?1.7:1);
  }
  // Two of Fred's own rules, in minutes. A nicer ride is worth up to 5: the
  // share ridden on paths stands in for water, trees and quiet until map data
  // for those is added. A long busy stretch with no lane costs up to 10, from
  // 400 m to 600 m, on top of its price per km.
  const rules=Object.freeze({nicer:5,stretch:10,from:400,to:600});
  function nicer(r){
    let path=0;
    for(const [k,m] of Object.entries(r.infra?.byPiece||{})){
      const [code,,sub]=k.split('.').map(Number);
      if((code===1||code===2)&&sub!==6)path+=m;
    }
    return r.meters>0?rules.nicer*Math.min(1,path/r.meters):0;
  }
  const longStretch=r=>rules.stretch*Math.min(1,Math.max(0,((r.infra?.busy||0)-rules.from)/(rules.to-rules.from)));
  // Things Fred would not ride, in metres. A route over one of them is
  // graded D at best and comes after every route that avoids them: a long
  // stretch on a level-4 street with no lane, riding with traffic on level 3
  // or 4 streets after dark, and paths not cleared in winter. He chose the
  // three; the lengths are proposals. After fresh snow (s.uncleared, weather.js)
  // every path and painted lane counts as not cleared. Likely ice (s.ice) is a
  // fourth limit, on every route alike.
  const dealbreakers=Object.freeze({long:600,dark:1000,snow:1000});
  function limits(r,settings={}){
    const s={...defaults,...settings},out=[];
    if((r.infra?.busy||0)>dealbreakers.long)out.push('long');
    if(s.light==='dark'){
      let m=0;
      for(const [k,v] of Object.entries(r.infra?.byPiece||{})){
        const [code,level,sub]=k.split('.').map(Number);
        if(code===4&&sub!==2&&level>=3)m+=v;
      }
      if(m>dealbreakers.dark)out.push('dark');
    }
    const by=r.infra?.byCode||[],off=by[6]||0;
    if(s.season==='winter'&&s.uncleared&&off+(by[1]||0)+(by[2]||0)+(by[3]||0)>dealbreakers.snow)out.push('uncleared');
    else if(s.season==='winter'&&off>dealbreakers.snow)out.push('snow');
    if(s.ice)out.push('ice');
    return out;
  }
  // Metres not cleared count as walking (code 6), but the router timed them on
  // the bike. When every route is past a limit, the difference decides which
  // one is the least bad. It changes no displayed time, cost or grade.
  const WALK=5; // km/h, an assumption
  const trudge=(r,s,pace)=>s.season==='winter'?(r.infra?.byCode?.[6]||0)/1000*Math.max(0,60/WALK-60/pace):0;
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
      const {unmapped,conditions,stress,risk,parts}=exposure(r,s);
      const effort=r.meters/1000*effortRate(s);
      const nice=nicer(r),stretch=longStretch(r);
      const cost=minutes+stress+risk+effort+reliability+stretch-nice;
      const rated=safetyScore(stress+risk,r.meters),score=overLimit?null:rated,over=limits(r,s);
      return {minutes,nice,stretch,unmapped,excluded:overLimit,reason:overLimit?'gap':null,limits:over,trudge:trudge(r,s,pace),grade:unmapped?null:grade(rated,over.length>0),
        mix,stress,risk,safety:stress+risk,conditions,effort,reliability,cost,pace,pathPace,crowd,parts,score};
    });
  }
  // Sensitivity examples, holding time and eligibility fixed. These are
  // neither confidence bounds nor a claim about the unknown streets.
  // Scores if the unknown distance were all cycle path or all a busy street
  // with no lane (level 4). Returns safety scores, not costs.
  function missingData(u,meters,s=defaults){
    const unknown=u.parts[0];
    if(u.score==null||!unknown.meters||!meters)return null;
    const as=(code,level)=>safetyScore(u.safety-unknown.penalty-unknown.risk+unknown.meters/1000*perKm(code,level,s),meters);
    return {meters:unknown.meters,path:as(1,0),road:as(4,4)};
  }
  // Reclassify only matched painted metres for a hypothetical preview.
  function separation(ride,meters){
    const u=ride.utility;
    const saved=Math.min(u.parts[3].meters,Math.max(0,meters))/1000*
      (u.parts[3].rate+u.parts[3].riskRate-u.parts[1].rate-u.parts[1].riskRate);
    return {saved,score:u.score==null?null:safetyScore(u.safety-saved,ride.meters)};
  }
  // Same unrounded cost as the score, including when displayed scores tie.
  // Keep unclassified routes and limit violations inspectable, below scored rides.
  // Ice is on every route, so it does not decide which one comes first.
  const limited=u=>!!u.limits?.some(x=>x!=='ice');
  function rank(a,b){
    const x=a.utility,y=b.utility;
    return Number(x.excluded)-Number(y.excluded)||Number(x.unmapped)-Number(y.unmapped)||
      Number(limited(x))-Number(limited(y))||
      (x.unmapped?x.minutes-y.minutes:x.cost+(x.trudge||0)-y.cost-(y.trudge||0))||x.minutes-y.minutes;
  }
  // Additional adverse events per million trips that would erase a given benefit.
  function threshold(benefitMinutes,lossMinutes){return Math.abs(benefitMinutes)*1e6/lossMinutes}
  return Object.freeze({defaults,base,halfLife,score,safetyScore,bestKm,safetyHalf,grades,grade,levelComfort,kindComfort,traffic,stressFor,comfortFor,perKm,thickness,density,safety,rules,dealbreakers,limits,injury,bikes,speed,effortRate,variation,driving,breakEven,evaluate,missingData,separation,rank,threshold});
})();
if(typeof module!=='undefined')module.exports=VTUtility;
