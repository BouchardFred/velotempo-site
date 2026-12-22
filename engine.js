/* VéloTempo · classic browser script. No keys or persistent endpoint storage. */
const VTRouter = (() => {
  'use strict';
  const geo = 'https://geolocator.api.geo.ca/';
  // The routed-bike server selects the bicycle profile before OSRM parses the path.
  const osrm = 'https://routing.openstreetmap.de/routed-bike/route/v1/driving/';
  const local = (lat, lon) => lat >= 44.9 && lat <= 45.8 && lon >= -76.4 && lon <= -75.1;
  const hasCity = q => /\b(ottawa|gatineau|hull|aylmer|kanata|nepean|orleans|orléans|qc|on|qu[eé]bec|ontario)\b/i.test(q);
  function numberedMatch(q,name){
    const house=q.match(/^\d+[a-z]?\b/i)?.[0];
    if(!house)return true;
    // A road or bus route numbered 25 is not the house at 25 Rue Laurier.
    const words=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().match(/[a-z0-9]+/g)||[];
    const parts=name.split(',').map(words);
    if(!parts.some(part=>part[0]===house.toLowerCase()))return false;
    const terms=words(q.slice(house.length).replace(/^[,\s]+/,'').split(',')[0])
      .filter(w=>w.length>2&&!hasCity(w)&&!/^(rue|boulevard|boul|blvd|avenue|ave|street|road|chemin|des|les|saint|sainte)$/.test(w));
    return !terms.length||terms.some(t=>parts.flat().some(w=>w.startsWith(t)));
  }
  const next = new Map();
  const abortError = () => new DOMException('Cancelled', 'AbortError');

  function sleep(ms, signal) {
    return new Promise((resolve, reject) => {
      const cancel = () => { clearTimeout(timer); reject(abortError()); };
      const timer = setTimeout(() => {
        signal?.removeEventListener('abort', cancel);
        resolve();
      }, ms);
      signal?.addEventListener('abort', cancel, { once: true });
    });
  }

  async function request(provider, url, signal) {
    // Recheck after each wake, so queued searches never burst after a suspended tab.
    for (;;) {
      if (signal?.aborted) throw abortError();
      const wait = (next.get(provider) || 0) - Date.now();
      if (wait <= 0) break;
      await sleep(wait, signal);
    }
    next.set(provider, Date.now() + 1100);
    const controller = new AbortController();
    const cancel = () => controller.abort();
    signal?.addEventListener('abort', cancel, { once: true });
    const timeout = setTimeout(cancel, 12000);
    try {
      const response = await fetch(url, {
        signal: controller.signal, credentials: 'omit', referrerPolicy: 'strict-origin'
      });
      if (provider === osrm && response.status === 400) {
        const data = await response.json();
        if (['NoRoute', 'NoSegment', 'NoMatch'].includes(data.code)) return data;
      }
      if (!response.ok) throw new Error('Service HTTP ' + response.status);
      return await response.json();
    } catch (err) {
      if (signal?.aborted) throw abortError();
      if (controller.signal.aborted) throw new DOMException('Service timeout', 'TimeoutError');
      throw err;
    } finally {
      clearTimeout(timeout);
      signal?.removeEventListener('abort', cancel);
    }
  }

  // Return candidates for explicit confirmation. In particular, never snap an
  // unknown home address to the geographic centre of an entire city.
  async function search(query, lang = 'en', signal, preview = false, onGroup) {
    if (signal?.aborted) throw abortError();
    const q = String(query ?? '').trim().replace(/\s+/g, ' ');
    if (!q || q.length > 250) return [];
    const pair = q.replace(/−/g, '-').match(/^([+-]?\d{1,3}(?:[.,]\d+)?)\s*[,; ]\s*([+-]?\d{1,3}(?:[.,]\d+)?)$/);
    if (pair) {
      let [lat, lon] = pair.slice(1).map(v => Number(v.replace(',', '.')));
      if (lat < 0) [lat, lon] = [lon, lat];
      return local(lat, lon) ? [{label: lat.toFixed(5) + ', ' + lon.toFixed(5), lat, lon}] : [];
    }
    if (!/[a-zÀ-ÿ]/i.test(q)) return [];
    // Suggestions supply city hints progressively. Reserve Nominatim for
    // an explicit full search. Both use the same per-tab rate limit.
    const terms = preview || hasCity(q) ? [q] : [q + ', Gatineau', q + ', Ottawa'];
    const results = await Promise.allSettled(terms.map(async term => {
      const params = new URLSearchParams({q: term, lang: lang.startsWith('fr') ? 'fr' : 'en',
        keys: preview ? 'locate,geonames' : 'nominatim,locate,geonames'});
      const data = await request(geo, geo + '?' + params, signal);
      if (!Array.isArray(data)) throw new Error('Unexpected geocoder response');
      const hits = [];
      for (const item of data) {
        const lat = Number(item?.lat), lon = Number(item?.lng);
        if (!local(lat, lon) || typeof item.name !== 'string' || !item.name.trim()) continue;
        const name = item.name.trim();
        if (/^(gatineau|ottawa)(,|$)/i.test(name) && !/^(gatineau|ottawa)(,|$)/i.test(q)) continue;
        if (!numberedMatch(q,name)) continue;
        const province = typeof item.province === 'string' ? item.province.trim() : '';
        const label = province && !name.toLowerCase().includes(province.toLowerCase())
          ? name + ', ' + province : name;
        // At Cook and Boisvert the intersection result falls on Cook just
        // before the junction. Route to the shared OSM node 413756166 so
        // OSRM returns the whole edge. Only match the reviewed location.
        const cookBoisvert = item.key === 'locate' && item.category === 'Intersection' &&
          /^Chemin Cook & Rue Boisvert, Gatineau, Qu[eé]bec$/.test(name) &&
          lat.toFixed(6) === '45.452775' && lon.toFixed(6) === '-75.877610';
        hits.push(cookBoisvert ? {label, lat:45.452796, lon:-75.877565} : {label, lat, lon});
      }
      // Let the rider choose while the other city is still being checked.
      if (!signal?.aborted && hits.length) onGroup?.(hits);
      return hits;
    }));
    if (signal?.aborted) throw abortError();
    const groups = results.filter(r => r.status === 'fulfilled').map(r => r.value);
    const failed = results.find(r => r.status === 'rejected');
    if (failed && !groups.some(hits => hits.length)) throw failed.reason;
    const unique = [];
    const key = name => name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
    for (let i = 0; i < Math.max(...groups.map(g => g.length)); i++) {
      for (const hits of groups) {
        const hit = hits[i];
        if (hit && !unique.some(p => {
          const dy = Math.abs(p.lat-hit.lat), dx = Math.abs(p.lon-hit.lon);
          return dy < .00012 && dx < .00018 || (key(p.label) === key(hit.label) && dy < .0012 && dx < .0018);
        })) {
          unique.push(hit);
          if (unique.length === 5) return unique;
        }
      }
    }
    return unique;
  }

  function distinct(routes) {
    const kept = [], shapes = [];
    for (const route of routes) {
      const c = route?.geometry?.coordinates;
      if (!Array.isArray(c) || c.length < 2 || !c.every(p => Array.isArray(p) &&
        Number.isFinite(p[0]) && Number.isFinite(p[1]) && Math.abs(p[1]) <= 90 && Math.abs(p[0]) <= 180) ||
        !Number.isFinite(route.duration) || route.duration <= 0 ||
        !Number.isFinite(route.distance) || route.distance <= 0) continue;
      // Ignore alternatives differing only in rounding or a handful of vertices.
      const shape = new Set(c.map(([lon,lat]) => lon.toFixed(4) + ',' + lat.toFixed(4)));
      if (shapes.some(prev => {
        let overlap = 0;
        for (const p of shape) if (prev.has(p)) overlap++;
        return overlap / Math.max(shape.size, prev.size) >= .95;
      })) continue;
      shapes.push(shape);
      const steps = (route.legs || []).flatMap(l => l.steps || []).map(s => ({
        name: String(s.name || '').trim(), meters: Number(s.distance) || 0,
        type: s.maneuver?.type || '', modifier: s.maneuver?.modifier || ''
      }));
      kept.push({coordinates:c, meters:route.distance, seconds:route.duration, via:'', steps});
      if (kept.length === 5) break;
    }
    if (routes.length && !kept.length) throw new Error('Malformed route geometry');
    return labelRoutes(kept);
  }

  function labelRoutes(kept) {
    const names = new Set();
    // Prefer long named sections that distinguish one candidate from the others.
    for (const r of kept) {
      const distances = new Map();
      for (const s of r.steps) if (s.name && s.meters > 0) {
        distances.set(s.name, (distances.get(s.name) || 0) + s.meters);
      }
      let best = 0;
      r.via = '';
      for (const [name, meters] of distances) {
        if (names.has(name)) continue;
        const count = kept.filter(k => k.steps.some(s => s.name === name && s.meters > 0)).length;
        const score = meters / (count * count);
        if (score > best) { r.via = name; best = score; }
      }
      if (r.via) names.add(r.via);
    }
    return kept;
  }

  // The foot and car profiles exist only for the Daredevil pick (extremes.js).
  // Every profile shares the bicycle server's rate limit.
  // viaPoint is one point, or a list of points to pass in order. A point with
  // a radius (metres) snaps only that close: sidepath.js places points on a
  // path a few metres from the street it follows.
  async function routes(start, end, lang = 'en', signal, viaPoint = null, profile = 'bike') {
    if (signal?.aborted) throw abortError();
    const vias = Array.isArray(viaPoint) ? viaPoint : viaPoint ? [viaPoint] : [];
    const requested = [start, ...vias, end];
    if (!requested.every(p => p && Number.isFinite(p.lat) && Number.isFinite(p.lon) && local(p.lat,p.lon))) return [];
    const points = requested.map(p => p.lon.toFixed(6) + ',' + p.lat.toFixed(6));
    if (new Set(points).size !== requested.length) return [];
    // Restrict road snapping to avoid silently routing from a distant access point.
    // Keep the existing two native alternatives request. Additional candidates
    // come from rate-limited via requests, even on hosts with a low native cap.
    const alternatives = vias.length ? 'false' : '2';
    if (!['bike','foot','car'].includes(profile)) throw new Error('Unknown profile');
    const base = profile === 'bike' ? osrm : osrm.replace('routed-bike', 'routed-' + profile);
    const url = base + points.join(';') + '?alternatives=' + alternatives +
      '&overview=full&geometries=geojson&steps=true&radiuses=' + requested.map(p => String(p.radius || 250)).join(';');
    const data = await request(osrm, url, signal);
    if (['NoRoute', 'NoSegment'].includes(data?.code)) return [];
    if (data?.code !== 'Ok' || !Array.isArray(data.routes)) throw new Error('Unexpected routing response');
    // Keep OSRM maneuver codes in their original language for UI localization.
    return distinct(data.routes);
  }

  // For "Fix this" (fix.js). The service takes at most ten points at a time.
  // Returns the streets and paths under a line of [lon,lat,metres] points
  // (how far each may be from the street, 15 m if not given) as
  // {coordinates, steps:[{name,coordinates}]}, or null when it finds none, or
  // only pieces of the line.
  async function follow(points, signal) {
    const url = osrm.replace('/route/', '/match/') + points.map(p => p.slice(0,2).map(v => v.toFixed(6)).join()).join(';') +
      '?overview=full&geometries=geojson&steps=true&waypoints=0;' + (points.length-1) +
      '&radiuses=' + points.map(p => p[2] || 15).join(';');
    const data = await request(osrm, url, signal);
    if (data?.code !== 'Ok' || data.matchings?.length !== 1 || data.tracepoints?.some(t => !t)) return null;
    const [m] = data.matchings;
    return {coordinates: m.geometry.coordinates, steps: m.legs.flatMap(l => l.steps).map(s =>
      ({name: String(s.name || '').trim(), coordinates: s.geometry.coordinates}))};
  }
  // The streets and paths nearest to a point, closest first.
  async function nearest([lon,lat], signal) {
    const data = await request(osrm, osrm.replace('/route/', '/nearest/') + lon.toFixed(6) + ',' + lat.toFixed(6) + '?number=20', signal);
    return (data?.waypoints || []).map(w => ({name: String(w.name || '').trim(), at: w.location, meters: w.distance}));
  }

  const suggest = (query, lang, signal) => search(query, lang, signal, true);
  return Object.freeze({search, suggest, hasCity, routes, labelRoutes, follow, nearest});
})();
globalThis.VTRouter = VTRouter;
if (typeof module !== 'undefined' && module.exports) module.exports = VTRouter;
