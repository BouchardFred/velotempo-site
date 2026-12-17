(()=>{
'use strict';
if(document.getElementById('driveway').hidden)return;

'use strict';
const el=id=>document.getElementById(id),fr=new URLSearchParams(location.search).get('lang')==='fr',pick=(en,frText)=>fr?frText:en;
document.documentElement.lang=fr?'fr':'en';
const tr={
back:['Planner','Planificateur'],lang:['FR','EN'],eyebrow:['Saint-Antoine · Street study','Saint-Antoine · Étude de rue'],
title:['Where the driveway crosses the bike lane','Quand une sortie de stationnement traverse la bande cyclable'],
intro:['Move the yellow car out of the parking lot. Rotate the street to see how a parked car can hide an approaching cyclist.','Faites avancer la voiture jaune. Faites pivoter la scène pour voir comment une voiture stationnée peut cacher un cycliste qui approche.'],
drag:['Drag to rotate','Glissez pour pivoter'],mov:['Move the car','Déplacer la voiture'],park:['Parking lot','Stationnement'],road:['Roadway','Chaussée'],
l1:['Painted bike lane','Bande cyclable peinte'],l2:['Exiting car','Voiture qui sort'],l3:['Paths cross here','Zone de croisement'],focus:['Show highlights','Afficher les repères'],
note:['Illustration inspired by reports from Saint-Antoine. Buildings and distances are invented. The scene shows a possible conflict, without predicting a crash or recommending a manoeuvre.','Scène inspirée des observations sur la rue Saint-Antoine. Les bâtiments et les distances sont fictifs. La scène illustre un conflit possible, sans prédire une collision ni recommander de manœuvre.']};
for(const [id,pair] of Object.entries(tr))if(el(id))el(id).textContent=pick(...pair);
for(const [id,t] of [['left',['Rotate left','Tourner à gauche']],['right',['Rotate right','Tourner à droite']],['reset',['Reset view','Vue initiale']],['scene',['Car crossing a painted bike lane. Use the arrow keys to rotate the view.','Voiture traversant une bande cyclable. Utilisez les flèches pour faire pivoter la scène.']]]){
 el(id).title=pick(...t);el(id).setAttribute('aria-label',pick(...t))}
const phases=[
[['In the parking lot','Dans le stationnement'],['A parked vehicle sits between the driver and the cyclist approaching along the lane.','Un véhicule stationné se trouve entre la personne au volant et le cycliste qui arrive.']],
[['Across the sidewalk','Sur le trottoir'],['The driveway crosses the walking route first. The bike lane comes immediately after it.','La sortie traverse d’abord le trottoir. La bande cyclable se trouve juste après.']],
[['Across the bike lane','Sur la bande cyclable'],['The car and cyclist use the same strip of pavement here. A painted line leaves the driveway open.','La voiture et le vélo empruntent ici la même portion de chaussée. La ligne peinte laisse la sortie ouverte.']],
[['Beyond the lane','Au-delà de la bande'],['The rear of the car has cleared the bike lane. Each driveway creates another crossing like this one.','L’arrière de la voiture a dégagé la bande cyclable. Chaque entrée crée un autre croisement de ce type.']]];
// Orthographic scene. World axes run along the street, vertically and across the street.
// Triangles are transformed and depth-tested on the CPU, including when WebGL is unavailable.
const canvas=el('scene'),ctx=canvas.getContext('2d',{alpha:false}),pi=Math.PI,sin=Math.sin,cos=Math.cos;
const geom=[],moving=[],overlay=[],buildings=[],planting=[],shopSigns=[];
let mesh=geom;
const palette=new Map();
function shade(c,s=1){
 if(typeof c==='number')return c;
 let k=c+':'+Math.round(s*100);if(palette.has(k))return palette.get(k);
 let n=parseInt(c.slice(1),16),t=v=>Math.max(0,Math.min(255,Math.round(v*s))),u=(t(n>>16)|t(n>>8&255)<<8|t(n&255)<<16|0xff000000)>>>0;
 palette.set(k,u);return u
}
const sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]),scale=(v,m)=>v.map(x=>x*m);
function norm(a){return scale(a,1/(Math.hypot(...a)||1))}
function cross([x,y,z],[a,b,c]){return [y*c-z*b,z*a-x*c,x*b-y*a]}
function tri(a,b,c,col){mesh.push(...a,...b,...c,shade(col))}
function quad(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col)}
function slab(x,y,z,w,d,c){quad([x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2],c)}
function box(x,y,z,w,h,d,c){
 const a=x-w/2,b=x+w/2,m=z-d/2,n=z+d/2,t=y+h;
 slab(x,t,z,w,d,c);slab(x,y,z,w,d,shade(c,.62));
 for(const q of [a,b])quad([q,y,m],[q,t,m],[q,t,n],[q,y,n],shade(c,q===a?.81:.69));
 for(const q of [m,n])quad([a,y,q],[a,t,q],[b,t,q],[b,y,q],shade(c,q===n?.91:.76))
}
function tube(a,b,r,c,N=7,r2=r){
 const dir=norm(sub(b,a)),u=norm(cross(dir,Math.abs(dir[1])<.96?[0,1,0]:[1,0,0])),v=cross(dir,u);
 let A,B;
 for(let j=0;j<=N;j++){let rad=add(scale(u,cos(2*pi*j/N)),scale(v,sin(2*pi*j/N))),C=add(a,scale(rad,r)),D=add(b,scale(rad,r2));
 if(j){let color=shade(c,.84+.12*rad[1]-.1*rad[0]+.07*rad[2]);quad(A,B,D,C,color);tri(a,A,C,color);tri(b,B,D,color)}
 A=C;B=D}
}
function orb(x,y,z,a,b,d,c,n=8,h=5){
 function at(i,j){let u=2*pi*(i+.3*(j%2))/n,v=pi*(j/h-.5);return [x+a*cos(v)*cos(u),y+b*sin(v),z+d*cos(v)*sin(u)]}
 for(let j=0;j<h;j++)for(let i=0;i<n;i++){
 let A=at(i,j),B=at(i+1,j),C=at(i+1,j+1),D=at(i,j+1),q=norm(sub(scale(add(add(A,B),add(C,D)),.25),[x,y,z]));
 quad(A,B,C,D,shade(c,.87+.19*q[1]-.11*q[0]+.04*q[2]))
 }
}
function disk(x,y,z,a,b,c,n=18){for(let i=0;i<n;i++){let f=i*2*pi/n,g=f+2*pi/n;tri([x,y,z],[x+a*cos(f),y,z+b*sin(f)],[x+a*cos(g),y,z+b*sin(g)],c)}}
function shadow(x,y,z,w,d,c){disk(x+.16*w,y,z-.07*d,.65*w,.55*d,c)}
const paint='#fffdf3',ink='#1b3640',asphalt='#69777c';
const marking=(x,z,w,d,c=paint,y=.012)=>slab(x,y,z,w,d,c);
slab(0,-.14,-4,85,72,'#e9f1eb');
box(0,-.12,-4.5,29,.12,20.8,asphalt);
marking(0,-11.1,29,7.6,'#93a29e',.003);
marking(0,-4.35,29,1.80,'#727f80',.003);
for(let x=-14;x<14;x+=2.75)marking(x+.5,0,1.45,.094,'#f5d795');
for(let z of [-3.42,3.42])marking(0,z,29,.114);
for(let x=-14;x<14;x+=3.5){
 if(Math.abs(x)>1.8)marking(x,-9.95,.08,4.55,paint,.017);
 if(Math.abs(x)>1.85){box(x,.004,-6.25,3.47,.128,1.86,'#e2e1d6');box(x,.002,-5.3,3.48,.155,.15,'#fcf6e9')}
 box(x,.004,5.6,3.47,.135,.6,'#deded1');
}
for(let side of [-1,1]){box(side*8.1,.001,-6.25,12.8,.11,1.89,'#d3d6cd');box(side*8.1,.002,-5.26,12.8,.144,.11,'#f7f5ed')}
for(let x=-14;x<15;x+=1.5)marking(x,-6.25,.022,1.82,'#b6bdb3',.137);
marking(0,-6.21,3.4,1.83,'#c3c7c0',.012);
for(let s of [-1,1]){
 marking(s*1.66,-6.25,.09,1.92,paint,.021);
 for(let x=1.93;x<14;x+=1.12)marking(s*x,-5.04,.12,.24,'#4d6165',.018)
}
for(let x=-12.6;x<=13;x+=5.3)if(Math.abs(x)>2)box(x,.01,-11.65,1.62,.13,.2,'#f1e3bf');
mesh=overlay;
for(let x of [-7.94,7.94])marking(x,-4.35,12.92,1.73,'#3ca585',.024);
marking(0,-4.35,2.96,1.73,'#f29174',.026);
for(let i=-4;i<=6;i++){
 let x=i*.48,z1=Math.max(-.86,-1.48-x),z2=Math.min(.86,1.32-x);
 if(z1>=z2)continue;
 quad([x+z1,.036,-4.35+z1],[x+z2,.036,-4.35+z2],[x+z2+.156,.036,-4.35+z2],[x+z1+.156,.036,-4.35+z1], '#fff4d9')
}
mesh=geom;
function symbol(x,z,s){
 let l=(a,b,h,k,w=.05)=>{let m=w/(Math.hypot(h-a,k-b)||1)/2,g=(k-b)*m,f=(a-h)*m,P=(r,t)=>[x+s*r,.044,z+t];
 quad(P(a+g,b+f),P(h+g,k+f),P(h-g,k-f),P(a-g,b-f),paint)};
 for(let r of [-.48,.48])for(let j=0;j<16;j++){let u=j*pi/8;l(r+.30*cos(u),.14+.30*sin(u),r+.30*cos(u+pi/8),.14+.30*sin(u+pi/8))}
 l(-.48,.14,-.2,-.24);l(-.2,-.24,0,.14);l(0,.14,-.48,.14);l(-.2,-.24,.29,-.24);l(.29,-.24,.48,.14);l(0,.14,.29,-.24);l(.29,-.24,.22,-.4);l(.22,-.4,.38,-.4);l(-.35,-.29,-.1,-.29);
 l(1,-.03,1.68,-.03,.11);l(1.38,-.3,1.67,-.03,.11);l(1.38,.25,1.67,-.03,.11)
}
for(let x of [-10,-3.9,7.5,12])symbol(x,-4.35,-1);
for(let x of [-11.25,-4.4,3.6,10.7])symbol(x,4.35,1);
function car(x,z,c){
 let body=(a,h,b,w,H,d,k)=>box(x+a,h,z+b,w,H,d,k);
 let P=(i,j,k)=>[x+i,j,z+k],tyre='#23303a',glass='#233f4b';
 shadow(x,.05,z,1.85,4.12,'#48585f');slab(x,.052,z,1.86,3.7,'#384d53');
 body(0,.24,0,1.8,.48,3.85,c);body(0,.32,0,1.66,.37,4.0,c);body(0,.66,-.03,1.78,.15,3.68,c);
 for(let i of [-1,1]){
  for(let j of [-1,1]){
   tube(P(i*.74,.32,j*1.25),P(i*.945,.32,j*1.25),.315,tyre,15);
   tube(P(i*.944,.32,j*1.25),P(i*.957,.32,j*1.25),.195,'#aabcd0',10);
   tube(P(i*.957,.32,j*1.25),P(i*.97,.32,j*1.25),.105,'#627784',8);
   body(.59*i,.54,1.984*j,.38,.16,.046,j===1?'#fffce3':'#d44e40');
   body(i*.907,.69,j*.48,.022,.035,.18,'#dde3de')
  }
  body(.924*i,.855,.77,.158,.105,.22,c);
  body(0,.325,2.005*i,1.21,.12,.03,tyre);
  body(0,.37,2.022*i,.41,.122,.03,'#d8e0df');
  quad(P(i*.83,.79,-1.58),P(i*.71,1.37,-1.02),P(i*.71,1.37,.33),P(i*.83,.79,1.15),glass);
  for(let [a,b] of [[-1.55,-1.01],[-.3,-.34],[1.13,.33]])tube(P(i*.83,.79,a),P(i*.71,1.37,b),.049,a===-.3?tyre:c,6)
 }
 for(let [a,b] of [[-1.58,-1.02],[1.15,.33]])quad(P(-.83,.79,a),P(-.71,1.37,b),P(.71,1.37,b),P(.83,.79,a),a>0?'#3b5963':'#2d4853');
 body(0,1.35,-.355,1.47,.09,1.43,c);
 body(0,.78,1.46,1.51,.067,.72,c)
}
car(2.78,-9.24,'#6f9bb7');car(-3.08,-9.40,'#e8e2d9');car(8.61,-9.21,'#b86350');
mesh=moving;car(0,0,'#ffc03d');mesh=geom;
function tree(x,z,s){
 const grass='#68a675',a='#498b64',b='#79b576';
 shadow(x,.16,z,1.85*s,1.5*s,'#819787');
 tube([x,.14,z],[x,1.96*s,z],s*.116,'#99755a',7,.07*s);
 for(let i of [-1,1])tube([x,.92*s,z],[x+i*.54*s,1.95*s,z+.1*i*s],.06*s,'#785641',6,.04*s);
 orb(x-.42*s,1.98*s,z-.08*s,s*.74,s*.86,s*.7,grass,7,4);
 orb(x+.35*s,1.91*s,z+.2*s,s*.77,s*.74,s*.72,a,7,4);
 orb(x,2.62*s,z,s*.79,s*.88,s*.84,b,7,4)
}
function planter(x,z,s){
 box(x,.12,z,1.42,.18,1.03,'#bba78e');box(x,.305,z,1.27,.033,.89,'#73885e');
 tree(x,z,s);
 for(let i of [-1,1])orb(x+.38*i,.48,z+.13*i,.38,.25,.32,'#90bc65',6,4)
}
mesh=buildings;
for(let side of [-1,1]){
 const x=side*8.03,z=-13.30,H=side>0?3.64:4.05,C=side>0?'#df936b':'#e5c584',trim=side>0?'#1c7868':'#e46542';
 box(x,0,z,11.55,H,3.0,C);box(x,H,z,11.77,.155,3.15,'#fff6df');
 box(x,H+.16,z,11.08,.045,2.61,'#869593');
 for(let j of [-2.15,1.4]){
  box(x+j,H+.21,z,1.4,.36,1.15,'#c3c9c3');for(let v=-.54;v<.56;v+=.16)box(x+j+v,H+.575,z,.062,.02,.83,'#627472')
 }
 for(let i=-2;i<=2;i++){
 const X=x+i*2.17;
 box(X,.18,-11.75,1.99,2.15,.12,'#fff7e2');
 box(X,.23,-11.66,1.8,2.024,.092,'#395e69');
 box(X,.28,-11.60,.06,1.95,.051,'#fdf4df');
 box(X,1.81,-11.60,1.81,.06,.051,'#fdf4df');
 if(i===0)box(X+.18,.87,-11.54,.041,.39,.069,'#fee5a7')
 }
 for(let i=-12;i<12;i++){
 const X=x+i*.45;
 quad([X,2.87,-11.77],[X+.45,2.87,-11.77],[X+.45,2.42,-10.83],[X,2.42,-10.83],i%2?trim:'#fff7e5');
 box(X+.225,2.23,-10.83,.45,.2,.065,i%2?trim:'#fff7e5')
 }
 box(x,3.01,-11.75,4.3,.51,.18,'#fdf4de');
 shopSigns.push([x,3.265,-11.65,side===1?'MARCHÉ':'CAFÉ'])
}
for(let j of [-10,10,-5.86,6.75])planter(j,-6.28,j===-5.86?1.06:.93);
for(let x of [-11.25,-6.55,6.95,11.2]){
 box(x,.16,-5.98,.084,1.25,.084,ink);box(x,1.41,-5.98,.24,.08,.24,ink);box(x,1.03,-5.98,.19,.33,.19,'#fef4be')
}
mesh=planting;
for(let i of [-1,1])plant(i);
function plant(i){box(i*8.2,.14,5.55,11.5,.06,1.1,'#c3d2ac');planter(i*8.2,5.6,.92)}
mesh=geom;
// Rider and bicycle. The crank drives separate pedals and the bent legs meet at the hips.
function bike(x,z){
 const P=(a,y,b=0)=>[x+a,y,z+b],link=(a,b,r,c,n=7)=>tube(P(...a),P(...b),r,c,n);
 const tire='#152d32',rim='#bbc7c9',frame='#003b45',skin='#be805b',suit='#2257bb',shorts='#162f48';
 shadow(x,.047,z,1.95,.41,'#39665c');
 for(let k of [-.60,.60]){
 for(let j=0;j<24;j++){
 const A=j*pi/12,B=A+pi/12,l=(a,r)=>[k+r*cos(a),.362+r*sin(a),0];
 link(l(A,.339),l(B,.339),.032,tire,5);link(l(A,.306),l(B,.306),.012,rim,4);
 if(j%2===0)link([k,.362,0],l(A,.32),.006,rim,3)
 }
 link([k,.362,-.078],[k,.362,.078],.05,frame)
 }
 const C=[.044,.322],H=[-.425,.835],S=[.19,.907];
 for(const [a,b] of [[H,[-.60,.362]],[H,S],[C,H],[C,S],[S,[.6,.362]],[C,[.60,.362]]])link(a,b,.03,frame);
 link(S,[.218,1],.022,ink);link([.32,1.02],[.104,1.015],.046,tire);
 link(H,[-.466,1.10],.025,ink);link([-.466,1.1,-.31],[-.466,1.1,.31],.026,ink);
 link([.04,.322,-.046],[.04,.322,.046],.113,ink);
 for(let i of [-1,1]){
 const foot=[.044+i*.11,.32+i*.13,i*.13],knee=[i>0?-.144:-.211,i>0?.795:.591,i*.148],hip=[.227,1.065,.072*i],shoulder=[-.115,1.49,.153*i],elbow=[-.252,1.25,.21*i],hand=[-.47,1.11,.262*i];
 link([.044,.322,i*.082],foot,.021,tire);
 link([foot[0]-.124,foot[1]+.041,foot[2]],[foot[0]+.081,foot[1]+.082,foot[2]],.052,'#fff2da');
 link(hip,knee,.081,shorts);link(knee,[foot[0]+.055,foot[1]+.103,foot[2]],.055,skin);
 link(shoulder,elbow,.067,suit);link(elbow,hand,.051,skin);orb(...P(...hand),.061,.055,.055,tire,6,4)
 }
 orb(...P(.207,1.085),.145,.119,.15,shorts);
 tube(P(.185,1.136),P(-.107,1.461),.143,suit,10,.18);
 orb(...P(-.12,1.455),.158,.13,.20,suit);
 link([-.129,1.45],[-.174,1.625],.081,skin);
 orb(...P(-.218,1.687),.148,.173,.139,skin,9,6);
 orb(...P(-.198,1.781),.181,.114,.17,'#f8f7e6',10,6);
 link([-.345,1.71,-.106],[-.345,1.71,.106],.031,ink);
 link([-.295,1.78],[-.416,1.773],.031,'#f6f6ec');
 tube(P(.283,1.257),P(.023,1.584),.124,'#fff2d6',8,.115)
}
bike(3.85,-4.34);
const packed=a=>new Float64Array(a);
let chunks=[geom,overlay,buildings,planting,moving].map(packed);
let yaw=-.48,elev=.65,pending=false,sw=0,sh=0,img,pixels,depth;
function paintScene(){
 pending=false;
 const rect=canvas.getBoundingClientRect(),ratio=Math.min(2.4,Math.max(1.5,devicePixelRatio||1)),W=Math.max(1,Math.round(rect.width*ratio)),H=Math.max(1,Math.round(rect.height*ratio));
 if(W!==sw||H!==sh){sw=canvas.width=W;sh=canvas.height=H;img=ctx.createImageData(W,H);pixels=new Uint32Array(img.data.buffer);depth=new Float32Array(W*H)}
 depth.fill(-1e4);pixels.fill(shade('#e9f1eb'));
 const c=cos(yaw),s=sin(yaw),f=sin(elev),g=cos(elev),k=Math.min(W/14,H/12.9),baseX=W*.5,baseY=H*.5,offset=4.62,centerY=1.04;
 const X=(x,z)=>baseX+k*(x*c-(z+offset)*s),Y=(x,y,z)=>baseY+k*(f*(x*s+(z+offset)*c)-(y-centerY)*g),Z=(x,y,z)=>y*f+g*(x*s+z*c);
 const carZ=-11.8+Number(el('position').value)*.108;
 // Per-pixel barycentric depth avoids sorting artefacts when cars cover lane markings.
 function draw(arr,move){
 for(let i=0;i<arr.length;i+=10){
 const x=arr[i],y=arr[i+1],z=arr[i+2]+move,X1=arr[i+3],Y1=arr[i+4],Z1=arr[i+5]+move,X2=arr[i+6],Y2=arr[i+7],Z2=arr[i+8]+move;
 const ax=X(x,z),ay=Y(x,y,z),bx=X(X1,Z1),by=Y(X1,Y1,Z1),cx=X(X2,Z2),cy=Y(X2,Y2,Z2);
 let l=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),r=Math.min(W-1,Math.floor(Math.max(ax,bx,cx))),t=Math.max(0,Math.ceil(Math.min(ay,by,cy))),b=Math.min(H-1,Math.floor(Math.max(ay,by,cy)));
 if(l>r||t>b)continue;
 let area=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);if(Math.abs(area)<.00001)continue;
 let ux=(cy-ay)/area,uy=(ax-cx)/area,vx=(ay-by)/area,vy=(bx-ax)/area;
 const u0=(l-ax)*ux+(t-ay)*uy,v0=(l-ax)*vx+(t-ay)*vy,az=Z(x,y,z),dz1=Z(X1,Y1,Z1)-az,dz2=Z(X2,Y2,Z2)-az,clr=arr[i+9];
 for(let j=t;j<=b;j++){
 let u=u0+(j-t)*uy,v=v0+(j-t)*vy;
 for(let q=l+j*W,end=r+j*W;q<=end;q++,u+=ux,v+=vx){
 if(u<-.000001||v<-.000001||u+v>1.000001)continue;
 let p=az+u*dz1+v*dz2;
 if(depth[q]<=p){depth[q]=p;pixels[q]=clr}
 }
 }
 }}
 draw(chunks[0],0);if(el('overlay').checked)draw(chunks[1],0);
 // Remove foreground scenery on the reverse view so the driveway stays visible.
 const showShops=c>-.13||elev>1.1;
 if(showShops)draw(chunks[2],0);draw(chunks[3],0);draw(chunks[4],carZ);
 ctx.putImageData(img,0,0);
 if(c>.35&&showShops)for(let [x,y,z,name] of shopSigns){
 const a=X(x,z),b=Y(x,y,z);
 if(a<0||a>=W||b<0||b>=H||depth[Math.floor(b)*W+Math.floor(a)]>Z(x,y,z)+.1)continue;
 ctx.save();ctx.translate(a,b);ctx.transform(c,s*f,0,g,0,0);ctx.fillStyle='#25433f';ctx.font='bold '+k*.39+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(name,0,0);ctx.restore()
 }
 let phase=carZ+2 < -7.17?0:carZ+2 < -5.24?1:carZ-2 < -3.42?2:3;
 if(el('status').parentNode.dataset.phase!==String(phase)){
 el('status').parentNode.dataset.phase=phase;el('status').textContent=pick(...phases[phase][0]);el('detail').textContent=pick(...phases[phase][1]);el('position').setAttribute('aria-valuetext',el('status').textContent)}
}
function request(){if(!pending){pending=true;requestAnimationFrame(paintScene)}}
function rotate(a,h=0){yaw+=a;elev=Math.max(.43,Math.min(1.29,elev+h));request()}
const slider=el('position'),run=document.createElement('button'),row=document.createElement('div');
row.className='carControls';run.className='primary';row.append(run);slider.parentNode.append(row);
const advance=VTRide.speed(run,pick);
let last=0,step=0,value=0;
function pause(){cancelAnimationFrame(step);step=0;last=0;run.textContent=pick('Move car','Avancer')}
function move(t){
 if(last)value+=advance(t-last)*100/32;
 last=t;slider.value=Math.min(100,value);request();
 if(value>=100)pause();else step=requestAnimationFrame(move);
}
run.onclick=()=>{if(step)return pause();value=+slider.value>=100?0:+slider.value;run.textContent='Pause';step=requestAnimationFrame(move)};
slider.oninput=()=>{pause();request()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});pause();
el('overlay').onchange=request;
el('reset').onclick=()=>{yaw=-.48;elev=.65;request()};
el('left').onclick=()=>rotate(-pi/6);el('right').onclick=()=>rotate(pi/6);
canvas.onkeydown=e=>{if(/^Arrow/.test(e.key)){e.preventDefault();rotate(e.key==='ArrowRight'?.19:e.key==='ArrowLeft'?-.19:0,e.key==='ArrowUp'?.09:e.key==='ArrowDown'?-.09:0)}};
let pointer=null;
canvas.onpointerdown=e=>{if(!e.isPrimary)return;pointer={x:e.clientX,y:e.clientY,id:e.pointerId};canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{if(pointer&&e.pointerId===pointer.id){rotate((pointer.x-e.clientX)*.009,(e.clientY-pointer.y)*.006);pointer.x=e.clientX;pointer.y=e.clientY}};
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=()=>{pointer=null};
if(window.ResizeObserver)new ResizeObserver(request).observe(canvas);window.onresize=request;request();
})();
