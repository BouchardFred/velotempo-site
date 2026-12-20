/* The official cycling network: Gatineau, City of Ottawa and NCC inventories,
   with winter clearing (bike-network.json, from tools/bike_network.py).
   Width 0 means unreported. */
const VTNetwork=(()=>{
  const kinds=[
    ['Sentier polyvalent','Multi-use trail',0,85],
    ['Piste polyvalente','Multi-use path',0,85],
    ['Piste cyclable','Bicycle path',0,90],
    ['Bande cyclable','Painted bike lane',2,55],
    ['Piste cyclable sur rue','On-street cycle track',1,75],
    ['Accotement asphalté','Paved shoulder',3,40],
    ['Chaussée désignée','Signed shared street',4,30],
    ['Jointure','Connector',5,null],
    ['Sentier divisé','Divided path',0,90]
  ].map(([fr,en,group,base])=>({fr,en,group,base}));
  const groups=[
    ['#008464','Separated path','Piste séparée'],
    ['#225fc3','On-street track','Piste sur rue'],
    ['#d57b00','Painted lane','Bande peinte'],
    ['#a65434','Shoulder','Accotement'],
    ['#8148a8','Shared street','Rue partagée'],
    ['#596e82','Connector','Jointure']
  ].map(([color,en,fr])=>({color,en,fr}));
  const bands=[
    ['#007450','80–100'],['#177ba6','60–79'],['#cd7400','40–59'],['#b43862','0–39'],
    ['#596e82','Unrated','Sans note']
  ].map(([color,en,fr=en])=>({color,en,fr}));
  const band=n=>n==null?4:n>=80?0:n>=60?1:n>=40?2:3;
  const metres=([lng,lat])=>[(lng+76)*78000,(lat-45.35)*111195];
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const lerp=(a,b,t)=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])];
  function nearest(p,a,b){
    const u=b[0]-a[0],v=b[1]-a[1];
    const t=Math.max(0,Math.min(1,((p[0]-a[0])*u+(p[1]-a[1])*v)/(u*u+v*v||1)));
    return {t,d:Math.hypot(p[0]-a[0]-t*u,p[1]-a[1]-t*v)};
  }
  // Same local coordinate frame as the 3D viewer, without loading its scene.
  function unpack(data,bike){
    return {records:data.features,lines:data.rows.map(row=>{
      let x=0,y=0;const coordinates=[];
      for(let j=3;j<row.length;j+=2)coordinates.push([(x+=row[j])/780000-76,(y+=row[j+1])/1111950+45.35]);
      return bike?{type:kinds[row[0]-8].fr,width_m:row[2]/10,coordinates}:
        {name:data.names[row[1]],road_class:row[0],coordinates};
    })};
  }
  async function read(file){
    const r=await fetch(file);
    if(!r.ok)throw Error(file);
    return file.endsWith('.bin')?new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json():r.json();
  }
  // The parked 3D pages read their own layers (city-layers.js, city-*.bin).
  const open=()=>typeof VTLayerConfig==='undefined'||VTLayerConfig.public||VTLayerConfig.tiles;
  let network;
  function cycling(){
    // The file is named with its content version by the release, so a cached
    // copy never meets a newer reader. The columns are read from its fields,
    // so an older file still draws (without kinds).
    const file=typeof document!=='undefined'&&document.querySelector('script[data-network]')?.dataset.network||'bike-network.json';
    return network??=read(file).then(data=>{
      const f=data.fields||['type','winter','delta_e5'],at=name=>f.indexOf(name),start=at('delta_e5');
      return {records:data.lines.length,source:data.source,lines:data.lines.map(row=>{
        let x=0,y=0;const coordinates=[];
        for(let j=start;j<row.length;j+=2)coordinates.push([(x+=row[j])/1e5,(y+=row[j+1])/1e5]);
        return {type:data.types[row[0]],winter:data.winter[row[1]],sub:at('kind')>0?row[at('kind')]:0,level:at('level')>0?row[at('level')]:0,width_m:0,coordinates};
      })};
    }).catch(error=>{network=null;throw error});
  }
  async function roads(){
    if(!open())return unpack(await read('city-0.bin'),false).lines;
    const zones=await Promise.all(['west','central','east'].map(zone=>read('roads-'+zone+'.json')));
    return zones.flatMap(z=>z.lines);
  }
  // Gatineau's Jacques-Cartier corridor description reports a nominal
  // 3 m on the shared path. Match the directed endpoints and every vertex
  // of the reviewed preview or public line. Never match by road proximity.
  // Keys use integer microdegrees. Each pair is [point count, checksum].
  const waterfront=new Map([
    ['-75675879,45470270/-75672783,45473490',[[38,1474004669],[17,-1400442392]]], // 1072
    ['-75690887,45456358/-75675879,45470270',[[135,-13002462],[75,1409361709]]], // 1073
    ['-75698964,45456822/-75690887,45456358',[[70,-1773936432],[38,1942724686]]] // 1074
  ]);
  function reviewedWaterfront(coordinates){
    const micro=n=>Math.round(n*1e6);
    const expected=waterfront.get(coordinates[0].map(micro)+'/'+coordinates.at(-1).map(micro));
    if(!expected)return false;
    let checksum=0;
    for(const point of coordinates)for(const n of point)checksum=(Math.imul(checksum,31)+micro(n))|0;
    return expected.some(([size,sum])=>size===coordinates.length&&sum===checksum);
  }
  function build({records,lines}){
    if(!records||!lines.length)throw Error('Missing cycling data');
    let total=0;
    const bounds=[Infinity,Infinity,-Infinity,-Infinity];
    const paths=lines.map(({type,width_m,coordinates,winter,sub=0,level=0},id)=>{
      const kind=kinds.findIndex(item=>item.fr===type);
      if(kind<0||coordinates.length<2)throw Error('Invalid cycling feature');
      const points=coordinates.map(metres);
      let length=0;
      coordinates.forEach(([x,y],i)=>{
        bounds[0]=Math.min(bounds[0],x);bounds[1]=Math.min(bounds[1],y);
        bounds[2]=Math.max(bounds[2],x);bounds[3]=Math.max(bounds[3],y);
        if(i)length+=distance(points[i-1],points[i]);
      });
      total+=length;
      const path={id,kind,group:kinds[kind].group,sub,level,width:width_m>0?width_m:null,length,coordinates,points,winter:winter??null};
      if(kind===1&&width_m===0&&reviewedWaterfront(coordinates)){
        path.width=3;
        path.widthSource='https://www.gatineau.ca/portail/default.aspx?c=fr-CA&p=guichet_municipal/participation_citoyenne/consultations_publiques/consultations_publiques_2022/reduction_circulation_transit_rue_jacques_cartier';
      }
      return path;
    });
    return {records,paths,total,bounds};
  }
  // Road proximity is only a proxy for preference. A parallel road can be
  // above, below or behind a barrier. Never infer a crossing from it.
  function roadIndex(lines){
    if(!lines.length)throw Error('Missing road data');
    const cells=new Map(),cell=x=>Math.floor(x/100);
    for(const {name,road_class,coordinates} of lines){
      const major=road_class>=3&&road_class<=5;
      const points=coordinates.map(metres);
      for(let i=1;i<points.length;i++){
        const a=points[i-1],b=points[i],edge={a,b,name,major};
        for(let x=cell(Math.min(a[0],b[0]));x<=cell(Math.max(a[0],b[0]));x++)
          for(let y=cell(Math.min(a[1],b[1]));y<=cell(Math.max(a[1],b[1]));y++){
            const key=x*10000+y;
            if(!cells.has(key))cells.set(key,[]);
            cells.get(key).push(edge);
          }
      }
    }
    return (p,major=false)=>{
      const radius=major?20:100;
      let best=radius,name='';
      for(let x=cell(p[0]-radius);x<=cell(p[0]+radius);x++)
        for(let y=cell(p[1]-radius);y<=cell(p[1]+radius);y++){
          for(const edge of cells.get(x*10000+y)||[]){
            if(major?!edge.major:!edge.name)continue;
            const {d}=nearest(p,edge.a,edge.b);
            if(major&&d<=radius)return true;
            if(d<best){name=edge.name;best=d}
          }
        }
      return major?false:name;
    };
  }
  function rate(path,lookup){
    const {kind,width,points,length}=path,{base}=kinds[kind];
    if(base===null||!length||!lookup)return null;
    const [narrow,wide]=kind<=1?[2.5,3.5]:[1.5,2];
    const space=width==null||kind===6?0:width<narrow?-5:width>=wide?5:0;
    let near=0;
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],m=distance(a,b),count=Math.ceil(m/12);
      for(let j=0;j<count;j++)if(lookup(lerp(a,b,(j+.5)/count),true))near+=m/count;
    }
    const share=near/length,road=-5*Math.round(3*share);
    return {base,space,road,share,score:base+space+road};
  }
  return {kinds,groups,bands,band,cycling,roads,unpack,build,roadIndex,rate,metres,nearest,lerp};
})();
if(typeof module!=='undefined')module.exports=VTNetwork;
