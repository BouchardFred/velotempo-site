// Travel times in seconds. The pace and signal scenarios are independent.
const VTLab=(()=>{
const avg=a=>a.reduce((x,y)=>x+y,0)/a.length,fmt=x=>+x.toFixed(1),pc=x=>Math.round(x*100)+'%';
const defaults=[17,21,20],seasonal=[.95,1,.95,.75],wet=[1,.90,.75],ceil=[20,16,12];
const baseline=[0,65,40];
function ride(offset,start,leg){let t=start,w=[],points=[];offset.forEach((o,i)=>{if(i)t+=leg;let phase=Math.round((t-o+900)*1e7)/1e7%90,d=phase<30?0:90-phase;points.push([t,i],[t+d,i]);w.push(d);t+=d});return {w,points,total:w.reduce((a,b)=>a+b),repeat:w[1]>=1&&(w[0]>=1||w[2]>=1)}}
function run(o,leg){let a=Array.from({length:90},(_,i)=>ride(o,i,leg));return {mean:avg(a.map(x=>x.total)),repeat:avg(a.map(x=>+x.repeat)),stats:o.map((_,i)=>{let w=a.map(x=>x.w[i]).sort((a,b)=>a-b);return [fmt(100*(1-avg(w)/60)),fmt(avg(w)),fmt(w[85]),pc(w.filter(x=>x>=1).length/90)]})}}
function best(leg){let r;for(let i=0;i<90;i+=5)for(let j=0;j<90;j+=5){let x=run([0,i,j],leg);if(!r||x.mean<r.mean-1e-6||Math.abs(x.mean-r.mean)<1e-6&&x.repeat<r.repeat)r={...x,i,j}}return r}
function estimate(base,s,w,t,override,wait){
const c=override!=null?override:Math.max(0,[[0,0,1,0],[1,1,2,0],[0,0,1,0],[0,0,0,0]][s][t]-w);
const clearSpeed=Math.min(20,base*seasonal[s]),open=clearSpeed*wet[w],speed=Math.min(clearSpeed,ceil[c])*wet[w],rideTime=11520/speed,total=rideTime+wait;
return {c,speed,open,rideTime,total,avg:11520/total}}

function fit(km,elapsed,idle){
  const kph=60*km/(elapsed-idle);
  return idle<0||elapsed<=idle||!Number.isFinite(kph)||kph<5||kph>40?null:Math.round(kph*2)/2;
}
return {estimate,defaults,baseline,ride,run,best,fit,fmt,pc};
})();
if(typeof module!=='undefined')module.exports=VTLab;
