// Orthographic projection of fixed geometry along the sun direction.
// A byte stores the highest caster, in 20 cm units. Reused across frames.
function sunlight(mesh,base){
 const n=2048,bits=new Uint8Array(n*n);
 for(let i=0;i<base;i+=10){
   const top=Math.max(mesh[i+1],mesh[i+4],mesh[i+7]);
   if(top<.29)continue;
   const ax=1024+7*(mesh[i]-1.03*mesh[i+1]),ay=1024+4*(mesh[i+2]-.46*mesh[i+1]),
         bx=1024+7*(mesh[i+3]-1.03*mesh[i+4]),by=1024+4*(mesh[i+5]-.46*mesh[i+4]),
         cx=1024+7*(mesh[i+6]-1.03*mesh[i+7]),cy=1024+4*(mesh[i+8]-.46*mesh[i+7]);
   const l=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),r=Math.min(n-1,Math.max(ax,bx,cx)),
         t=Math.max(0,Math.ceil(Math.min(ay,by,cy))),b=Math.min(n-1,Math.max(ay,by,cy));
   if(l>r||t>b)continue;
   const a=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
   if(Math.abs(a)<.0001)continue;
   const dx=(cy-ay)/a,ex=(ay-by)/a,dy=(ax-cx)/a,ey=(bx-ax)/a;
   for(let y=t;y<=b;y++){
     let u=(l-ax)*dx+(y-ay)*dy,v=(l-ax)*ex+(y-ay)*ey;
     for(let x=l;x<=r;x++,u+=dx,v+=ex){
       if(u<0||v<0||u+v>1)continue;
       const h=(1-u-v)*mesh[i+1]+u*mesh[i+4]+v*mesh[i+7];
       if(h>.25)bits[y*n+x]=Math.min(255,Math.max(bits[y*n+x],Math.round(h*5)));
     }
   }
 }
 return bits;
}
function shadeFrame(px,zbuf,w,h,f,eye,right,up,forward,sun){
 for(let y=0;y<h;y++){
   const yn=(h*.5-y)/f,dx=forward[0]+up[0]*yn,dy=forward[1]+up[1]*yn,dz=forward[2]+up[2]*yn;
   const sky=Math.sqrt(Math.min(1,Math.max(0,dy)*1.7));
   const skyPixel=0xff000000|((239-15*sky)<<16)|((241-59*sky)<<8)|(236-127*sky);
   for(let i=y*w,end=i+w,x=-w*.5;i<end;i++,x++){
     const inv=zbuf[i];if(!inv){px[i]=skyPixel;continue}
     const d=1/inv,xx=x/f,X=eye[0]+(dx+right[0]*xx)*d,Y=eye[1]+dy*d,Z=eye[2]+(dz+right[2]*xx)*d;
     const v=px[i],r=v&255,g=v>>8&255,b=v>>16&255;
     let sh=0,grain=0;
     if(Y<.26&&d<56){
       const hash=Math.imul(Math.floor(X*37),1597334677)^Math.imul(Math.floor(Z*37),3812015801);
       grain=(((Math.imul(hash^(hash>>>15),2246822519)>>>24)-127)*.108)*(1-d/56);
       if(Y<-.03&&b>g)grain+=6*Math.sin(Z*7+Math.sin(X*.94));
     }
     if(Y>-.8&&Y<50&&d<185){
       const a=1024+(X-1.03*Y)*7,c=1024+(Z-.46*Y)*4;
       if(a>=0&&a<2047&&c>=0&&c<2047){
         const j=(a|0)+2048*(c|0),k=Y*5+(Y<.24?.45:2.6),u=a-(a|0),v=c-(c|0);
         sh=((sun[j]>k)*(1-u)+(sun[j+1]>k)*u)*(1-v)+((sun[j+2048]>k)*(1-u)+(sun[j+2049]>k)*u)*v;
       }
     }
     const mist=Math.max(0,1-1/(1+.0032*(d-10))),m=1-mist;
     px[i]=0xff000000|(Math.min(255,Math.max(0,(r*(1.04-.39*sh)+grain)*m+222*mist))|0)|
       (Math.min(255,Math.max(0,(g*(1.02-.31*sh)+grain)*m+234*mist))<<8)|
       (Math.min(255,Math.max(0,(b*(.99-.18*sh)+grain)*m+240*mist))<<16);
   }
 }
}

