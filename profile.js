/* Linear references for the route inspector. All distances are in route metres.
   Street labels are approximate OSRM step names, never evidence for a facility. */
const VTProfile=(()=>{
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
    return {streets,longest};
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
    return {distance,span,section,street:street?.label||'',point:[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]};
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
