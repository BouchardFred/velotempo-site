/* Two picks outside the ranking, for fun and for contrast:
   💀 Daredevil · the quickest line found, ignoring risk, one-way streets and
      bike bans. The bicycle, foot and car routers all propose a line and
      each is timed at the rider's own pace. Not advice.
   🫧 Bubble wrap · the bicycle route with the least riding beside traffic,
      whatever the detour. Only the bicycle router proposes these lines.
   Both are chosen again whenever the conditions change. */
const VTExtremes=(()=>{
  'use strict';
  const kinds={
    fast:{emoji:'💀',en:'Daredevil',fr:'Casse-cou',color:'#2d2d2d',
      noteEn:'Quickest line found, ignoring risk, one-way streets and bike bans. For fun, not advice.',
      noteFr:'Le tracé le plus rapide trouvé, sans égard au risque, aux sens uniques ni aux interdictions. Pour rire, pas un conseil.'},
    safe:{emoji:'🫧',en:'Bubble wrap',fr:'Papier bulle',color:'#2f86c9',
      noteEn:'Least riding beside traffic, whatever the detour.',
      noteFr:'Le moins de route possible près des voitures, peu importe le détour.'}
  };
  // Metres of each facility code (VTInfra.types) that count as exposure to
  // traffic. Unknown counts in full: the pick must not reward missing data.
  const exposureWeight=[1,0,0,.5,1,.5,.1];
  const exposure=r=>r.infra.byCode.reduce((s,m,c)=>s+m*exposureWeight[c],0);
  const key=p=>p[0].toFixed(4)+','+p[1].toFixed(4);
  function same(a,b){
    const set=new Set(a.coordinates.map(key));
    const shared=b.coordinates.filter(p=>set.has(key(p))).length;
    return shared>=.9*b.coordinates.length&&Math.abs(a.meters-b.meters)<.08*Math.max(a.meters,b.meters);
  }
  // Points on long separated paths near the straight line between the ends,
  // where the bicycle router has not already been sent.
  function probes(start,end,network,routes,limit=4){
    const dy=111195,dx=dy*Math.cos((start.lat+end.lat)*Math.PI/360);
    const project=([lon,lat])=>[(lon-start.lon)*dx,(lat-start.lat)*dy];
    const [bx,by]=project([end.lon,end.lat]),L=Math.hypot(bx,by);
    if(L<800)return [];
    const ux=bx/L,uy=by/L,width=Math.max(400,.35*L);
    const near=routes.flatMap(r=>r.coordinates.map(project));
    const bins=new Map();
    for(const path of network||[]){
      if(path.group!==0||path.length<300)continue;
      path.coordinates.forEach((c,i)=>{
        if(i%3)return;
        const [x,y]=project(c),t=(x*ux+y*uy)/L,d=Math.abs(-x*uy+y*ux);
        if(t<.15||t>.85||d>width)return;
        if(near.some(([u,v])=>Math.hypot(u-x,v-y)<120))return;
        const bin=Math.round(t*8),score=path.length-2*d;
        if(!bins.has(bin)||bins.get(bin).score<score)bins.set(bin,{score,lon:c[0],lat:c[1]});
      });
    }
    return [...bins.values()].sort((a,b)=>b.score-a.score).slice(0,limit);
  }
  // Ask the routers for lines the ranking never sees. Failures leave the
  // picks to the candidates already found.
  async function search(start,end,lang,signal,{network,routes,pool}){
    const speeds=routes.map(r=>r.meters/r.seconds).sort((a,b)=>a-b);
    const speed=speeds[speeds.length>>1]||4.2;
    for(const profile of ['foot','car']){
      try{
        for(const r of await VTRouter.routes(start,end,lang,signal,null,profile)){
          // Time every line at the bicycle router's pace for this trip.
          pool.push({...r,router:profile,seconds:r.meters/speed,via:''});
        }
      }catch(error){if(error?.name==='AbortError')throw error}
    }
    for(const via of probes(start,end,network,routes)){
      try{
        for(const r of await VTRouter.routes(start,end,lang,signal,{lat:via.lat,lon:via.lon}))pool.push({...r,router:'bike'});
      }catch(error){if(error?.name==='AbortError')throw error;break}
    }
    VTRouter.labelRoutes(pool);
  }
  function prepare(r,season){
    const s=(r.seasons??={})[season]??=(()=>{const infra=VTInfra.analyze(r,undefined,season);return {infra,profile:VTProfile.build({...r,infra})}})();
    r.infra=s.infra;r.profile=s.profile;
  }
  // Returns the special routes to show after the ranked ones, and tags a
  // ranked route when it already is the pick.
  function pick(ranked,pool,settings){
    for(const r of ranked)delete r.also;
    if(!pool?.length||!ranked.length)return [];
    const season=settings.season==='winter'?'winter':'summer';
    const all=[...ranked,...pool];
    all.forEach(r=>prepare(r,season));
    const u=VTUtility.evaluate(all,settings);
    all.forEach((r,i)=>{r.utility=u[i]});
    const shortest=Math.min(...ranked.map(r=>r.meters));
    const fast=all.slice().sort((a,b)=>a.utility.minutes-b.utility.minutes)[0];
    const safe=all.filter(r=>r.router!=='foot'&&r.router!=='car'&&r.meters<=3*shortest)
      .sort((a,b)=>exposure(a)-exposure(b)||a.utility.stress-b.utility.stress||a.utility.minutes-b.utility.minutes)[0];
    const out=[];
    for(const [kind,r] of [['fast',fast],['safe',safe]]){
      if(!r)continue;
      const twin=ranked.find(x=>x===r||same(x,r));
      if(twin){(twin.also??=[]).push(kind);continue}
      if(out.some(x=>same(x,r))){out.find(x=>same(x,r)).also=[kind];continue}
      // The model cannot rate sidewalks, wrong-way riding or roads closed
      // to bikes, so a foot or car line keeps its time but gets no score.
      const unrated=r.router==='foot'||r.router==='car';
      out.push({...r,special:kind,color:kinds[kind].color,also:undefined,
        utility:unrated?{...r.utility,score:null,unrated:true}:r.utility});
    }
    return out;
  }
  return Object.freeze({kinds,search,pick,probes,exposure});
})();
if(typeof module!=='undefined')module.exports=VTExtremes;
