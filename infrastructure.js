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
  // Kinds of riding Fred asked to tell apart (21 December 2026), from the
  // third byte of VTStreetFills (tools/fill_facilities.py): 1 residential
  // street, 2 shoulder, 3 lane in the door zone, 4 street with a separate path
  // beside it, 5 path beside a street, 6 path beside a street crossed by
  // driveways, 7 residential street with no parking mapped on the rider's
  // side. 0 on a path means away from streets.
  // Kinds of riding, best to worst, with short names for the map key.
  const rides=[
    ['unknown','❓','#637287','Unknown','Inconnu','Unknown','Inconnu'],
    ['trail','🌳','#0b6e4f','Path away from traffic','Sentier loin des autos','Trail','Sentier'],
    ['curb','🛤️','#2a9d8f','Path along the curb','Piste en bordure de rue','Curbside path','Piste en bordure'],
    ['driveways','🚗','#84a93a','Path crossed by driveways','Piste coupée d’entrées','Driveways','Entrées'],
    ['paint','🖌️','#e9a825','Painted lane','Bande peinte','Paint','Peinture'],
    ['door','🚪','#e76f1c','Lane in the door zone','Bande côté portières','Door zone','Portières'],
    ['residential','🏡','#4f7cc4','Residential street','Rue résidentielle','Residential','Résidentielle'],
    ['shoulder','🛣️','#b5577e','Paved shoulder','Accotement asphalté','Shoulder','Accotement'],
    ['traffic','😬','#cf2e3d','No lane, no shoulder','Ni bande ni accotement','Traffic','Circulation'],
    ['crossing','🚦','#7457b3','Crossing','Traversée','Crossing','Traversée'],
    ['walk','🚶','#9b88c9','Walk your bike','À pied','Walk','À pied']
  ].map(([key,emoji,color,en,fr,shortEn,shortFr])=>({key,emoji,color,en,fr,short:{en:shortEn,fr:shortFr}}));
  function rideOf(code,sub){
    if(code===1||code===2)return sub===5?2:sub===6?3:1;
    if(code===3)return sub===3?5:4;
    if(code===4)return sub===1||sub===7?6:sub===2?7:8;
    if(code===5)return 9;
    if(code===6)return 10;
    return 0;
  }
  const id=(x,y)=>x*1000000+(y-45000000);
  const position=p=>id(Math.round(p[0]*1e6),Math.round(p[1]*1e6));
  // A wide table (VTStreetFills) carries two more bytes per record: street
  // levels and kinds of riding, returned as code + 8 × level + 64 × kind.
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
      const flags=bytes.charCodeAt(at++),more=wide?bytes.charCodeAt(at++):0,sort=wide?bytes.charCodeAt(at++):0,n=unsigned();
      const ahead=(flags>>3)|(more>>3)<<3|(sort>>3)<<6,back=(flags&7)|(more&7)<<3|(sort&7)<<6;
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
  let street=()=>0,sort=()=>0;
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
        fill=(a,b)=>both(a,b)&7;street=(a,b)=>both(a,b)>>3&7;sort=(a,b)=>both(a,b)>>6;
        winter=decode(VTWinterCodes);
      }catch{fill=winter=street=sort=()=>0}
    }
    lookup=(a,b)=>base(a,b)||fill(a,b);
  }
  // Winter codes replace a lane the street's clearing does not cover with
  // mixed traffic, and an uncleared path with walking. Code 7 is a groomed
  // snow trail: a fat bike rides it like a path, any other bike walks.
  // Fred, 23 December 2026: groomed trails are for fat bikes only.
  const seasonFor=s=>s.season!=='winter'?'summer':s.bike==='fat'?'winter-fat':'winter';
  function codeFor(season){
    tables();
    if(season==='winter')return (a,b)=>{const w=winter(a,b);return w===7?6:w||lookup(a,b)};
    if(season==='winter-fat')return (a,b)=>{const w=winter(a,b);return w===7?lookup(a,b):w||lookup(a,b)};
    return lookup;
  }
  // The street's level for the way a code rides it: a painted lane and a
  // paved shoulder use the lane level; no lane and unknown use the level in
  // traffic (level of traffic stress counts a shoulder as a lane).
  function levelFor(a,b,code,sub=kindFor(a,b,code)){
    if(code!==0&&code!==3&&code!==4)return 0;
    if(!lookup)return 0;
    const pair=levelPairs[street(a,b)];
    return pair?pair[code===3||sub===2?1:0]:0;
  }
  // The kind of riding on an edge, kept only where it fits the code: path
  // kinds on paths, street kinds on streets.
  function kindFor(a,b,code){
    if(!lookup)return 0;
    const k=sort(a,b);
    if(code===1||code===2)return k===5||k===6?k:0;
    if(code===3)return k===3||k===4?k:0;
    if(code===4)return k>=1&&k<=4||k===7?k:0;
    return 0;
  }
  // The longest run on a level-4 street with no lane. A break of up to 60 m,
  // such as a crossing, does not end it. Where no data says whether there is
  // a lane, the distance is not counted but does not end the run either.
  function busyRun(sections){
    let run=0,longest=0,rest=0;
    for(const s of sections){
      if(s.code===4&&s.sub!==2&&s.level===4){run+=s.meters;rest=0;longest=Math.max(longest,run)}
      else if(!(s.code===0&&(s.level||s.assumed)===4)&&(rest+=s.meters)>60)run=0;
    }
    return longest;
  }
  function analyze(r,getCode,season='summer'){
    getCode??=codeFor(season);
    const pts=r.coordinates, spans=[], sections=[], offsets=[0], totals=kinds.map(()=>0), byCode=types.map(()=>0);
    // Metres by code and street level (0 = no city record), for codes 0, 3, 4,
    // by riding type, and by code, level and kind together ("code.level.kind").
    const byLevel=types.map(()=>[0,0,0,0,0]),byRide=rides.map(()=>0),byPiece={};
    let length=0,shared=0;
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],b=pts[i];
      const m=111195*Math.hypot((b[0]-a[0])*Math.cos((a[1]+b[1])*Math.PI/360),b[1]-a[1]);
      offsets.push(length+m);
      if(!m)continue;
      const raw=getCode(a,b),code=group[raw]===undefined?0:raw,kind=group[code];
      const sub=kindFor(a,b,code),level=levelFor(a,b,code,sub),ride=rideOf(code,sub);
      byCode[code]+=m;byLevel[code][level]+=m;byRide[ride]+=m;
      const piece=code+'.'+level+'.'+sub;byPiece[piece]=(byPiece[piece]||0)+m;
      const section=sections.at(-1);
      if(section&&section.code===code&&section.level===level&&section.sub===sub){section.to=i;section.meters+=m}
      else sections.push({from:i-1,to:i,code,kind,level,sub,ride,meters:m});
      length+=m;totals[kind]+=m;
      if(code===2)shared+=m;
      const last=spans.at(-1);
      if(last&&last.kind===kind){last.to=i;last.meters+=m}
      else spans.push({from:i-1,to:i,kind,meters:m});
    }
    // A gap in the data must not make a route look calmer. A stretch of street
    // with no recorded level takes the busier level of the known street
    // stretches it touches on this route (across a crossing of up to 60 m).
    // The section keeps level 0, so the gap stays visible. An unnamed stretch
    // (a parking lot, a driveway) does not continue the street beside it: it
    // keeps the usual price of an unknown street.
    const ways=[];let walked=0;
    for(const s of r.steps||[])ways.push([walked,walked+=s.meters||0,!!s.name]);
    const stretch=walked/(length||1);let begun=0;
    for(const s of sections){s.at=begun;begun+=s.meters}
    const named=s=>{
      if(!walked)return true;
      const from=s.at*stretch,to=(s.at+s.meters)*stretch;let m=0;
      for(const [u,v,name] of ways)if(name)m+=Math.max(0,Math.min(v,to)-Math.max(u,from));
      return m>=(to-from)/2;
    };
    const street=s=>s&&(s.code===0||s.code===3||s.code===4);
    sections.forEach((s,i)=>{
      if(s.level||!street(s)||!named(s))return;
      const known=step=>{
        for(let j=i+step;sections[j];j+=step){
          const n=sections[j];
          if(street(n)){if(n.level)return n.level}
          else if(n.code!==5||n.meters>60)return 0;
        }
        return 0;
      };
      const level=Math.max(known(-1),known(1));
      if(!level)return;
      s.assumed=level;
      const from=s.code+'.0.'+s.sub,to=s.code+'.'+level+'.'+s.sub;
      byPiece[from]-=s.meters;if(byPiece[from]<1e-6)delete byPiece[from];
      byPiece[to]=(byPiece[to]||0)+s.meters;
    });
    for(const s of sections)delete s.at;
    const busy=busyRun(sections);
    const scale=length?r.meters/length:1;
    if(!length){byCode[0]=byLevel[0][0]=byRide[0]=totals[4]=r.meters;byPiece['0.0.0']=r.meters}
    for(const k in byPiece)byPiece[k]*=scale;
    for(const section of sections)section.meters*=scale;
    for(const s of spans)s.meters*=scale;
    return {spans,sections,byRide:byRide.map(n=>n*scale),byPiece,byCode:byCode.map(n=>n*scale),byLevel:byLevel.map(row=>row.map(n=>n*scale)),offsets:offsets.map(n=>n*scale),totals:totals.map(n=>n*scale),shared:shared*scale,busy:busy*scale};
  }
  return {kinds,types,rides,rideOf,levelPairs,analyze,busyRun,decode,load,loaded,seasonFor,codeFor,levelFor,kindFor};
})();
if(typeof module!=='undefined')module.exports=VTInfra;
