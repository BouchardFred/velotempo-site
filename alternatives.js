/* Search a few plausible corridors. Only the bicycle router supplies route geometry. */
const VTAlternatives = (() => {
  'use strict';
  const corridors = [
    {lat:45.46721, lon:-75.69943, name:'Saint-Antoine'},
    {lat:45.46330, lon:-75.68218, name:'Jacques-Cartier'},
    {lat:45.46294, lon:-75.72570, name:'Lac-Leamy'}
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
    let same = 0;
    for(let i=0;i<n;i++) {
      if(near(b,a.at((i+.5)/n),32)) same++;
    }
    return same/n >= .85;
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

  function general(line,inverse) {
    const offset=Math.min(1100,Math.max(100,line.length*.115));
    const points=[];
    for(const [f,side] of [[.45,1],[.55,-1],[.68,1.35]]) {
      const p=line.at(f), a=line.at(f-.13), b=line.at(f+.13);
      const d=dist(a,b);
      if (d<1) continue;
      points.push(inverse([p[0]-(b[1]-a[1])*offset*side/d,
                           p[1]+(b[0]-a[0])*offset*side/d]));
    }
    return points;
  }

  async function expand(start,end,baseline,lang='en',signal) {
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
      if (kept.length===3) break;
    }
    if (!kept.length) return [];
    if (kept.length<3 && paths[0].length>=300) {
      const probes = [...specials,...general(paths[0],inverse)];
      let attempts=0;
      for(const via of probes) {
        if(attempts===3 || kept.length===3) break;
        const p=project([via.lon,via.lat]);
        if(paths.some(line=>near(line,p,65))) continue;
        check(signal);
        attempts++;
        try {
          const candidates=await VTRouter.routes(start,end,lang,signal,{lat:via.lat,lon:via.lon});
          check(signal);
          for(const route of candidates) {
            add(route,via);
            if(kept.length===3) break;
          }
        } catch (error) {
          check(signal);
          if (error?.name==='AbortError') throw error;
          // A service outage should not trigger repeated requests or erase the first route.
          break;
        }
      }
    }
    check(signal);
    return VTRouter.labelRoutes(kept);
  }
  return Object.freeze({expand});
})();
globalThis.VTAlternatives = VTAlternatives;
if (typeof module !== 'undefined' && module.exports) module.exports = VTAlternatives;
