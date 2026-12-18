/* A design comparison only. Never change municipal facilities, the directed
   OSM lookup, route geometry, eligibility, scores or the user's GPX traces. */
const VTTrial=(()=>{
  const {metres,nearest,lerp,kinds}=typeof module!=='undefined'?require('./network'):VTNetwork;
  const cell=x=>Math.floor(x/60);
  const radius=8,cos=Math.cos(Math.PI/8);
  function compare(path){
    if(path.kind!==3||!path.rating)return null;
    const {base,space,road,score}=path.rating;
    // Dedicated bike paths and painted lanes use the same width thresholds.
    const after=kinds[2].base+space+road;
    return {before:score,after,gain:kinds[2].base-base};
  }
  function index(paths){
    const grid=new Map(),cache=new WeakMap();
    for(const p of paths){
      if(p.kind!==3)continue;
      for(let j=1;j<p.points.length;j++){
        const a=p.points[j-1],b=p.points[j],x=b[0]-a[0],y=b[1]-a[1],m=Math.hypot(x,y);
        if(!m)continue;
        const edge={p,a,b,ux:x/m,uy:y/m};
        for(let i=cell(Math.min(a[0],b[0])-radius);i<=cell(Math.max(a[0],b[0])+radius);i++)
          for(let k=cell(Math.min(a[1],b[1])-radius);k<=cell(Math.max(a[1],b[1])+radius);k++){
            const id=i*10000+k;
            if(!grid.has(id))grid.set(id,[]);
            grid.get(id).push(edge);
          }
      }
    }
    function match(pt,dx,dy){
      const candidates=new Map();
      for(const {p,a,b,ux,uy} of grid.get(cell(pt[0])*10000+cell(pt[1]))||[]){
        if(Math.abs(ux*dx+uy*dy)<cos)continue;
        const {t,d}=nearest(pt,a,b);
        if(d>radius||t===0||t===1)continue;
        const q=lerp(a,b,t);
        // Right of travel, regardless of the order of municipal vertices.
        // Permit a metre of digitizing error for a line directly on the edge.
        if((q[0]-pt[0])*dy-(q[1]-pt[1])*dx< -1)continue;
        if(d<(candidates.get(p)?.d??Infinity))candidates.set(p,{p,d,q});
      }
      const [first,second]=[...candidates.values()].sort((a,b)=>a.d-b.d);
      if(second&&second.d-first.d<1.5)return null;
      return first;
    }
    // Only count continuous aligned runs of at least 25 route metres, sampled
    // separately within each already-classified painted span. Leave gaps intact.
    return function overlaps(route){
      if(cache.has(route))return cache.get(route);
      const result=new Map(),{spans,offsets}=route.infra;
      function save(run){
        if(!run||run.end-run.start<25-1e-6)return;
        const {p,start,end,samples}=run;
        const hit=result.get(p)||{p,meters:0,runs:[]};
        const q=samples[Math.floor(samples.length/2)];
        const at=[q[0]/78000-76,q[1]/111195+45.35];
        hit.runs.push({start,end,at});
        hit.meters+=end-start;
        if(!hit.longest||end-start>hit.longest.end-hit.longest.start)hit.longest=hit.runs.at(-1);
        result.set(p,hit);
      }
      for(const span of spans){
        if(span.kind!==1)continue;
        let run=null;
        for(let j=span.from;j<span.to;j++){
          const a=metres(route.coordinates[j]),b=metres(route.coordinates[j+1]);
          const x=b[0]-a[0],y=b[1]-a[1],m=Math.hypot(x,y);
          if(!m)continue;
          const n=Math.ceil(m/5),step=(offsets[j+1]-offsets[j])/n;
          for(let i=0;i<n;i++){
            const hit=match(lerp(a,b,(i+.5)/n),x/m,y/m);
            if(hit?.p!==run?.p){
              save(run);
              run=hit?{p:hit.p,start:offsets[j]+step*i,samples:[]}:null;
            }
            if(run){run.end=offsets[j]+step*(i+1);run.samples.push(hit.q)}
          }
        }
        save(run);
      }
      cache.set(route,result);
      return result;
    };
  }
  // Rank individual changes within the chosen trip. Never substitute an
  // alternative trip or combine separate projects into one improvement.
  function options(route,overlaps){
    if(!route||!overlaps)return [];
    return [...overlaps(route).values()].sort((a,b)=>b.meters-a.meters||a.runs[0].start-b.runs[0].start);
  }
  return {compare,index,options};
})();
if(typeof module!=='undefined')module.exports=VTTrial;
