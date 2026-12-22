/* Search a few plausible corridors. Only the bicycle router supplies route geometry. */
const VTAlternatives = (() => {
  'use strict';
  const limit=5, maxProbes=7;
  const corridors = [
    {lat:45.46721, lon:-75.69943, name:'Saint-Antoine'},
    // Through path on the saved public trace, beyond the short out-and-back.
    // From Montée Paiement, a paved path runs past the Tecumseh golf course to
    // rue Jacques-Cartier (OSM 162964630, 1333653013, 428762574). The router
    // alone takes boulevard de la Cité, in traffic, to save two minutes.
    // Points are listed north to south.
    {lat:45.462239, lon:-75.683728, name:'Jacques-Cartier',
      through:[{lat:45.480237,lon:-75.673762,radius:15},{lat:45.4670725,lon:-75.6785323,radius:15}],
      // Toward la Gappe and boulevard de l'Hôpital, paths run beside Maloney,
      // la Cité and la Gappe (OSM 808895327, 1017495154, 260000001). Going
      // north, the router alone rides Maloney in traffic to save two minutes.
      gappe:[{lat:45.4836805,lon:-75.6831647,radius:15},{lat:45.4818451,lon:-75.6806123,radius:15},{lat:45.4832464,lon:-75.674509,radius:15}]},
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
  // For these exact pairs of route endpoints, try existing OSM vertices
  // before lateral offsets. An offset can split an otherwise known edge.
  // Each entry is [first endpoint, last endpoint, ...vias] in lon/lat order.
  const localOptions=[
    // Citadelle, Hautes-Plaines to the loop. Probe Chaumont at node
    // 288366179 to keep the edge to 13946705661 intact both ways.
    [[-75.756733,45.471385],[-75.762186,45.475961],[-75.758784,45.473245]],
    // Rue du Verger, Front to the west carriageway of Wilfrid-Lavigne.
    // Use Pivoines node 1377754971 to avoid splitting its long approach.
    [[-75.857052,45.412818],[-75.839471,45.413294],[-75.845579,45.411466]],
    // Grimes from the Aylmer signal to the northeast bend. Route the
    // western alternative through 244202823 to keep the long edge intact.
    [[-75.818411,45.396832],[-75.819228,45.403150],[-75.820646,45.402919]],
    // Rue des Écureuils from Perry to either park entrance. The northwest
    // bend (618491496) keeps the west leg intact in both directions.
    [[-75.883386,45.454139],[-75.878748,45.458282],[-75.881335,45.458884]],
    [[-75.883386,45.454139],[-75.878802,45.458754],[-75.881335,45.458884]],
    // Chauret bend, node 562911968, between Maloney and Mineault.
    [[-75.541052,45.510044],[-75.528729,45.518506],[-75.541341,45.516317]],
    // Southern Bourdon–Beauchastel junction, node 563280843.
    [[-75.733183,45.509421],[-75.732926,45.514723],[-75.735002,45.508521]],
    // Stay on Auvergne at Touraine (485197310) instead of turning onto Flandres.
    [[-75.727252,45.472937],[-75.714185,45.474646],[-75.720597,45.478832]],
    // Between the ends of Grande Allée, keep the des Saisons option on
    // node 618491468 at des Chevreuils to avoid splitting the return leg.
    [[-75.888707,45.451913],[-75.887254,45.465030],[-75.886151,45.455598]],
    // The same trip via Perry and du Ravin, node 618491471.
    [[-75.888707,45.451913],[-75.887254,45.465030],[-75.884369,45.462338]],
    // Rue des Saisons from Grande Allée to Baillie. The western option
    // stays on Grande Allée at 1038710495. On Perry a single via can
    // double back, so request both ends from des Chevreuils to Baillie.
    [[-75.888915,45.453760],[-75.887452,45.466832],[-75.889392,45.457911]],
    [[-75.888915,45.453760],[-75.887452,45.466832],[-75.883575,45.455719],[-75.884879,45.467024]],
    // Lafrance, Saint-René Ouest to the north side of La Vérendrye.
    // Keep the four alternatives on existing vertices in either direction.
    // Guimond at Sylvestre (495840517) and the Hébert bend (495840585).
    [[-75.666729,45.491154],[-75.667820,45.497164],[-75.668174,45.492759]],
    [[-75.666729,45.491154],[-75.667820,45.497164],[-75.665916,45.494775]],
    // Antoine (1751865362) and Mercier (1751870320).
    [[-75.666729,45.491154],[-75.667820,45.497164],[-75.669454,45.494574]],
    [[-75.666729,45.491154],[-75.667820,45.497164],[-75.664898,45.494855]]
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

  const samePoint=(a,b)=>a[0]===b[0] && a[1]===b[1];
  // A via snapped onto an existing edge can split one exact infrastructure
  // lookup into two unknowns. Discard only the duplicate, never splice a route.
  function splitsEdge(original,probe,project) {
    const a=original.coordinates,b=probe.coordinates;
    if (b.length!==a.length+1 || Math.abs(original.meters-probe.meters)>.2) return false;
    const i=a.findIndex((p,j)=>!samePoint(p,b[j]));
    if (i<1) return false;
    for (let j=i;j<a.length;j++) if (!samePoint(a[j],b[j+1])) return false;
    const u=project(a[i-1]), v=project(a[i]), p=project(b[i]);
    const x=v[0]-u[0], y=v[1]-u[1];
    const t=((p[0]-u[0])*x+(p[1]-u[1])*y)/(x*x+y*y);
    // Allow for six-decimal rounding of the inserted coordinate only.
    return t>0 && t<1 && dist(p,mix(u,v,t))<=.15;
  }

  // The pool also gets nearby and long through routes for the special picks.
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
      // Automatic probes can also force a trip down a driveway and straight back.
      if (via && (kept.some(r=>splitsEdge(r,route,project)) ||
          route.coordinates.some((p,i,c)=>i>=2 && samePoint(p,c[i-2]) && !samePoint(p,c[i-1])))) return;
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
        // The path past the golf course takes the name from a street version.
        if(Array.isArray(c))for(const r of kept)if(r.corridor===c.name)delete r.corridor;
        copy.corridor=c.name;
        // Later requests for this route must still pass through these.
        if(Array.isArray(c))copy.through=c.map(({lat,lon})=>[lon,lat]);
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
        for(const c of specials){
          if(c.through){
            const north=start.lat>end.lat?start:end;
            const all=north.lon<-75.6845&&north.lat>45.4815?[...c.gappe,...c.through]:c.through;
            const way=start.lat>end.lat?all:all.slice().reverse();
            const direct=dist(a,project([c.lon,c.lat]))+dist(project([c.lon,c.lat]),b);
            const long=[a,...way.map(p=>project([p.lon,p.lat])),b].reduce((m,p,i,all)=>i?m+dist(all[i-1],p):0,0);
            // Only for trips that start or end near it; others go straight there.
            if(long<=direct*1.35)yield Object.assign(way.slice(),{name:c.name,lat:c.lat,lon:c.lon});
          }
          yield c;
        }
        if(specials.length)yield* crossings;
        const coords=kept[0].coordinates,first=coords[0],last=coords[coords.length-1];
        for(const [u,v,...vertices] of localOptions){
          if(samePoint(first,v)&&samePoint(last,u))vertices.reverse();
          else if(!samePoint(first,u)||!samePoint(last,v))continue;
          yield vertices.map(([lon,lat])=>({lat,lon,radius:15}));
        }
        yield* general(paths[0],inverse,network,project);
      }
      const tried=[];
      let attempts=0;
      const [a,b]=[paths[0].at(0),paths[0].at(1)];
      const budget=paths[0].length<3000?5:maxProbes;
      for(const via of probes()) {
        const points=Array.isArray(via)?via:[via];
        const projected=points.map(p=>project([p.lon,p.lat]));
        const chain=[a,...projected,b];
        const length=chain.slice(1).reduce((m,p,i)=>m+dist(chain[i],p),0);
        if(length>paths[0].length*1.65||
           projected.some(p=>tried.some(q=>dist(p,q)<75))||
           paths.some(line=>projected.every(p=>near(line,p,65))))continue;
        check(signal);
        tried.push(...projected);
        attempts++;
        progress?.(kept.length);
        try {
          const request=points.map(({lat,lon,radius})=>radius?{lat,lon,radius}:{lat,lon});
          const candidates=await VTRouter.routes(start,end,lang,signal,request.length===1?request[0]:request);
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
        if(attempts===budget || kept.length===limit)break;
      }
    }
    check(signal);
    return VTRouter.labelRoutes(kept);
  }
  return Object.freeze({expand,limit});
})();
globalThis.VTAlternatives = VTAlternatives;
if (typeof module !== 'undefined' && module.exports) module.exports = VTAlternatives;
