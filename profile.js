/* Linear references for the route inspector. All distances are in route metres.
   Street labels are approximate OSRM step names, never evidence for a facility. */
const VTProfile=(()=>{
  // December 2026. Ville de Gatineau, VOIE_PUBLIQUE and PISTE_CYCLABLE
  // (CC BY 4.0), and © OpenStreetMap contributors (ODbL). Notes describe
  // the matched road only. They never change the facility lookup or score.
  const streetsReviewed=[
    {id:'gappe',street:'Boulevard de la Gappe',
      en:['2 westbound lanes · 50 km/h limit','The two-way path runs along the south side.'],
      fr:['2 voies vers l’ouest · Limite de 50 km/h','La piste bidirectionnelle longe le côté sud.'],
      // City roads 10062, 6782, 13575, 6881 and path 115.
      points:[
        [-75.684311,45.483731],[-75.684344,45.48373],[-75.68444,45.483724],[-75.684537,45.483708],
        [-75.684662,45.483677],[-75.684768,45.483632],[-75.684902,45.483564],[-75.685012,45.48349],
        [-75.685082,45.483436],[-75.685154,45.483382],[-75.685236,45.483313],[-75.686018,45.482662],
        [-75.686132,45.482567],[-75.686187,45.482532],[-75.68623,45.482503],[-75.686338,45.482449],
        [-75.68648,45.482388],[-75.686651,45.482338],[-75.686838,45.482305],[-75.687058,45.482285],
        [-75.687633,45.482253],[-75.687724,45.482249],[-75.687884,45.482196]
      ]},
    {id:'greber',street:'Boulevard Gréber',
      en:['3 southbound lanes · 50 km/h limit','The two-way path runs along the east side, across the northbound lanes.'],
      fr:['3 voies vers le sud · Limite de 50 km/h','La piste bidirectionnelle se trouve du côté est, au-delà des voies vers le nord.'],
      // City roads 5394, 5395 and path 286.
      points:[
        [-75.701133,45.478453],[-75.701145,45.478364],[-75.701144,45.478217],[-75.701145,45.47802],
        [-75.701143,45.47789]
      ]}
  ];
  function streetNotes(coords=[]){
    const notes=[];
    // Require the entire directed chain, including every interior point.
    for(let from=0;from<coords.length;from++){
      for(const note of streetsReviewed){
        const {points}=note;
        if(coords[from][0]!==points[0][0]||coords[from][1]!==points[0][1])continue;
        const to=from+points.length-1;
        if(to<coords.length&&points.every(([x,y],j)=>coords[from+j][0]===x&&coords[from+j][1]===y))
          notes.push({...note,from,to});
      }
    }
    return notes;
  }
  function build(route){
    const rows=route.streets || (route.steps||[]).map(s=>[s.meters,s.name]);
    const total=rows.reduce((sum,[m])=>sum+Math.max(0,m),0);
    const streets=[];
    let end=0;
    if(total>0 && Math.abs(total-route.meters)<Math.max(5,route.meters*.02)){
      for(const [m,label] of rows){
        if(!(m>0))continue;
        end+=m*route.meters/total;
        streets.push({end,label});
      }
    }
    const longest=route.infra.totals.map(()=>null);
    for(const s of route.infra.spans){
      if(s.meters>(longest[s.kind]?.meters??0))longest[s.kind]=s;
    }
    return {streets,longest,notes:streetNotes(route.coordinates)};
  }
  function locate(route,metres){
    const {spans,offsets}=route.infra;
    if(!spans.length)return null;
    const distance=Math.max(0,Math.min(route.meters,metres));
    // The boundary belongs to the next stretch, except at the destination.
    const span=spans.find(s=>offsets[s.to]>distance) || spans.at(-1);
    const street=route.profile.streets.find(s=>s.end>distance)||route.profile.streets.at(-1);
    let lo=span.from,hi=span.to;
    while(hi>lo+1){
      const mid=(lo+hi)>>1;
      if(offsets[mid]<=distance)lo=mid;else hi=mid;
    }
    const t=Math.min(1,Math.max(0,(distance-offsets[lo])/(offsets[hi]-offsets[lo]||1)));
    const a=route.coordinates[lo],b=route.coordinates[hi];
    const section=route.infra.sections?.find(s=>s.to>lo);
    const note=route.profile.notes.find(n=>lo>=n.from&&lo<n.to);
    return {distance,span,section,note,street:note?.street||street?.label||'',point:[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]};
  }
  function middle(route,span){return (route.infra.offsets[span.from]+route.infra.offsets[span.to])/2}
  // A prompt for inspection, not a ranking of safety or street conditions.
  // Never merge a crossing or unclassified edge into a known lane gap.
  function reviewPoint(route){
    const longest=route.profile.longest;
    const span=longest[2]||longest[3]||longest[4];
    return span?locate(route,middle(route,span)):null;
  }
  // Project only onto the span that received the click, including on parallel streets.
  function nearest(route,span,point){
    const offsets=route.infra.offsets, scale=Math.cos(point[1]*Math.PI/180);
    let nearest=Infinity,at=offsets[span.from];
    for(let i=span.from;i<span.to;i++){
      const a=route.coordinates[i],b=route.coordinates[i+1];
      const x=(point[0]-a[0])*scale,y=point[1]-a[1],dx=(b[0]-a[0])*scale,dy=b[1]-a[1];
      const t=Math.min(1,Math.max(0,(x*dx+y*dy)/(dx*dx+dy*dy||1)));
      const d=(x-t*dx)**2+(y-t*dy)**2;
      if(d<nearest){nearest=d;at=offsets[i]+(offsets[i+1]-offsets[i])*t}
    }
    // In route-colour mode the hit is one whole polyline without a stored length.
    const length=offsets[span.to]-offsets[span.from];
    return Math.min(at,offsets[span.to]-Math.min(.001,length/2));
  }
  // A continuous, directionally classified section can cover several street
  // names. Never rank the placeholder for an unknown section as evidence.
  function stressPoints(route){
    let total,worst;
    for(const section of route.infra.sections){
      const {rate,quality}=route.utility.parts[section.code];
      if(quality==null||!rate)continue;
      const penalty=rate*section.meters/1000;
      const item={section,quality,rate,penalty};
      if(!total||penalty>total.penalty)total=item;
      if(!worst||rate>worst.rate||(rate===worst.rate&&penalty>worst.penalty))worst=item;
    }
    if(!total)return [];
    return (total===worst?[total]:[total,worst]).map(item=>{
      const at=middle(route,item.section);
      return {...item,at,street:locate(route,at).street};
    });
  }
  function scored(routes){
    return routes.filter(r=>r.utility.score!=null).sort((a,b)=>a.utility.cost-b.utility.cost);
  }
  // Compare with the least extra riding time for a shorter continuous mapped gap.
  // Never present missing evidence as a zero-length gap.
  function shorterGap(routes,fastest){
    if(!fastest||fastest.utility.score==null)return null;
    const gap=r=>r.profile.longest[2]?.meters??(r.infra.totals[4]===0?0:null);
    const alternatives=routes.filter(r=>r.utility.score!=null&&gap(r)!=null&&gap(r)<gap(fastest));
    return alternatives.sort((a,b)=>a.utility.minutes-b.utility.minutes||gap(a)-gap(b))[0]||null;
  }
  function comparison(routes){
    const eligible=routes.filter(r=>!r.utility.excluded);
    const quickest=eligible.reduce((best,r)=>!best||r.utility.minutes<best.utility.minutes?r:best,null);
    const ranked=scored(eligible);
    return {quickest,top:ranked.length>1&&ranked[1].utility.cost-ranked[0].utility.cost>=1?ranked[0]:null};
  }
  return {build,locate,middle,nearest,reviewPoint,stressPoints,scored,shorterGap,comparison};
})();
if(typeof module!=='undefined')module.exports=VTProfile;
