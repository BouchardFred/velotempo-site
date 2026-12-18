// Procedural approximations, independent of Street View. No elevation model.
const VTCityScene=(()=>{
 const node=typeof module!=='undefined';
 const {primitives}=node?require('./bridge'):VTBridge;
 const {curve}=node?require('./corridors'):VTCorridors;
 const {overlaps,area,dist}=node?require('./city-data'):VTCity;
 // A removable concept layer for painted lanes. Draw only the selected line
 // (the camera can continue into another facility) and leave approximate
 // openings at transverse street centrelines. Driveways are not surveyed.
 function separation(db,section,mesh){
   const {selected,center}=section;
   if(selected.type!==11)return;
   const {beam,box,quad}=mesh;
   const line=db.path(selected),middle=line.near(center);
   const lo=Math.max(0,middle-170),hi=Math.min(line.length,middle+170);
   const roads=db.index.get(area(center,195)).filter(o=>o.layer===0).map(o=>({curve:db.path(o),w:o.width}));
   const local=([x,z],h)=>[x-center[0],h,z-center[1]];
   const half=selected.width/2;
   const n=Math.ceil((hi-lo)/2.6),step=(hi-lo)/n;
   const blocks=[];
   let vote=0;
   for(let i=0;i<n;i++){
     const at=lo+(i+.5)*step,pt=line.sample(at),right=line.sample(at,1);
     const dx=right[0]-pt[0],dz=right[1]-pt[1];
     let closest=16,side=0,gap=false;
     for(const road of roads){
       const c=road.curve,u=c.near(pt),q=c.sample(u),d=dist(pt,q);
       if(d>16)continue;
       const v=c.sample(u,1);
       const parallel=Math.abs(dx*(v[0]-q[0])+dz*(v[1]-q[1]));
       if(parallel<.82&&d<road.w/2+2.5)gap=true;
       if(parallel>.92&&d<closest&&d>.5){
         side=Math.sign(dx*(q[0]-pt[0])+dz*(q[1]-pt[1]));closest=d;
       }
     }
     if(!gap)vote+=side;
     blocks.push({at,gap});
   }
   const sign=Math.sign(vote)||-1;
   for(const [i,{at,gap}] of blocks.entries()){
     const start=at-step/2,end=at+step/2;
     const p=(s,w,h)=>local(line.sample(s,sign*w),h);
     const band=(a,b,h,c)=>quad(p(start,a,h),p(start,b,h),p(end,b,h),p(end,a,h),c);
     band(-half+.12,half-.12,.083,0x42887d);
     if(gap)continue;
     const width=half+.18;
     band(half,half+.47,.079,0x495757);
     beam(p(start+.04,width,.147),p(end-.04,width,.147),.235,0xeee9d9);
     if(i%2)continue;
     const [x,,z]=p(at,width,0);
     box(x,.26,z,.19,.075,.19,0x283e40);
     box(x,.33,z,.103,.79,.103,0xfbf8ed);
     for(const y of [.74,.94])box(x,y,z,.109,.105,.109,0xff932a);
   }
 }
 function make(db,section,buildings,trial=false){
   const {center,track:route}=section,[X,Z]=center;
   const {faces,tri,quad,box,rect,tree,beam,shade,random}=primitives();
   const local=([x,z])=>[x-X,z-Z],track=curve(route.points.map(local));
   const ways=db.index.get(area(center,265)),water=db.water.filter(a=>overlaps(a.box,area(center,480)));
   const asphalt=0x656c70,concrete=0xd4cfc3,ivory=0xf6f1dc;
   rect(0,-.2,0,1800,1800,0x91ab6c);
   // Intersect water polygons with local scanlines. Preserve holes and islands.
   const rows=new Map();
   for(const {rings} of water){
     const slices=new Map();
     for(const ring of rings){
       for(let i=1;i<ring.length;i++){
         const [x,z]=local(ring[i-1]),[u,v]=local(ring[i]);
         for(let t=Math.max(-480,Math.ceil(Math.min(z,v)/2)*2);t<Math.min(480,Math.max(z,v));t+=2){
           if(!slices.has(t))slices.set(t,[]);
           slices.get(t).push(x+(u-x)*(t-z)/(v-z));
         }
       }
     }
     for(const [t,list] of slices){
       list.sort((a,b)=>a-b);
       for(let i=1;i<list.length;i+=2){
         const l=Math.max(-500,list[i-1]),r=Math.min(500,list[i]);
         if(r<=l)continue;
         rect((l+r)/2,-.12,t,r-l,2.02,0x63a1b2);
         if(!rows.has(t))rows.set(t,[]);rows.get(t).push([l,r]);
       }
     }
   }
   const wet=(x,z)=>rows.get(Math.round(z/2)*2)?.some(([l,r])=>x>=l&&x<=r);
   function ribbon(ps,w,y,col,offset=0){
     const p=(i,d)=>{
       const a=ps[Math.max(0,i-1)],b=ps[Math.min(ps.length-1,i+1)],n=dist(a,b)||1;
       return [ps[i][0]+(b[1]-a[1])*d/n,y,ps[i][1]-(b[0]-a[0])*d/n];
     };
     let l=p(0,offset-w*.5),r=p(0,offset+w*.5);
     for(let i=1;i<ps.length;i++){
       const u=p(i,offset-w*.5),v=p(i,offset+w*.5);
       if(Math.abs(l[0]+u[0])<660&&Math.abs(l[2]+u[2])<660)quad(l,r,v,u,col);
       l=u;r=v;
     }
   }
   const lines=[];
   for(const obj of ways){
     const {width:w,type:t}=obj;
     const road=t<7,walk=t===7,shared=t>7&&t<11;
     const ps=obj.ps.map(local);
     const h=road?.01:walk?.054:.068;
     const line=curve(ps);lines.push({line,w});
     const at=line.near([0,0]),a=Math.max(0,at-305),b=Math.min(line.length,at+305);
     const cut=line.segment(a,b);
     ribbon(cut,w+.28,h-.008,road?0xb6b2a5:0xb9b8a4);
     ribbon(cut,w,h,road?asphalt:walk?concrete:shared?0x656e6c:t===15?0x989992:0x768184);
     if(road&&t>0&&t<6)ribbon(cut,.105,h+.012,obj.width===6.6?ivory:0xe9b957);
     if(t===11||t===12)for(const side of [-1,1])ribbon(cut,.09,h+.004,ivory,side*(w/2-.085));
     if(walk||shared){
       for(let m=a+.2;m<b-.2;m+=walk?2:5){
         if(walk)ribbon([line.sample(m,-w/2),line.sample(m,w/2)],.023,h+.003,0x98968f);
         else ribbon([line.sample(m),line.sample(Math.min(m+1.6,b))],.075,h+.004,0xe7d59b);
       }
     }
   }
   // Discard an oriented envelope if it would enclose the camera. Facade
   // details and roof profiles are illustrative even where height is mapped.
   const boxes=[];
   for(const block of buildings){
     const {w,d,a}=block,x=block.x-X,z=block.z-Z,c=Math.cos(a),s=Math.sin(a);
     const near=track.sample(track.near([x,z]));
     const inside=(u,v,m)=>Math.abs((u-x)*c+(v-z)*s)<w/2+m&&Math.abs((v-z)*c-(u-x)*s)<d/2+m;
     if(inside(...near,1.2)||wet(x,z))continue;
     boxes.push(inside);
     const rho=dist(near,[x,z]),house=w*d<240,roof=house&&Math.min(w,d)<14;
     const h=block.h||(house?(w*d<68?3.1:random()<.52?4.1:6.2):7.3);
     const point=(u,y,v)=>[x+c*u-s*v,y,z+s*u+c*v];
     const color=[0xc48b70,0xe8d9bb,0xd5d4c6,0xe0c7a9,0xb37861,0xb5c1bc][Math.floor(random()*6)];
     const shingles=random()<.6?0x515964:0x75615a;
     const A=w/2,B=d/2,peak=h+(roof?Math.min(2.6,d*.29):0);
     for(const k of [-1,1]){
       quad(point(-A,h,k*B),point(A,h,k*B),point(A,-.23,k*B),point(-A,-.23,k*B),shade(color,k>0?.87:.73));
       quad(point(k*A,h,-B),point(k*A,h,B),point(k*A,-.23,B),point(k*A,-.23,-B),shade(color,k>0?.97:.75));
       quad(point(-A-.19,h,k*(B+.21)),point(A+.19,h,k*(B+.21)),point(A+.19,peak,0),point(-A-.19,peak,0),shade(shingles,1+.14*k));
       if(roof)tri(point(k*A,h,B),point(k*A,h,-B),point(k*A,peak,0),shade(color,.82));
       if(rho>105||w*d<24)continue;
       for(let side=0;side<2;side++){
         const u=side?B:A,v=side?A:B,n=Math.max(1,Math.min(20,Math.floor(u/1.65)));
         const F=(l,Y,r)=>side?point(k*(v+r),Y,l):point(l,Y,k*(v+r));
         const panel=(x,y,l,b,r,col)=>quad(F(x-l,y,r),F(x+l,y,r),F(x+l,y+b,r),F(x-l,y+b,r),col);
         panel(0,h-.24,u+.09,.21,.02,0xefe8d6);
         for(let e=.94;e<h-1.34&&e<43;e+=3.05)for(let j=0;j<n;j++){
           const mid=(2*j+1)*u/n-u;
           if(e<1&&j===1&&house){
             panel(mid,0,.63,2.37,.06,0x344f52);panel(mid,1.3,.43,.84,.09,0x7698a0);continue;
           }
           panel(mid,e,.82,1.45,.04,0xe9e4d3);
           panel(mid,e+.09,.72,1.26,.065,random()<.4?0x597689:0x3b596a);
           if(rho<42)panel(mid,e+.09,.036,1.27,.09,0xece9dc);
         }
       }
     }
   }
   const free=(x,z,margin)=>!wet(x,z)&&!boxes.some(inside=>inside(x,z,margin))&&!lines.some(({line,w})=>{
     const p=[x,z];return dist(p,line.sample(line.near(p)))<w*.5+margin;
   });
   // Sample trees far enough from all the mapped street geometries.
   for(let i=0;i<378;i++){
     const x=(random()-.5)*407,z=(random()-.5)*407;
     if(!free(x,z,2.5))continue;
     const near=dist(track.sample(track.near([x,z])),[x,z]);
     tree(x,z,6+random()*10,near<42);
   }
   for(let m=4;m<track.length;m+=12.5)for(const k of [-1,1]){
     const [x,z]=track.sample(m,k*(section.selected.width/2+2.6+random()*2));
     if(free(x,z,1.4))tree(x,z,5.5+random()*4.8);
   }
   const base=faces.length;
   ribbon(track.points,.195,.106,0x04b995);
   for(let m=3;m<track.length-.6;m+=11){
     const tip=track.sample(m+.57);
     for(const k of [-.28,.28]){
       const [x,z]=track.sample(m,k);
       beam([x,.134,z],[tip[0],.134,tip[1]],.065,0xf7f6e8);
     }
   }
   // The viewer can draw the current mesh or include the trial additions
   // without rebuilding the scene, moving the camera or resetting playback.
   const original=faces.length;
   if(trial)separation(db,section,{beam,box,quad});
   function camera({position=0,overview=false,yaw=0,tilt=0}){
     const [x,z]=track.sample(position),p=track.sample(position-1.6),q=track.sample(position+3.2);
     const a=yaw+Math.atan2(q[0]-p[0],q[1]-p[1])-(overview?.45:0);
     const pitch=Math.min(overview?-.48:1.15,Math.max(-1.48,(overview?-.95:-.102)+tilt));
     const c=Math.cos(a),s=Math.sin(a),f=Math.sin(pitch),g=Math.cos(pitch);
     const forward=[s*g,f,c*g],right=[c,0,-s],up=[-s*f,g,-c*f];
     const target=[x,0,z],eye=overview?forward.map((v,i)=>target[i]-v*65):[x,1.65,z];
     return {eye,forward,right,up};
   }
   return {track,mesh:new Float32Array(faces),base,original,camera,buildings:boxes.length};
 }
 return {make};
})();
if(typeof module!=='undefined')module.exports=VTCityScene;