/* Perspective view of static triangle meshes. Hardware rendering where available,
   with a depth-buffered canvas fallback for WebGL-disabled devices. */
function makeViewer(canvas,mesh,base=mesh.length){
 let limit=mesh.length;
 const sun=sunlight(mesh,base);
 const gl=canvas.getContext('webgl',{alpha:false,antialias:true,preserveDrawingBuffer:true});
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 let draw,dispose=()=>{};
 if(gl){
   const prog=gl.createProgram();
   function shader(type,source){
     const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
     if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
     gl.attachShader(prog,s);
   }
   shader(gl.VERTEX_SHADER,`
    attribute vec3 p,col;
    uniform vec3 eye,side,up,dir;
    uniform vec2 scale;
    varying vec3 color,world;
    void main(){
      if(p.y < -5000.){
        world=vec3(p.x/scale.x,p.y,p.z/scale.y);color=col;
        gl_Position=vec4(p.x,p.z,.99999,1.);return;
      }
      vec3 a=p-eye;
      float z=dot(a,dir);
      gl_Position=vec4(vec2(dot(a,side),dot(a,up))*scale,z*1.00028-0.28,z);
      color=col; world=p;
    }`);
   shader(gl.FRAGMENT_SHADER,`
    precision highp float;
    varying vec3 color,world;
    uniform vec3 eye,dir,up,side;
    uniform sampler2D sunlight;
    float shade(vec2 uv,float level){return step(level,texture2D(sunlight,uv).r);}
    void main(){
      if(world.y < -5000.){
        float elevation=max(0.,normalize(dir+up*world.z+side*world.x).y);
        float blue=sqrt(min(1.,elevation*1.7));
        gl_FragColor=vec4(mix(vec3(.925,.945,.937),vec3(.427,.714,.878),blue),1.);
        return;
      }
      float d=length(eye-world);
      vec3 c=color;
      if(world.y < .26){
        vec2 px=floor(world.xz*37.);
        float grain=fract(52.982*fract(dot(px,vec2(.06711056,.00583715))));
        c+=.103*(grain-.5)*max(0.,1.-d/56.);
        if(world.y<-.03&&c.b>c.g)c+=.024*sin(world.z*7.+sin(world.x*.94));
      }
      vec2 pos=(world.xz-world.y*vec2(1.03,.46))*vec2(7.,4.)+1024.;
      float shadow=0.;
      if(world.y>-.8&&d<185.&&min(pos.x,pos.y)>=0.&&max(pos.x,pos.y)<2047.){
        vec2 uv=(floor(pos)+.5)/2048.;
        vec2 f=fract(pos);
        float bias=(5.*world.y+(world.y<.24?.45:2.6))/255.;
        bias=max(bias,.001);
        vec2 dx=vec2(1./2048.,0.);
        shadow=mix(mix(shade(uv,bias),shade(uv+dx,bias),f.x),mix(shade(uv+dx.yx,bias),shade(uv+dx.xx,bias),f.x),f.y);
      }
      c*=vec3(1.04,1.02,.99)-shadow*vec3(.39,.31,.18);
      float haze=1.-1./(1.+.0032*max(0.,d-10.));
      gl_FragColor=vec4(mix(c,vec3(.87,.918,.941),haze),1.);
    }
`);
   gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
   gl.useProgram(prog);
   const v=new Float32Array(mesh.length*1.8+18);
   v.set([-1,-6000,-1,0,0,0, 3,-6000,-1,0,0,0, -1,-6000,3,0,0,0]);
   let k=18;
   const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
   for(const opt of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,opt,gl.NEAREST);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,2048,2048,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,sun);
   for(let i=0;i<mesh.length;i+=10){
     const c=mesh[i+9];
     for(let j=i;j<i+9;j+=3){v[k++]=mesh[j];v[k++]=mesh[j+1];v[k++]=mesh[j+2];v[k++]=(c>>16)/255;v[k++]=(c>>8&255)/255;v[k++]=(c&255)/255}
   }
   const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW);
   for(const [name,offset] of [['p',0],['col',12]]){
     const id=gl.getAttribLocation(prog,name);gl.enableVertexAttribArray(id);gl.vertexAttribPointer(id,3,gl.FLOAT,false,24,offset)
   }
   const loc=Object.fromEntries(['eye','side','up','dir','scale'].map(s=>[s,gl.getUniformLocation(prog,s)]));
   gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
   dispose=()=>{gl.deleteBuffer(buffer);gl.deleteTexture(tex);gl.deleteProgram(prog)};
   gl.clearColor(.779,.898,.957,1);
   draw=({eye,forward,right,up},w,h,f)=>{
     gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
     for(const [key,value] of [['eye',eye],['dir',forward],['side',right],['up',up]])gl.uniform3fv(loc[key],value);
     gl.uniform2f(loc.scale,2*f/w,2*f/h);gl.drawArrays(gl.TRIANGLES,0,3+limit*3/10);
   };
 }else{
   const ctx=canvas.getContext('2d',{alpha:false});
   let image,zbuf,px;
   function triangle(a,b,c,rgb,w,h){
     const x0=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0]))),x1=Math.min(w-1,Math.floor(Math.max(a[0],b[0],c[0])));
     const y0=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1]))),y1=Math.min(h-1,Math.floor(Math.max(a[1],b[1],c[1])));
     if(x0>x1||y0>y1)return;
     const area=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);
     if(Math.abs(area)<1e-6)return;
     const du=(c[1]-a[1])/area,dv=(a[1]-b[1])/area,uy=(a[0]-c[0])/area,vy=(b[0]-a[0])/area;
     const dc=c[2]-a[2],db=b[2]-a[2],col=0xff000000|((rgb&255)<<16)|(rgb&65280)|(rgb>>16);
     for(let y=y0;y<=y1;y++){
       let u=(x0-a[0])*du+(y-a[1])*uy,v=(x0-a[0])*dv+(y-a[1])*vy;
       for(let j=y*w+x0;j<=y*w+x1;j++,u+=du,v+=dv){
         if(u<-.000001||v<-.000001||u+v>1.000001)continue;
         const z=a[2]+db*u+dc*v;
         if(z>=zbuf[j]){zbuf[j]=z;px[j]=col}
       }
     }
   }
   draw=({eye,forward,right,up},w,h,f)=>{
     if(!image||image.width!==w||image.height!==h){
       image=ctx.createImageData(w,h);px=new Uint32Array(image.data.buffer);zbuf=new Float32Array(w*h)
     }
     px.fill(0xfff4e5c7);zbuf.fill(0);
     function point(i){
       const a=[mesh[i]-eye[0],mesh[i+1]-eye[1],mesh[i+2]-eye[2]];
       return [dot(a,right),dot(a,up),dot(a,forward)]
     }
     const project=p=>[w*.5+f*p[0]/p[2],h*.5-f*p[1]/p[2],1/p[2]];
     const near=.14;
     for(let i=0;i<limit;i+=10){
       const a=point(i),b=point(i+3),c=point(i+6),col=mesh[i+9];
       if(Math.max(a[2],b[2],c[2])<near)continue;
       if(Math.min(a[2],b[2],c[2])>=near){triangle(project(a),project(b),project(c),col,w,h);continue}
       const pts=[];
       let m=c;
       for(const n of [a,b,c]){
         if((n[2]>=near)!==(m[2]>=near)){
           const t=(near-m[2])/(n[2]-m[2]);
           pts.push(project([m[0]+(n[0]-m[0])*t,m[1]+(n[1]-m[1])*t,near]));
         }
         if(n[2]>=near)pts.push(project(n));
         m=n;
       }
       for(let j=2;j<pts.length;j++)triangle(pts[0],pts[j-1],pts[j],col,w,h)
     }
     shadeFrame(px,zbuf,w,h,f,eye,right,up,forward,sun);
     ctx.putImageData(image,0,0);
   };
 }
 const viewer=(camera,moving,showHighlights=true)=>{
   limit=showHighlights?mesh.length:base;
   const {width,height}=canvas.getBoundingClientRect();if(!width||!height)return;
   const ratio=Math.min(devicePixelRatio||1,gl?2:moving?1:1.6,(gl?2000:moving?880:1350)/width);
   const w=Math.round(width*ratio),h=Math.round(height*ratio);
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
   draw(camera,w,h,Math.max(w*.66,h*.75));
 };
 viewer.dispose=dispose;return viewer;
}
