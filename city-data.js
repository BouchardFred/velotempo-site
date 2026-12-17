// The municipal and OpenStreetMap layers remain independent. All distances are
// in a local equirectangular frame. Features are indexed once in 200 m cells.
const VTCity=(()=>{
 const {curve}=typeof module!=='undefined'?require('./corridors'):VTCorridors;
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const geo=([x,y])=>[x/78000-76,y/111195+45.35];
 const project=([lng,lat])=>[(lng+76)*78000,(lat-45.35)*111195];
 const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 const points=(row,i=0)=>row.slice(i).map(project);
 function bounds(ps){
   let l=Infinity,b=Infinity,r=-Infinity,t=-Infinity;
   for(const [x,y] of ps){l=Math.min(l,x);r=Math.max(r,x);b=Math.min(b,y);t=Math.max(t,y)}
   return [l,b,r,t];
 }
 const overlaps=([l,b,r,t],[x,y,u,v])=>x<=r&&u>=l&&y<=t&&v>=b;
 const area=([x,y],r)=>[x-r,y-r,x+r,y+r];
 function grid(){
   const cells=new Map();
   function each([x,y,u,v],fn){
     for(let i=Math.floor(x/200);i<=Math.floor(u/200);i++)
       for(let j=Math.floor(y/200);j<=Math.floor(v/200);j++)fn(i*10000+j);
   }
   function put(obj){
     each(obj.box,i=>{if(!cells.has(i))cells.set(i,[]);cells.get(i).push(obj)});
   }
   function get(box){
     const found=new Set();
     each(box,i=>{for(const obj of cells.get(i)||[])if(overlaps(box,obj.box))found.add(obj)});
     return [...found];
   }
   return {put,get};
 }
 function build(layers,polygons){
   const index=grid(),all=[],streets=new Map(),water=[];
   const names=layers[0].names;
   layers.forEach(({rows},layer)=>rows.forEach(row=>{
     const [type,name,size]=row,ps=points(row,3);
     const width=size>0?size/10:type<7?(size<0?6.6:[7.2,8,9,10,13,11,6.5][type]):type===7?1.65:type<11?3:type===14?1.9:type===15?2.35:1.6;
     const obj={layer,type,name:names[name]||'',ps,width,box:bounds(ps)};
     all.push(obj);index.put(obj);
     if(name&&obj.name){
       if(!streets.has(obj.name))streets.set(obj.name,{name:obj.name,key:normalize(obj.name),ways:[]});
       streets.get(obj.name).ways.push(obj);
     }
   }));
   for(const rings of polygons){
     const ps=rings.map(a=>points(a));
     water.push({rings:ps,box:bounds(ps.flat())});
   }
   const path=obj=>obj.path||(obj.path=curve(obj.ps));
   function nearest(p,layer,range=450,choices=null){
     let best=null,d=range;
     for(const obj of choices||index.get(area(p,range))){
       if(obj.layer!==layer)continue;
       const line=path(obj),at=line.near(p),point=line.sample(at),err=dist(point,p);
       if(err<d){best={obj,point,at,d:err};d=err}
     }
     return best;
   }
   // A continuity heuristic for the camera only. No routing permissions or
   // turns are inferred. Stop if the continuation would require a sharp turn.
   function section(hit,reverse=false){
     const selected=hit.obj,line=path(selected),visited=new Set([selected]);
     const facing=reverse?-1:1;
     function extend(ps,need){
       let len=0;
       for(let n=0;n<24&&len<need;n++){
         const end=ps.at(-1),prev=ps.at(-2),u=dist(end,prev);
         let next=null,best=.40;
         for(const candidate of index.get(area(end,1.5))){
           if(candidate.layer!==selected.layer||visited.has(candidate))continue;
           if(!selected.layer&&candidate.name!==selected.name)continue;
           const a=candidate.ps,back=dist(a.at(-1),end)<dist(a[0],end);
           const start=back?a.at(-1):a[0],q=back?a.at(-2):a[1];
           if(dist(start,end)>1.3||dist(q,end)<.08)continue;
           const cos=((end[0]-prev[0])*(q[0]-start[0])+(end[1]-prev[1])*(q[1]-start[1]))/(u*dist(start,q));
           const score=cos-(candidate.type===selected.type?0:.08);
           if(score>best){best=score;next={candidate,back}}
         }
         if(!next)break;
         const {candidate,back}=next;
         visited.add(candidate);len+=path(candidate).length;
         const add=back?candidate.ps.slice().reverse():candidate.ps;
         ps.push(...add.slice(1));
       }
       return ps;
     }
     const ps=reverse?selected.ps.slice().reverse():selected.ps.slice();
     const before=reverse?line.length-hit.at:hit.at;
     const front=extend(ps.slice(),250-(line.length-before));
     const back=extend(ps.slice().reverse(),65-before).reverse();
     const full=curve(back.slice(0,-ps.length).concat(front)),at=full.near(hit.point);
     const lo=Math.max(0,Math.min(at-40,full.length-220)),hi=Math.min(full.length,lo+220);
     const track=curve(full.segment(lo,hi)),center=track.sample(track.length/2);
     return {track,center,selected,reverse:facing<0,at:track.near(hit.point)};
   }
   return {all,index,water,nearest,section,streets:[...streets.values()].sort((a,b)=>a.name.localeCompare(b.name,'fr')),path};
 }
 async function load(){
   async function read(name){
     const r=await fetch(name+'.json');
     if(!r.ok)throw Error(name);
     return r.json();
   }
   const types=['Sentier polyvalent','Piste polyvalente','Piste cyclable','Bande cyclable',
                'Piste cyclable sur rue','Accotement asphalté','Chaussée désignée','Jointure'];
   const [streets,zones,bikes,water]=await Promise.all([
     Promise.all(['west','central','east'].map(zone=>read('roads-'+zone))),
     Promise.all(['west','central','east'].map(zone=>read('sidewalks-'+zone))),
     read('cycling'),read('waterways').catch(()=>({polygons:[]}))
   ]);
   const ids=new Map([['',0]]);
   const roads={features:streets.reduce((n,x)=>n+x.records,0),
     rows:streets.flatMap(z=>z.lines.map(r=>{
       if(!ids.has(r.name))ids.set(r.name,ids.size);
       return [r.road_class,ids.get(r.name),r.one_way?-1:0,...r.coordinates];
     })),names:Array.from(ids.keys())};
   const walk={features:zones.reduce((n,x)=>n+x.records,0),
               rows:zones.flatMap(z=>z.lines.map(coords=>[7,0,0,...coords]))};
   const cycling={features:bikes.records,rows:bikes.lines.map(({type,width_m,coordinates})=>{
     const index=types.indexOf(type);
     if(index<0)throw Error('Unknown cycling facility');
     return [8+index,0,10*width_m,...coordinates];
   })};
   const layers=[roads,walk,cycling];
   const db=build(layers,water.polygons),cache=new Map();
   db.counts=layers.map(l=>l.features);
   async function tile(key){
     const r=await fetch('buildings-'+key+'.csv');
     if(!r.ok)throw Error(key);
     const idx=grid();
     for(const line of (await r.text()).trim().split('\n').slice(1)){
       const [x,z,w,d,degrees,h]=line.split(',').map(Number);
       idx.put({x,z,w,d,a:degrees*Math.PI/180,h,box:area([x,z],Math.max(d,w)*.7)});
     }
     return idx;
   }
   db.buildings=async center=>{
     const box=area(center,265), requests=[];
     for(const [i,j] of VTLayerConfig.tiles){
       if(!overlaps([i*5000,j*5000,(i+1)*5000,(j+1)*5000],area(center,420)))continue;
       const key=i+'-'+j;
       if(!cache.has(key))cache.set(key,tile(key).catch(()=>{cache.delete(key);return grid()}));
       requests.push(cache.get(key));
     }
     return (await Promise.all(requests)).flatMap(q=>q.get(box));
   };
   return db;
 }
 return {geo,project,normalize,area,bounds,overlaps,dist,load,build};
})();
if(typeof module!=='undefined')module.exports=VTCity;
