/* VéloTempo • local GPX reader. Never sends or stores a track. */
const VTGPX = (() => {
  'use strict';
  const MAX_CHARS = 12 * 1024 * 1024, MAX_POINTS = 100000;
  const R = 6371008.8, RAD = Math.PI / 180, TRIM = 500;
  const fail = code => { throw new Error(code); };
  const valid = p => p && Number.isFinite(p.lat) && Math.abs(p.lat) <= 90 &&
    Number.isFinite(p.lon) && Math.abs(p.lon) <= 180;

  // Require an explicit timezone so the result doesn't depend on the viewer's clock.
  function timestamp(value) {
    const m = /^(\d{4}-\d\d-\d\d)T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.exec(value);
    if (!m) return null;
    const t = Date.parse(value);
    if (!Number.isFinite(t) || new Date(m[1]).toISOString().slice(0,10) !== m[1]) return null;
    return t / 1000;
  }

  function parse(text) {
    if (typeof text !== 'string' || !text.length || text.length > MAX_CHARS ||
        /<!\s*(?:DOCTYPE|ENTITY)\b/i.test(text) || typeof DOMParser === 'undefined') fail('invalid');
    const xml = new DOMParser().parseFromString(text, 'application/xml');
    const root = xml.documentElement;
    if (!root || root.localName !== 'gpx' || xml.doctype ||
        xml.getElementsByTagNameNS('*','parsererror').length) fail('invalid');
    const same = (node, name) => node.localName === name && node.namespaceURI === root.namespaceURI;
    const segments = [];
    let count = 0;
    for (const track of root.children) {
      if (!same(track,'trk')) continue;
      for (const seg of track.children) {
        if (!same(seg,'trkseg')) continue;
        const points = [];
        for (const pt of seg.children) {
          if (!same(pt,'trkpt')) continue;
          if (++count > MAX_POINTS) fail('invalid');
          const lat = pt.getAttribute('lat')?.trim(), lon = pt.getAttribute('lon')?.trim();
          if (!lat || !lon) fail('invalid');
          const p = {lat:Number(lat), lon:Number(lon), t:null};
          if (!valid(p)) fail('invalid');
          let badFix = false;
          for (const tag of pt.children) {
            if (same(tag,'time')) p.t = timestamp(tag.textContent.trim());
            if (same(tag,'fix') && tag.textContent.trim() === 'none') badFix = true;
            if (same(tag,'hdop') && Number(tag.textContent) > 10) badFix = true;
          }
          // Preserve unusable samples as breaks instead of bridging over them.
          if (badFix) p.t = null;
          points.push(p);
        }
        if (points.length) segments.push(points);
      }
    }
    if (count < 2) fail('invalid');
    return segments;
  }

  function distance(a,b) {
    const h = Math.sin((b.lat-a.lat)*RAD/2)**2 + Math.cos(a.lat*RAD) *
      Math.cos(b.lat*RAD) * Math.sin((b.lon-a.lon)*RAD/2)**2;
    return 2*R*Math.asin(Math.sqrt(Math.min(1,h)));
  }

  function bearing(a,b) {
    const d = (b.lon-a.lon)*RAD, lat = a.lat*RAD, end = b.lat*RAD;
    return Math.atan2(Math.sin(d)*Math.cos(end),
      Math.cos(lat)*Math.sin(end)-Math.sin(lat)*Math.cos(end)*Math.cos(d));
  }

  // Remove a radius even when a single interval cuts across the disk and both
  // endpoints lie outside. Distances along the short great-circle arc are metres.
  function outside(ranges, a, b, length, centre) {
    const d = distance(a,centre);
    if (d >= TRIM + length) return ranges;
    if (d + length <= TRIM) return [];
    const x = Math.cos(d/R), y = Math.sin(d/R)*Math.cos(bearing(a,centre)-bearing(a,b));
    const ratio = Math.cos(TRIM/R)/Math.hypot(x,y);
    if (ratio >= 1) return ranges;
    const middle = R*Math.atan2(y,x), half = R*Math.acos(ratio);
    const low = middle-half, high = middle+half;
    const result = [];
    for (const [u,v] of ranges) {
      if (low > u) result.push([u,Math.min(v,low)]);
      if (high < v) result.push([Math.max(u,high),v]);
    }
    return result;
  }

  function measure(segments,retain) {
    if (!Array.isArray(segments)) fail('invalid');
    let count = 0, first, last, full = 0, elapsedSec = 0, excluded = 0;
    const intervals = [];
    for (const points of segments) {
      if (!Array.isArray(points) || (count += points.length) > MAX_POINTS) fail('invalid');
      if (!points.length) continue;
      if (first) excluded++; // no inferred travel or time between track segments
      first ??= points[0];
      last = points[points.length - 1];
      for (let i=1; i<points.length; i++) {
        const a = points[i-1], b = points[i];
        if (!valid(a) || !valid(b) || !Number.isFinite(a.t) || !Number.isFinite(b.t)) {
          excluded++; continue;
        }
        const dt = b.t - a.t;
        const length = distance(a,b);
        if (dt <= 0 || dt > 60 || length*3.6 > 70*dt + 1e-7) {
          excluded++; continue;
        }
        intervals.push({a,b,dt,length,offset:full});
        full += length;
        elapsedSec += dt;
      }
    }
    if (count < 2 || !valid(first) || !valid(last)) fail('invalid');
    if (!intervals.length) fail('time');
    let kept = 0, seconds = 0, slowSec = 0;
    for (const {a,b,dt,length,offset} of intervals) {
      if (offset + length <= TRIM || offset >= full-TRIM) continue;
      if (!length) {
        if (distance(a,first) > TRIM && distance(a,last) > TRIM) {
          seconds += dt;
          slowSec += dt;
        }
        continue;
      }
      let ranges = [[Math.max(0,TRIM-offset), Math.min(length,full-TRIM-offset)]];
      for (const centre of [first,last]) ranges = outside(ranges,a,b,length,centre);
      for (const [u,v] of ranges) {
        const time = dt*(v-u)/length;
        if(retain&&v>u){
          const point=m=>[a.lon+(b.lon-a.lon)*m/length,a.lat+(b.lat-a.lat)*m/length];
          retain(point(u),point(v),a,b,u===0,v===length);
        }
        kept += v-u;
        seconds += time;
        if (length*3.6 <= 3*dt + 1e-7) slowSec += time;
      }
    }
    if (kept < 500-1e-4 || seconds <= 0) fail('short');
    // Whole-ride values include only valid intervals. Low motion is descriptive,
    // with no inferred signals, stops, incidents, street names or locations.
    return {fullKm:full/1000, elapsedSec, km:kept/1000, seconds, slowSec, excluded};
  }
  // Only the retained pieces may be drawn. Never bridge a recording gap
  // or rejoin two clipped intervals through an endpoint's privacy radius.
  function trace(segments){
    const lines=[];
    let last;
    const metrics=measure(segments,(p,q,a,b,starts,ends)=>{
      if(last===a&&starts)lines.at(-1).push(q);
      else lines.push([p,q]);
      last=ends?b:null;
    });
    return {...metrics,lines};
  }
  // Public examples only. Sample along the saved geometry at 4.5 m/s.
  // A long edge is not a recording gap. Never resample a rider's GPX.
  function simulate(coordinates){
    const [lon,lat]=coordinates[0];
    const points=[{lon,lat,t:0}];
    for(const [lon,lat] of coordinates.slice(1)){
      const a=points.at(-1),length=distance(a,{lon,lat});
      const count=Math.ceil(length/180);
      for(let j=1;j<=count;j++){
        const f=j/count;
        points.push({lon:a.lon+f*(lon-a.lon),lat:a.lat+f*(lat-a.lat),t:a.t+length*f/4.5});
      }
    }
    return trace([points]);
  }
  // Keep the comparison limited to retained intervals. Missing intervals
  // can make a shorter recording look like a faster ride.
  function compare(a,b){
    if(a.excluded||b.excluded)return null;
    return {km:b.km-a.km,seconds:b.seconds-a.seconds};
  }
  return Object.freeze({parse,measure,trace,simulate,compare});
})();
globalThis.VTGPX = VTGPX;
if (typeof module !== 'undefined' && module.exports) module.exports = VTGPX;
