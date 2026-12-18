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
  function decode(data){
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
      const flags=bytes.charCodeAt(at++),n=unsigned();
      let last;
      for(let j=0;j<n;j++){
        x+=signed();y+=signed();
        const cur=id(x,y);
        if(j){add(last,cur,flags>>3);add(cur,last,flags&7)}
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
  let lookup;
  function analyze(r,getCode){
    if(!getCode){
      if(!lookup){
        try{lookup=decode(typeof VTFacilities==='string'?VTFacilities:'')}
        catch{lookup=()=>0}
      }
      getCode=lookup;
    }
    const pts=r.coordinates, spans=[], sections=[], offsets=[0], totals=kinds.map(()=>0), byCode=types.map(()=>0);
    let length=0,shared=0;
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],b=pts[i];
      const m=111195*Math.hypot((b[0]-a[0])*Math.cos((a[1]+b[1])*Math.PI/360),b[1]-a[1]);
      offsets.push(length+m);
      if(!m)continue;
      const raw=getCode(a,b),code=group[raw]===undefined?0:raw,kind=group[code];
      byCode[code]+=m;
      const section=sections.at(-1);
      if(section&&section.code===code){section.to=i;section.meters+=m}
      else sections.push({from:i-1,to:i,code,kind,meters:m});
      length+=m;totals[kind]+=m;
      if(code===2)shared+=m;
      const last=spans.at(-1);
      if(last&&last.kind===kind){last.to=i;last.meters+=m}
      else spans.push({from:i-1,to:i,kind,meters:m});
    }
    const scale=length?r.meters/length:1;
    if(!length)byCode[0]=totals[4]=r.meters;
    for(const section of sections)section.meters*=scale;
    for(const s of spans)s.meters*=scale;
    return {spans,sections,byCode:byCode.map(n=>n*scale),offsets:offsets.map(n=>n*scale),totals:totals.map(n=>n*scale),shared:shared*scale};
  }
  return {kinds,types,analyze,decode};
})();
if(typeof module!=='undefined')module.exports=VTInfra;
