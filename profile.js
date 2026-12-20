/* Linear references for the route inspector. All distances are in route metres.
   Street labels are approximate OSRM step names, never evidence for a facility. */
const VTProfile=(()=>{
  // December 2026. Adapted from Ville de Gatineau, VOIE_PUBLIQUE,
  // TROTTOIR and PISTE_CYCLABLE (https://creativecommons.org/licenses/by/4.0/)
  // and © OpenStreetMap contributors (https://www.openstreetmap.org/copyright).
  // Cross-checked against Gouvernement du Québec, Orthomosaïque Outaouais
  // 20 cm, 9 November 2024. Notes describe the matched road only.
  // They never change the facility lookup or score.
  const streetsReviewed=[
    {id:'maloney-ouest',street:'Boulevard Maloney Ouest',
      en:['Westbound · 70 km/h limit','The right-turn lane splits off before the lights at Boulevard de l’Hôpital.'],
      fr:['Vers l’ouest · Limite de 70 km/h','La voie de virage à droite se détache avant les feux du boulevard de l’Hôpital.'],
      // City roads 8211, 4226 and 5341. OSM 259942503 branches at 2654028289.
      points:[
        [-75.680798,45.481461],[-75.680931,45.481433],[-75.682197,45.48116],[-75.684754,45.480606],
        [-75.684877,45.480577],[-75.685403,45.480457],[-75.687159,45.480069],[-75.687434,45.480006],
        [-75.687571,45.479976],[-75.687681,45.47995],[-75.6886,45.479733],[-75.689419,45.479542],
        [-75.689801,45.479459],[-75.689939,45.479428],[-75.690867,45.479218],[-75.691063,45.479165],
        [-75.691803,45.478955],[-75.692203,45.478851],[-75.692576,45.478762],[-75.692675,45.478738]
      ]},
    {id:'bellehumeur',street:'Rue Bellehumeur',
      en:['Southbound · 50 km/h limit','Past the crosswalk, traffic from Maloney joins from the right.'],
      fr:['Vers le sud · Limite de 50 km/h','Après le passage pour piétons, les véhicules de Maloney arrivent par la droite.'],
      // City roads 5342, 11576 and 2611. Ramp 8202 joins at OSM node 1305918429.
      points:[
        [-75.692675,45.478738],[-75.692651,45.478625],[-75.692635,45.478563],[-75.692559,45.478269],
        [-75.69247,45.477953],[-75.692437,45.477821],[-75.692398,45.477632]
      ]},
    {id:'savane',street:'Chemin de la Savane',
      en:['Westbound · 50 km/h limit','The city maps a paved shoulder on the right. Saint-Antoine is on the left.'],
      fr:['Vers l’ouest · Limite de 50 km/h','La Ville indique un accotement asphalté à droite. Saint-Antoine est à gauche.'],
      // City road 11592 and shoulder 797. Stop before the Saint-Antoine turn.
      points:[[-75.698547,45.47413],[-75.698672,45.474121],[-75.700247,45.474018]]},
    {id:'saint-antoine',street:'Rue Saint-Antoine',
      en:['Southbound · 40 km/h limit','The city lists a 1.8 m bike lane. The stop line is just before Georges-Vanier.'],
      fr:['Vers le sud · Limite de 40 km/h','La Ville indique une bande cyclable de 1,8 m. La ligne d’arrêt précède la rue Georges-Vanier.'],
      // City roads 8286, 3419, 3463 and 3478, lanes 796 and 798. OSM stop 11603568971.
      // Start south of the Savane median and end at the Pointe-Gatineau crosswalk.
      points:[
        [-75.70022,45.473759],[-75.700201,45.473554],[-75.70018,45.47333],[-75.70017,45.473229],
        [-75.700148,45.472989],[-75.700127,45.472766],[-75.700112,45.472608],[-75.700082,45.472292],
        [-75.700052,45.471962],[-75.700013,45.471534],[-75.699976,45.471147],[-75.699938,45.470748],
        [-75.699922,45.470607],[-75.699907,45.470512],[-75.69989,45.470401],[-75.699874,45.470298],
        [-75.699862,45.470218],[-75.699853,45.470164],[-75.69984,45.470085],[-75.699783,45.46975],
        [-75.699739,45.469488],[-75.699707,45.469279],[-75.699682,45.469117],[-75.699606,45.468624],
        [-75.699511,45.468012],[-75.699484,45.467836],[-75.699447,45.467595],[-75.699442,45.46756],
        [-75.699388,45.467213],[-75.699348,45.466953]
      ]},
    {id:'saint-louis',street:'Rue Saint-Louis',
      en:['Westbound · 50 km/h limit','At Gréber, a marked crosswalk connects the north sidewalk to the traffic island.'],
      fr:['Vers l’ouest · Limite de 50 km/h','Au boulevard Gréber, un passage pour piétons relie le trottoir nord à l’îlot.'],
      // City roads 7454 and 4578. Stop before the Gréber median connector.
      points:[
        [-75.698844,45.461566],[-75.699071,45.461439],[-75.699221,45.461355],[-75.699258,45.461334],
        [-75.699334,45.461298],[-75.699403,45.461271],[-75.699481,45.46125],[-75.699562,45.461239],
        [-75.699647,45.461232],[-75.699695,45.461231],[-75.699778,45.461229]
      ]},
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
    {id:'dussault',street:'Rue Dussault',
      en:['Eastbound · 50 km/h limit','At Laurier, the stop line comes before the crossing to the Voyageurs Pathway.'],
      fr:['Vers l’est · Limite de 50 km/h','À Laurier, la ligne d’arrêt précède la traversée vers le sentier des Voyageurs.'],
      // Champlain to Laurier only. City roads 4540 and 4555, OSM stop 12291984020.
      points:[
        [-75.710002,45.440626],[-75.709041,45.440542],[-75.708803,45.440519],
        [-75.708187,45.440463],[-75.708139,45.440457],[-75.708044,45.440449]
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
  const hasStreetNote=id=>streetsReviewed.some(note=>note.id===id);
  return {build,locate,middle,nearest,reviewPoint,stressPoints,scored,shorterGap,comparison,hasStreetNote};
})();
if(typeof module!=='undefined')module.exports=VTProfile;
