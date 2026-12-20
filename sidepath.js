/* Follow the path beside a street. OpenStreetMap often maps a street's bike
   path as its own line and tags the street cycleway=separate. The bicycle
   router may still draw the ride on the street itself, where it is priced as
   riding in traffic. For such stretches, ask the router again through points
   on the path (VTSidepaths, tools/fill_facilities.py). The new line is a real
   route along the path, checked by the router: nothing is moved silently.
   It replaces the original only if it is barely longer and rides much less
   of those streets; the card says so. */
const VTSidepath=(()=>{
  const BESIDE=4,NEAR=35,MIN_RUN=150,GAP=150,MAX_POINTS=8,MIN_GAIN=300;
  let grid;
  const metres=(a,b)=>111195*Math.hypot((b[0]-a[0])*Math.cos((a[1]+b[1])*Math.PI/360),b[1]-a[1]);
  function anchors(){
    if(grid)return grid;
    grid=new Map();
    const flat=typeof VTSidepaths!=='undefined'?VTSidepaths:[];
    for(let i=0;i+1<flat.length;i+=2){
      const p=[flat[i]/1e6,flat[i+1]/1e6],k=Math.floor(p[0]*500)+','+Math.floor(p[1]*500);
      (grid.get(k)||grid.set(k,[]).get(k)).push(p);
    }
    return grid;
  }
  function nearby(p){
    const g=anchors(),x=Math.floor(p[0]*500),y=Math.floor(p[1]*500),out=[];
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const q of g.get((x+i)+','+(y+j))||[])if(metres(p,q)<=NEAR)out.push(q);
    return out;
  }
  // Metres ridden on streets whose path is mapped beside them.
  function beside(r){
    const code=VTInfra.codeFor('summer'),pts=r.coordinates;
    let total=0;const runs=[];let run=null;
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],b=pts[i],c=code(a,b),m=metres(a,b);
      if(VTInfra.kindFor(a,b,c)===BESIDE){
        total+=m;
        if(run&&run.to===i-1){run.to=i;run.meters+=m}else runs.push(run={from:i-1,to:i,meters:m});
      }
    }
    return {total,runs:runs.filter(x=>x.meters>=MIN_RUN)};
  }
  // Points on the path along each long stretch, in riding order.
  function points(r,runs){
    const out=[];
    for(const run of runs)for(let i=run.from;i<=run.to;i++){
      for(const q of nearby(r.coordinates[i])){
        if(out.some(o=>metres(o,q)<GAP))continue;
        out.push(q);
      }
    }
    return out.slice(0,MAX_POINTS);
  }
  // Two lines sharing 90% of their rounded points are the same route.
  const shape=r=>new Set(r.coordinates.map(([lon,lat])=>lon.toFixed(4)+','+lat.toFixed(4)));
  function same(a,b){
    const x=shape(a),y=shape(b);let n=0;
    for(const p of x)if(y.has(p))n++;
    return n/Math.max(x.size,y.size)>=.9;
  }
  async function follow(routes,start,end,lang,signal){
    if(!VTInfra.loaded()||typeof VTSidepaths==='undefined')return 0;
    let changed=0;
    for(const [i,r] of routes.entries()){
      if(r.sidepath||r.router&&r.router!=='bike')continue;
      const before=beside(r);
      if(!before.runs.length)continue;
      const via=points(r,before.runs).map(([lon,lat])=>({lon,lat,radius:15}));
      if(!via.length)continue;
      let found;
      try{found=(await VTRouter.routes(start,end,lang,signal,via))[0]}
      catch(error){if(error?.name==='AbortError')throw error;break}
      if(!found)continue;
      const after=beside(found).total;
      // Barely longer, at least half of those street metres gone (300 m or
      // more), and still a different route from the others.
      if(found.seconds>r.seconds*1.15+60||found.meters>r.meters*1.15+150||after>before.total*.5||
         before.total-after<MIN_GAIN||routes.some((o,j)=>j!==i&&same(o,found)))continue;
      routes[i]={...found,via:r.via,corridor:r.corridor,color:r.color,sidepath:{streets:Math.round(before.total-after)}};
      changed++;
    }
    return changed;
  }
  return Object.freeze({follow,beside,points});
})();
globalThis.VTSidepath=VTSidepath;
if(typeof module!=='undefined')module.exports=VTSidepath;
