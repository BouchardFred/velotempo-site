/* "Ride for fun": finds rides of a chosen length and amount of climbing. The
   price of each street is the planner's own; docs/ride-for-fun.md says what is
   added. Runs in the page (fun.js) and in Node (tests/fun.cjs). */
const VTRide=(()=>{
  'use strict';
  // Metres in a row on a busy street with no lane before the planner's grade
  // stops at D (VTUtility.dealbreakers.long, checked by tests/fun.cjs).
  const LONG=600;
  const INF=1e9;
  // Flat speed in km/h, and minutes added by each 100 m of climbing (net of
  // the time won back going down). Estimates.
  const PACE={easy:{flat:17,climb:6.5},steady:{flat:23,climb:4.6},fast:{flat:29,climb:3.2}};
  const PARK=/^(Promenade de la Gatineau|Promenade Champlain|Promenade du Lac-Fortune|Gatineau Parkway|Champlain Parkway|Fortune (Lake )?Parkway)/;
  function engine(g){
    // g: a,b,m,kind,flags,name,names,cost(summer there/back),level,code, up,down, stopF,stopB, soft,green,water, profile(e)
    const N=g.N,E=g.n,start=new Int32Array(N+1);for(let e=0;e<E;e++){start[g.a[e]+1]++;start[g.b[e]+1]++}for(let i=0;i<N;i++)start[i+1]+=start[i];
    const item=new Int32Array(E*2),at=start.slice();for(let e=0;e<E;e++){item[at[g.a[e]]++]=e;item[at[g.b[e]]++]=e}
    // South of Gamelin the parkway stays open to cars.
    const park=Uint8Array.from(g.name.subarray(0,E),(n,e)=>PARK.test(g.names[n])&&g.nodes[2*g.a[e]+1]>45.449?1:0);
    const there=new Float32Array(E),back=new Float32Array(E),heapC=new Float32Array(E*2+9),heapN=new Int32Array(E*2+9);
    // A street at stress level 4 with no path or lane, as in the planner.
    const hard=e=>g.level[e]>=4&&g.code[e]!==1&&g.code[e]!==2&&g.code[e]!==3;
    function prices(o){
      for(let e=0;e<E;e++){
        const km=g.m[e]/1000,free=park[e]&&o.carfree,nature=g.green[e]/10;
        const hill=o.hills?Math.min(.6,Math.max(g.up[e],g.down[e])/Math.max(20,g.m[e])*12):0;
        const base=1.4*km*(1-.45*nature)*(1-hill)+(g.kind[e]===9?.3*km:0)+(o.flat?(g.up[e]+g.down[e])*.012:0),risk=i=>free?g.path*km:g.cost[i][e];
        // Looking for a way around busy streets without a lane.
        const no=o.paved&&g.soft[e],worse=o.calm&&!free&&hard(e)?3:1;
        there[e]=no||!(g.flags[e]&1)?INF:base+risk(0)*worse+g.stopF[e]*.22+.03;
        back[e]=no||!(g.flags[e]&2)?INF:base+risk(1)*worse+g.stopB[e]*.22+.03;
      }
    }
    // Best ways from one place (ahead) or to it. "used" blocks cost more.
    function tree(root,ahead,limit,used){
      const cost=new Float32Array(N).fill(INF),metres=new Float32Array(N),via=new Int32Array(N).fill(-1),done=new Uint8Array(N);let size=0;
      const push=(c,n)=>{let i=size++;while(i){const p=(i-1)>>1;if(heapC[p]<=c)break;heapC[i]=heapC[p];heapN[i]=heapN[p];i=p}heapC[i]=c;heapN[i]=n};
      cost[root]=0;push(0,root);
      while(size){
        const u=heapN[0],c=heapC[--size],q=heapN[size];let i=0;for(;;){let k=2*i+1;if(k>=size)break;if(k+1<size&&heapC[k+1]<heapC[k])k++;if(heapC[k]>=c)break;heapC[i]=heapC[k];heapN[i]=heapN[k];i=k}heapC[i]=c;heapN[i]=q;
        if(done[u])continue;done[u]=1;if(metres[u]>limit)continue;
        for(let i=start[u];i<start[u+1];i++){const e=item[i],isA=g.a[e]===u,v=isA?g.b[e]:g.a[e];if(done[v])continue;
          let w=isA===ahead?there[e]:back[e];if(w>=INF)continue;if(used?.has(e))w=w*3+g.m[e]/1000*6;
          const n=cost[u]+w;if(n<cost[v]){cost[v]=n;metres[v]=metres[u]+g.m[e];via[v]=e;push(n,v)}}
      }
      return {root,ahead,cost,metres,via,done};
    }
    // Directed blocks: e+1 from a to b, -(e+1) from b to a.
    function path(t,v){const p=[];while(v!==t.root){const e=t.via[v];if(e<0)return null;const u=g.a[e]===v?g.b[e]:g.a[e];p.push((g.a[e]===(t.ahead?u:v)?1:-1)*(e+1));v=u}return t.ahead?p.reverse():p}
    const other=e=>e>0?g.b[e-1]:g.a[-e-1],origin=e=>e>0?g.a[e-1]:g.b[-e-1];
    // Remove little spurs: a block ridden and at once ridden back.
    function tidy(p){const o=[];for(const e of p){if(o.length&&o.at(-1)===-e)o.pop();else o.push(e)}return o}
    /* Rides cross themselves in places; only blocks ridden twice count. */
    function measure(p,o){
      const pace=PACE[o.pace]||PACE.steady,r={blocks:p,m:0,busyName:0,safe:0,nature:0,paths:0,stops:0,signals:0,again:0,busy:0,soft:0,parkway:0,steady:0,steadyAt:0};
      const seen=new Map(),h=[],d=[];let last=-1e9,run=0,busy=0,on=new Map();
      for(const x of p){
        const e=Math.abs(x)-1,m=g.m[e],f=x>0,free=park[e]&&o.carfree;
        r.safe+=free?g.path*m/1000:g.cost[f?0:1][e];r.nature+=m*g.green[e]/10;if(g.code[e]===1||g.code[e]===2||free)r.paths+=m;if(g.soft[e])r.soft+=m;if(park[e])r.parkway+=m;
        if(seen.has(e))r.again+=m;seen.set(e,1);
        if(!free&&hard(e)){busy+=m;on.set(g.name[e],(on.get(g.name[e])||0)+m);if(busy>r.busy){r.busy=busy;r.busyName=[...on].sort((a,b)=>b[1]-a[1]).find(([n])=>g.names[n])?.[0]||0}}else if(m>60){busy=0;on=new Map()}
        const v=g.profile(e),k=v.length;for(let i=0;i<k;i++){if(i===0&&d.length)continue;h.push(f?v[i]:v[k-1-i]);d.push(r.m+m*i/(k-1))}
        r.m+=m;const s=f?g.stopF[e]:g.stopB[e];if(s&&r.m-last>60){r.stops++;if(s===2)r.signals++;if(r.m-run>r.steady){r.steady=r.m-run;r.steadyAt=run}run=r.m;last=r.m}
      }
      if(r.m-run>r.steady){r.steady=r.m-run;r.steadyAt=run}
      // Climbing: only rises of 3 m or more count, as bike computers do.
      let low=h[0],top=h[0],up=0,rising=false;
      for(const z of h){if(rising){if(z>top)top=z;else if(top-z>3){up+=top-low;low=z;rising=false}}else{if(z<low)low=z;else if(z-low>3){top=z;rising=true}}}
      if(rising)up+=top-low;
      r.h=h;r.d=d;r.climb=up;r.minutes=r.m/1000/pace.flat*60+up/100*pace.climb+r.stops*.2+r.soft/1000*.6;
      r.nature/=r.m;r.paths/=r.m;r.repeat=r.again/r.m;r.score=Math.min(100,Math.round(100*2**(-(r.safe/(r.m/1000)-g.path)/g.half)));
      return r;
    }
    // How good a ride is, for choosing among those that fit. Not shown.
    const worth=r=>r.score+14*r.nature-45*Math.max(0,r.repeat-.06)-2.2*Math.max(0,r.stops/(r.m/10000)-4)-(r.busy>LONG?40:0)+Math.min(6,r.steady/1000);
    const climbs=r=>{ // Stretches rising 25 m or more at 3% or more.
      const out=[];let i=0;const {h,d}=r;while(i<h.length-1){let j=i,best=i;while(j<h.length-1){j++;if(h[j]>h[best])best=j;if(h[best]-h[j]>6||d[j]-d[best]>350)break}const up=h[best]-h[i],m=d[best]-d[i];if(up>=25&&up/m>=.03){out.push({from:d[i],to:d[best],up,grade:up/m});i=best}else i++}
      return out.sort((a,b)=>b.up-a.up);
    };
    /* o: mode 'loop' | 'there' (to a place and back) | 'oneway'; start, end (nodes);
       time [min,max] minutes; climb [min,max] m; pace; paved; carfree. A generator. */
    function* find(o){
      // "size" is minutes, or metres when o.unit is 'km'.
      const pace=PACE[o.pace],km=o.unit==='km',mid=(o.size[0]+o.size[1])/2,mins=km?mid/1000/pace.flat*60:mid;
      let L=Math.max(3000,km?mid:(mid-Math.max(o.climb[0],Math.min(o.climb[1],mid*1.2))/100*pace.climb)/60*pace.flat*1000*.95);
      prices({...o,hills:o.climb[0]>=mins*2.2,flat:o.climb[1]<=mins*2});
      const all=[];
      for(let round=0;round<2;round++){
        const from=all.length;yield* search(o,L,all,round);
        const got=all.slice(from).map(r=>km?r.m:r.minutes).sort((a,b)=>a-b),half=got[got.length>>1];
        if(!half||all.filter(r=>fits(r,o)).length>=8&&Math.abs(half/mid-1)<.08)break;
        L*=Math.max(.6,Math.min(1.6,mid/half));
      }
      if(!all.some(r=>fits(r,o)&&r.busy<=LONG)){prices({...o,calm:true,hills:o.climb[0]>=mins*2.2,flat:o.climb[1]<=mins*2});yield* search(o,L,all,1)}
      return choose(all,o);
    }
    function* search(o,L,all,round){
      // The turn at a destination stays, even when it doubles back.
      const add=(p,rest)=>{if(!p||!p.length)return;p=rest?tidy(p).concat(tidy(rest)):tidy(p);if(!p.length)return;const r=measure(p,o);all.push(r)};
      const F=tree(o.start,true,L*.7),X=78100,Y=111195,pos=v=>[(g.nodes[2*v]-g.nodes[2*o.start])*X,(g.nodes[2*v+1]-g.nodes[2*o.start+1])*Y];
      const height=g.height;
      let vias=[];
      if(o.mode==='oneway'){
        const used=new Set(),B0=tree(o.end,false,L*1.2);add(path(tree(o.start,true,L*1.3),o.end));
        for(let k=0;k<6;k++){const A=k?tree(o.start,true,L,used):F,B=k?tree(o.end,false,L,used):B0;const c=pick(A,B,0,L,o);for(const v of c){const p=path(A,v),q=path(B,v);if(p&&q)add(p.concat(q))}for(const e of all.at(-1)?.blocks||[])used.add(Math.abs(e)-1);yield (round+k/6)/2}
      }else{
        if(o.mode==='there')vias=[o.end,o.end,o.end];
        else{
          // Turning points: the best in each direction, at three distances.
          const cell=new Map();
          for(let v=0;v<N;v++){const m=F.metres[v];if(!F.done[v]||m<L*.2||m>L*.56)continue;const [x,y]=pos(v),ring=m<L*.32?0:m<L*.44?1:2,k=ring*16+((Math.atan2(y,x)/Math.PI+1)*8|0)%16,q=F.cost[v]/m*1000-(o.climb[0]>200?Math.max(0,height[v]-height[o.start])*.02:0),b=cell.get(k);if(!b||q<b[0])cell.set(k,[q,v])}
          vias=[...cell.values()].sort((a,b)=>a[0]-b[0]).slice(0,30).map(c=>c[1]);
        }
        let n=0;const spent=new Set();
        for(const A of vias){
          const first=path(n&&o.mode==='there'?tree(o.start,true,L*1.2,spent):F,A)||(o.mode==='there'?path(tree(o.start,true,1e6),A):null);n++;if(!first)continue;
          const used=new Set(first.map(e=>Math.abs(e)-1)),m1=first.reduce((a,e)=>a+g.m[Math.abs(e)-1],0),left=L-m1;
          const T=tree(A,true,Math.max(left,m1)*.9,used),B=tree(o.start,false,Math.max(left,m1)*1.05,used);
          if(o.mode==='there'){const q=path(B,A);if(q)add(first,q);for(const e of first)spent.add(Math.abs(e)-1)}
          for(const v of pick(T,B,m1,L,o)){const p=path(T,v),q=path(B,v);if(p&&q){if(o.mode==='there')add(first,p.concat(q));else add(first.concat(p,q))}}
          yield (round+n/vias.length)/2;
        }
      }
    }
    // Where to join two halves so that the whole has the length wanted.
    function pick(A,B,m1,L){
      const best=new Map();
      for(let v=0;v<N;v++){if(!A.done[v]||!B.done[v]||A.cost[v]>=INF||B.cost[v]>=INF)continue;const m=m1+A.metres[v]+B.metres[v];if(m<L*.86||m>L*1.14)continue;
        const q=(A.cost[v]+B.cost[v])/(A.metres[v]+B.metres[v]+1)*1000+Math.abs(m/L-1)*8,x=Math.floor(g.nodes[2*v]*28),y=Math.floor(g.nodes[2*v+1]*40),k=x*4096+y,b=best.get(k);if(!b||q<b[0])best.set(k,[q,v])}
      return [...best.values()].sort((a,b)=>a[0]-b[0]).slice(0,5).map(b=>b[1]);
    }
    const miss=(v,[a,b],s)=>v<a?(a-v)/s:v>b?(v-b)/s:0;
    const size=(r,o)=>o.unit==='km'?r.m:r.minutes,off=(r,o)=>miss(size(r,o),o.size,(o.size[0]+o.size[1])*.05)+miss(r.climb,o.climb,40),fits=(r,o)=>!off(r,o)&&r.repeat<(o.mode==='there'?1:.4);
    function choose(all,o){
      for(const r of all){r.off=off(r,o);r.worth=worth(r)-r.off*9}
      const fit=all.filter(r=>fits(r,o)),list=(fit.length?fit:all).sort((a,b)=>b.worth-a.worth),out=[];
      const most=fit.length?6:3;
      for(const share of [.5,.72]){for(const r of list){if(out.length>=most)break;if(out.includes(r))continue;const mine=new Set(r.blocks.map(e=>Math.abs(e)));if(out.every(q=>{let s=0;for(const e of new Set(q.blocks.map(e=>Math.abs(e))))if(mine.has(e))s+=g.m[e-1];return s/Math.min(r.m,q.m)<share}))out.push(r)}}
      return {rides:out,fits:fit.length>0,tried:all.length};
    }
    const run=o=>{const it=find(o);for(;;){const r=it.next();if(r.done)return r.value}};
    function nearest(lon,lat){let b=0,d0=1e9;for(let v=0;v<N;v++){const d=Math.hypot((g.nodes[2*v]-lon)*78100,(g.nodes[2*v+1]-lat)*111195);if(d<d0&&rideable[v]){d0=d;b=v}}return b}
    // Places you can both reach and leave on pavement, one-way loops included.
    const rideable=(()=>{
      const reach=ahead=>{const seen=new Uint8Array(N),todo=[hub];seen[hub]=1;while(todo.length){const u=todo.pop();for(let i=start[u];i<start[u+1];i++){const e=item[i],isA=g.a[e]===u,v=isA?g.b[e]:g.a[e];if(!seen[v]&&!g.soft[e]&&g.kind[e]<9&&g.flags[e]&(isA===ahead?1:2)){seen[v]=1;todo.push(v)}}}return seen};
      let hub=0,d0=1e9;for(let v=0;v<N;v++){const d=Math.hypot(g.nodes[2*v]+75.7135,g.nodes[2*v+1]-45.4285);if(d<d0&&start[v+1]-start[v]>2){d0=d;hub=v}}
      const a=reach(true),b=reach(false);return a.map((q,v)=>q&b[v]);
    })();
    return {find,run,measure,climbs,nearest,park,other,origin,N,E};
  }
  // Opens fun-map.json (tools/fun-map.cjs).
  function unpack(D){
    const n=D.n,g={n,names:D.names,path:D.rates.best,half:D.rates.half,land:D.land,places:D.places};
    const open=([wide,step,s])=>{const b=atob(s),k=b.length/wide,o=new (wide===1&&!step?Uint8Array:Int32Array)(k);
      if(!step){for(let i=0;i<k;i++)o[i]=b.charCodeAt(i);return o}
      for(let i=0;i<k;i++){let z=0;for(let w=wide-1;w>=0;w--)z=(z<<8|b.charCodeAt(w*k+i))>>>0;o[i]=(z>>>1^-(z&1))+(i>=step?o[i-step]:0)}return o};
    g.raw=open(D.nodes);g.nodes=Float64Array.from(g.raw,v=>v/1e6);g.N=g.nodes.length/2;for(const k of ['a','b','m','name','count','shape'])g[k]=open(D[k]);
    const way=open(D.way),ride=open(D.ride),stop=open(D.stop);g.green=open(D.green);
    g.kind=way.map(v=>v&15);g.flags=way.map(v=>v>>4);g.code=ride.map(v=>v&15);g.level=ride.map(v=>v>>4);g.stopF=stop.map(v=>v&3);g.stopB=stop.map(v=>v>>2&3);g.soft=stop.map(v=>v>>4);
    g.cost=D.cost.map(c=>Float32Array.from(open(c),(v,e)=>v/1000*g.m[e]/1000));
    const h=open(D.height),count=open(D.rise),at=new Int32Array(n+1);for(let e=0;e<n;e++)at[e+1]=at[e]+count[e];
    g.profile=e=>{const v=new Array(count[e]);for(let i=0;i<v.length;i++)v[i]=h[at[e]+i]/10;return v};
    g.up=new Float32Array(n);g.down=new Float32Array(n);g.height=new Float32Array(g.N);for(let e=0;e<n;e++){for(let i=at[e]+1;i<at[e+1];i++){const d=(h[i]-h[i-1])/10;if(d>0)g.up[e]+=d;else g.down[e]-=d}g.height[g.a[e]]=h[at[e]]/10;g.height[g.b[e]]=h[at[e+1]-1]/10}
    return g;
  }
  return {engine,unpack,PACE,LONG};
})();
if(typeof module!=='undefined')module.exports=VTRide;
