/* Both saved examples and searched routes use Web Mercator. */
const VTMap = (() => {
  const by = id => document.getElementById(id);
  const root = by('map'), tiles = by('tiles'), art = by('art'), tags = by('tags');
  const ns = 'http://www.w3.org/2000/svg';
  const origin = [-75.705,45.458], D = Math.PI/180;
  const geo = ([lon,lat]) => [(lon+180)/360, .5-Math.asinh(Math.tan(lat*D))/(2*Math.PI)];
  const degrees = ([x,y]) => [x*360-180,Math.atan(Math.sinh((.5-y)*2*Math.PI))/D];
  let state, zoom, focus, active=0, drag, moving=false, waiting=false, select, place;
  const local=geo, scale=()=>256*2**zoom;
  let infrastructure=true,branches=[],inspection=null;
  function uniqueBranches(routes){
    const owners=new Map();
    const paths=routes.map((r,i)=>r.coordinates.map(p=>{
      const key=p.map(x=>Math.round(x*1e5)).join(',');
      owners.set(key,(owners.get(key)||0)|(1<<i));return key;
    }));
    return paths.map((path,i)=>{
      const coords=routes[i].coordinates,sections=[];
      let run;
      path.forEach((key,j)=>{
        if(owners.get(key)!==(1<<i)){run=null;return}
        if(!run){run={start:j,length:0,indices:[]};sections.push(run)}
        if(j>run.start)run.length+=Math.hypot((coords[j][0]-coords[j-1][0])*.7,coords[j][1]-coords[j-1][1]);
        run.indices.push([j,run.length]);
      });
      return sections.sort((a,b)=>b.length-a.length).flatMap(s=>
        s.indices.sort((a,b)=>Math.abs(a[1]-s.length/2)-Math.abs(b[1]-s.length/2)).map(pair=>pair[0]));
    });
  }
  function bounds(){
    const w=root.clientWidth,h=root.clientHeight,f=by('plan').getBoundingClientRect();
    const left=matchMedia('(max-width:760px)').matches ? 0 : f.right+10;
    const cx=(left+w-(left?22:0))/2;
    root.style.setProperty('--mid',cx+'px');
    root.style.setProperty('--available',Math.max(220,w-left-28)+'px');
    const top=state?.routes.length?78:34, bottom=inspection?by('inspector').querySelector('.inspectDock').offsetHeight+48:state?.routes.length?(w-left<670?117:102):49;
    return {w,h,left,cx,cy:(h+top-bottom)/2,top,bottom};
  }
  function fit(){
    if(!state) return;
    const {w,h,left,top,bottom}=bounds();
    const a = inspection ? state.routes[active].coordinates : state.routes.length ? state.routes.flatMap(r=>r.coordinates) : state.points.length ? state.points : [origin];
    let x=Infinity,y=Infinity,X=-Infinity,Y=-Infinity;
    for (const point of a) {
      const [u,v]=local(point);
      x=Math.min(x,u); y=Math.min(y,v); X=Math.max(X,u); Y=Math.max(Y,v);
    }
    focus=[(x+X)/2,(y+Y)/2];
    const k=Math.min(Math.max(130,w-left-112)/Math.max(1e-8,X-x),Math.max(130,h-top-bottom)/Math.max(1e-8,Y-y));
    zoom=a.length===1 ? (state.points.length?15:12) : Math.max(8,Math.min(17,Math.log2(k/256)));
    if(inspection)inspection.follow=false;
    paint();
  }
  function svg(tag,props){
    const el=document.createElementNS(ns,tag);
    for (const [key,v] of Object.entries(props)) el.setAttribute(key,v);
    art.append(el);return el;
  }
  function marker(txt,css,x,y,index){
    const tag=document.createElement(index===undefined?'span':'button');
    tag.className=css;tag.style.left=x+'px';tag.style.top=y+'px';tag.textContent=txt;
    if(index!==undefined){
      const num=document.createElement('b');
      num.textContent=index+1;tag.prepend(num);
      tag.style.setProperty('--route',infrastructure?'#142f34':state.routes[index].color);
      tag.setAttribute('aria-label',(state.fr?'Trajet ':'Route ')+(index+1)+', '+(state.routes[index].corridor||state.routes[index].via||'')+', '+txt);
      tag.onclick=()=>select(index);
    }
    tags.append(tag);
  }
  function streetTiles(offsetX,offsetY,w,h){
    const visible=new Set(), z=Math.round(zoom),n=2**z,size=scale()/n;
    let failures=0;
    for(let i=Math.floor(-offsetX/size);i<=Math.floor((w-offsetX)/size);i++){
      for(let j=Math.floor(-offsetY/size);j<=Math.floor((h-offsetY)/size);j++){
        if(i<0||j<0||i>=n||j>=n) continue;
        const id='tile-'+z+'-'+i+'-'+j;
        let tile=by(id);
        if(!tile){
          tile=new Image(); tile.id=id;tile.alt='';tile.draggable=false;
          // Identify this site to OpenStreetMap without sending the planner path or query.
          tile.referrerPolicy='strict-origin';
          tile.onerror=()=>{tile.hidden=true;if(tile.isConnected && !state.demo)tileError()};
          tile.src='https://tile.openstreetmap.org/'+z+'/'+i+'/'+j+'.png';
          tiles.append(tile);
        }
        if(tile.hidden) failures++;
        const tx=Math.round(offsetX+i*size),ty=Math.round(offsetY+j*size);
        Object.assign(tile.style,{left:tx+'px',top:ty+'px',width:Math.round(offsetX+(i+1)*size)-tx+'px',height:Math.round(offsetY+(j+1)*size)-ty+'px'});
        visible.add(id);
      }
    }
    for(const tile of Array.from(tiles.children)) if(!visible.has(tile.id)) tile.remove();
    if(failures) tileError();
  }
  function tileError(){
    by('hint').hidden=false;
    by('hint').textContent=state.fr?'Fond de carte indisponible':'Street tiles unavailable';
  }
  function paint(){
    if(!state || !focus)return;
    const {w,h,left,cx,cy}=bounds(), k=scale();
    if(inspection?.follow)focus=geo(inspection.point);
    if(state.demo){
      const [west,north]=geo([-75.94,45.525]),[east,south]=geo([-75.48,45.395]);
      focus=[(east-west)*k<w?focus[0]:Math.max(west+cx/k,Math.min(east-(w-cx)/k,focus[0])),
        Math.max(north+cy/k,Math.min(south-(h-cy)/k,focus[1]))];
    }
    const dx=cx-focus[0]*k,dy=cy-focus[1]*k;
    function pix(pt){const [x,y]=local(pt);return [dx+x*k,dy+y*k]}
    art.replaceChildren();tags.replaceChildren();
    const hint=by('hint');
    hint.hidden=!state.pick;hint.textContent=state.pick||'';
    root.classList.toggle('placing',!!state.pick);
    by('caption').innerHTML='<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a> · <a href="https://routing.openstreetmap.de/about.html" target="_blank" rel="noopener">OSRM / FOSSGIS</a>';
    if(state.demo){
      tiles.style.transform='';tiles.replaceChildren();
      const [x,y]=pix([-75.94,45.525]),[right,bottom]=pix([-75.48,45.395]);
      svg('image',{href:'basemap.svg',x,y,width:right-x,height:bottom-y,preserveAspectRatio:'none'});
    }else if(inspection?.scrubbing){
      // Keep the existing tiles aligned while dragging. Fetch the new viewport on release.
      const previous=tiles.dataset;
      tiles.style.transform='translate('+(dx-Number(previous.dx))+'px,'+(dy-Number(previous.dy))+'px)';
    }else{
      tiles.style.transform='';
      tiles.dataset.dx=dx;tiles.dataset.dy=dy;
      streetTiles(dx,dy,w,h);
    }
    by('viewMode').hidden=!!inspection||!state.routes.length;
    by('viewMode').setAttribute('aria-label',state.fr?'Mode de carte':'Map view');
    by('infraView').setAttribute('aria-pressed',String(infrastructure));
    by('routeView').setAttribute('aria-pressed',String(!infrastructure));
    const legend=by('legend');
    legend.hidden=!!inspection||!infrastructure||!state.routes.length;
    if(!legend.hidden && legend.lang!==(state.fr?'fr':'en')){
      legend.lang=state.fr?'fr':'en';
      legend.innerHTML=VTInfra.kinds.map((d,j)=>'<span data-kind="'+j+'"><i class="key '+d.key+'" style="--c:'+d.color+'"></i>'+d[legend.lang]+'</span>').join('');
    }
    legend.querySelector('.over')?.classList.remove('over');
    const lines=state.routes.map((r,i)=>({r,i,pts:r.coordinates.map(pix)}))
      .sort((a,b)=>Number(a.i===active)-Number(b.i===active));
    for(const {r,i,pts} of lines){
      if(inspection&&i!==active)continue;
      const points=pts.map(p=>p.map(v=>v.toFixed(1)).join(','));
      const path={points:points.join(' '),fill:'none','stroke-linecap':'round','stroke-linejoin':'round'};
      const width=(i===active?6.8:4.7)*(w<540?.82:1);
      svg('polyline',{...path,stroke:'white','stroke-width':width+3.6});
      const pieces=infrastructure||inspection?r.infra.spans:[{from:0,to:pts.length-1}];
      for(const {from,to,kind} of pieces){
        const item=VTInfra.kinds[kind];
        const shape={...path,points:points.slice(from,to+1).join(' ')};
        const here=inspection&&from===inspection.span.from;
        if(here)svg('polyline',{...shape,stroke:'#143337','stroke-width':width+6});
        if(here)svg('polyline',{...shape,stroke:'white','stroke-width':width+3});
        if(kind===4)svg('polyline',{...shape,stroke:'#dbe2e8','stroke-width':width});
        svg('polyline',{...shape,stroke:item?.color||r.color,'stroke-width':width,
          opacity:inspection ? (here?1:.47) : r.utility?.excluded ? .50 : i===active ? 1 : .86,
          ...(kind===4?{'stroke-dasharray':'2 8'}:kind===3?{'stroke-dasharray':'5 4'}:{})});
        const hit=svg('polyline',{...shape,stroke:'transparent','stroke-width':16,style:'pointer-events:stroke;cursor:pointer','data-idx':i,'data-from':from,'data-kind':kind??''});
        if(item){
          const title=document.createElementNS(ns,'title');
          title.textContent=item[state.fr?'fr':'en'];hit.append(title);
          hit.onpointerenter=()=>legend.children[kind]?.classList.add('over');
          hit.onpointerleave=()=>legend.children[kind]?.classList.remove('over');
        }
      }
    }
    if(inspection){
      const [x,y]=pix(inspection.point);
      svg('circle',{cx:x,cy:y,r:10,fill:'white',stroke:'#122f33','stroke-width':2});
      svg('circle',{cx:x,cy:y,r:5.5,fill:VTInfra.kinds[inspection.span.kind].color});
      return;
    }
    const pins=state.points.map(pix);
    const reserved=pins.slice();
    for(const {r} of lines)if(r.waypoint){
      const pt=pix(r.waypoint);reserved.push(pt);
      svg('circle',{cx:pt[0],cy:pt[1],r:6,fill:'white',stroke:r.color,'stroke-width':3});
    }
    // Prefer a label on each route's own branch, even if most of it overlaps.
    for(const {r,i,pts} of lines.slice().sort((a,b)=>a.i-b.i)){
      const mobile=w-left<670, gap=mobile?84:94;
      const within=([x,y])=>x>left+gap/2&&x<w-gap/2&&y>76&&y<h-(mobile?108:88)&&
        !(x>w-92&&y<157)&&reserved.every(([px,py])=>Math.abs(x-px)>gap||Math.abs(y-py)>39);
      const options=branches[i].map(j=>pts[j]);
      const anchor=options.find(pt=>within(pt))||pts.find(pt=>within(pt));
      if(!anchor)continue;
      let pos=anchor;
      const [ax,ay]=anchor;
      const side=ax<cx?-1:1;
      // When there is room, put the time alongside the line and leave the facility visible.
      for(const dir of [side,-side]){
        const x=ax+dir*(mobile?51:57),y=ay;
        if(!within([x,y])||lines.some(line=>line.pts.some(([u,v])=>Math.abs(u-x)<gap/2&&Math.abs(v-y)<20)))continue;
        pos=[x,y];
        svg('line',{x1:ax,y1:ay,x2:x,y2:y,stroke:'#19363b','stroke-width':1.5});
        svg('circle',{cx:ax,cy:ay,r:3.2,stroke:'#19363b','stroke-width':1.7,fill:'#fff'});
        break;
      }
      reserved.push(pos);
      marker(r.utility?.excluded?(state.fr?'Exclu':'Excluded'):Math.max(1,Math.round(r.utility?.minutes??r.seconds/60))+' min','tag'+(active===i?' sel':''),...pos,i);
    }
    pins.forEach(([x,y],i)=>marker(state.letters?.[i]||'AB'[i],'pin'+((state.letters?.[i]||'AB'[i])==='B'?' end':''),x,y));
  }
  function schedule(){
    if(!waiting){waiting=true;requestAnimationFrame(()=>{waiting=false;paint()})}
  }
  function shift(delta){
    zoom=Math.min(state.demo?16:18,Math.max(state.demo?11.5:8,zoom+delta*.75));
    paint();
  }
  by('infraView').onclick=()=>{infrastructure=true;paint()};
  by('routeView').onclick=()=>{infrastructure=false;paint()};
  by('plus').onclick=()=>shift(1);by('minus').onclick=()=>shift(-1);by('fit').onclick=fit;
  root.onkeydown=e=>{
    if(e.target!==root) return;
    if(e.key==='+'||e.key==='=')shift(1);
    else if(e.key==='-')shift(-1);
    else if(e.key==='Home')fit();
    else if(e.key==='Enter'&&state.pick)place(degrees(focus));
    else if(e.key.startsWith('Arrow')){
      if(inspection)inspection.follow=false;
      const d=60/scale();
      focus[0]+=(e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0)*d;
      focus[1]+=(e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0)*d;
      paint();
    }else return;
    e.preventDefault();
  };
  root.onpointerdown=e=>{
    if(e.target.closest('button,a,#legend,#inspector')||e.button!==0||!e.isPrimary)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,focus:[...focus],idx:e.target.dataset.idx,from:e.target.dataset.from,kind:e.target.dataset.kind};
    moving=false;root.setPointerCapture(e.pointerId);
  };
  root.onpointermove=e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!moving && Math.hypot(dx,dy)<4)return;
    if(inspection)inspection.follow=false;
    moving=true;root.classList.add('drag');
    focus=[drag.focus[0]-dx/scale(),drag.focus[1]-dy/scale()];schedule();
  };
  root.onpointercancel=()=>{drag=null;root.classList.remove('drag')};
  root.onpointerup=e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const {idx,kind,from}=drag;root.onpointercancel();
    if(moving)return;
    const b=root.getBoundingClientRect(),{cx,cy}=bounds();
    const point=degrees([focus[0]+(e.clientX-b.left-cx)/scale(),focus[1]+(e.clientY-b.top-cy)/scale()]);
    if(state.pick){place(point);return}
    if(idx===undefined)return;
    const route=state.routes[+idx];
    const span=kind?route.infra.spans.find(s=>s.from===+from):null;
    const distance=span?VTProfile.nearest(route,span,point):undefined;
    if(inspection){if(span)seek(distance)}
    else select(+idx,span?.kind,distance);
  };
  const dock=by('inspector'),slider=by('scrub');
  function seek(metres,scrubbing=false){
    const r=state.routes[active],here=VTProfile.locate(r,metres);
    if(!here)return;
    inspection={...here,follow:true,scrubbing};
    const {span,street,distance:at}=here,kind=VTInfra.kinds[span.kind],label=kind[state.fr?'fr':'en'];
    const spans=r.infra.spans,index=spans.indexOf(span);
    slider.value=at;
    const streetText=street||(state.fr?'Nom de voie inconnu':'Street name unavailable');
    by('street').textContent=streetText;by('street').title=streetText;
    by('progress').textContent=(state.fr?'À ':'At ')+distance(at);
    by('stretch').textContent=label+' · '+distance(span.meters);
    by('stretch').style.setProperty('--c',kind.color);
    slider.setAttribute('aria-valuetext',distance(at)+(state.fr?' sur ':' of ')+distance(r.meters)+' · '+streetText+' · '+label+' · '+distance(span.meters));
    by('previous').disabled=index===0;
    by('next').disabled=index===spans.length-1;
    schedule();
  }
  function inspect(i,metres){
    const r=state.routes[i];
    if(!r?.infra.spans.length)return;
    active=i;dock.hidden=false;
    by('inspectRoute').textContent=name(r,i);
    slider.max=r.meters;
    slider.setAttribute('aria-label',state.fr?'Distance depuis le départ':'Distance from start');
    by('ribbon').replaceChildren(...r.infra.spans.map(s=>{
      const el=document.createElement('i'),kind=VTInfra.kinds[s.kind];
      el.className=kind.key;
      el.style.setProperty('--c',kind.color);
      el.style.flex=s.meters+' 0 0px';
      return el;
    }));
    zoom=Math.min(state.demo?15:16,Math.max(14.55,zoom+1.5));
    seek(metres);
    slider.focus({preventScroll:true});
  }
  let draggingSlider=false;
  slider.onpointerdown=()=>{draggingSlider=true};
  slider.oninput=()=>seek(slider.valueAsNumber,draggingSlider);
  slider.onchange=slider.onpointercancel=slider.onlostpointercapture=slider.onpointerup=()=>{
    draggingSlider=false;
    if(inspection?.scrubbing){inspection.scrubbing=false;schedule()}
  };
  slider.onkeydown=e=>{
    if(!inspection)return;
    const dir={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];
    if(dir){e.preventDefault();seek(inspection.distance+dir*(e.shiftKey?100:10))}
  };
  for(const [id,delta] of [['previous',-1],['next',1]]){
    by(id).onclick=()=>{
      const r=state.routes[active],spans=r.infra.spans;
      const span=spans[spans.indexOf(inspection.span)+delta];
      if(span)seek(VTProfile.middle(r,span));
    };
  }
  function overview(){
    inspection=null;draggingSlider=false;dock.hidden=true;fit();
    root.focus({preventScroll:true});
  }
  by('overview').onclick=overview;
  root.addEventListener('keydown',e=>{if(inspection&&e.key==='Escape')overview()});
  new ResizeObserver(()=>inspection?paint():fit()).observe(root);
  return {
    inspect,
    show(data,onSelect,onPlace,preserve=false){
      if(inspection){inspection=null;draggingSlider=false;dock.hidden=true;preserve=false}
      const same=state?.demo===data.demo;
      branches=uniqueBranches(data.routes);
      state=data;active=data.active||0;select=onSelect;place=onPlace;
      if(preserve&&same)paint();else fit();
    },
    highlight(i){if(!inspection){active=i;paint()}}
  };
})();
