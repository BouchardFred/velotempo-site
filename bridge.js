/* Pont Lady-Aberdeen, looking SW. Local axes are right, up, forward.
   The road centrelines come from OSM ways 39451352 and 39451331.
   Cross-sections, elevation, vegetation, light spacing and colours are illustrative. */
const VTBridge=(()=>{
 const start=[-75.7004493,45.4577281],end=[-75.7021149,45.4561922];
 const dx=(end[0]-start[0])*111195*Math.cos(start[1]*Math.PI/180),dy=(end[1]-start[1])*111195;
 const length=Math.hypot(dx,dy),crossing=215;
 const other=[[-75.7002045,45.4575951],[-75.701878,45.4560634]];
 const offset=other.map(([x,y])=>(dy*(x-start[0])*Math.cos(start[1]*Math.PI/180)-dx*(y-start[1]))*111195/length);
 const parallel=(offset[0]+offset[1])/2;
 function camera({position,side,overview,yaw=0,tilt=0}){
   const pitch=overview?-0.52+tilt:-.045+tilt;
   const a=overview?-.82+yaw:yaw;
   const c=Math.cos(a),s=Math.sin(a),f=Math.sin(pitch),g=Math.cos(pitch);
   const forward=[s*g,f,c*g],right=[c,0,-s],up=[-s*f,g,-c*f];
   const center=[-8,0,30+position*.72];
   const eye=overview?forward.map((v,i)=>center[i]-v*86):[4.22+side,1.58,position-5.5];
   return {eye,forward,right,up};
 }
 function primitives(){
   const faces=[];
   let seed=70;
   const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   const shade=(n,k)=> (Math.min(255,Math.round((n>>16)*k))<<16)|(Math.min(255,Math.round((n>>8&255)*k))<<8)|Math.min(255,Math.round((n&255)*k));
   const tri=(a,b,c,col)=>faces.push(...a,...b,...c,col);
   function quad(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col)}
   function rect(x,y,z,w,d,c){const a=x-w/2,b=x+w/2,l=z-d/2,r=z+d/2;quad([a,y,l],[a,y,r],[b,y,r],[b,y,l],c)}
   function box(x,y,z,w,h,d,col){
     const a=x-w/2,b=x+w/2,l=z-d/2,r=z+d/2,t=y+h;
     rect(x,t,z,w,d,col);
     for(const u of [a,b])quad([u,t,l],[u,y,l],[u,y,r],[u,t,r],shade(col,u===a?.79:.65));
     for(const q of [l,r])quad([a,t,q],[a,y,q],[b,y,q],[b,t,q],shade(col,q===l?.9:.73));
   }
   // Rectangular structural members between two vertices.
   function beam(a,b,w,col){
     const [x,y,z]=b.map((v,i)=>v-a[i]),d=Math.hypot(x,y,z),l=Math.hypot(x,z);
     const u=l?[z/l,0,-x/l]:[1,0,0],v=[(y*u[2]-z*u[1])/d,(z*u[0]-x*u[2])/d,(x*u[1]-y*u[0])/d];
     const corners=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([m,n])=>p.map((k,i)=>k+w*.5*(m*u[i]+n*v[i])));
     const A=corners(a),B=corners(b);
     for(let j=0;j<4;j++){const k=(j+1)%4;quad(A[j],A[k],B[k],B[j],shade(col,[1,.75,.69,.91][j]))}
     quad(...A,col);quad(...B,col)
   }
   // A shared deciduous crown with asymmetrical boughs and shaded leaf clusters.
   function tree(x,z,h,detail=true){
     const leaf=[0x52784a,0x739342,0x72904a,0x577c42,0x668a52,0x7c984b,0x96a544,0x879952];
     const col=leaf[Math.floor(random()*leaf.length)],r=h*(.215+random()*.1);
     const lean=(random()-.5)*.07*h;
     const fork=[x+lean*.4,h*.32,z];
     beam([x,-.45,z],fork,h*.033,0x705744);
     function crown(cx,cy,cz,w,depth,tone,n){
       const pts=(k,y,d)=>Array.from({length:n},(_,i)=>{
         const a=2*Math.PI*(i+k)/n,rad=w*d*(.82+.3*random());
         return [cx+Math.cos(a)*rad,cy+(y+random()*.14)*depth,cz+Math.sin(a)*rad];
       });
       const low=pts(0,-.38,.88),high=pts(.45,.4,1);
       for(let i=0;i<n;i++){
         const j=(i+1)%n;
         const light=Math.cos(6.283*(i+.33)/n-.5);
         tri([cx,cy-depth*.8,cz],low[i],low[j],shade(col,tone*(.49+random()*.17)));
         quad(low[i],high[i],high[j],low[j],shade(col,tone*(.8+.13*light+random()*.2)));
         tri([cx+.16*w,cy+depth,cz],high[i],high[j],shade(col,tone*(1.01+.12*light+random()*.24)));
       }
     }
     crown(x+lean,.69*h,z,r*.92,.34*h,1,detail?7:5);
     if(detail)for(let i=0;i<5;i++){
       const a=i*1.257+random()*.55,k=r*(.61+random()*.26);
       const q=[x+lean+Math.cos(a)*k,h*(.49+random()*.29),z+Math.sin(a)*k];
       beam(fork,q,h*.014,0x695644);
       crown(...q,r*(.4+random()*.29),h*(.14+random()*.09),.86+random()*.21,5);
     }
   }
   return {faces,random,shade,tri,quad,rect,box,beam,tree};
 }
 function make(){
   const {faces,random,shade,tri,quad,rect,box,beam,tree}=primitives();
   const grey=0xcfcac0,steel=0x234d48,rail=0xc5c6bb,paint=0xfffced;
   // River and mirrored colour bands under the two spans.
   rect(0,-7.6,105,1400,1300,0x5e9fb0);
   for(let i=0;i<1900;i++)rect(random()*540-270,-7.55,random()*240-10,1+random()*7,.08+random()*.32,[0x84bfca,0x94c8ca,0x4f93a4][i%3]);
   for(const after of [false,true]){
     const shore=after?215:0;
     box(0,-9,shore+(after?190:-190),1000,8.58,380,0x90aa72);
     for(let i=0;i<17;i++){
       const x=28*i-220,h=15+random()*20;
       tri([x-65,-2,shore+(after?146:-146)],[x,h,shore+(after?155:-155)],[x+65,-2,shore+(after?146:-146)],0x82a79b);
     }
     for(let i=0;i<410;i++){
       const x=random()*560-280,z=shore+(after?1:-1)*(random()*70+2);
       if(Math.abs(x)<9||Math.abs(x-parallel)<8)continue;
       const h=4+random()*13,r=h*(.18+random()*.22);
       if(Math.abs(x)<58){tree(x,z,h,Math.abs(x)<30);continue}
       const col=[0x688d43,0xa5b450,0x648741,0x548468,0xd79b40,0xbb632d,0x456e50,0xc27a36,0x487b57][Math.floor(random()*9)];
       box(x,-.5,z,.4,h*.63,.42,0x614838);
       const ring=(y,f,turn)=>Array.from({length:6},(_,j)=>[x+r*f*Math.cos(j*Math.PI/3+turn),h*y,z+r*f*Math.sin(j*Math.PI/3+turn)]);
       const a=ring(.34,.82,0),b=ring(.69,1,.41),c=[x-r*.15,h,z];
       for(let j=0;j<6;j++){
         let k=(j+1)%6;
         tri(a[j],a[k],b[j],shade(col,.68+random()*.18));tri(a[k],b[k],b[j],shade(col,.74+random()*.18));
         tri(b[j],b[k],c,shade(col,.95+random()*.19));
       }
     }
   }
   for(const [x,width] of [[0,11.2],[parallel,11.6]]){
     rect(x+2,-7.49,107,width+3,215,0x477e8c);
     box(x,-1.52,107.5,width,1.45,215,0x9b7561);
     box(x,-.28,107.5,width+.22,.24,215,0xaaa99e);
     rect(x,0,107.5,width,520,0x676e72);
     for(let z=3;z<215;z+=9)rect(x,.014,z,.119,3.2,paint);
     for(let z=0;z<=215;z+=43){
       box(x,-7.6,z,7,5.58,1.8,0xb1aa98);
       box(x,-2.18,z,width-.5,.67,2,0xbdbcaf);
       rect(x,.017,z,width,.12,0x464e54);
       rect(x,.019,z,width,.046,0xb6bbbd);
     }
   }
   // Approach, curb, painted lane and concrete sidewalk.
   rect(4.18,.009,107,1.53,255,0x737a7c);
   rect(3.43,.023,107,.15,260,paint);
   rect(4.89,.024,107,.19,252,0x565f63);
   box(5.95,-.05,107,2,.23,250,0xccc7ba);
   // Deck drains, gutter joints and expansion strips.
   for(let z=-10;z<228;z+=17.8){
     rect(4.74,.032,z,.345,.71,0x444d4e);
     for(let k=-4;k<=4;k++)rect(4.74,.034,z+k*.071,.326,.029,0x93968c);
   }
   for(let z=-12;z<228;z+=3)box(5.024,.18,z,.148,.017,2.978,0xd9d3c6);
   for(let z=0;z<=215;z+=43){
     rect(4.23,.033,z,1.44,.071,0x424b4f);
     for(let i=-1;i<=1;i+=2)rect(4.23,.034,z+i*.047,1.44,.019,0x949998);
   }
   // Scattered grit and expansion seams on the approach.
   for(let j=0;j<430;j++){
     rect(4.8-random()**2*.35,.027,random()*225-10,.016+random()*.032,.013+random()*.036,0x605e56);
   }
   for(let z=-12;z<226;z+=3)rect(5.95,.183,z,2,.024,0x898980);
   // Railings and their shadows on the sidewalk.
   for(const x of [6.8,-5.35,parallel-5.5,parallel+5.5]){
     const deck=x===6.8?.18:0;
     box(x,-.65,107.5,.39,1.05+deck,215,0xc4bca8);
     box(x,deck+1.02,107.5,.18,.145,215,rail);
     box(x,deck+.55,107.5,.13,.096,215,rail);
     const period=x===6.8?0.33:x===-5.35?.56:2.5;
     for(let i=0;i<215/period;i++){
       const post=i%6===0,width=post?.137:.054;
       box(x,deck+.38,i*period,width,.67,width,rail);
       if(x===6.8&&post){
         box(x,deck+.399,i*period,.24,.081,.24,0x808883);
         box(x,deck+1.16,i*period,.194,.04,.164,0x939d97);
       }
     }
   }
   // Separate steel truss for the opposite direction.
   for(let z=0;z<215;z+=43){
     const heights=[.48,6.2,6.65,6.65,6.65,6.65,6.65,6.2,.48];
     for(let i=0;i<8;i++){
       const t=z+43*i/8,u=z+43*(i+1)/8,a=heights[i],b=heights[i+1];
       for(const x of [parallel-4.35,parallel+4.35]){
         beam([x,a,t],[x,b,u],.39,steel);
         if(i>0){
           box(x,a-.31,t,.46,.59,.68,0x29594d);
           beam([x,.97,t],[x,.97,u],.11,0x3f6859);
           for(const side of [-1,1])box(x+side*.213,.2,t,.062,a-.19,.405,0x326051);
         }
         beam([x,.2,t],[x,a,t],.32,steel);
         if(i&&i<7)beam([x,i%2?a:.4,t],[x,i%2?.4:b,u],.27,steel);
         beam([x,.35,t],[x,.35,u],.36,steel);
       }
       if(i){
         beam([parallel-4.35,a,t],[parallel+4.35,a,t],.28,steel);
         if(i<7)for(const dir of [-1,1])beam([parallel-4.35*dir,a,t],[parallel+4.35*dir,b,u],.14,steel);
       }
     }
   }
   for(let z=25;z<216;z+=32){
     const x=6.99;
     box(x,.12,z,.34,.86,.34,0x9b9e97);
     box(x,.65,z,.155,8.77,.155,0x969d98);
     let p=[x,9.42,z];
     for(let i=1;i<=8;i++){
       const a=i*Math.PI/16,q=[x-2.28*(1-Math.cos(a)),9.42+2.18*Math.sin(a),z];
       beam(p,q,.109,0x8a9492);p=q;
     }
     box(x-2.62,11.46,z,.89,.21,.38,0x5a6464);
     box(x-2.65,11.41,z,.7,.065,.32,0xfffada);
   }
   // Stylized roadside sign assembly, never used as traffic instructions.
   box(6.93,.1,4.09,.14,4.62,.14,0x787e78);
   box(6.93,4.25,3.975,1.95,.47,.075,0x12644d);
   // Simple strokes on the approach sign stand up to an oblique view.
   const glyphs={P:'06003041423303',O:'103041453616050110',N:'06004640',T:'0040 2026',L:'000646',
     A:'0602204246 0343',D:'06003041453606',Y:'002340 2326','-':'0343',
     B:'06003041423303 3344453606',E:'40000646 0333',R:'06003041423303 2346'};
   // Each coordinate pair is a point on a 5 by 7 grid.
   for(const [j,ch] of [...'PONT LADY-ABERDEEN'].entries()){
     if(ch===' ')continue;
     for(const path of glyphs[ch].split(' ')){
       const pt=k=>[6.062+j*.098+Number(path[k])*.017,4.59-Number(path[k+1])*.036,3.925];
       for(let k=2;k<path.length;k+=2)beam(pt(k-2),pt(k),.013,0xf3f5da);
     }
   }
   quad([6.93,3.1,3.9],[7.39,3.56,3.9],[6.93,4.02,3.9],[6.47,3.56,3.9],0xffb42f);
   box(6.93,1.93,3.975,.82,1.02,.08,0xe7eae5);
   const signPoint=(x,y)=>[6.93+x,y,3.89];
   for(const [x,y,u,v] of [[-.18,3.51,-.05,3.42],[-.05,3.42,-.1,3.35],[.15,3.51,.23,3.45],[.23,3.45,.04,3.3],[-.13,2.3,-.32,2.05],[-.32,2.05,-.31,2.17],[-.32,2.05,-.19,2.07]])beam(signPoint(x,y),signPoint(u,v),.024,0x242f31);
   for(const [ox,oy] of [[.1,.82],[0,1.69]]){
   for(const x of [6.77,7.09])for(let i=0;i<8;i++){
     const p=j=>[x+ox+.091*Math.cos(j*Math.PI/4),1.95+oy+.091*Math.sin(j*Math.PI/4),3.89];
     beam(p(i),p(i+1),.018,0x2e3631);
   }
   for(const [x,y,X,Y] of [[6.77,1.95,6.87,2.1],[6.87,2.1,6.98,1.95],[6.98,1.95,6.77,1.95],[6.98,1.95,7.04,2.11],[7.09,1.95,7.015,2.15],[7.015,2.15,6.89,2.1]])beam([x+ox,y+oy,3.89],[X+ox,Y+oy,3.89],.022,0x2e3631);
   }
   return new Float32Array(faces);
 }
 return {primitives,make,camera,start,end,length,parallel,crossing};
})();
if(typeof module!=='undefined')module.exports=VTBridge;
