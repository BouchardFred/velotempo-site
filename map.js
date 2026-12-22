/* Both saved examples and searched routes use Web Mercator. */
const VTMap = (() => {
  const by = id => document.getElementById(id);
  const root = by('map'), tiles = by('tiles'), art = by('art'), tags = by('tags');
  const ns = 'http://www.w3.org/2000/svg';
  const origin = [-75.705,45.458], D = Math.PI/180;
  const geo = ([lon,lat]) => [(lon+180)/360, .5-Math.asinh(Math.tan(lat*D))/(2*Math.PI)];
  const degrees = ([x,y]) => [x*360-180,Math.atan(Math.sinh((.5-y)*2*Math.PI))/D];
  let state, zoom, focus, active=0, manual=false, waiting=false, select, place;
  const backdrop=by('tileBackdrop'),workspace=by('workspace'),expand=by('expand');
  let drawn,previewFrame=0,backdropTimer,revision=0,restoreScroll=0;
  const local=geo, scale=()=>256*2**zoom;
  // Drawing on the map (fix.js): called after the route, which is then alone.
  let sketch=null;
  let branches=[],inspection=null;
  // The official network guides where alternative routes are probed, and
  // draws the Bike paths view.
  let cycling=null,view='paths';
  VTNetwork.cycling().then(data=>{
    cycling=VTNetwork.build(data).paths;VTNetView.set(cycling);
    if(view!=='routes')schedule();
  }).catch(()=>{});
  const prefs=()=>({...VTUtility.defaults,...state?.preferences});
  function setView(next){
    if(next===view)return;
    gestures.cancel();by('netTip').hidden=true;view=next;
    if(manual)paint();else fit();
  }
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
    const w=root.clientWidth,h=root.clientHeight,f=by(by('results').hidden?'plan':'results').getBoundingClientRect();
    const rect=root.getBoundingClientRect();
    const left=f.width&&f.right>rect.left+1&&f.left<rect.left+rect.width/2&&f.bottom>rect.top+1&&f.top<rect.bottom-1?f.right-rect.left+10:0;
    const cx=(left+w-(left?22:0))/2;
    root.style.setProperty('--mid',cx+'px');
    root.style.setProperty('--available',Math.max(220,w-left-28)+'px');
    const top=!inspection&&!state?.pick?(h<400?73:78):34;
    const bottom=inspection?by('inspector').querySelector('.inspectDock').offsetHeight+48:
      view!=='routes'?(w-left<550?117:100):
      state?.routes.length?(w-left<670?88:80):49;
    return {w,h,left,cx,cy:(h+top-bottom)/2,top,bottom};
  }
  // Both the empty planner and the example can start on the local overview.
  const localOverview=()=>state.demo||!state.points.length;
  // The three best routes and the one shown: a far detour in the list must
  // not shrink the map.
  const shown=()=>state.routes.filter((r,i)=>i===active||i<3);
  function fit(){
    if(!state) return;
    gestures.cancel();manual=false;
    const {w,h,left,top,bottom}=bounds();
    const a = inspection ? state.routes[active].coordinates : state.routes.length ? shown().flatMap(r=>r.coordinates) : state.points.length ? state.points : [origin];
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
      const route=state.routes[index],grade=route.utility.grade||'?';
      const badge=document.createElement('b');
      badge.textContent=grade;badge.className='grade g'+(route.utility.grade||'0');tag.prepend(badge);
      tag.title=(state.fr?'Voir ':'Show ')+(VTResult.label(route)||(state.fr?'le trajet ':'route ')+(index+1))+', '+(state.fr?'cote ':'grade ')+grade+', '+txt;
      tag.setAttribute('aria-label',tag.title);
      tag.dataset.route=index;
      // Pointer taps go through gesture detection, including pinches on labels.
      tag.onclick=e=>{if(e.detail===0)select(index)};
    }
    tags.append(tag);
  }
  // Keep the last complete layer behind fresh tiles until the new zoom is ready.
  // No requests for intermediate pinch or wheel animation frames.
  function clearBackdrop(){
    clearTimeout(backdropTimer);backdrop.replaceChildren();backdrop.style.transform='';
  }
  function projectLayer(layer,dx,dy,k){
    const ratio=k/Number(layer.dataset.k);
    const x=dx-Number(layer.dataset.dx)*ratio,y=dy-Number(layer.dataset.dy)*ratio;
    layer.style.transform='translate('+x+'px,'+y+'px) scale('+ratio+')';
  }
  function streetTiles(offsetX,offsetY,w,h){
    const visible=new Set(), z=Math.round(zoom),n=2**z,size=scale()/n;
    const id=++revision;
    if(tiles.childElementCount&&+tiles.dataset.z!==z){
      clearBackdrop();
      Object.assign(backdrop.dataset,tiles.dataset);
      for(const tile of [...tiles.children]){
        tile.removeAttribute('id');tile.onerror=null;
        if(tile.complete&&tile.naturalWidth)backdrop.append(tile);
      }
      tiles.replaceChildren();
    }
    if(backdrop.childElementCount)projectLayer(backdrop,offsetX,offsetY,scale());
    tiles.style.transform='';
    Object.assign(tiles.dataset,{dx:offsetX,dy:offsetY,z,k:scale()});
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
          tile.onerror=()=>{tile.hidden=true;if(tile.isConnected)tileError()};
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
    if(backdrop.childElementCount){
      const ready=()=>{if(revision===id)clearBackdrop()};
      clearTimeout(backdropTimer);backdropTimer=setTimeout(ready,4500);
      Promise.allSettled([...tiles.children].map(tile=>tile.decode())).then(ready);
    }
  }
  function tileError(){
    if(state.pick)return;
    by('hint').hidden=false;
    by('hint').textContent=state.fr?'Fond de carte indisponible':'Street tiles unavailable';
  }
  function distanceBar(k){
    const metres=40075017*Math.cos(degrees(focus)[1]*D)/k;
    const bar=by('mapScale'),room=Math.min(90,root.clientWidth-by('caption').offsetWidth-19);
    bar.hidden=room<36;
    const unit=[50000,20000,10000,5000,2000,1000,500,200,100,50,20,10,5,2,1].find(d=>d/metres<=room)||1;
    bar.style.width=(unit/metres)+'px';
    bar.textContent=(unit>=1000?unit/1000+' km':unit+' m');
  }
  function paint(){
    if(!state || !focus)return;
    const {w,h,left,cx,cy}=bounds(), k=scale();
    if(inspection?.follow)focus=geo(inspection.point);
    if(localOverview()&&!manual&&!inspection){
      const [west,north]=geo([-75.94,45.525]),[east,south]=geo([-75.48,45.395]);
      focus=[(east-west)*k<w?focus[0]:Math.max(west+cx/k,Math.min(east-(w-cx)/k,focus[0])),
        Math.max(north+cy/k,Math.min(south-(h-cy)/k,focus[1]))];
    }
    const dx=cx-focus[0]*k,dy=cy-focus[1]*k;
    function pix(pt){const [x,y]=local(pt);return [dx+x*k,dy+y*k]}
    cancelAnimationFrame(previewFrame);previewFrame=0;
    const previous=drawn,illustration=art.querySelector('image');
    drawn={dx,dy,k,cx,cy};
    art.style.transform='';tags.style.transform='';
    tags.style.removeProperty('--counterZoom');
    art.replaceChildren();tags.replaceChildren();
    const hint=by('hint');
    hint.hidden=!state.pick;hint.textContent=state.pick||'';
    root.classList.toggle('placing',!!state.pick);
    const [x,y]=pix([-75.94,45.525]),[right,bottom]=pix([-75.48,45.395]);
    const overview=localOverview()&&!inspection&&(!manual||
      (zoom<13.8&&x<=.1&&y<=.1&&right>=w-.1&&bottom>=h-.1));
    if(overview){
      clearBackdrop();tiles.style.transform='';tiles.replaceChildren();
      svg('image',{href:'basemap.svg',x,y,width:right-x,height:bottom-y,preserveAspectRatio:'none'});
    }else if(inspection?.scrubbing&&tiles.childElementCount){
      projectLayer(tiles,dx,dy,k);
      if(backdrop.childElementCount)projectLayer(backdrop,dx,dy,k);
    }else{
      if(illustration){
        // Keep the local overview underneath the first street tiles.
        const old=document.createElementNS(ns,'svg');
        old.append(illustration);
        backdrop.append(old);
        Object.assign(backdrop.dataset,previous);
      }
      streetTiles(dx,dy,w,h);
    }
    expand.title=workspace.classList.contains('mapLarge')?
      (state.fr?'Fermer le plein écran':'Exit full screen'):(state.fr?'Agrandir la carte':'Expand map');
    expand.setAttribute('aria-label',expand.title);
    for(const id of ['plus','minus','fit'])by(id).title=by(id).getAttribute('aria-label');
    const hasRoutes=state.routes.length>0,network=view!=='routes'&&!inspection;
    by('netTip').hidden=true;
    by('viewMode').hidden=!!inspection||!!state.pick;
    by('routeView').hidden=!hasRoutes;
    for(const [mode,id] of [['routes','routeView'],['paths','pathsView']])by(id).setAttribute('aria-pressed',String(mode===view));
    by('viewMode').setAttribute('aria-label',state.fr?'Mode de carte':'Map view');
    const key=by('netKey');
    key.hidden=!network||!VTNetView.ready();
    if(!key.hidden)key.innerHTML=VTNetView.legend(prefs(),state.fr);
    root.classList.toggle('network',network);
    by('routeLayer').hidden=network||!!inspection||!hasRoutes;
    by('fit').title=inspection?(state.fr?'Revenir au tronçon sélectionné':'Recenter on selected segment'):(state.fr?'Recentrer':'Recenter routes');
    by('fit').setAttribute('aria-label',by('fit').title);
    root.setAttribute('aria-label',state.fr?'Carte des trajets':'Route map');
    const legend=by('legend');
    legend.hidden=network||!!inspection||!hasRoutes;
    distanceBar(k);
    const winter=prefs().season==='winter',lang=state.fr?'fr':'en',keyFor=lang+winter;
    if(!legend.hidden&&legend.lang!==keyFor){
      legend.lang=keyFor;
      legend.innerHTML=Object.entries(VTResult.kinds).filter(([k])=>k!=='snow'||winter)
        .map(([,d])=>'<span><i class="key" style="--c:'+d.color+'"></i>'+d[lang]+'</span>').join('');
    }
    if(network){
      if(VTNetView.ready())VTNetView.draw(svg,pix,{w,h,degrees:([u,v])=>degrees([focus[0]+(u-cx)/k,focus[1]+(v-cy)/k])},prefs(),zoom);
      state.points.forEach((pt,i)=>{
        const l=state.letters?.[i]||'AB'[i];
        marker(l,'pin'+(l==='B'?' end':''),...pix(pt));
      });
      return;
    }
    const lines=state.routes.map((r,i)=>({r,i,pts:r.coordinates.map(pix)}))
      .sort((a,b)=>Number(a.i===active)-Number(b.i===active)).filter(l=>!sketch||l.i===active);
    for(const {r,i,pts} of lines){
      if(inspection&&i!==active)continue;
      const points=pts.map(p=>p.map(v=>v.toFixed(1)).join(','));
      const path={points:points.join(' '),fill:'none','stroke-linecap':'round','stroke-linejoin':'round'};
      const on=i===active,width=(on?7:3.6)*(w<540?.85:1);
      const hit=(shape,from,kind)=>svg('polyline',{...shape,stroke:'transparent','stroke-width':16,style:'pointer-events:stroke;cursor:pointer','data-idx':i,'data-from':from,'data-kind':kind});
      svg('polyline',{...path,stroke:'white','stroke-width':width+(on?5:2.6)});
      // The other routes stay grey: the colours are about the route shown.
      if(!on){svg('polyline',{...path,stroke:'#87969b','stroke-width':width});hit(path,0,'');continue}
      for(const s of r.infra.sections){
        const shape={...path,points:points.slice(s.from,s.to+1).join(' ')};
        const here=inspection&&s.from>=inspection.span.from&&s.to<=inspection.span.to;
        if(here){svg('polyline',{...shape,stroke:'#143337','stroke-width':width+6});svg('polyline',{...shape,stroke:'white','stroke-width':width+3})}
        svg('polyline',{...shape,stroke:VTResult.kinds[VTResult.kindOf(s,winter)].color,'stroke-width':width,opacity:inspection&&!here?.47:1});
        const title=document.createElementNS(ns,'title');
        title.textContent=VTInfra.rides[s.ride][lang];
        hit(shape,s.from,s.kind).append(title);
      }
    }
    if(inspection){
      const [x,y]=pix(inspection.point);
      svg('circle',{cx:x,cy:y,r:10,fill:'white',stroke:'#122f33','stroke-width':2});
      svg('circle',{cx:x,cy:y,r:5.5,fill:VTInfra.kinds[inspection.span.kind].color});
      return;
    }
    if(sketch){sketch(svg,pix);return}
    const pins=state.points.map(pix);
    const reserved=pins.slice();
    for(const {r} of lines)if(r.waypoint){
      const pt=pix(r.waypoint);reserved.push(pt);
      svg('circle',{cx:pt[0],cy:pt[1],r:6,fill:'white',stroke:r.color,'stroke-width':3});
    }
    // Name the spots the reasons talk about, on the route shown.
    const spot=(run,least,color)=>{
      if(!run||run.meters<least)return;
      const chosen=state.routes[active],at=VTProfile.locate(chosen,VTProfile.middle(chosen,run));
      const text=VTResult.distance(run.meters,state.fr),[x,y]=pix(at.point),room=text.length*4+14;
      const place=[[0,-24],[0,25],[room+10,0],[-room-10,0],[0,-46],[0,47]].map(([a,b])=>[x+a,y+b])
        .find(([a,b])=>a>left+room&&a<w-room-50&&b>76&&b<h-88&&reserved.every(([u,v])=>Math.abs(a-u)>room+28||Math.abs(b-v)>30));
      if(!place)return;
      reserved.push(place);marker(text,'spot',...place);
      tags.lastChild.style.setProperty('--c',color);
    };
    const facts=state.routes[active]&&VTResult.facts(state.routes[active]);
    spot(facts?.hard,150,'#b83a0d');if(winter)spot(facts?.snow,300,'#6a3fb5');
    // Prefer a label on each route's own branch, even if most of it overlaps.
    for(const {r,i,pts} of lines.slice().sort((a,b)=>a.i-b.i)){
      if(i===active)continue;
      const mobile=w-left<670, gap=mobile?84:94;
      const visible=([x,y])=>x>left+gap/2&&x<w-gap/2&&y>76&&y<h-(mobile?108:88)&&!(x>w-108&&y<230);
      const within=pt=>visible(pt)&&reserved.every(([px,py])=>Math.abs(pt[0]-px)>gap||Math.abs(pt[1]-py)>39);
      const options=branches[i].map(j=>pts[j]);
      const anchor=options.find(within)||pts.find(within)||options.find(visible);
      if(!anchor)continue;
      let pos=within(anchor)?anchor:null;
      const [ax,ay]=anchor;
      const side=ax<cx?-1:1;
      // When there is room, put the time alongside the line and leave the facility visible.
      const offsets=[[51,0],[-51,0]];
      // On a crowded phone map, also try space above and below this branch.
      if(!pos)offsets.push([70,0],[-70,0],[0,46],[0,-46],[51,46],[-51,46],[51,-46],[-51,-46],[88,0],[-88,0]);
      for(const [offset,rise] of offsets){
        const x=ax+side*offset*(mobile?1:1.12),y=ay+rise;
        if(!within([x,y])||lines.some(line=>line.pts.some(([u,v])=>Math.abs(u-x)<gap/2&&Math.abs(v-y)<20)))continue;
        pos=[x,y];
        svg('line',{x1:ax,y1:ay,x2:x,y2:y,stroke:'#19363b','stroke-width':1.5});
        svg('circle',{cx:ax,cy:ay,r:3.2,stroke:'#19363b','stroke-width':1.7,fill:'#fff'});
        break;
      }
      if(!pos)continue;
      reserved.push(pos);
      marker(VTResult.minutes(r)+' min','tag',...pos,i);
    }
    pins.forEach(([x,y],i)=>marker(state.letters?.[i]||'AB'[i],'pin'+((state.letters?.[i]||'AB'[i])==='B'?' end':''),x,y));
  }
  function schedule(){
    if(!waiting){waiting=true;requestAnimationFrame(()=>{waiting=false;paint()})}
  }
  // Reuse the painted layers during a gesture. Commit street tiles and
  // constant-width route lines when the gesture settles.
  function preview(){
    previewFrame=0;by('netTip').hidden=true;
    const {k,cx,cy,dx,dy}=drawn;
    const ratio=scale()/k,x=cx-focus[0]*scale(),y=cy-focus[1]*scale();
    if(ratio===1&&Math.hypot(x-dx,y-dy)>175){paint();return}
    const transform='translate('+(x-dx*ratio)+'px,'+(y-dy*ratio)+'px) scale('+ratio+')';
    art.style.transform=tags.style.transform=transform;
    tags.style.setProperty('--counterZoom',1/ratio);
    if(tiles.childElementCount)projectLayer(tiles,x,y,scale());
    if(backdrop.childElementCount)projectLayer(backdrop,x,y,scale());
    distanceBar(scale());
  }
  function move(from,to,ratio){
    if(!drawn)return;
    const centre=[drawn.cx,drawn.cy],before=scale();
    zoom=Math.max(8,Math.min(19,zoom+Math.log2(ratio)));
    focus=VTMapInput.reframe(focus,centre,from||centre,to||centre,before,scale());
    if(inspection&&from)inspection.follow=false;
    manual=true;
    if(!previewFrame)previewFrame=requestAnimationFrame(preview);
  }
  function tap([x,y],target){
    const {cx,cy}=bounds();
    const point=degrees([focus[0]+(x-cx)/scale(),focus[1]+(y-cy)/scale()]);
    if(state.pick){place(point);return}
    if(view!=='routes'&&!inspection){
      const tip=by('netTip'),hit=VTNetView.nearest(x,y);
      tip.hidden=!hit;
      if(hit){
        tip.textContent=VTNetView.describe(hit,prefs(),state.fr);
        Object.assign(tip.style,{left:x+'px',top:(y-14)+'px',transform:'translate(-50%,-100%)'});
      }
      return;
    }
    const label=target.closest('.tag');
    if(label){select(+label.dataset.route);return}
    const {idx,kind,from}=target.dataset;
    if(idx===undefined)return;
    const route=state.routes[+idx];
    const span=kind?route.infra.sections.find(s=>s.from===+from):null;
    const distance=VTProfile.nearest(route,span||{from:0,to:route.coordinates.length-1},point);
    if(inspection){if(span)seek(distance)}
    else select(+idx,span?.kind,distance);
  }
  const gestures=VTMapInput.bind(root,{
    ignore:target=>target.closest('#controls,#viewMode,a,#inspector,#routeLayer,#netKey,#conditions'),move,end:paint,tap
  });
  function toggleMap(full){
    gestures.cancel();
    if(full)restoreScroll=window.scrollY;
    workspace.classList.toggle('mapLarge',full);
    expand.setAttribute('aria-pressed',String(full));
    for(const el of [by('vtHeader'),by('results'),document.querySelector('footer')])el.inert=full;
    if(manual||inspection)paint();else fit();
    expand.focus({preventScroll:true});
    if(!full)window.scrollTo({top:restoreScroll,behavior:'instant'});
  }
  expand.onclick=()=>toggleMap(!workspace.classList.contains('mapLarge'));
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!e.defaultPrevented&&!by('drawer').open&&workspace.classList.contains('mapLarge')){
      e.preventDefault();toggleMap(false);
    }
  });
  by('routeView').onclick=()=>{manual=false;setView('routes')};
  by('pathsView').onclick=()=>setView('paths');
  function recenter(){
    if(inspection){
      gestures.cancel();
      manual=true;zoom=Math.max(15,zoom);inspection.follow=true;
      paint();return;
    }
    fit();
  }
  by('plus').onclick=()=>gestures.zoom(1);by('minus').onclick=()=>gestures.zoom(-1);by('fit').onclick=recenter;
  root.onkeydown=e=>{
    if(e.target!==root) return;
    if(e.key==='+'||e.key==='=')gestures.zoom(1);
    else if(e.key==='-')gestures.zoom(-1);
    else if(e.key==='Home')recenter();
    else if(e.key==='Enter'&&state.pick)place(degrees(focus));
    else if(e.key.startsWith('Arrow')){
      manual=true;if(inspection)inspection.follow=false;
      const d=60/scale();
      focus[0]+=(e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0)*d;
      focus[1]+=(e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0)*d;
      paint();
    }else return;
    e.preventDefault();
  };
  const dock=by('inspector'),slider=by('scrub');
  function seek(metres,scrubbing=false,sectionOnly=inspection?.sectionOnly){
    const r=state.routes[active],here=VTProfile.locate(r,metres);
    if(!here)return;
    const span=sectionOnly?here.section:here.span;
    inspection={...here,span,follow:true,scrubbing,sectionOnly};
    const {street,distance:at}=here,kind=VTInfra.kinds[span.kind];
    const label=(sectionOnly?VTInfra.types[span.code]:kind)[state.fr?'fr':'en'];
    const spans=sectionOnly?r.infra.sections:r.infra.spans,index=spans.indexOf(span);
    slider.value=at;
    const streetText=street||(state.fr?'Nom de voie inconnu':'Street name unavailable');
    by('street').textContent=streetText;by('street').title=streetText;
    by('progress').textContent=distance(at)+(state.fr?' du départ':' from start');
    const quality=r.utility.parts[here.section.code].quality;
    const detail=quality==null?'':quality+'/100'+(state.fr?' sur 1 km':' for 1 km');
    const note=here.note?.[state.fr?'fr':'en'];
    const box=by('streetNote');
    box.hidden=!note;
    if(note){
      const lanes=document.createElement('strong');
      lanes.textContent=note[0];
      box.replaceChildren(lanes,document.createElement('br'),note[1]);
    }else box.replaceChildren();
    const stretch=note&&span.kind===4
      ?(state.fr?'Bande cyclable inconnue':'On-road lane unknown')
      :label+' · '+distance(span.meters);
    by('stretch').textContent=stretch;
    if(detail){
      const sub=document.createElement('small');sub.textContent=detail;by('stretch').append(sub);
    }
    by('stretch').style.setProperty('--c',kind.color);
    slider.setAttribute('aria-valuetext',[distance(at)+(state.fr?' sur ':' of ')+distance(r.meters),streetText,note?.join(' · '),stretch,detail].filter(Boolean).join(' · '));
    by('previous').disabled=index===0;
    by('next').disabled=index===spans.length-1;
    schedule();
  }
  function frameInspection(r,span){
    // Keep the riding-distance midpoint under the marker while framing both
    // ends and all bends. Leave room for zoom buttons and the street controls.
    const {w,h,left,cx,cy,top,bottom}=bounds(),[x,y]=geo(inspection.point);
    const {from,to}=span;
    let dx=0,dy=0;
    for(let j=from;j<=to;j++){
      const [u,v]=geo(r.coordinates[j]);
      dx=Math.max(dx,Math.abs(u-x));dy=Math.max(dy,Math.abs(v-y));
    }
    const width=Math.max(24,Math.min(cx-left-16,w-cx-74));
    const height=Math.max(18,Math.min(cy-top,h-bottom-cy)-10);
    const k=Math.min(width/(dx||1e-12),height/(dy||1e-12));
    zoom=Math.max(8,Math.min(17,Math.log2(k/256)));
  }
  function inspect(i,metres,{frameSpan=false,sectionOnly=false,frameNote=false}={}){
    const r=state.routes[i];
    if(!r?.infra.spans.length)return;
    active=i;view='routes';dock.hidden=false;
    dock.classList.toggle('hasNotes',r.profile.notes.length>0);
    by('inspectRoute').textContent=name(r,i);
    slider.max=r.meters;
    slider.setAttribute('aria-label',state.fr?'Distance depuis le départ':'Distance from start');
    by('ribbon').replaceChildren(...(sectionOnly?r.infra.sections:r.infra.spans).map(s=>{
      const el=document.createElement('i'),kind=VTInfra.kinds[s.kind];
      el.className=kind.key;
      el.style.setProperty('--c',kind.color);
      el.style.flex=s.meters+' 0 0px';
      return el;
    }));
    gestures.cancel();manual=true;
    zoom=Math.max(15,zoom);
    seek(metres,false,sectionOnly);
    if(frameNote&&inspection.note)frameInspection(r,inspection.note);
    else if(frameSpan)frameInspection(r,inspection.span);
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
      const r=state.routes[active],spans=inspection.sectionOnly?r.infra.sections:r.infra.spans;
      const span=spans[spans.indexOf(inspection.span)+delta];
      if(span)seek(VTProfile.middle(r,span));
    };
  }
  function overview(){
    inspection=null;draggingSlider=false;dock.hidden=true;fit();
    root.focus({preventScroll:true});
  }
  by('overview').onclick=overview;
  root.addEventListener('keydown',e=>{if(inspection&&e.key==='Escape'){e.preventDefault();overview()}});
  new ResizeObserver(()=>{
    if(!state)return;
    if(inspection||manual)paint();else fit();
  }).observe(root);
  return {
    move,settle:paint,perMetre:()=>scale()/(40075017*Math.cos(degrees(focus)[1]*D)),
    at:([x,y])=>{const {cx,cy}=bounds();return degrees([focus[0]+(x-cx)/scale(),focus[1]+(y-cy)/scale()])},
    // Start drawing around a point, or stop and show the whole trip again.
    sketch(draw,point,level){
      if(inspection)overview();
      gestures.cancel();sketch=draw;
      if(!draw){fit();return}
      if(view!=='routes')setView('routes');
      if(point){manual=true;focus=geo(point);zoom=level}
      paint();
    },
    inspect,
    inspectedStreet:()=>inspection?.note?{index:active,at:inspection.distance}:null,
    inline(){if(workspace.classList.contains('mapLarge'))toggleMap(false)},
    show(data,onSelect,onPlace,preserve=false){
      gestures.cancel();
      if(state?.pick&&!data.pick&&workspace.classList.contains('mapLarge'))toggleMap(false);
      if(inspection){inspection=null;draggingSlider=false;dock.hidden=true;preserve=false}
      const same=state?.demo===data.demo;
      if(data.routes.length&&(!preserve||!state?.routes.length||state.demo!==data.demo))view='routes';
      if(!data.routes.length&&view==='routes')view='paths';
      branches=uniqueBranches(data.routes);
      state=data;active=data.active||0;select=onSelect;place=onPlace;
      if(preserve&&same)paint();else fit();
    },
    cyclingPaths:()=>cycling,
    choose(i){if(inspection)overview();active=i;if(view!=='routes')setView('routes')},
    highlight(i){if(!inspection&&view==='routes'){active=i;paint()}}
  };
})();
