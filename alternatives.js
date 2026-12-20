/* Search a few plausible corridors. Only the bicycle router supplies route geometry. */
const VTAlternatives = (() => {
  'use strict';
  const limit=5, maxProbes=7;
  const corridors = [
    {lat:45.46721, lon:-75.69943, name:'Saint-Antoine'},
    // Through path on the saved public trace, beyond the short out-and-back.
    {lat:45.462239, lon:-75.683728, name:'Jacques-Cartier'},
    {lat:45.46294, lon:-75.72570, name:'Lac-Leamy'}
  ];
  // Through vertices in the published cycling data. Try the Rapibus path
  // near Montclair, the Paiement path and the Portage approach before guessing
  // lateral offsets. Only the router's actual steps may name these alternatives.
  const crossings=[
    {lat:45.444523,lon:-75.727337},
    {lat:45.480237,lon:-75.673762},
    {lat:45.423127,lon:-75.713769}
  ];
  const east = p => p.lon > -75.71 && p.lat > 45.474;
  const south = p => p.lat < 45.452;
  const check = signal => {
    if (signal?.aborted) throw new DOMException('Cancelled','AbortError');
  };
  const dist = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
  const mix = (a,b,t) => [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t];

  // Local metre coordinates. Compare distance along the path, not the number
  // of vertices supplied by the router (a straight street may have very few).
  function shape(route, project) {
    const points = route.coordinates.map(project);
    const lengths = [0];
    for (let i=1;i<points.length;i++) lengths.push(lengths[i-1]+dist(points[i-1],points[i]));
    const length = lengths[lengths.length-1];
    if (!(length>0)) return null;
    const at = fraction => {
      const target = length*Math.min(1,Math.max(0,fraction));
      let lo=0, hi=lengths.length-1;
      while (lo+1<hi) {
        const mid=(lo+hi)>>1;
        if (lengths[mid] < target) lo=mid; else hi=mid;
      }
      return mix(points[lo],points[hi],(target-lengths[lo])/(lengths[hi]-lengths[lo]||1));
    };
    const n = Math.min(4000, Math.max(16, Math.ceil(length/16)));
    const samples = Array.from({length:n+1},(_,i)=>at(i/n));
    return {length,at,samples};
  }

  function near(line, p, radius) {
    const step = line.length/(line.samples.length-1);
    const r2 = radius*radius+step*step/4;
    return line.samples.some(q => (q[0]-p[0])**2+(q[1]-p[1])**2 <= r2);
  }
  function overlaps(a,b) {
    // At most 200 evenly distributed probes per direction.
    const n = Math.min(a.samples.length,200);
    // A shared bridge can leave two genuinely different approaches with
    // over 85% in common. Count a continuous bypass, never scattered noise.
    let same=0,run=0,longest=0;
    for(let i=0;i<n;i++) {
      if(near(b,a.at((i+.5)/n),32)){same++;run=0}
      else longest=Math.max(longest,++run);
    }
    return same/n>=.95 || (same/n>=.85 && longest*a.length/n<600);
  }

  function doublesBack(line) {
    // Returning to the same small area after a material excursion usually means
    // the via point forced a loop or an out-and-back. A spatial hash keeps this linear.
    const seen = new Map(), step = line.length/(line.samples.length-1);
    const width = Math.max(14,step*.65);
    for (let i=0;i<line.samples.length;i++) {
      const p=line.samples[i], x=Math.floor(p[0]/width), y=Math.floor(p[1]/width);
      for (let u=x-1;u<=x+1;u++) for(let v=y-1;v<=y+1;v++) {
        const prev = seen.get(u+','+v);
        if (prev && prev.some(j=>(i-j)*step>=75 && dist(line.samples[j],p)<=width)) return true;
      }
      const key=x+','+y;
      if (!seen.has(key)) seen.set(key,[]);
      seen.get(key).push(i);
    }
    return false;
  }

  // A lateral offset can land in water or on a dead end. Prefer a nearby
  // mapped cycling segment running roughly along the ride. The router still
  // decides access and the complete path. No new data download is needed.
  function onPath(target,dx,dy,radius,network,project){
    let best=target,score=radius;
    for(const path of network){
      if(path.group>2||path.length<50)continue;
      let a=project(path.coordinates[0]);
      for(let i=1;i<path.coordinates.length;i++){
        const b=project(path.coordinates[i]),u=b[0]-a[0],v=b[1]-a[1];
        const length=Math.hypot(u,v),alignment=Math.abs(u*dx+v*dy)/length;
        if(length&&alignment>.6){
          const t=((target[0]-a[0])*u+(target[1]-a[1])*v)/(length*length);
          const p=mix(a,b,Math.min(1,Math.max(0,t)));
          const cost=dist(target,p)+radius*((1-alignment)*.5+path.group*.08);
          if(cost<score){best=p;score=cost}
        }
        a=b;
      }
    }
    return best;
  }
  function* general(line,inverse,network,project) {
    const offset=Math.min(1100,Math.max(100,line.length*.115));
    for(const [f,side] of [[.42,1],[.58,-1],[.68,1.35],[.32,-1.35],[.5,1.9],[.5,-1.9],[.26,.85],[.74,-.85]]) {
      const p=line.at(f), a=line.at(f-.13), b=line.at(f+.13);
      const d=dist(a,b);
      if (d<1) continue;
      const dx=(b[0]-a[0])/d,dy=(b[1]-a[1])/d;
      const target=[p[0]-dy*offset*side,p[1]+dx*offset*side];
      yield inverse(onPath(target,dx,dy,offset*.6,network,project));
    }
  }

  // pool, when given, receives every valid candidate the router returned,
  // including those too similar or too long to rank (see extremes.js).
  async function expand(start,end,baseline,lang='en',signal,network=[],progress,pool) {
    check(signal);
    if (!baseline.length) return [];
    const dy=111195, dx=dy*Math.cos((start.lat+end.lat)*Math.PI/360);
    const project=([lon,lat])=>[(lon-start.lon)*dx,(lat-start.lat)*dy];
    const inverse=([x,y])=>({lon:x/dx+start.lon,lat:y/dy+start.lat});
    const specials = east(start)&&south(end) || east(end)&&south(start) ? corridors : [];
    const kept=[], paths=[];
    function add(route,via) {
      if (!Array.isArray(route?.coordinates) || !(route.meters>0)) return;
      const line=shape(route,project);
      if (!line) return;
      pool?.push({...route,steps:route.steps||[],router:'bike'});
      if (paths.length) {
        const ref=paths[0];
        if (route.meters>kept[0].meters*1.65 || line.length>ref.length*1.65 ||
            dist(line.at(0),ref.at(0))>260 || dist(line.at(1),ref.at(1))>260 ||
            doublesBack(line) || paths.some(p=>overlaps(line,p)||overlaps(p,line))) return;
      }
      const copy={...route,steps:route.steps || []};
      // Never infer a corridor from an arbitrary offset or from a distant snap.
      const candidate = via ? (via.name ? [via] : []) : specials;
      for(const c of candidate) {
        if (!near(line,project([c.lon,c.lat]),65)) continue;
        if (c.name==='Saint-Antoine' &&
            !copy.steps.some(s=>/\b(?:saint|st)[.\s‐‑–-]*antoine\b/i.test(s.name))) continue;
        copy.corridor=c.name;
        break;
      }
      paths.push(line);
      kept.push(copy);
    }
    for (const route of baseline) {
      add(route);
      if (kept.length===limit) break;
    }
    if (!kept.length) return [];
    if (kept.length<limit && paths[0].length>=300) {
      function* probes(){
        yield* specials;
        if(specials.length)yield* crossings;
        yield* general(paths[0],inverse,network,project);
      }
      const tried=[];
      const [a,b]=[paths[0].at(0),paths[0].at(1)];
      const budget=paths[0].length<3000?5:maxProbes;
      for(const via of probes()) {
        const p=project([via.lon,via.lat]);
        if(dist(a,p)+dist(p,b)>paths[0].length*1.65||
           tried.some(q=>dist(p,q)<75)||paths.some(line=>near(line,p,65)))continue;
        check(signal);
        tried.push(p);
        progress?.(kept.length);
        try {
          const candidates=await VTRouter.routes(start,end,lang,signal,{lat:via.lat,lon:via.lon});
          check(signal);
          for(const route of candidates) {
            add(route,via);
            if(kept.length===limit) break;
          }
        } catch (error) {
          check(signal);
          if (error?.name==='AbortError') throw error;
          // A service outage should not trigger repeated requests or erase the first route.
          break;
        }
        if(tried.length===budget || kept.length===limit)break;
      }
    }
    check(signal);
    return VTRouter.labelRoutes(kept);
  }
  return Object.freeze({expand,limit});
})();
globalThis.VTAlternatives = VTAlternatives;
if (typeof module !== 'undefined' && module.exports) module.exports = VTAlternatives;
