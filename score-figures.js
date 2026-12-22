/* Figures shared by the planner's short explanation and the score page.
   Every number comes from VTUtility. `L` picks the language: L(en,fr). */
const VTFigures=(()=>{
  const U=VTUtility;
  const h=(tag,cls,...kids)=>{const e=document.createElement(tag);if(cls)e.className=cls;e.append(...kids.filter(x=>x!=null));return e};
  const el=(tag,attrs={},text)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(text!=null)e.textContent=text;return e};
  const text=(svg,x,y,t,o={})=>svg.append(el('text',{x,y,...o},t)),path=(svg,d,o)=>svg.append(el('path',{d,fill:'none',...o}));
  const halo='font-weight:700;paint-order:stroke;stroke:var(--bg);stroke-width:5px;stroke-linejoin:round';
  const number=fr=>(x,d=0)=>(Object.is(Math.round(x*10**d),-0)?0:x).toLocaleString(fr?'fr-CA':'en-CA',{minimumFractionDigits:d,maximumFractionDigits:d});
  // Cost per km (stress and risk) → score, before rounding.
  const score=c=>Math.min(100,100*2**(-(c-U.bestKm)/U.safetyHalf));
  // One HTML line of an equation. Each part stays whole when the line wraps.
  const part=(html,cls='')=>'<span class="'+cls+'">'+html+'</span>';
  const equation=(...parts)=>{const p=h('p','eq');p.innerHTML=parts.join(' ');return p};
  const scoreParts=(n,c,value,extra='')=>[part('100 × 2<sup>−('+n(c,2)+' − '+n(U.bestKm,2)+') / '+n(U.safetyHalf,2)+'</sup>'),part('= <b>'+value+'</b>'+extra)];
  const colors={A:'#00785f',B:'#3f8f3c',C:'#f2c230',D:'#e8752a',F:'#b3261e'};

  // The decay curve. o: {cost, label, L, n, dots:[cost…], halves, tried(cost)}
  function curve(svg,o){
    const w=svg.clientWidth,H=svg.clientHeight;if(w<120)return;svg.replaceChildren(); // in a closed fold: drawn when it opens
    const {L,n}=o,left=38,bottom=44,top=12,max=22,small=w<600;
    const X=c=>left+c/max*(w-left-10),Y=v=>H-bottom-v/100*(H-bottom-top);
    let above=100;
    for(const [g,from] of Object.entries(U.grades)){
      svg.append(el('rect',{x:left,y:Y(above),width:w-left-10,height:Y(from)-Y(above),fill:colors[g],opacity:.13}));
      text(svg,w-24,(Y(from)+Y(above))/2+5,g,{'text-anchor':'middle',style:'font-weight:800;font-size:15px'});above=from;
    }
    for(const v of [0,25,50,75,100])text(svg,left-7,Y(v)+4,v,{'text-anchor':'end',class:'ax'});
    for(let c=0;c<=20;c+=5)text(svg,X(c),H-bottom+18,c,{'text-anchor':'middle',class:'ax'});
    text(svg,(left+w)/2,H-6,L('Cost c, extra minutes per km','Coût c, minutes ajoutées par km'),{'text-anchor':'middle',class:'ax'});
    path(svg,`M${left} ${Y(0)}H${w-10}`,{stroke:'var(--soft)'});
    if(o.halves)[1,2,3].forEach(k=>{
      const c=U.bestKm+U.safetyHalf*k,p=c-U.safetyHalf;
      path(svg,`M${X(p)} ${Y(score(p))}H${X(c)}V${Y(score(c))}`,{stroke:'var(--soft)','stroke-dasharray':'4 4'});
      if(!small||k<3)text(svg,X(c)+7,(Y(score(p))+Y(score(c)))/2+5,small?'÷ 2':L('half the score','la moitié de la note'),{class:'ax'});
    });
    let d='';for(let c=0;c<=max;c+=.1)d+=(d?'L':'M')+X(c).toFixed(1)+' '+Y(score(c)).toFixed(1);
    path(svg,d,{stroke:'var(--ink)','stroke-width':3.5,'stroke-linejoin':'round'});
    for(const c of o.dots||[])svg.append(el('circle',{cx:X(c),cy:Y(score(c)),r:4.5,fill:'var(--bg)',stroke:'var(--ink)','stroke-width':2}));
    const c=Math.min(max,o.cost),v=score(c);
    path(svg,`M${X(c)} ${Y(0)}V${Y(v)}H${left}`,{stroke:'#d93407','stroke-width':2});
    svg.append(el('circle',{cx:X(c),cy:Y(v),r:9,fill:'#f53c0b',stroke:'var(--bg)','stroke-width':3}));
    const half=o.label.length*4.1,tx=Math.min(w-50-half,Math.max(left+half+4,X(c)+half+16)),ty=Y(v)-14<26?Y(v)+5:Y(v)-14;
    text(svg,tx,ty,o.label,{'text-anchor':'middle',style:halo+';font-size:15px'});
    svg.setAttribute('aria-label',L('Score against cost per kilometre, an exponential decay. ','Note selon le coût par kilomètre, une décroissance exponentielle. ')+o.label);
    if(o.tried)svg.onpointerdown=svg.onpointermove=e=>{
      if(e.type==='pointermove'&&!e.buttons)return;
      o.tried(Math.max(0,Math.min(max,(e.clientX-svg.getBoundingClientRect().left-left)/(w-left-10)*max)));
    };
  }

  // Riding time, stress and risk of one kilometre, in the given settings.
  const parts=L=>[['time',L('Riding time','Temps de trajet')],['stress',L('Stress','Stress')],['risk',L('Risk of being hurt','Risque de blessure')]];
  const kilometre=(code,level,sub,settings=U.defaults)=>({time:3.75*(.15+.85*16/U.speed(settings)),stress:U.stressFor(code,level,settings,sub).rate,risk:U.injury(code,level,settings,sub)});
  const total=k=>k.time+k.stress+k.risk;
  function bar(k,max){
    const b=h('div','bar');b.style.width=100*total(k)/max+'%';
    b.append(...['time','stress','risk'].map(p=>{const i=h('i');i.style.cssText=`--c:var(--${p});width:${100*k[p]/total(k)}%`;return i}));
    return b;
  }
  const kinds=L=>[
    ['path',L('Path away from cars','Sentier loin des autos'),L('Shared with people walking','Partagé avec les piétons'),2,0,0],
    ['quiet',L('Quiet residential street','Rue résidentielle calme'),L('Little traffic, parked cars','Peu de circulation, autos stationnées'),4,1,1],
    ['curb',L('Boulevard with a separate path','Boulevard avec piste séparée'),L('A curb between you and the cars','Une bordure entre vous et les autos'),2,0,5],
    ['lane',L('Same boulevard, painted lane','Même boulevard, bande peinte'),L('A line between you and the cars','Une ligne entre vous et les autos'),3,3,0],
    ['none',L('Same boulevard, no lane','Même boulevard, sans bande'),L('Nothing between you and the cars','Rien entre vous et les autos'),4,4,0]];

  // A whole ride (a row of VTUtility.evaluate) as one bar of minutes.
  const rideParts=L=>[...parts(L),['other',L('Effort and long busy stretch','Effort et long tronçon achalandé')]];
  const gross=u=>u.minutes+u.stress+u.risk+u.effort+u.stretch;
  function rideRow(u,max,name,L,n){
    const rows=[['time',u.minutes],['stress',u.stress],['risk',u.risk],['other',u.effort+u.stretch]].filter(x=>x[1]>.05),b=h('div','bar');
    b.style.width=100*gross(u)/max+'%';
    b.append(...rows.map(([c,v])=>{const i=h('i',c==='time'||c==='stress'?'d':'',v/max>.06?n(v):'');i.style.cssText=`--c:var(--${c});width:${100*v/gross(u)}%`;return i}));
    return h('div','',h('b','',name),b,h('strong','',n(u.cost)+' min',h('small','',L('after −','après −')+n(u.nice)+L(' for paths',' pour les sentiers'))));
  }
  const legend=items=>h('div','legend',...items.map(([c,t])=>{const e=h('span','',t);e.style.setProperty('--c',`var(--${c})`);return e}));
  return Object.freeze({h,el,text,path,halo,number,score,part,equation,scoreParts,curve,parts,kilometre,total,bar,kinds,rideParts,gross,rideRow,legend});
})();
