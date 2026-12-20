/* The official cycling network on the planner map, by kind of riding or by
   score. The kinds and the score are the route model's own (VTInfra.rides,
   VTUtility.perKm and safetyScore for 1 km under the current conditions), so
   the map and the route scores agree. */
const VTNetView=(()=>{
  // Planner facility codes (VTInfra.types slots) for each inventory type.
  const codes={'Sentier polyvalent':2,'Piste polyvalente':2,'Piste cyclable':1,'Sentier divisé':1,
    'Bande cyclable':3,'Piste cyclable sur rue':1,'Accotement asphalté':4,'Chaussée désignée':4,'Jointure':2};
  const bands=[
    [80,'#0a7a55','80–100'],[60,'#4d9a3c','60–79'],[40,'#d58a0b','40–59'],[0,'#c43d4b','0–39']
  ];
  const band=q=>q==null?[null,'#7d8c94','—']:bands.find(([min])=>q>=min);
  const winterGrey='#7d8c94',connector='#596e82';
  let paths=[],visible=[];
  const isConnector=path=>VTNetwork.kinds[path.kind].fr==='Jointure';
  // A line the city does not clear in winter loses its facility: an
  // on-street lane becomes mixed traffic, an off-street path a walk.
  function code(path,season){
    const c=codes[VTNetwork.kinds[path.kind].fr];
    if(season!=='winter'||path.winter!=='not cleared')return c;
    return path.group>=1&&path.group<=4?4:6;
  }
  // The planner's kind of riding (VTInfra.rides) for this line, or null for
  // a connector. tools/bike_network.py sets the kind and the street level.
  function ride(path,season){
    if(isConnector(path))return null;
    return VTInfra.rideOf(code(path,season),path.sub||0);
  }
  // The route model's safety score for 1 km of this line.
  function comfort(path,settings){
    if(isConnector(path))return null;
    return VTUtility.safetyScore(VTUtility.perKm(code(path,settings.season),path.level||0,settings,path.sub||0),1000);
  }
  function set(list){
    paths=list.map(p=>{
      let w=Infinity,s=Infinity,e=-Infinity,n=-Infinity;
      for(const [x,y] of p.coordinates){w=Math.min(w,x);s=Math.min(s,y);e=Math.max(e,x);n=Math.max(n,y)}
      return {...p,box:[w,s,e,n]};
    });
  }
  function style(path,mode,settings){
    const c=code(path,settings.season),lost=c!==code(path,'summer');
    if(mode==='scores'){
      const q=comfort(path,settings);
      return {key:'s'+q+(lost?'w':''),color:band(q)[1],dash:lost||q==null?'3 4':'',q,c};
    }
    if(lost)return {key:'w',color:winterGrey,dash:'3 4',c};
    const r=ride(path,settings.season);
    if(r==null)return {key:'j',color:connector,dash:'2 3',c};
    return {key:'r'+r,color:VTInfra.rides[r].color,dash:'',c};
  }
  // One SVG path per style keeps tens of thousands of segments cheap.
  function draw(svg,pix,view,mode,settings,zoom){
    const [west,north]=view.degrees([0,0]),[east,south]=view.degrees([view.w,view.h]);
    const buckets=new Map();
    visible=[];
    const width=zoom<11.5?1.3:zoom<13?2:zoom<15?2.8:3.6;
    for(const p of paths){
      const [w,s,e,n]=p.box;
      if(e<west||w>east||n<south||s>north)continue;
      const st=style(p,mode,settings);
      let d='',last=null;const pts=[];
      for(const c of p.coordinates){
        const q=pix(c);
        if(last&&Math.abs(q[0]-last[0])+Math.abs(q[1]-last[1])<1.2)continue;
        d+=(last?'L':'M')+q[0].toFixed(1)+' '+q[1].toFixed(1);last=q;pts.push(q);
      }
      const end=pix(p.coordinates.at(-1));
      if(pts.length<2&&last){d+='L'+end[0].toFixed(1)+' '+end[1].toFixed(1);pts.push(end)}
      if(!buckets.has(st.key))buckets.set(st.key,{st,d:[]});
      buckets.get(st.key).d.push(d);
      visible.push({p,pts,st});
    }
    const all=[...buckets.values()];
    // Winter-lost lines under the rest, so a cleared parallel path shows.
    all.sort((a,b)=>(b.st.dash?1:0)-(a.st.dash?1:0));
    for(const {d} of all)svg('path',{d:d.join(''),fill:'none',stroke:'white','stroke-width':width+2.2,'stroke-linecap':'round','stroke-linejoin':'round',opacity:.85});
    for(const {st,d} of all)svg('path',{d:d.join(''),fill:'none',stroke:st.color,'stroke-width':width,'stroke-linecap':'round','stroke-linejoin':'round',...(st.dash?{'stroke-dasharray':st.dash}:{})});
  }
  function nearest(x,y,radius=12){
    let best=null,d2=radius*radius;
    for(const v of visible)for(let i=1;i<v.pts.length;i++){
      const a=v.pts[i-1],b=v.pts[i],u=b[0]-a[0],w=b[1]-a[1];
      const t=Math.max(0,Math.min(1,((x-a[0])*u+(y-a[1])*w)/(u*u+w*w||1)));
      const dx=x-a[0]-t*u,dy=y-a[1]-t*w,d=dx*dx+dy*dy;
      if(d<d2){d2=d;best=v}
    }
    return best;
  }
  const winterText={cleared:['Cleared in winter','Déneigé l’hiver'],'cleared with the street':['Cleared with the street','Déneigé avec la rue'],
    groomed:['Groomed in winter','Damé l’hiver'],'not cleared':['Not cleared in winter','Non déneigé l’hiver'],unknown:['Winter clearing unknown','Déneigement inconnu']};
  function describe(v,settings,fr){
    const t=(en,f)=>fr?f:en,k=VTNetwork.kinds[v.p.kind],r=ride(v.p,settings.season),q=comfort(v.p,settings);
    const what=r==null?(fr?k.fr:k.en):VTInfra.rides[r].emoji+' '+VTInfra.rides[r][fr?'fr':'en'];
    return what+(v.p.level?' · '+t('level ','niveau ')+v.p.level:'')+' · '+(winterText[v.p.winter]||winterText.unknown)[fr?1:0]+
      (q==null?'':' · '+t('Score ','Note ')+q+'/100')+' · '+(fr?k.fr:k.en);
  }
  // Legend: kinds of riding, or score bands with a few kinds for scale.
  function legend(mode,settings,fr){
    const t=(en,f)=>fr?f:en,swatch=(color,dash)=>'<i style="--tone:'+color+(dash?';background:repeating-linear-gradient(90deg,'+color+' 0 4px,transparent 4px 7px)':'')+'"></i>';
    const R=VTInfra.rides,lang=fr?'fr':'en';
    if(mode==='scores'){
      const at=(code,level,sub)=>VTUtility.safetyScore(VTUtility.perKm(code,level,settings,sub),1000);
      return bands.map(([,color,label])=>'<span>'+swatch(color)+label+'</span>').join('')+
        '<small>'+t('Safety score for 1 km','Note de sécurité sur 1 km')+' · '+R[1].emoji+' '+at(2,0,0)+' · '+R[2].emoji+' '+at(2,0,5)+
        ' · '+R[4].emoji+' '+at(3,2,0)+' · '+R[8].emoji+' '+at(4,3,0)+
        (settings.season==='winter'?' · '+R[10].emoji+' '+at(6,0,0):'')+'</small>';
    }
    const used=new Set(paths.map(p=>ride(p,'summer')));
    return R.map((d,j)=>[d,j]).filter(([,j])=>used.has(j)).sort((a,b)=>(a[1]||99)-(b[1]||99))
      .map(([d])=>'<span title="'+d[lang]+'">'+swatch(d.color)+d.emoji+' '+d.short[lang]+'</span>').join('')+
      (used.has(null)?'<span>'+swatch(connector,true)+'🔗 '+t('Connector','Jointure')+'</span>':'')+
      (settings.season==='winter'?'<span>'+swatch(winterGrey,true)+t('Not cleared in winter','Non déneigé l’hiver')+'</span>':'');
  }
  return {set,draw,nearest,describe,legend,code,ride,comfort,ready:()=>paths.length>0};
})();
if(typeof module!=='undefined')module.exports=VTNetView;
