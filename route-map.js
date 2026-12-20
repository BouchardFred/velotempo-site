/* A still map of one route for the route window. It shows only that route,
   coloured by riding type, on OpenStreetMap tiles. The main map stays as
   it is underneath. */
const VTRouteMap = (() => {
  const ns='http://www.w3.org/2000/svg', D=Math.PI/180;
  const geo=([lon,lat])=>[(lon+180)/360,.5-Math.asinh(Math.tan(lat*D))/(2*Math.PI)];
  const el=(name,attrs={})=>{const e=document.createElementNS(ns,name);for(const k in attrs)e.setAttribute(k,attrs[k]);return e};
  // Zoom that fits the route's extent inside the box, with room for the pins.
  function frame(points,w,h,pad=28){
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
    const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
    const fit=Math.min((w-2*pad)/Math.max(x1-x0,1e-9),(h-2*pad)/Math.max(y1-y0,1e-9))/256;
    const zoom=Math.max(10,Math.min(17,Math.log2(fit)));
    const k=256*2**zoom;
    return {zoom,k,dx:w/2-(x0+x1)/2*k,dy:h/2-(y0+y1)/2*k};
  }
  // Runs of one riding type along the route, so each colour is one polyline.
  function runs(route){
    const sections=route.infra?.sections||[];
    if(!sections.length)return [{ride:null,from:0,to:route.coordinates.length-1}];
    const out=[];
    for(const s of sections){
      const last=out.at(-1);
      if(last&&last.ride===s.ride&&last.to===s.from)last.to=s.to;
      else out.push({ride:s.ride,from:s.from,to:s.to});
    }
    return out;
  }
  // Redraw when the window changes width, such as a phone rotating.
  let watcher=null;
  function draw(box,route,options={}){
    if(!box||!route?.coordinates?.length)return;
    watcher?.disconnect();
    if(typeof ResizeObserver!=='undefined'){
      let width=box.clientWidth;
      watcher=new ResizeObserver(()=>{if(box.isConnected&&box.clientWidth!==width){width=box.clientWidth;paint(box,route,options)}});
      watcher.observe(box);
    }
    paint(box,route,options);
  }
  function paint(box,route,{en=true}={}){
    box.replaceChildren();
    const w=box.clientWidth||600,h=box.clientHeight||240;
    const points=route.coordinates.map(geo);
    const {zoom,k,dx,dy}=frame(points,w,h);
    const z=Math.min(19,Math.max(0,Math.round(zoom))),n=2**z,size=k/n;
    const tiles=document.createElement('div');tiles.className='routeTiles';
    for(let i=Math.floor(-dx/size);i<=Math.floor((w-dx)/size);i++){
      for(let j=Math.floor(-dy/size);j<=Math.floor((h-dy)/size);j++){
        if(i<0||j<0||i>=n||j>=n)continue;
        const tile=new Image();tile.alt='';tile.draggable=false;
        // Identify this site to OpenStreetMap without sending the route.
        tile.referrerPolicy='strict-origin';
        tile.onerror=()=>{tile.hidden=true};
        tile.src='https://tile.openstreetmap.org/'+z+'/'+i+'/'+j+'.png';
        const tx=Math.round(dx+i*size),ty=Math.round(dy+j*size);
        Object.assign(tile.style,{left:tx+'px',top:ty+'px',width:Math.round(dx+(i+1)*size)-tx+'px',height:Math.round(dy+(j+1)*size)-ty+'px'});
        tiles.append(tile);
      }
    }
    const svg=el('svg',{viewBox:`0 0 ${w} ${h}`,width:w,height:h,'aria-hidden':'true'});
    const px=p=>[p[0]*k+dx,p[1]*k+dy];
    const line=(from,to)=>points.slice(from,to+1).map(p=>px(p).map(v=>v.toFixed(1)).join(',')).join(' ');
    const all=line(0,points.length-1);
    svg.append(el('polyline',{points:all,fill:'none',stroke:'white','stroke-width':9,'stroke-linecap':'round','stroke-linejoin':'round'}));
    for(const run of runs(route)){
      const ride=run.ride==null?null:VTInfra.rides[run.ride];
      const attrs={points:line(run.from,run.to),fill:'none',stroke:ride?.color||route.color||'#008368',
        'stroke-width':5,'stroke-linecap':run.ride===0?'butt':'round','stroke-linejoin':'round'};
      if(run.ride===0)attrs['stroke-dasharray']='6 4';
      svg.append(el('polyline',attrs));
    }
    [['A',points[0],'#173038','white'],['B',points.at(-1),'white','#173038']].forEach(([label,p,fill,ink])=>{
      const [x,y]=px(p),g=el('g');
      g.append(el('circle',{cx:x,cy:y,r:11,fill,stroke:'#173038','stroke-width':2.5}));
      const t=el('text',{x,y:y+4.5,'text-anchor':'middle','font-size':12,'font-weight':700,fill:ink});
      t.textContent=label;g.append(t);svg.append(g);
    });
    const credit=document.createElement('a');credit.className='routeCredit';
    credit.href='https://www.openstreetmap.org/copyright';credit.target='_blank';credit.rel='noopener';
    credit.textContent=en?'© OpenStreetMap contributors':'© Contributeurs OpenStreetMap';
    box.append(tiles,svg,credit);
  }
  // The riding types the route uses, best first, for the key under the map.
  function legend(route,en=true){
    const used=new Set((route.infra?.sections||[]).map(s=>s.ride));
    return VTInfra.rides.map((k,i)=>[k,i]).filter(([,i])=>used.has(i)).sort((a,b)=>(a[1]||99)-(b[1]||99)).map(([k])=>
      '<span><i class="key '+k.key+'" style="--c:'+k.color+'"></i>'+k.emoji+' '+(en?k.en:k.fr)+'</span>').join('');
  }
  return {draw,legend,frame};
})();
if(typeof module!=='undefined')module.exports=VTRouteMap;
