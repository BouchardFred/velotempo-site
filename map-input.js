/* Pixels are relative to the map. Both map renderers keep the same geographic
   point under the pointer, even as the centre of a pinch moves. */
const VTMapInput=(()=>{
  function reframe(focus,centre,from,to,before,after,ySign=1){
    return focus.map((v,i)=>v+(i?ySign:1)*
      ((from[i]-centre[i])/before-(to[i]-centre[i])/after));
  }
  const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const midpoint=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
  const pixelsPerLevel=110;
  function bind(el,{move,end,tap,ignore=()=>false}){
    const pointers=new Map();
    let down,dragging=false,pending,frame,remaining=0,anchor,last,settle;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const point=e=>{
      const rect=el.getBoundingClientRect();
      return [e.clientX-rect.left,e.clientY-rect.top];
    };
    function cancelTap(){
      if(pending)clearTimeout(pending.timer);
      pending=null;
    }
    function stop(){
      if(frame)cancelAnimationFrame(frame);
      clearTimeout(settle);
      frame=0;remaining=0;settle=0;
    }
    function tick(now){
      const fraction=1-Math.exp(-Math.max(1,now-last)/47);
      const step=Math.abs(remaining)<.014?remaining:remaining*fraction;
      last=now;remaining-=step;
      move(anchor,anchor,2**step);
      if(remaining)frame=requestAnimationFrame(tick);
      else{frame=0;end()}
    }
    function zoom(steps,at){
      if(pointers.size)return;
      cancelTap();clearTimeout(settle);
      if(reduced.matches){
        move(at,at,2**steps);
        settle=setTimeout(()=>{settle=0;end()},90);return;
      }
      if(steps*remaining<0)remaining=0;
      remaining=Math.max(-4,Math.min(4,remaining+steps));anchor=at;
      if(!frame){last=performance.now();frame=requestAnimationFrame(tick)}
    }
    el.addEventListener('wheel',e=>{
      if(ignore(e.target)||!e.deltaY||e.altKey||e.metaKey||e.shiftKey)return;
      if(!e.cancelable)return;
      e.preventDefault();
      const pixels=e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?el.clientHeight:1);
      zoom(Math.max(-1,Math.min(1,-pixels/(e.ctrlKey?44:135))),point(e));
    },{passive:false});
    el.addEventListener('pointerdown',e=>{
      if(ignore(e.target)||e.button!==0||pointers.size>=2)return;
      if(frame||settle){stop();end()}
      const p=point(e);
      if(!pointers.size){
        const time=performance.now();
        const twice=pending&&pending.type===e.pointerType&&gap(pending.pos,p)<26&&time-pending.time<310;
        cancelTap();
        down={pos:p,target:e.target,time,type:e.pointerType,twice};
        dragging=false;
      }else{dragging=true;down.thumbZoom=false;cancelTap()}
      pointers.set(e.pointerId,p);
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove',e=>{
      if(!pointers.has(e.pointerId))return;
      const p=point(e),old=pointers.get(e.pointerId);
      if(!dragging){
        if(gap(p,down.pos)<(down.type==='touch'?7:4))return;
        // Lock the second stroke on its first deliberate movement. A horizontal
        // start is still a pan, even if the finger later changes direction.
        down.thumbZoom=down.twice&&down.type==='touch'&&
          Math.abs(p[1]-down.pos[1])>Math.abs(p[0]-down.pos[0]);
      }
      dragging=true;cancelTap();el.classList.add('drag');
      pointers.set(e.pointerId,p);
      if(down.thumbZoom){
        const steps=(p[1]-old[1])/pixelsPerLevel;
        if(steps)move(down.pos,down.pos,2**steps);
        return;
      }
      if(pointers.size===1){move(old,p,1);return}
      const other=[...pointers.values()].find(a=>a!==p);
      const ratio=Math.max(12,gap(p,other))/Math.max(12,gap(old,other));
      move(midpoint(old,other),midpoint(p,other),ratio);
    });
    function finish(e){
      if(e.type==='lostpointercapture'&&e.target!==el)return;
      if(!pointers.delete(e.pointerId))return;
      if(pointers.size)return; // Remaining finger continues panning from its current position.
      el.classList.remove('drag');
      if(dragging||e.type!=='pointerup'){cancelTap();end();return}
      const p=point(e),now=performance.now(),target=down.target;
      if(gap(p,down.pos)>8||now-down.time>600)return;
      if(down.twice){zoom(e.shiftKey?-1:1,p);return}
      pending={pos:p,type:down.type,time:now,timer:setTimeout(()=>{
        pending=null;tap(p,target);
      },310)};
    }
    for(const type of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(type,finish);
    function cancel(){
      stop();cancelTap();pointers.clear();dragging=false;el.classList.remove('drag');
    }
    return {zoom,cancel};
  }
  return {bind,reframe};
})();
if(typeof module!=='undefined')module.exports=VTMapInput;
