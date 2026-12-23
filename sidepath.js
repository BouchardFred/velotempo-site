/* Follow the path beside a street. OpenStreetMap often maps a street's bike
   path as its own line and tags the street cycleway=separate. The bicycle
   router may still draw the ride on the street itself, where it is priced as
   riding in traffic. For such stretches, ask the router again through points
   on the path (VTSidepaths, tools/fill_facilities.py). Do the same for busy
   streets with no lane where the cities' own network maps a path alongside,
   such as the Sentier des Voyageurs beside boulevard Fournier, which has no
   such tag. The new line is a real
   route along the path, checked by the router: nothing is moved silently.
   It replaces the original only if it is barely longer and rides much less
   of those streets; the card says so. */
const VTSidepath=(()=>{
  const BESIDE=4,NEAR=35,BUSY_NEAR=45,MIN_RUN=150,GAP=150,MAX_POINTS=8,MIN_GAIN=300;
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
  // Vertices of official multi-use and separate paths, for streets OSM does
  // not tag. Each keeps its direction so that a path crossing the street, or
  // one that leaves it at an angle, never counts as running alongside.
  let official,officialFrom;
  function paths(network){
    if(officialFrom===network)return official;
    official=new Map();officialFrom=network;
    for(const path of network||[]){
      if(path.group!==0)continue;
      const c=path.coordinates;
      c.forEach((p,i)=>{
        const u=c[Math.max(0,i-1)],v=c[Math.min(c.length-1,i+1)],k=Math.floor(p[0]*500)+','+Math.floor(p[1]*500);
        (official.get(k)||official.set(k,[]).get(k)).push({p,u,v});
      });
    }
    return official;
  }
  const angle=(a,b,c,d)=>{
    const f=Math.cos(a[1]*Math.PI/180),x=(b[0]-a[0])*f,y=b[1]-a[1],u=(d[0]-c[0])*f,v=d[1]-c[1];
    return Math.abs(x*u+y*v)/((Math.hypot(x,y)*Math.hypot(u,v))||1);
  };
  function alongside(a,b,network){
    const g=paths(network),out=[],n=Math.max(1,Math.ceil(metres(a,b)/40));
    for(let s=0;s<=n;s++){
      const p=[a[0]+(b[0]-a[0])*s/n,a[1]+(b[1]-a[1])*s/n],x=Math.floor(p[0]*500),y=Math.floor(p[1]*500);
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const q of g.get((x+i)+','+(y+j))||[])
        if(metres(p,q.p)<=BUSY_NEAR&&angle(a,b,q.u,q.v)>.85&&!out.includes(q.p))out.push(q.p);
    }
    return out;
  }
  // Metres ridden on streets whose path is mapped beside them.
  function beside(r,network){
    const code=VTInfra.codeFor('summer'),pts=r.coordinates;
    let total=0;const runs=[];let run=null,gap=0;
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],b=pts[i],c=code(a,b),m=metres(a,b);
      const tagged=VTInfra.kindFor(a,b,c)===BESIDE;
      const via=!tagged&&network&&c===4&&VTInfra.levelFor(a,b,c)>=3?alongside(a,b,network):[];
      if(tagged||via.length){
        total+=m;
        // Path vertices are uneven: a stretch may skip up to 120 m between them.
        if(run&&(run.to===i-1||gap<=120)){run.to=i;run.meters+=m}else runs.push(run={from:i-1,to:i,meters:m,via:[]});
        run.via.push(...via);gap=0;
      }else gap+=m;
    }
    return {total,runs:runs.filter(x=>x.meters>=MIN_RUN)};
  }
  // Points on the path along each long stretch, in riding order.
  function points(r,runs){
    const out=[];
    for(const run of runs)for(let i=run.from;i<=run.to;i++){
      const known=nearby(r.coordinates[i]),near=(run.via||[]).filter(q=>metres(q,r.coordinates[i])<=60);
      for(const q of known.concat(near)){
        if(out.some(o=>metres(o,q)<GAP))continue;
        out.push(q);
      }
    }
    return out.slice(0,MAX_POINTS);
  }
  // The new request must keep the paths and painted lanes the route already follows, or the
  // router may fix one street and drop a good path elsewhere for a shortcut.
  // A corridor's own points come first: they can hold a short path the
  // router would leave.
  function keep(r){
    const out=(r.through||[]).map(p=>({at:place(r,p),p,fixed:true}));
    for(const s of VTInfra.analyze(r,undefined,'summer').sections){
      if(s.code<1||s.code>3||s.meters<300)continue;
      const mid=Math.round((s.from+s.to)/2);
      out.push({at:mid,p:r.coordinates[mid]});
    }
    return out;
  }
  const place=(r,q)=>{let n=0,best=Infinity;r.coordinates.forEach((p,k)=>{const d=metres(p,q);if(d<best){best=d;n=k}});return n};
  // Tips of out-and-back stretches longer than a snapping blip.
  const spurs=r=>r.coordinates.filter((p,k,c)=>k&&c[k+1]&&metres(c[k-1],c[k+1])<.5&&metres(p,c[k-1])>25);
  // Metres of path the cities or the NCC do not clear in winter.
  const uncleared=(r,season)=>VTInfra.analyze(r,undefined,season).byCode[6];
  // Metres in traffic: streets with no lane.
  const inTraffic=r=>VTInfra.analyze(r,undefined,'summer').byCode[4];
  // Two lines sharing 90% of their rounded points are the same route.
  const shape=r=>new Set(r.coordinates.map(([lon,lat])=>lon.toFixed(4)+','+lat.toFixed(4)));
  function same(a,b){
    const x=shape(a),y=shape(b);let n=0;
    for(const p of x)if(y.has(p))n++;
    return n/Math.max(x.size,y.size)>=.9;
  }
  async function follow(routes,start,end,lang,signal,network,season='summer'){
    if(!VTInfra.loaded()||typeof VTSidepaths==='undefined'&&!network)return 0;
    let changed=0;
    for(const [i,r] of routes.entries()){
      if(r.sidepath||r.router&&r.router!=='bike')continue;
      const before=beside(r,network);
      if(!before.runs.length)continue;
      const wanted=points(r,before.runs);
      if(!wanted.length)continue;
      let via=wanted.map(p=>({at:place(r,p),p})).concat(keep(r)).sort((a,b)=>a.at-b.at)
        .filter((x,k,all)=>x.fixed||!all.some(o=>o.fixed&&metres(x.p,o.p)<60))
        .filter((x,k,all)=>!k||metres(x.p,all[k-1].p)>=60).map(({p:[lon,lat]})=>({lon,lat,radius:15}));
      let found,failed=false;
      // A point the router can only reach by turning back is dropped, once.
      for(let attempt=0;attempt<2&&via.length;attempt++){
        try{found=(await VTRouter.routes(start,end,lang,signal,via))[0]}
        catch(error){if(error?.name==='AbortError')throw error;failed=true;break}
        const tips=found?spurs(found):[];
        if(!tips.length)break;
        const fewer=via.filter(q=>!tips.some(t=>metres(t,[q.lon,q.lat])<=30));
        found=null;
        if(fewer.length===via.length)break;
        via=fewer;
      }
      if(failed)break;
      if(!found)continue;
      const after=beside(found,network).total;
      // Barely longer, at least half of those street metres gone (300 m or
      // more), and still a different route from the others.
      if(found.seconds>r.seconds*1.15+60||found.meters>r.meters*1.15+150||after>before.total*.5||
         before.total-after<MIN_GAIN||inTraffic(found)>inTraffic(r)-MIN_GAIN/2||
         season!=='summer'&&uncleared(found,season)>uncleared(r,season)+100||routes.some((o,j)=>j!==i&&same(o,found)))continue;
      routes[i]={...found,via:r.via,corridor:r.corridor,through:r.through,color:r.color,sidepath:{streets:Math.round(before.total-after)}};
      changed++;
    }
    return changed;
  }
  return Object.freeze({follow,beside,points});
})();
globalThis.VTSidepath=VTSidepath;
if(typeof module!=='undefined')module.exports=VTSidepath;
