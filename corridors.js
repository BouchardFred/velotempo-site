// Static scenes, with independent camera travel in metres. The axes file holds
// the source linework. All widths, buildings, vehicles and overlays are illustrative.
const VTCorridors=(()=>{
 const node=typeof module!=='undefined';
 const axes=node?require('./street-axes'):VTStreetAxes;
 const primitives=(node?require('./bridge'):VTBridge).primitives;
 const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const lerp=(a,b,t)=>a.map((x,j)=>x+(b[j]-x)*t);
 const join=(...parts)=>parts.flat().filter((p,i,a)=>i===0||distance(p,a[i-1])>.02);
 const rev=a=>a.slice().reverse();
 const clamp=(x,m,M)=>Math.max(m,Math.min(x,M));
 function curve(points){
   const offsets=[0];
   points.slice(1).forEach((p,i)=>offsets.push(offsets[i]+distance(p,points[i])));
   const length=offsets.at(-1);
   function sample(t,side=0){
     const k=offsets.findIndex(v=>v>=t),i=k<0?points.length-1:Math.max(1,k);
     const a=points[i-1],b=points[i],d=offsets[i]-offsets[i-1],p=lerp(a,b,(t-offsets[i-1])/d);
     return [p[0]+side*(b[1]-a[1])/d,p[1]-side*(b[0]-a[0])/d];
   }
   function segment(lo,hi){
     return [sample(lo),...points.filter((p,i)=>offsets[i]>lo+.05&&offsets[i]<hi-.05),sample(hi)];
   }
   function near(p){
     let dist=Infinity,at=0;
     for(let i=1;i<points.length;i++){
       const a=points[i-1],b=points[i];
       const d=offsets[i]-offsets[i-1];
       const k=clamp(((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/d,0,d);
       const error=distance(p,sample(offsets[i-1]+k));
       if(error<dist){dist=error;at=offsets[i-1]+k}
     }
     return at;
   }
   return {points,offsets,length,sample,segment,near};
 }
 function scene(id){
   const {ways:w,origin,bearing}=axes[id];
   const m=primitives(),{faces,random,shade,box,beam,quad,tri,rect}=m;
   const P=(p,h)=>[p[0],h,p[1]];
   const roads=[],hazards=[],stops=[],poles=[];
   const asphalt=0x676e72,cream=0xfffae5,gold=0xffc45b,walk=0xd5cfc0,grass=0x8ea965;
   const stroke=(a,b,width,y,col,side=0)=>{
     const len=distance(a,b);
     if(len<.001)return;
     const p=(v,f)=>[v[0]+(side+f*width/2)*(b[1]-a[1])/len,y,v[1]-(side+f*width/2)*(b[0]-a[0])/len];
     quad(p(a,-1),p(a,1),p(b,1),p(b,-1),col);
   };
   function line(ps,width,y,col,side=0){
     for(let i=1;i<ps.length;i++){
       const a=ps[i-1],b=ps[i];
       stroke(a,b,width,y,col,side);
       if(i>1){
         const prev=curve([ps[i-2],a]),next=curve([a,b]);
         const u=side-width/2,v=side+width/2;
         if(side===0){
           for(const n of [u,v])tri(P(prev.sample(prev.length,n),y),P(next.sample(0,n),y),P(a,y),col);
         }else{
           quad(P(prev.sample(prev.length,u),y),P(prev.sample(prev.length,v),y),P(next.sample(0,v),y),P(next.sample(0,u),y),col);
         }
       }
     }
   }
   function dashes(ps,step,size,width,y,c,side=0){
     const a=curve(ps);
     for(let s=.25;s<a.length;s+=step)stroke(a.sample(s,side),a.sample(Math.min(a.length,s+size),side),width,y,c);
   }
   function road(ps,width,type='road',col=asphalt){
     const y=type==='path'?.046:type==='access'?.008:.02;
     roads.push({ps,width,type});
     if(type!=='access')line(ps,width+.5,y-.003,type==='path'?0xbec2ac:0xbab8ae);
     line(ps,width,y,col);
     return curve(ps);
   }
   function crossing(a,b,width=3){
     const r=curve([a,b]);
     for(const k of [-1,1])stroke(r.sample(0,k*width/2),r.sample(r.length,k*width/2),.16,.065,cream);
   }
   const disks=(x,y,z,r,s,c,n=8)=>{
     for(let j=0;j<n;j++){
       const p=k=>[x+r*Math.cos(2*Math.PI*k/n),y,z+s*Math.sin(2*Math.PI*k/n)];
       tri([x,y,z],p(j),p(j+1),c);
     }
   };
   function tree(x,z,h=7+random()*5){
     m.tree(x,z,h,Math.abs(x)<37&&Math.abs(z)<188);
   }
   function house(x,z,w,d,h,colour,front=1,shop=false){
     box(x,-.24,z,w,h+.24,d,colour);
     box(x,h-.2,z,w+.35,.33,d+.35,0x485860);
     if(!shop){
       // Foundations, eaves, chimney caps and entrances.
       box(x,-.21,z,w+.14,.67,d+.17,0xaba393);
       box(x+w*.21,h+1.1,z+d*.2,.8,1.1,.78,0x945e47);
       box(x+w*.21,h+2.15,z+d*.2,.96,.14,.94,0x8b8d88);
       for(const k of [-1,1])box(x+k*(w*.5+.2),h-.24,z,.13,.29,d+.48,0xe4dfcd);
       const side=x+w/2+.22,other=x-w/2-.22;
       for(const k of [-1,1]){
         const u=z+k*(d/2+.2);
         quad([other,h,z],[side,h,z],[side,h-0.03,u],[other,h-.03,u],0x495663);
         tri([other,h,u],[side,h,u],[x,h+2,u],colour);
         const l=x+k*(w/2+.23);
         quad([l,h,z-d/2-.23],[l,h,z+d/2+.23],[x,h+2,z+d/2+.23],[x,h+2,z-d/2-.23],k<0?0x4a5862:0x65727b);
       }
     }
     const glass=0x446274,trim=0xefe9cf;
     for(let e=1;e<h-1;e+=3){
       for(let t=-d/2+1.6;t<d/2-1;t+=3.2){
         const u=x+front*w/2;
         box(u,e,z+t,.09,1.55,2.1,trim);box(u+.07*front,e+.08,z+t,.08,1.38,1.91,glass);
         box(u+.13*front,e+.08,z+t,.05,1.37,.07,trim);
       }
       for(let t=-w/2+1.7;t<w/2-1;t+=3.3){
         box(x+t,e,z-d/2,1.8,1.5,.08,trim);box(x+t,e+.08,z-d/2-.06,1.6,1.32,.08,glass);
       }
     }
     const wall=x+front*w/2;
     if(shop){
       box(wall,2.7,z,.94,.47,d-.3,0x1c7062);
       box(wall,3.15,z,.96,.073,d-.2,0xf2dfc2);
       for(let j=-d/2+3;j<d/2;j+=12)box(wall+front*.2,0,z+j,.3,2.69,.27,0x605d59);
     }else{
       const door=z-d*.19;
       box(wall+front*.16,.41,door,.26,2.28,1.18,0xe2decf);
       box(wall+front*.3,.43,door,.09,2.17,.96,0x344b50);
       box(wall+front*.36,1.55,door,.04,.89,.67,0x80a5ae);
       box(wall+front*.82,2.73,door,1.83,.16,2.47,0xe4e1cf);
       for(const k of [-1,1])box(wall+front*1.49,.32,door+k*.92,.12,2.42,.12,0xeae1c9);
       for(let i=0;i<3;i++)box(wall+front*(.74+i*.14),-.22,door,1.48+i*.28,.65-i*.14,2.1,0xb3b2a9);
     }
   }
   function light(x,z,dir=1,signal=false){
     poles.push([x,z]);
     const h=signal?4.5:5.35;
     box(x,-.18,z,.135,h+.32,.135,0x334c50);
     box(x,.07,z,.26,.41,.26,0x4a5656);
     if(signal){
       box(x+dir*.44,h-.28,z,1.04,.09,.12,0x314049);
       box(x+dir*.79,h-1.1,z,.52,1.31,.31,0xeea435);
       box(x+dir*.79,h-1.04,z-.16,.41,1.18,.08,0x2d3939);
       // All lenses are dark. No live phase is inferred.
       for(let j=0;j<3;j++)box(x+dir*.79,h-.91+j*.35,z-.24,.25,.25,.14,0x12272c);
     }else{
       box(x+dir*.36,h,z,.81,.08,.1,0x34484c);
       box(x+dir*.76,h-.11,z,.55,.18,.31,0x2c4447);
       box(x+dir*.76,h-.15,z,.48,.06,.25,cream);
     }
   }
   function vehicle(x,z,angle,col,bus=false){
     const c=Math.cos(angle),s=Math.sin(angle);
     const p=(u,y,v)=>[x+u*c+v*s,y,z-u*s+v*c];
     const solid=(u,y,v,W,H,D,color)=>{
       const b=(i,j,k)=>p(u+i*W/2,y+j*H,v+k*D/2);
       quad(b(-1,1,-1),b(1,1,-1),b(1,1,1),b(-1,1,1),color);
       for(const k of [-1,1]){
         quad(b(k,0,-1),b(k,1,-1),b(k,1,1),b(k,0,1),shade(color,k>0?.82:.72));
         quad(b(-1,0,k),b(1,0,k),b(1,1,k),b(-1,1,k),shade(color,.88));
       }
     };
     const W=bus?2.55:1.84,D=bus?11.8:4.38,H=bus?3.06:1.54;
     solid(0,.054,0,W+.2,.01,D+.18,0x535d62);
     solid(0,.32,0,W,bus?1.03:.62,D,col);
     if(bus){
       solid(0,1.31,-.1,W-.14,1.6,D-.3,0x254553);
       solid(0,H-.12,-.1,W-.11,.18,D-.24,0xf4eee0);
       solid(0,3.1,1,1.84,.32,5.2,0xc2c3ba);
     }else{
       const corner=(k,a,t)=>p(k*(.876-.162*t),.91+.517*t,-.16+a*(1.58-t*.58));
       for(const k of [-1,1]){
         quad(corner(k,-1,0),corner(k,1,0),corner(k,1,1),corner(k,-1,1),k>0?0x3e5969:0x243e48);
         quad(corner(-1,k,0),corner(1,k,0),corner(1,k,1),corner(-1,k,1),k>0?0x587380:0x496373);
         for(const a of [-1,1])beam(corner(k,a,0),corner(k,a,1),.09,col);
         solid(k*.985,.926,.92,.266,.117,.169,col);
         solid(k*.92,.8,.13,.033,.037,.237,0xc2caca);
         solid(0,.339,k*2.19,1.79,.19,.062,0x343e46);
         solid(0,.54,k*2.226,.45,.144,.035,0xf6efce);
       }
       solid(0,1.407,-.16,1.47,.091,2.04,col);
     }
     for(const k of [-1,1]){
       for(let v=bus?-4.95:-.4;v<D*.25;v+=bus?1.53:8)solid(k*(W/2-.07),.92,v,.06,H-.97,.1,bus?0xe9edf0:col);
       for(const a of [-1,1]){
         solid(k*W*.36,bus?.73:.62,a*D/2,.44,.16,.06,a>0?0xfff7d8:0xdd3f32);
         const r=bus?.48:.345;
         for(let j=0;j<10;j++){
           const at=(i,f)=>p(k*(W/2+f),.07+r+r*Math.sin(i*.62832),a*D*.318+r*Math.cos(i*.62832));
           quad(at(j,.045),at(j+1,.045),at(j+1,-.25),at(j,-.25),0x182a33);
           tri(p(k*(W/2+.045),.07+r,a*D*.318),at(j,.045),at(j+1,.045),0x24323b);
         }
         for(let j=0;j<12;j++){
           const rim=t=>p(k*(W/2+.058),.07+r+.63*r*Math.sin(t*Math.PI/6),a*D*.318+.63*r*Math.cos(t*Math.PI/6));
           tri(p(k*(W/2+.06),.07+r,a*D*.318),rim(j),rim(j+1),j%2?0xc4cbcc:0x78848a);
         }
       }
     }
   }
   function path(ps){
     const a=road(ps,3.4,'path',0x606e73);
     dashes(ps,4.2,1.42,.076,.049,0xead89e);
     return a;
   }
   function rail(a,side,lo,hi){
     for(let t=lo;t<hi;t+=2.45){
       const b=a.sample(t,side),e=a.sample(Math.min(hi,t+2.45),side);
       box(b[0],-.2,b[1],.12,1.02,.12,0x8b9a9b);
       beam(P(b,.8),P(e,.8),.155,0xd3d9cd);
     }
   }
   function stop(track,pos,lead=9){stops.push({at:track.near(pos),pause:Math.max(0,track.near(pos)-lead)})}
   let track;
   rect(0,-.2,0,1500,1500,grass);
   if(id==='quay'){
     const r=road(join(rev(w[115662089]),rev(w[461367662])),7.6);
     const cycle=path(rev(w[428762574]));
     const a=w[1431496866].slice(4);
     track=curve(join(cycle.points,a,w[1431496867],w[587967492].slice(0,2),w[133666208].slice(-1)));
     // A pedestrian connection is mapped across and between the carriageways.
     line(join(a,w[1431496867],w[587967492]),3,.012,walk);
     const end=track.near(w[587967492][1]);
     // The wharf outline, path, access street and both deck axes are mapped.
     const left=cycle.points.map(([x,z])=>[x-3.9,z]);
     for(let i=1;i<left.length;i++){
       const [x,z]=left[i-1],[u,v]=left[i];
       quad([x,-.08,z],[-590,-.08,z],[-590,-.08,v],[u,-.08,v],0x62a4b7);
     }
     rect(-304,-.08,190,580,385,0x62a4b7);rect(-310,-.08,-360,620,338,0x62a4b7);
     for(let i=0;i<320;i++)rect(-10-random()*169,-.07,random()*284-199,random()*4+.35,.13,0x95cbd3);
     for(let i=0;i<76;i++)tree(-221-random()*27,-260+i*5,9+random()*16);
     for(const way of [39451331,39451352]){
       const b=w[way],a=curve(b);
       road(b,11,'road');
       dashes(b,8,3,.14,.036,cream);
       if(way===39451352){
         line(join(w[133666208],b),.14,.041,cream,3.43);
         // Row of lamps on the downstream deck.
         for(let t=25;t<a.length;t+=32){
           const p=a.sample(t,5.5);
           beam(P(p,0),P(p,9.4),.15,0x727e7e);
           beam(P(p,9.4),P(a.sample(t,3.4),10.1),.16,0x727e7e);
         }
       }
       rail(a,5.25,0,a.length);rail(a,-5.25,0,a.length);
       if(way===39451331)for(const f of [-4.65,4.65]){
         for(let j=0;j<5;j++)for(let k=0;k<8;k++){
           const u=(j*8+k)*a.length/40,v=u+a.length/40;
           const l=a.sample(u,f),q=a.sample(v,f),bottom=P(l,.18),top=P(l,k?6.45:.45),endTop=P(q,k===7?.45:6.45);
           beam(top,endTop,.4,0x235047);beam(bottom,top,.33,0x235047);
           if(k&&k!==7)beam(k%2?top:bottom,k%2?P(q,.18):endTop,.28,0x235047);
           if(k&&f>0)beam(top,P(a.sample(u,-f),6.45),.28,0x235047);
         }
       }
     }
     road(join(w[39451332],w[39368575]),7.4);
     road(join(w[39451353],w[133666208]),7.8);
     road(w[9590454],7.4);
     const upstream=curve(w[39451353]);
     dashes(w[39451353],8,3,.14,.032,cream);
     line(w[39451353],.14,.033,cream,3.29);
     line(w[9590454],2.2,.012,walk,5.4);
     for(let t=9;t<65;t+=23)light(...upstream.sample(upstream.length-t,4.96),1);
     road(w[574547104],7.2);
     const dock=w[545386681];
     for(let i=1;i<dock.length;i++)tri([-11,.005,-89],P(dock[i-1],.005),P(dock[i],.005),0xc4ae89);
     for(let i=0;i<4;i++)line([[-5,-80-i*7],[3,-80-i*7]],2,.01,walk);
     for(let i=0;i<5;i++)box(-14,-.04,-77-i*6,1,.62,2.2,0xc7c2b1);
     rail(cycle,-2.06,0,69);rail(cycle,-2.06,129,cycle.length-1);
     line(r.points,1.98,.031,walk,4.93);
     for(let t=13;t<cycle.length-2;t+=19){
       const [x,z]=cycle.sample(t,-2.65);light(x,z,1);
     }
     for(let t=12;t<r.length-25;t+=15){
       const [x,z]=r.sample(t,16);
       if(z<-12)house(x,z,10.5,12,5.9,[0xb46e51,0xe1cdac,0x99aba7,0xd99a67][Math.round(t/15)%4],-1);
       tree(x-9.3,z+2.4,6+random()*4);
     }
     for(let i=0;i<52;i++)tree(30+random()*64,random()*173-183);
     for(let i=0;i<23;i++)tree(i*3+12,80+random()*27);
     for(const x of [21,39,57])house(x,53+x*.25,12,14,6.2,0xb59781,-1);

     line([[-6.6,6],[0,7],[9,8]],7.4,.023,asphalt);
     line([[-11,30],[1,32],[6.6,32.4]],7.8,.023,asphalt);
     for(const p of [[-2,1],[2,12],[3,26],[3,38]])light(...p,-1,true);
     vehicle(25,11,-1.83,0xe6ae45);vehicle(7,-93,3.14,0x47758e);
     crossing(track.sample(end-30),track.sample(end-21));crossing(track.sample(end-5),track.sample(end+4));
     hazards.push([[-7,6.9],[0,7.2],[9,8],[16,8.6],[24,10]],[[10,18],[9,26],[7,31],[3,32],[-11,30]]);
     stop(track,a[1],10);stop(track,w[587967492][1],9);
   }
   if(id==='antoine'){
     const main=join(rev(w[1563991591]),rev(w[10625305]));
     const r=road(main,9.8);
     const start=r.near(w[670790906].at(-1));
     track=curve(r.segment(start-13,start+153).map(p=>r.sample(r.near(p),4)));
     line(main,.1,.037,gold);
     for(const f of [-1,1]){
       line(main,1.49,.021,0x818991,f*4);
       line(main,.14,.034,cream,3.23*f);
       line(main,.14,.034,0x525e61,4.77*f);
       line(main,1.8,.009,walk,6*f);
       for(let v=0;v<r.length;v+=2.1){
         const [x,z]=r.sample(v,5*f);
         if(z< -43||z>145||Math.abs(z+25)<6||[670790906,670790878,1327777467,670790895,1535722805].some(i=>Math.abs(w[i].at(-1)[1]-z)<4.1))continue;
         box(x,0,z,.22,.135,2.07,0xcac9bb);
         rect(x+1.02*f,.013,z-1,1.88,.028,0x92918a);
       }
     }
     road(join(w[163846652],w[497680433]),8.4);
     const joins=[670790906,670790878,1327777467,670790895];
     for(const way of [...joins,1535722805]){
       const ps=w[way];
       road(ps,6,'access',0x7f8789);
       const f=way===1535722805?-1:1,z=ps.at(-1)[1];
       rect(6*f,.015,z,2.5,6,0x7f8789);
       for(let j=-2;j<=2;j++)rect(3.24*f,.038,z+j*1.3,.23,.6,asphalt);
       if(f===1){
         hazards.push([[12,z],[2,z]]);
         stop(track,[4,z],way===1327777467?6:9);
       }
     }
     road(w[670790892],2.1,'access',walk);
     rect(24,-.02,21,32,154,0x969e9c);
     for(const z of [-39,-14,22,45,70,93]){
       for(let k=0;k<8;k++)rect(11.4+k*3.2,.003,z,.085,5.65,cream);
       for(const k of [1,2,3,5])vehicle(13+k*3.2,z,Math.PI,[0x568f92,0xc8c9bf,0x40596d,0xb35d43][k%4]);
     }
     for(const i of [0,1,3])vehicle(9.25,track.sample(stops[i].at)[1],-Math.PI/2,i===3?0xf8cc69:0xe89734);
     vehicle(-2,25,Math.PI,0x798fa9);vehicle(2,113,0,0xdce0d9);
     house(49,19,20,147,6.28,0xb39684,-1,true);
     for(let z=-50;z<151;z+=15){
       if(Math.abs(z+25)>8)house(-18,z,12,11.5,5.68,random()<.5?0xc4b19e:0xb07d63,1);
       if(Math.abs(z+25)>7)tree(-8.7,z+2);
       if(joins.every(i=>Math.abs(w[i].at(-1)[1]-z)>4))tree(7.7,z,6.5);
     }
     for(let z=-31;z<154;z+=29)light(-7,z,1);
     for(let i=0;i<40;i++){tree(-80+i*4,166+random()*12);tree(-40,i*6-63)}
   }
   if(id==='louis'){
     const s=road(join(w[1362072951],w[355298217]),7.8);
     line(s.points,.14,.032,gold);
     for(const side of [-3.62,3.62])line(s.points,.12,.031,cream,side);
     const c=curve(join(w[162964630],rev(w[1333653013])));
     const at=c.near([0,0]);
     track=curve(c.segment(at-51,at+64));
     path(c.segment(0,at-4));path(c.segment(at+4,c.length));
     crossing(c.sample(at-4.2),c.sample(at+4.2),3.25);
     for(let f of [-1,1]){
       vehicle(...s.sample(s.near([0,0])+f*17,-f*1.8),f>0?1.32:-1.82,f>0?0xd9a240:0x3c7583);
       vehicle(...s.sample(s.near([0,0])+f*37,-f*1.8),f>0?1.32:-1.82,0xc4c9d1);
       const [x,z]=c.sample(at+f*6.5,-f*2.7);
       light(x,z,f);
       const [u,v]=c.sample(at+f*5.5,f*2.36);
       box(u,-.22,v,.1,2.8,.1,0x94998a);
       const k=P([u,v],2.28);
       quad([u-.49,k[1],v],[u,k[1]+.49,v],[u+.49,k[1],v],[u,k[1]-.49,v],0xf4c658);
     }
     for(let i=0;i<330;i++){
       const p=[random()*220-99,random()*232-110];
       if(distance(s.sample(s.near(p)),p)>10 && distance(c.sample(c.near(p)),p)>6)tree(...p);
     }
     rect(-91,-.08,103,150,93,0x659fad);
     for(let i=0;i<80;i++)rect(random()*-83-19,-.06,random()*72+64,1+3*random(),.24,0x93bbc1);
     hazards.push(s.segment(s.near([0,0])-22,s.near([0,0])+22));
     stop(track,[0,0],8);
   }
   if(id==='paiement'){
     const a=w[713076074].slice(0,3);
     track=curve(join(w[455950396],rev(a),rev(w[1537052477]),w[610255683].slice(0,4),w[610255681],w[162964630].slice(0,7)));
     const v=join(w[1319353046],w[1319353047],rev(w[457908907]),rev(w[136435324]));
     const u=join(rev(w[1319353043]),rev(w[463392081]));
     const away=join(w[1319353049],w[463392079],w[457908927]);
     const toward=join(w[457908909],w[457908908]);
     const bus=w[336926396];
     road(bus,8.1,'bus',0x8d7470);
     line(bus,.12,.033,cream);
     for(const side of [3.73,-3.73])line(bus,.13,.033,cream,side);
     road(v,8.6);road(u,6.8);road(away,9.6);road(toward,7.8);road(w[117892269],4.9);
     for(const arr of [u,v,away,toward])dashes(arr,8,3,.14,.032,cream);
     // Approximate the flare on the approach with mapped turning lanes.
     const flare=w[1319353049];
     line(flare,12.65,.019,asphalt);
     for(const f of [-3.15,3.15])dashes(flare,7.5,2.7,.12,.032,cream,f);

     for(const x of [-12,30]){
       for(const z of [-74,-56,49,64])tree(x,z,7);
     }
     for(const z of [-68,-50,56,73]){
       for(const x of [-19,32])light(x,z,x<0?1:-1);
     }
     for(let k=0;k<7;k++){
       stroke([3.2+k*2.9,-31+k*.6],[7+k*2.9,-23+k*.6],.13,.048,cream);
       stroke([3.2+k*2.9,-24+k*.6],[7+k*2.9,-30+k*.6],.13,.048,cream);
     }
     const crossing1=track.near([2,-28]),crossing2=track.near([0,0]),crossing3=track.near([1,12]);
     path(track.segment(0,crossing1-4));
     path(track.segment(crossing1+4,crossing2-5.5));
     path(join(w[162964630]));
     line(track.segment(crossing2-6,crossing3+9.1),2.94,.014,walk);
     line(w[610255681],2.94,.032,walk);
     crossing(track.sample(crossing1-4.25),track.sample(crossing1+4.25),2.9);
     crossing(track.sample(crossing2-5.36),track.sample(crossing2+5.46),2.95);
     crossing(track.sample(crossing3-4.3),track.sample(crossing3+4.4),2.95);
     for(const ps of [w[713076074].slice(2),w[610255683].slice(3)])line(ps,.16,.048,cream);
     for(const [x,z,d] of [[-.55,-34,1],[-1,-23,1],[-3.8,-15,1],[-5,-8,1],[-4.9,19,1],[25,-34,-1],[14,-17,-1],[29,-6,-1],[29,20,-1],[19,24,-1]])light(x,z,d,true);
     vehicle(-21,-31,1.345,0x28a6ae,true);
     vehicle(18,-43,0,0xdeb04c);vehicle(5,-49,Math.PI,0x658ca4);
     vehicle(-15,-5.53,1.345,0xc4ced0);vehicle(37,23,-1.81,0xedc765);
     vehicle(8,-55,Math.PI,0x8395a8);vehicle(13.5,35,0,0x346983);
     for(const x of [-41,52])for(const z of [-69,65])house(x,z,36,37,7.4,x>0?0xbaa384:0xb6ad9d,x>0?-1:1,true);
     for(let j=0;j<280;j++){
       const p=[random()*210-102,random()*220-110];
       if(Math.abs(p[1])<84&&Math.abs(p[0])<69||Math.abs(p[0])<10||roads.some(r=>{const a=curve(r.ps);return distance(a.sample(a.near(p)),p)<r.width/2+4}))continue;
       tree(...p,9+random()*8);
     }
     for(const z of [-77,-53,-39,42,59,78])light(-5,z,1);
     hazards.push([[-24,-34],[2,-28],[24,-24]],[[-17,-2.6],[-6,-.2],[0,1.1],[3,.4],[4.8,-2],[5,-6],[5,-16]],[[18,-15],[18,-1],[16,8],[12,13],[8,14.5],[1,13],[-15,9.5]]);
     stop(track,[2,-28],10);stop(track,[0,0],10);stop(track,[1,12],6);
   }
   // Explanatory arrows and numbered points can be removed without rebuilding the mesh.
   const base=faces.length;
   // Colour is an explanatory layer. Neither the dots nor arrows represent road markings.
   line(track.points,.215,.088,0x00bb94);
   for(let i=4;i<track.length-1;i+=9){
     const tip=P(track.sample(i+.68),.101);
     for(const s of [-.35,.35])beam(P(track.sample(i,s),.101),tip,.105,0xeefff0);
   }
   for(const h of hazards)dashes(h,1.22,.81,.47,.102,0xff922e);
   for(const stop of stops){
     const p=track.sample(stop.at);
     disks(p[0],.115,p[1],.85,.85,0xff952e,20);
     disks(p[0],.12,p[1],.5,.5,0xfff5d8,20);
   }
   function camera({position=0,side=0,overview=false,yaw=0,tilt=0}){
     const at=clamp(position,0,track.length);
     const [x,z]=track.sample(at,side);
     const p=track.sample(at-1.6),q=track.sample(at+3.5);
     const a=yaw+(overview?-.79:Math.atan2(q[0]-p[0],q[1]-p[1]));
     const pitch=overview?clamp(-.76+tilt,-1.49,-.27):clamp(-.11+tilt,-1.36,1.28);
     const c=Math.cos(a),s=Math.sin(a),f=Math.sin(pitch),g=Math.cos(pitch);
     const forward=[s*g,f,c*g],right=[c,0,-s],up=[-s*f,g,-c*f];
     const center=track.sample(Math.min(at+9,track.length));
     const target=[center[0],0,center[1]];
     const eye=overview?forward.map((v,i)=>target[i]-v*(id==='quay'?61:48)):[x,1.64,z];
     return {eye,forward,right,up};
   }
   return {id,origin,bearing,track,roads,stops,hazards,poles,camera,base,mesh:new Float32Array(faces)};
 }
 return {curve,scene,axes};
})();
if(typeof module!=='undefined')module.exports=VTCorridors;
