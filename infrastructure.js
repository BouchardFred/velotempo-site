/* Local lookup by directed OSM edge. A parallel trail can be just a few metres
   from an unprotected road, so never use a nearest-street fallback here. */
const VTInfra=(()=>{
  const kinds=[
    ['protected','#008368','Separated','Piste séparée'],
    ['paint','#d88700','Painted lane','Bande peinte'],
    ['mixed','#cf424d','No bike lane','Sans bande'],
    ['cross','#7457b3','Crossing / walk','Traversée / à pied'],
    ['unknown','#637287','Unknown','Inconnu']
  ].map(([key,color,en,fr])=>({key,color,en,fr}));
  // Preserve the seven directional tags inside the five continuous map
  // categories. A shared path can change into a bike-only section mid-span.
  const group=[4,0,0,1,2,3,3];
  const types=[
    ['Unknown','Inconnu'],['Cycle path','Piste cyclable'],['Multi-use path','Piste polyvalente'],
    ['Painted lane','Bande peinte'],['No bike lane','Sans bande'],
    ['Crossing','Traversée'],['Dismount / steps','À pied / escalier']
  ].map(([en,fr],code)=>({en,fr,kind:group[code]}));
  const id=(x,y)=>x*1000000+(y-45000000);
  const position=p=>id(Math.round(p[0]*1e6),Math.round(p[1]*1e6));
  // A wide table (VTStreetFills) carries a second flags byte per record:
  // street levels, returned above the facility code (code + 8 × level).
  function decode(data,wide=false){
    const index=new Map();
    const bytes=atob(data);
    let at=0,x=-75700000,y=45450000;
    function unsigned(){
      let value=0,scale=1,b;
      do{
        b=bytes.charCodeAt(at++);
        if(!Number.isFinite(b)||scale>2**35)throw Error('Invalid facility data');
        value+=(b&127)*scale;scale*=128;
      }while(b&128);
      return value;
    }
    function signed(){const u=unsigned();return u%2?-(u+1)/2:u/2}
    function add(a,b,c){
      if(!c||a===b)return;
      const head=index.get(a);
      for(let p=head;p;p=p.next)if(p.end===b){if(p.code!==c)p.code=0;return}
      index.set(a,{end:b,code:c,next:head});
    }
    while(at<bytes.length){
      const flags=bytes.charCodeAt(at++),more=wide?bytes.charCodeAt(at++):0,n=unsigned();
      const ahead=(flags>>3)|(more>>3)<<3,back=(flags&7)|(more&7)<<3;
      let last;
      for(let j=0;j<n;j++){
        x+=signed();y+=signed();
        const cur=id(x,y);
        if(j){add(last,cur,ahead);add(cur,last,back)}
        last=cur;
      }
    }
    return (a,b)=>{
      // Only within the latitude band for which the packed key is unique.
      if(a[1]<45||a[1]>=46||b[1]<45||b[1]>=46)return 0;
      const to=position(b);
      for(let p=index.get(position(a));p;p=p.next)if(p.end===to)return p.code;
      return 0;
    };
  }
  let lookup,winter,pending;
  // The directed facility table is most of the planner's download. Pages
  // fetch it only when a route needs classifying, so a blank planner opens
  // without it. A missing table must never read as "all unknown".
  // facility-fills.js adds the cities' inventories for edges OSM leaves
  // unknown, and winter clearing. It is optional: without it, those edges
  // stay unknown and winter keeps the summer facilities.
  const loaded=()=>typeof VTFacilities==='string';
  const filled=()=>typeof VTStreetFills==='string';
  // Street levels of traffic stress, packed by tools/fill_facilities.py:
  // code → [in traffic, with a painted lane]. 0 means no city record.
  const levelPairs=Object.freeze([null,[1,2],[2,2],[3,2],[3,3],[4,2],[4,3],[4,4]]);
  let street=()=>0;
  function script(src){
    return new Promise((resolve,reject)=>{
      const el=document.createElement('script');
      el.src=src;el.onload=resolve;
      el.onerror=()=>{el.remove();reject(Error('Facility data unavailable'))};
      document.head.append(el);
    });
  }
  function load(){
    // Both files load together. A table already present (tests, a saved
    // page) is used as it is.
    if(loaded())return Promise.resolve();
    if(pending)return pending;
    if(typeof document==='undefined')return Promise.reject(Error('Facility data unavailable'));
    const tag=document.querySelector('script[data-facilities]')?.dataset;
    const fills=filled()?Promise.resolve():script(tag?.fills||'facility-fills.js').catch(()=>{});
    pending=Promise.all([script(tag?.facilities||'facilities.js'),fills]).then(()=>{if(!loaded())throw Error('Facility data unavailable');lookup=null})
      .catch(error=>{pending=null;throw error});
    return pending;
  }
  function tables(){
    if(lookup)return;
    if(!loaded())throw Error('Facility data not loaded');
    let base,fill=()=>0;
    try{base=decode(VTFacilities)}catch{base=()=>0}
    winter=()=>0;
    if(filled()){
      try{
        const both=decode(VTStreetFills,true);
        fill=(a,b)=>both(a,b)&7;street=(a,b)=>both(a,b)>>3;
        winter=decode(VTWinterCodes);
      }catch{fill=winter=street=()=>0}
    }
    lookup=(a,b)=>base(a,b)||fill(a,b);
  }
  // Winter codes replace a lane the street's clearing does not cover with
  // mixed traffic, and an uncleared path with walking.
  function codeFor(season){
    tables();
    return season==='winter'?(a,b)=>winter(a,b)||lookup(a,b):lookup;
  }
  // The street's level for the way a code rides it: a painted lane uses the
  // lane level; no lane and unknown use the level in traffic.
  function levelFor(a,b,code){
    if(code!==0&&code!==3&&code!==4)return 0;
    if(!lookup)return 0;
    const pair=levelPairs[street(a,b)];
    return pair?pair[code===3?1:0]:0;
  }
  function analyze(r,getCode,season='summer'){
    getCode??=codeFor(season);
    const pts=r.coordinates, spans=[], sections=[], offsets=[0], totals=kinds.map(()=>0), byCode=types.map(()=>0);
    // Metres by code and street level (0 = no city record), for codes 0, 3, 4.
    const byLevel=types.map(()=>[0,0,0,0,0]);
    let length=0,shared=0;
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],b=pts[i];
      const m=111195*Math.hypot((b[0]-a[0])*Math.cos((a[1]+b[1])*Math.PI/360),b[1]-a[1]);
      offsets.push(length+m);
      if(!m)continue;
      const raw=getCode(a,b),code=group[raw]===undefined?0:raw,kind=group[code];
      const level=levelFor(a,b,code);
      byCode[code]+=m;byLevel[code][level]+=m;
      const section=sections.at(-1);
      if(section&&section.code===code&&section.level===level){section.to=i;section.meters+=m}
      else sections.push({from:i-1,to:i,code,kind,level,meters:m});
      length+=m;totals[kind]+=m;
      if(code===2)shared+=m;
      const last=spans.at(-1);
      if(last&&last.kind===kind){last.to=i;last.meters+=m}
      else spans.push({from:i-1,to:i,kind,meters:m});
    }
    const scale=length?r.meters/length:1;
    if(!length)byCode[0]=byLevel[0][0]=totals[4]=r.meters;
    for(const section of sections)section.meters*=scale;
    for(const s of spans)s.meters*=scale;
    return {spans,sections,byCode:byCode.map(n=>n*scale),byLevel:byLevel.map(row=>row.map(n=>n*scale)),offsets:offsets.map(n=>n*scale),totals:totals.map(n=>n*scale),shared:shared*scale};
  }
  return {kinds,types,levelPairs,analyze,decode,load,loaded,codeFor,levelFor};
})();
if(typeof module!=='undefined')module.exports=VTInfra;
