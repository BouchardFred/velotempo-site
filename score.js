/* Figures and controls of "How the score works". The text is in score.html;
   every number is computed here from VTUtility and the example rides. */
{
const $=id=>document.getElementById(id),U=VTUtility,F=VTFigures,X=VTScoreExample,{h,el,text,path,part,equation}=F;
let fr=new URLSearchParams(location.search).get('lang')==='fr',n=F.number(fr);
const L=(en,french)=>fr?french:en;
const base=U.defaults,limitBusy=600;
const press=(group,on)=>[...group.children].forEach(b=>b.setAttribute('aria-pressed',on(b)));
function choices(group,items,value,pick){
  if(group.childElementCount!==items.length)group.replaceChildren(...items.map(([k])=>{const b=h('button');b.type='button';b.dataset.k=k;b.onclick=()=>pick(k);return b}));
  items.forEach(([,t],i)=>group.children[i].textContent=t);press(group,b=>b.dataset.k===value);
}
const legend=(id,items)=>$(id).replaceChildren(F.legend(items));
const badge=g=>h('span','grade g'+g,g);

/* Street drawings: a cut across the street, seen from behind the rider */
let sky='day';
const S=(t,o)=>`<${t} ${Object.entries(o).map(([k,v])=>`${k}="${v}"`).join(' ')}/>`,rect=(x,y,w,hh,c,r=0)=>S('rect',{x,y,width:w,height:hh,fill:c,rx:r});
const tree=(x,s=1)=>rect(x-2,92-30*s,4,32*s,'#7a5a3f')+S('circle',{cx:x,cy:92-42*s,r:17*s,fill:'#3f8f62'})+S('circle',{cx:x+5*s,cy:92-47*s,r:10*s,fill:'#5dac7a'});
const lamp=(x,y)=>sky==='day'?'':S('circle',{cx:x,cy:y,r:7,fill:'#ff3b30',opacity:.28});
const car=(x,c)=>S('ellipse',{cx:x,cy:95,rx:24,ry:3,fill:'#0003'})+rect(x-19,86,7,9,'#1c2529',2)+rect(x+12,86,7,9,'#1c2529',2)+`<path d="M${x-14} 72l4-13q1-3 4-3h12q3 0 4 3l4 13z" fill="${c}"/><path d="M${x-10} 71l3-10h14l3 10z" fill="#c9dde4"/>`+rect(x-21,70,42,19,c,5)+rect(x-19,75,8,4,'#e0342b',1)+rect(x+11,75,8,4,'#e0342b',1)+rect(x-6,79,12,5,'#fff',1)+lamp(x-15,77)+lamp(x+15,77);
const truck=x=>S('ellipse',{cx:x,cy:95,rx:29,ry:3,fill:'#0003'})+rect(x-22,84,9,11,'#1c2529',2)+rect(x+13,84,9,11,'#1c2529',2)+rect(x-25,30,50,56,'#dfe6e8',3)+rect(x-25,30,8,56,'#c3ced2',3)+S('path',{d:`M${x} 32V84`,stroke:'#9fadb2','stroke-width':1.5})+rect(x-23,80,7,4,'#e0342b',1)+rect(x+16,80,7,4,'#e0342b',1)+lamp(x-19,82)+lamp(x+19,82);
const rider=x=>S('ellipse',{cx:x,cy:96,rx:9,ry:2,fill:'#0003'})+rect(x-1.6,76,3.2,20,'#1c2529',1.6)+`<path d="M${x-4} 73l-2 11 2 4M${x+4} 73l2 7-1 4" stroke="#24444b" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M${x-6} 57l-6 9M${x+6} 57l6 9" stroke="#f53c0b" stroke-width="4" stroke-linecap="round"/>`+rect(x-7.5,52,15,23,'#f53c0b',6)+S('circle',{cx:x,cy:45,r:5.5,fill:'#c98e68'})+`<path d="M${x-7} 44a7 7 0 0 1 14 0z" fill="#fff"/>`+(sky==='day'?'':S('circle',{cx:x,cy:73,r:9,fill:'#ff3b30',opacity:.35})+S('circle',{cx:x,cy:73,r:2,fill:'#ff3b30'}));
const road=(x,w)=>rect(x,94,w,20,'#5b6a70')+rect(x,94,w,2,'#6d7d83'),grass=(x,w)=>rect(x,92,w,22,'#7dbb8d')+rect(x,92,w,2.5,'#95cda3'),way=(x,w)=>rect(x,93,w,21,'#46767a')+rect(x,93,w,2,'#5f9094'),curb=x=>rect(x,91,5,23,'#c5cdcf'),line=(x,c='#fff',w=3)=>rect(x,94,w,20,c),dash=x=>rect(x,94,2.5,7,'#fff')+rect(x,107,2.5,7,'#fff');
const house=(x,c)=>rect(x,48,40,44,c)+`<path d="M${x-4} 49L${x+20} 28 ${x+44} 49z" fill="#8a4b3a"/>`+rect(x+7,58,10,11,sky==='day'?'#d9ecf4':'#ffd978',1)+rect(x+24,70,9,22,'#5b3d30',1);
const scenes={
 path:()=>grass(0,300)+tree(26,1.15)+tree(68,.85)+way(112,82)+rider(168)+tree(226,.9)+tree(270,1.2),
 quiet:()=>house(4,'#e3c9a6')+grass(0,56)+curb(56)+road(61,178)+car(86,'#4f7fa8')+rider(134)+car(214,'#9aa7ad')+curb(239)+grass(244,56)+house(254,'#cfd9d2'),
 curb:()=>grass(0,22)+way(22,66)+rider(66)+grass(88,28)+tree(102,.6)+curb(116)+road(121,179)+dash(208)+car(163,'#4f7fa8')+truck(256),
 lane:()=>grass(0,18)+curb(18)+road(23,277)+line(76)+dash(178)+rider(52)+car(127,'#4f7fa8')+truck(236),
 none:()=>grass(0,18)+curb(18)+road(23,277)+dash(134)+dash(232)+rider(40)+truck(92)+car(182,'#4f7fa8')+car(268,'#9aa7ad')};
function scene(id){
  const night=sky!=='day',g='g'+id+sky,drops=sky==='rain'?Array.from({length:44},(_,i)=>{const x=(i*47)%300,y=(i*i*13+i*7)%90;return `M${x} ${y}l-3 9`}).join(''):'';
  const s=el('svg',{viewBox:'0 0 300 114',role:'img','aria-hidden':'true'});
  s.innerHTML=`<defs><linearGradient id="${g}" x2="0" y2="1"><stop stop-color="${night?'#13283f':'#a9d6ec'}"/><stop offset="1" stop-color="${night?'#33506a':'#eaf6f5'}"/></linearGradient></defs>`+rect(0,0,300,114,`url(#${g})`)+(night&&sky!=='rain'?S('circle',{cx:276,cy:18,r:8,fill:'#f6edc9'}):'')+scenes[id]()+(night?rect(0,0,300,114,'#0a1a30').replace('/>',' opacity=".3"/>'):'')+(drops?`<path d="${drops}" stroke="#d5ebf5" stroke-width="1.3" opacity=".75"/>`:'');return s}
function drawKm(){
  const conds=[['day',L('Dry day','Temps sec'),{}],['dark',L('After dark','À la noirceur'),{light:'dark'}],['rain',L('Rain, after dark','Pluie, à la noirceur'),{light:'dark',weather:'rain'}]];
  const settings={...base,...conds.find(c=>c[0]===sky)[2]},max=F.total(F.kilometre(4,4,0,{...base,light:'dark',weather:'rain'}));
  choices($('sky'),conds,sky,k=>{sky=k;drawKm()});$('sky').setAttribute('aria-label','Conditions');legend('skyLegend',F.parts(L));
  $('kms').replaceChildren(...F.kinds(L).map(([id,name,sub,c,l,s])=>{const k=F.kilometre(c,l,s,settings);return h('div','km',scene(id),h('div','',h('p','',name,h('small','',sub)),F.bar(k,max)),h('b','n',n(F.total(k),1),h('small','','minutes')))}));
}

/* The equation. Its constants come from the model, not from typed numbers. */
const Z=U.safety,perMin=Z.vsl/(Z.hourValue/60)/Z.tripKm,death=Z.deathsPerTrip*perMin,hospital=Z.hospitalPerTrip*Z.trafficShare*perMin*Z.hospitalShare/Z.average,comfort=U.stressFor(4,1,base).rate/-Math.log(U.comfortFor(4,1)/100);
const streets=[['Bike path','Piste cyclable',1,0,0],['Path shared with walkers','Sentier partagé avec les piétons',2,0,0],['Shared path beside a road','Sentier partagé le long d’une rue',2,0,5],['Path crossed by driveways','Piste coupée par des entrées',1,0,6],['Residential street, parked cars','Rue résidentielle, autos stationnées',4,1,1],
  ['No lane, level 2','Sans bande, niveau 2',4,2,0],['No lane, level 3','Sans bande, niveau 3',4,3,0],['No lane, level 4','Sans bande, niveau 4',4,4,0],['Painted lane, level 2','Bande peinte, niveau 2',3,2,0],['Painted lane, level 3','Bande peinte, niveau 3',3,3,0],['Painted lane, level 4','Bande peinte, niveau 4',3,4,0]].map(([en,french,c,l,s])=>{
  const street=c>2,q=U.comfortFor(c,l,s)/100,t=c===3?U.traffic.lane[l]:c===4?U.traffic.open[l]:0;
  const o=street?Z.levelOdds[l]*(s===1?Z.doorZone:1):Math.max(Z.odds[c],Z.kindOdds[s]||0),m=street?Z.levelMotor[l]:Math.max(Z.motor[c],Z.kindMotor[s]||0),cost=-comfort*Math.log(q)+t+death*m+hospital*o;
  if(Math.abs(cost-U.perKm(c,l,base,s))>1e-6)console.error('Equation differs from the model: '+en);
  return {name:()=>L(en,french),q,t,m,o,cost}});
let street=7,dark=false,rain=false,tried=null;
function drawLive(){
  const k=streets[street],w=(dark?.4:0)+(rain?.25:0),c=(1+w)*k.cost,v=Math.round(F.score(c));
  if($('street').options.length!==streets.length)streets.forEach((x,i)=>$('street').add(new Option('',i)));
  streets.forEach((x,i)=>$('street').options[i].text=x.name());$('street').value=street;
  $('live').replaceChildren(
    h('div','',h('small','',L('What this street puts in the equation','Ce que cette rue met dans l’équation')),equation(part(`<i>q</i> = ${n(k.q,2)}${L(',',' ;')}`,'a'),part(`<i>t</i> = ${n(k.t)}${L(',',' ;')}`,'b'),part(`<i>m</i> = ${n(k.m,2)}${L(',',' ;')} <i>o</i> = ${n(k.o,2)}`,'c'))),
    h('div','',h('small','',L('Cost of 1 km, in minutes','Coût de 1 km, en minutes')),equation(part(`<i>c</i> = ${n(1+w,2)} × (`),part(n(-comfort*Math.log(k.q),2),'a'),part('+ '+part(n(k.t,2),'b')),part('+ '+part(n(death*k.m,2),'c')),part('+ '+part(n(hospital*k.o,2),'c')+' )'),part(`= <b>${n(c,2)}</b>`))),
    h('div','',h('small','',L('Score','Note')),equation(...F.scoreParts(n,c,v,L(', grade ',', cote ')+U.grade(v)))));
  $('cDark').setAttribute('aria-pressed',dark);$('cRain').setAttribute('aria-pressed',rain);
  F.curve($('curve'),{cost:tried??c,label:tried!=null?`c = ${n(tried,1)}, ${L('score','note')} ${Math.round(F.score(tried))}`:`${k.name()}${L(':',' :')} ${v}`,L,n,dots:streets.map(x=>x.cost),halves:true,tried:x=>{tried=x;drawLive()}});
}
$('street').onchange=e=>{street=+e.target.value;tried=null;drawLive()};
$('cDark').onclick=()=>{dark=!dark;tried=null;drawLive()};$('cRain').onclick=()=>{rain=!rain;tried=null;drawLive()};
function table(id,head,rows){$(id).replaceChildren(h('thead','',h('tr','',...head.map(x=>h('th','',x)))),h('tbody','',...rows.map(r=>h('tr','',...r.map(x=>h('td','',x instanceof Node?x:String(x)))))))}
const drawParams=()=>table('params',[L('Street','Rue'),'q','t','m','o',L('c, min per km','c, min par km'),L('Score','Note')],streets.map(k=>[k.name(),n(k.q,2),n(k.t),n(k.m,2),n(k.o,2),n(k.cost,2),Math.round(F.score(k.cost))]));

/* Build a ride */
function plain(svg,fn,x1,y1,ticks,xLabel,yLabel,mark,unit=''){
  const w=svg.clientWidth,H=svg.clientHeight;if(!w)return;svg.replaceChildren();
  const left=34,bottom=42,X=x=>left+x/x1*(w-left-22),Y=y=>H-bottom-y/y1*(H-bottom-26);
  for(const y of [0,y1/2,y1]){path(svg,`M${left} ${Y(y)}H${w-22}`,{stroke:'var(--rule)'});text(svg,left-7,Y(y)+4,n(y,y%1?1:0),{'text-anchor':'end',class:'ax'})}
  for(const x of ticks)text(svg,X(x),H-bottom+18,x+unit,{'text-anchor':'middle',class:'ax'});
  text(svg,0,12,yLabel,{class:'ax'});text(svg,(left+w)/2,H-6,xLabel,{'text-anchor':'middle',class:'ax'});
  let d='';for(let i=0;i<=200;i++)d+=(i?'L':'M')+X(i/200*x1).toFixed(1)+' '+Y(fn(i/200*x1)).toFixed(1);
  path(svg,d,{stroke:'var(--ink)','stroke-width':3});svg.append(el('circle',{cx:X(Math.min(x1,mark)),cy:Y(fn(mark)),r:8,fill:'#f53c0b',stroke:'var(--bg)','stroke-width':3}));
  svg.setAttribute('aria-label',yLabel+' · '+xLabel);
}
const mix=[['Shared path','Sentier partagé',1,5,'path',15],['Quiet street','Rue calme',4,1.5,'street',8],['Painted lane, level 3','Bande peinte, niveau 3',9,1,'street',8],['Busy road with no lane, level 4','Rue achalandée sans bande, niveau 4',7,1,'traffic',5]];
$('sliders').append(...mix.map((x,i)=>{const r=h('input');Object.assign(r,{type:'range',min:0,max:x[5],step:.1,value:x[3]});r.oninput=()=>{x[3]=+r.value;drawBuilt()};const l=h('label','sl',h('span'),h('output'),r);l.style.setProperty('--c',`var(--${x[4]})`);return l}));
function drawBuilt(){
  mix.forEach((x,i)=>{const l=$('sliders').children[i];l.children[0].textContent=L(x[0],x[1]);l.children[1].textContent=n(x[3],1)+' km'});
  const km=mix.map(x=>x[3]),D=km.reduce((a,b)=>a+b,0),R=U.rules,long=m=>R.stretch*Math.min(1,Math.max(0,(m-R.from)/(R.to-R.from))),busy=km[3]*1000,sum=mix.reduce((a,x)=>a+x[3]*streets[x[2]].cost,0),share=D?km[0]/D:0,stretch=long(busy),nice=R.nicer*share;
  plain($('ramp'),long,1000,R.stretch,[0,R.from,R.to,1000],L('Longest busy stretch with no lane, m','Plus long tronçon sans bande, m'),L('Minutes added','Minutes ajoutées'),busy);
  plain($('nice'),x=>R.nicer*x/100,100,R.nicer,[0,50,100],L('Share of the ride on paths','Part du trajet sur des sentiers'),L('Minutes removed','Minutes retirées'),100*share,L('%',' %'));
  if(!D){$('built').replaceChildren(h('p','',L('Add some distance to see a score.','Ajoutez de la distance pour voir une note.')));return}
  const c=sum/D,v=Math.round(F.score(c)),time=D*3.75,effort=D*U.effortRate(base),all=time+sum+effort+stretch-nice,g=U.grade(v,busy>limitBusy);
  $('built').replaceChildren(
    h('div','big',badge(g),h('strong','',v),h('span','s',L(`Score. ${n(D,1)} km, ${n(time)} min on the clock, counts for ${n(all)}.`,`Note. ${n(D,1)} km, ${n(time)} min au chrono, compte pour ${n(all)}.`)+(g!==U.grade(v)?L(' Limited to a D by the long busy stretch.',' Limité à D par le long tronçon achalandé.'):''))),
    equation(part(`<i>c̄</i> = ${n(sum,1)} / ${n(D,1)} = <b>${n(c,2)}</b>`)),equation(...F.scoreParts(n,c,v)),
    equation(part(`Total = ${n(time,1)} + ${n(sum,1)}`),part(`+ ${n(effort,1)} + ${n(stretch,1)} − ${n(nice,1)}`),part(`= <b>${n(all,1)}</b>`)));
}

/* The example rides, priced by the planner's own code */
const price=(set={},change)=>U.evaluate(X.rides.map(r=>X.route(r,VTInfra.seasonFor({...base,...set}),change)),{...base,period:'morning',...set}).map((u,i)=>({...u,name:X.rides[i].name,km:X.rides[i].meters/1000}));
const lowest=rows=>rows.reduce((a,b)=>b.cost<a.cost?b:a);
const today=price(),at=name=>X.rides.findIndex(r=>r.name===name),direct=at('Boul. Gréber'),calm=at('Lac-Leamy'),pair=[direct,calm];
// Three versions of Boulevard Gréber. With paint, two or more lanes each way
// at 50 km/h make it level 3 (docs/street-scores.md).
const greber=to=>p=>to&&/Gréber/.test(p[5])&&p[1]===4&&p[2]===4&&p[3]!==4?[p[0],...to,1,p[5]]:p;
const versions=[['today',null],['lane',[3,3,0]],['path',[2,0,5]]].map(([id,to])=>({id,to,rows:price({},greber(to)),busy:X.route(X.rides[direct],'summer',greber(to)).infra.busy}));
const color=(c,l)=>c===0?'unk':c===1||c===2?'path':c===4&&l>=3?'traffic':'street';
const surface=(c,l,s)=>c===0?L('no information, counted as fairly busy','aucune donnée, compté comme assez achalandé'):c===1||c===2?(s===5?L('path beside the road','sentier le long de la rue'):s===6?L('path crossed by driveways','piste coupée par des entrées'):L('path','sentier')):c===3?L('painted lane','bande peinte'):c===5?L('crossing','traversée'):c===6?L('walking','à pied'):l>=4?L('busy road, no lane','rue achalandée, sans bande'):l===3?L('fairly busy street, no lane','rue assez achalandée, sans bande'):L('quiet street','rue calme');
const rate=p=>U.perKm(p[1],p[2],base,p[3]),streetName=s=>fr?s.replace(/^Sentier du Lac Leamy$/,'Sentier du Lac-Leamy'):s.replace(/^Sentier des Voyageurs$/,'Voyageurs Pathway').replace(/^Sentier du Lac Leamy$/,'Lac-Leamy Pathway');
function trace(svg,ride,marks,change,say){
  const w=svg.clientWidth,H=svg.clientHeight;if(!w)return;svg.replaceChildren();
  const left=34,bottom=24,top=34,far=11200,X=m=>left+m/far*(w-left-6),Y=v=>H-bottom-v/13.5*(H-bottom-top);
  for(const v of [0,5,10]){path(svg,`M${left} ${Y(v)}H${w}`,{stroke:'var(--rule)'});text(svg,left-8,Y(v)+4,v,{'text-anchor':'end',class:'ax'})}
  text(svg,0,13,L('Extra minutes per km','Minutes ajoutées par km'),{class:'ax'});
  for(let k=2;k<=10;k+=2)text(svg,X(k*1000),H-5,k+' km',{'text-anchor':'middle',class:'ax'});
  // Pieces under 40 m, mostly crossings, are drawn as part of the piece before.
  const shown=ride.summer.reduce((o,p)=>{if(p[0]<40&&o.length)o.at(-1)[0]+=p[0];else o.push([...p]);return o},[]);
  let m=0;const segs=shown.map(p=>{const s={p:change?change(p):p,a:m,b:m+p[0]};m+=p[0];return s});
  for(const s of segs){const v=rate(s.p);svg.append(el('rect',{x:X(s.a),y:Y(v),width:Math.max(.6,X(s.b)-X(s.a)+.4),height:Y(0)-Y(v),fill:`var(--${color(s.p[1],s.p[2])})`}))}
  path(svg,`M${X(m)} ${Y(0)}v-14`,{stroke:'var(--ink)','stroke-width':2});
  for(const [x,t] of marks){const s=segs.find(q=>x<q.b)||segs.at(-1),half=t.length*3.7;text(svg,Math.max(left+half,Math.min(w-half-4,X(x))),Math.max(28,Y(rate(s.p))-9),t,{'text-anchor':'middle'})}
  if(say)svg.onpointermove=svg.onpointerdown=e=>{
    const x=(e.clientX-svg.getBoundingClientRect().left-left)/(w-left-6)*far,s=segs.find(q=>x>=q.a&&x<q.b);if(!s)return;
    const v=rate(s.p),place=streetName(s.p[5]);
    say(`${ride.name}${L(':',' :')} ${place?place+', ':''}${surface(s.p[1],s.p[2],s.p[3])}. `+L(`${n(s.p[0])} m adds ${n(v*s.p[0]/1000,1)} min (${n(v,1)} per km).`,`${n(s.p[0])} m ajoutent ${n(v*s.p[0]/1000,1)} min (${n(v,1)} par km).`));
  };
}
const riverside=()=>[5700,L('Riverside path','Sentier riverain')];
function drawTraces(){
  const marks=[[[2490,L('Boul. Gréber, no lane','Boul. Gréber, sans bande')],riverside()],[[1230,'Gréber, 320 m'],[5600,L('Lac-Leamy riverside path','Sentier du lac Leamy')]]];
  pair.forEach((i,j)=>{const svg=$('rides').children[j].querySelector('svg');trace(svg,X.rides[i],marks[j],null,t=>$('read').textContent=t);svg.setAttribute('aria-label',X.rides[i].name+L(': extra minutes per kilometre along the ride',' : minutes ajoutées par kilomètre le long du trajet'))});
}
function drawRides(){
  const [a,b]=pair.map(i=>today[i]);
  legend('traceLegend',[['path',L('Path','Sentier ou piste')],['street',L('Painted lane or quiet street','Bande peinte ou rue calme')],['traffic',L('In traffic, no lane','Dans la circulation, sans bande')],['unk',L('No information','Aucune donnée')]]);legend('sumLegend',F.rideParts(L));
  $('rides').replaceChildren(...[a,b].map((u,i)=>h('div','ride',h('header','',h('b','',i?L('By Lac-Leamy','Par le lac Leamy'):L('Direct, by Boul. Gréber','Direct, par le boul. Gréber')),h('span','',L(`${n(u.km,1)} km, ${n(u.minutes)} min of riding, score ${u.score}`,`${n(u.km,1)} km, ${n(u.minutes)} min de trajet, note ${u.score}`))),el('svg',{class:'trace',role:'img'}))));
  $('read').textContent=L('Tap or hover on a ride to see what is there.','Touchez ou survolez un trajet pour voir ce qui s’y trouve.');
  const max=Math.max(F.gross(a),F.gross(b));$('sum').replaceChildren(...[a,b].map(u=>F.rideRow(u,max,u.name,L,n)));
  const row=(name,fn,strong)=>[strong?h('b','',name):name,...[a,b].map(u=>strong?h('b','',fn(u)):fn(u))];
  table('work',['Minutes',a.name,b.name],[row(L('Riding time, T','Temps de trajet, T'),u=>n(u.minutes,1)),row(L('Stress, part of Σ d c','Stress, part de Σ d c'),u=>n(u.stress,1)),row(L('Risk, part of Σ d c','Risque, part de Σ d c'),u=>n(u.risk,1)),row(L('Effort, 0.22 D','Effort, 0,22 D'),u=>n(u.effort,1)),row(L('Long busy stretch, L','Long tronçon achalandé, L'),u=>n(u.stretch,1)),row(L('Nicer ride, −N','Trajet agréable, −N'),u=>'−'+n(u.nice,1)),row('Total',u=>n(u.cost,1),1),row(L('Average cost per km, c̄','Coût moyen par km, c̄'),u=>n(u.safety/u.km,2)),row(L('Score, from c̄','Note, selon c̄'),u=>String(u.score),1)]);
  const more=n(b.minutes-a.minutes),less=n(a.cost-b.cost);
  $('sumnote').textContent=L(`Lac-Leamy takes ${more} minutes longer on the clock and counts ${less} minutes less. It is the route VéloTempo recommends. Crossings under 40 m are counted but not drawn.`,`Le trajet par le lac Leamy prend ${more} minutes de plus au chrono et compte ${less} minutes de moins. C’est celui que VéloTempo recommande. Les traversées de moins de 40 m sont comptées, mais pas dessinées.`);
}
let version='today';
function drawChange(){
  const names={today:L('As it is today','Comme aujourd’hui'),lane:L('Painted lane','Bande peinte'),path:L('Separate path beside the road','Piste séparée le long de la rue')},g=v=>v.rows[direct],now=versions[0],v=versions.find(q=>q.id===version),best=lowest(v.rows);
  if(!$('opts').childElementCount)$('opts').append(...versions.map(q=>{const b=h('button');b.type='button';b.onclick=()=>{version=q.id;drawChange()};return b}));
  versions.forEach((q,i)=>{const b=$('opts').children[i],u=g(q);b.replaceChildren(badge(U.grade(u.score,q.busy>limitBusy)),h('b','',names[q.id]),h('em','',L(`Score ${u.score}. Counts ${n(u.cost)} min.`,`Note ${u.score}. Compte ${n(u.cost)} min.`)));b.setAttribute('aria-pressed',q.id===version)});
  const saved=n(g(now).cost-g(v).cost),ride=n(g(v).minutes),other=n(now.rows[calm].minutes);
  $('result').textContent=version==='today'?L(`Today the direct ride takes ${ride} minutes but counts ${n(g(v).cost)}, so VéloTempo sends you by Lac-Leamy, a ${other}-minute ride.`,`Aujourd’hui, le trajet direct prend ${ride} minutes mais en compte ${n(g(v).cost)}. VéloTempo vous envoie donc par le lac Leamy, un trajet de ${other} minutes.`):
    version==='lane'?L(`Paint cuts ${saved} minutes from what the ride counts for.`,`La peinture enlève ${saved} minutes à ce que compte le trajet.`)+(best.name==='Saint-Antoine'?L(' The best route becomes Rue Saint-Antoine, which uses part of the same lane.',' Le meilleur trajet devient la rue Saint-Antoine, qui emprunte une partie de la même bande.'):''):
    L(`A separate path cuts ${saved} minutes.`,`Une piste séparée enlève ${saved} minutes.`)+(best.name===g(v).name?L(` The direct ride becomes the best one: ${ride} minutes instead of ${other}.`,` Le trajet direct devient le meilleur : ${ride} minutes au lieu de ${other}.`):'');
  trace($('what'),X.rides[direct],[[2490,{today:L('2 km with no lane','2 km sans bande'),lane:L('2 km painted lane','2 km de bande peinte'),path:L('2 km separate path','2 km de piste séparée')}[version]],riverside()],greber(v.to));
  $('what').setAttribute('aria-label',L('Extra minutes per kilometre on the direct route','Minutes ajoutées par kilomètre sur le trajet direct'));$('opts').setAttribute('aria-label',L('Version of Boulevard Gréber','Version du boulevard Gréber'));
}
function drawHard(){
  const rows=[[1,L('Quiet street','Rue calme'),L('40 km/h, up to 750 vehicles a day','40 km/h, jusqu’à 750 véhicules par jour')],[2,L('Side street','Rue secondaire'),L('40 km/h, up to 3,000 vehicles a day','40 km/h, jusqu’à 3 000 véhicules par jour')],[3,L('Through street','Rue de transit'),L('50 km/h, one lane each way, up to 3,000 vehicles a day','50 km/h, une voie par direction, jusqu’à 3 000 véhicules par jour')],[4,'Boulevard',L('50 km/h, two lanes each way','50 km/h, deux voies par direction')]],max=F.total(F.kilometre(4,4,0));
  legend('hardLegend',F.parts(L));
  $('steps').replaceChildren(...rows.map(([l])=>{const k=F.kilometre(4,l,0),b=F.bar(k,max);b.style.width='100%';b.style.height=F.total(k)/max*84+'%';[...b.children].forEach((i,j)=>i.style.height=100*k[['time','stress','risk'][j]]/F.total(k)+'%');return h('div','col',h('strong','',n(F.total(k),1)),b)}),...rows.map(([,a,t])=>h('p','',h('b','',a),t)));
}

/* Personal limits */
const dayList=[['Summer, dry','Été, sec','summer'],['Summer, rain','Été, pluie','summer','rain'],['Fall, dry','Automne, sec','fall'],['Fall, dark','Automne, noirceur','fall','','dark'],['Fall, dark and rain','Automne, noirceur et pluie','fall','rain','dark'],['Winter, dry','Hiver, sec','winter'],['Winter, dark','Hiver, noirceur','winter','','dark'],['Winter, dark and snow','Hiver, noirceur et neige','winter','snow','dark']];
const dayTotals=Object.fromEntries(Object.keys(U.bikes).map(bike=>[bike,dayList.map(([,,season,weather,light])=>lowest(price({bike,season,weather:weather||'dry',light:light||'day'})).cost)]));
let bike='town';
// Share of a bell curve below z.
const phi=z=>{const t=1/(1+.2316419*Math.abs(z)),p=Math.exp(-z*z/2)/2.5066283*t*(.31938153+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));return z>0?1-p:p};
function drawLimit(){
  const lim=+$('lim').value,mu=+$('mu').value,sd=+$('sd').value,max=140,name=q=>L(q[0],q[1]),totals=dayTotals[bike],isWinter=i=>dayList[i][2]==='winter';
  choices($('bikes'),[['town',L('Town','Ville')],['road',L('Road','Route')],['electric',L('E-bike','Électrique')],['fat',L('Fat bike','Pneus larges')]],bike,k=>{bike=k;drawLimit()});
  $('limO').textContent=lim+' min';$('muO').textContent=mu+' min';$('sdO').textContent='± '+sd+' min';
  const rides=totals.map(t=>Math.round(t)<=lim);
  $('days').replaceChildren(...dayList.map((q,i)=>{const bar=h('i'),line=h('u');bar.style.cssText=`width:${Math.min(100,100*totals[i]/max)}%;background:var(--${rides[i]?'path':'unk'})`;line.style.left=100*lim/max+'%';return h('div','day',h('span','',name(q)),h('div','tr',bar,line),h('span','',h('b','',n(totals[i])+' min '),h('small','',rides[i]?L('rides','à vélo'):L('car or bus','auto ou autobus'))))}));
  const cold=rides.filter((r,i)=>r&&isWinter(i)).length,warm=rides.filter(Boolean).length-cold;
  $('dayNote').textContent=L(`With a limit of ${lim} minutes, this person rides on ${warm} of the 5 summer and fall days and ${cold} of the 3 winter days.`,`Avec une limite de ${lim} minutes, cette personne roule ${warm} des 5 journées d’été et d’automne et ${cold} des 3 journées d’hiver.`);
  const share=x=>phi((mu-x)/sd),people=i=>{const v=100*share(totals[i]);return v<1?L('fewer than 1','moins de 1'):String(Math.round(v))};
  $('crowdNote').textContent=L(`Out of 100 people in this example, ${people(0)} ride on a dry summer day, ${people(5)} on a dry winter day and ${people(7)} on a dark, snowy one. The route is the same.`,`Sur 100 personnes de cet exemple, ${people(0)} roulent par une journée d’été sèche, ${people(5)} par une journée d’hiver sèche et ${people(7)} par une journée d’hiver sombre et enneigée. Le trajet est le même.`);
  const svg=$('crowd'),w=svg.clientWidth,H=svg.clientHeight;if(!w)return;svg.replaceChildren();
  const left=48,bottom=44,x0=40,x1=145,X=x=>left+(x-x0)/(x1-x0)*(w-left-16),Y=y=>H-bottom-y*(H-bottom-26);
  for(const y of [0,.25,.5,.75,1]){path(svg,`M${left} ${Y(y)}H${w-16}`,{stroke:'var(--rule)'});text(svg,left-7,Y(y)+4,100*y+L('%',' %'),{'text-anchor':'end',class:'ax'})}
  for(let x=40;x<=130;x+=20)text(svg,X(x),H-bottom+18,x,{'text-anchor':'middle',class:'ax'});
  text(svg,0,12,L('Share of people who ride','Part des gens qui roulent'),{class:'ax'});text(svg,(left+w)/2,H-6,L('Total of the ride, minutes','Total du trajet, en minutes'),{'text-anchor':'middle',class:'ax'});
  let d='';for(let x=x0;x<=x1;x+=.5)d+=(d?'L':'M')+X(x).toFixed(1)+' '+Y(share(x)).toFixed(1);path(svg,d,{stroke:'var(--ink)','stroke-width':3.5});
  totals.forEach((t,i)=>svg.append(el('circle',{cx:X(t),cy:Y(share(t)),r:6.5,fill:isWinter(i)?'var(--street)':'var(--stress)',stroke:'var(--bg)','stroke-width':2})));
  let from=1e9,above=-99;
  for(const i of [7,5,0]){const t=name(dayList[i]),half=t.length*3.8,x=Math.min(w-half-6,X(totals[i])+half+4);let y=Y(share(totals[i]))-13;if(x+half>from&&Math.abs(y-above)<20)y=above-20;text(svg,x,Math.max(24,y),t,{'text-anchor':'middle',style:F.halo+';font-weight:650'});from=x-half;above=y}
  svg.setAttribute('aria-label',$('crowdNote').textContent);
}
for(const id of ['lim','mu','sd'])$(id).oninput=drawLimit;

/* How sure the numbers are */
function drawProof(){
  const all=U.perKm(4,4),risk=U.injury(4,4),traffic=U.traffic.open[4],rest=all-risk-traffic;
  const parts=[['risk',risk,L('Studies, plus our estimates','Des études, plus nos estimations'),L('Canadian injury and death rates. How they vary with street type is partly our own estimate.','Taux canadiens de blessures et de décès. Leur variation selon le type de rue est en partie notre estimation.')],['other',rest,L('Our judgment','Notre jugement'),L('A comfort rating for each stress level, set by us.','Une cote de confort pour chaque niveau de stress, fixée par nous.')],['stress',traffic,L('One commuter’s choices','Les choix d’une personne'),L('Set so the site picks what one Gatineau commuter would ride. It matches 30 of their 33 choices, but those are the choices it was set on.','Fixé pour que le site choisisse ce qu’une personne de Gatineau choisirait à vélo. Il reproduit 30 de ses 33 choix, mais ce sont ceux qui ont servi à le fixer.')]];
  const bar=h('div','bar'),t=h('div','t');
  bar.append(...parts.map(([c,v])=>{const i=h('i','',n(v,1));i.style.cssText=`--c:var(--${c});width:${100*v/all}%;`+(c==='stress'?'color:#152e34':'');return i}));
  t.style.gridTemplateColumns=parts.map(x=>`minmax(0,${x[0]==='other'?1.1:1.3}fr)`).join(' ');
  t.append(...parts.map(([c,v,a,b])=>{const e=h('p','',h('b','',`${n(v,1)} min${L(':',' :')} ${a}`),b);e.style.setProperty('--c',`var(--${c})`);return e}));$('proof').replaceChildren(bar,t);
}
// Each ride's total against the traffic price. It is a straight line: the part
// of the total that comes from riding with cars, times the factor.
const traffic=r=>r.summer.reduce((a,[m,c,l,s])=>{const lane=c===3||c===4&&s===2;return a+(lane?U.traffic.lane[l||2]:c===4||c===0?U.traffic.open[l||3]:0)*m/1000},0);
const lines=X.rides.map((r,i)=>({name:r.name,cost:today[i].cost,stretch:today[i].stretch,traffic:traffic(r)}));
let keep=true;
function drawSens(){
  const at=(r,f)=>r.cost-(keep?0:r.stretch)+(f-1)*r.traffic,best=f=>lines.reduce((a,b)=>at(b,f)<at(a,f)?b:a).name;
  $('withL').setAttribute('aria-pressed',keep);$('noL').setAttribute('aria-pressed',!keep);
  const turns=[];for(let f=.01,p=best(0);f<=2.001;f+=.01){const b=best(f);if(b!==p){turns.push([f,p,b]);p=b}}
  $('sensnote').textContent=turns.length?L(`At today’s price, the pick is ${best(1)}. `,`Au prix actuel, le choix est ${best(1)}. `)+turns.map(([f,a,b])=>L(`It changes from ${a} to ${b} at ${n(f,2)} times today’s price.`,`Il passe de ${a} à ${b} à ${n(f,2)} fois le prix actuel.`)).join(' ')+(!keep&&best(1)!==lowest(today).name?L(` So the long stretch rule is what puts ${lowest(today).name} first today.`,` C’est donc la règle du long tronçon qui place ${lowest(today).name} en premier aujourd’hui.`):''):
    L(`${best(1)} stays first at any traffic price from zero to double today’s.`,`${best(1)} reste en tête pour tout prix de la circulation, de zéro au double du prix actuel.`);
  const svg=$('sens'),w=svg.clientWidth,H=svg.clientHeight;if(!w)return;svg.replaceChildren();svg.setAttribute('aria-label',$('sensnote').textContent);
  const small=w<600,right=small?18:150,left=36,bottom=44,lo=40,hi=110,X=f=>left+f/2*(w-left-right),Y=v=>H-bottom-(v-lo)/(hi-lo)*(H-bottom-22),col={'Boul. Gréber':'traffic','Saint-Antoine':'stress','Lac-Leamy':'path','Jacques-Cartier':'street'};
  for(const v of [40,60,80,100]){path(svg,`M${left} ${Y(v)}H${w-right}`,{stroke:'var(--rule)'});text(svg,left-7,Y(v)+4,v,{'text-anchor':'end',class:'ax'})}
  text(svg,0,12,'Total, minutes',{class:'ax'});for(const f of [0,.5,1,1.5,2])text(svg,X(f),H-bottom+18,'× '+n(f,f%1?1:0),{'text-anchor':'middle',class:'ax'});
  text(svg,(left+w-right)/2,H-6,L('Traffic price t, against today’s','Prix de la circulation t (1 = aujourd’hui)'),{'text-anchor':'middle',class:'ax'});path(svg,`M${X(1)} ${Y(hi)}V${Y(lo)}`,{stroke:'var(--soft)','stroke-dasharray':'4 4'});
  for(const r of lines)path(svg,`M${X(0)} ${Y(at(r,0))}L${X(2)} ${Y(at(r,2))}`,{stroke:`var(--${col[r.name]})`,'stroke-width':r.name==='Lac-Leamy'?5:3});
  const ends=lines.map(r=>({r,y:Y(at(r,2))})).sort((a,b)=>a.y-b.y);ends.forEach((e,i)=>{if(i)e.y=Math.max(e.y,ends[i-1].y+18)});
  // On a small plot, names sit on their lines; some go below to stay clear.
  for(const {r,y} of ends)if(small)text(svg,X(1.97),Y(at(r,1.97))+(r.name==='Lac-Leamy'||keep&&r.name==='Jacques-Cartier'?18:-8),r.name,{'text-anchor':'end',style:F.halo+';font-weight:650'});else text(svg,w-right+10,y+5,r.name,{style:'font-weight:650'});
}
$('withL').onclick=()=>{keep=true;drawSens()};$('noL').onclick=()=>{keep=false;drawSens()};

/* Closed sections still give their answer */
function drawAnswers(){
  const busy=U.perKm(4,4),[a,b]=pair.map(i=>today[i]),set=(id,t)=>$(id+'Answer').textContent=t,km=(c,l)=>n(F.total(F.kilometre(c,l,0)),1),town=dayTotals.town;
  document.querySelectorAll('[data-busy]').forEach(e=>e.textContent=n(busy));document.querySelectorAll('[data-busy1]').forEach(e=>e.textContent=n(busy,1));
  set('longer',L(`Lac-Leamy takes ${n(b.minutes-a.minutes)} minutes longer than Boulevard Gréber but counts ${n(a.cost-b.cost)} minutes less.`,`Le trajet par le lac Leamy prend ${n(b.minutes-a.minutes)} minutes de plus que par le boulevard Gréber, mais compte ${n(a.cost-b.cost)} minutes de moins.`));
  set('hard',L(`Mostly speed and traffic. With no bike lane, 1 km counts ${km(4,1)} minutes on a quiet street and ${km(4,4)} on a boulevard.`,`Surtout la vitesse et la circulation. Sans bande cyclable, 1 km compte ${km(4,1)} minutes sur une rue calme et ${km(4,4)} sur un boulevard.`));
  set('winter',L(`Everyone has their own limit. The same trip counts ${n(town[0])} minutes on a dry summer day and ${n(town[7])} on a dark, snowy one.`,`Chaque personne a sa limite. Le même trajet compte ${n(town[0])} minutes par une journée d’été sèche et ${n(town[7])} par une journée d’hiver sombre et enneigée.`));
  const saved=n(versions[0].rows[direct].cost-versions[1].rows[direct].cost);
  set('change',L(`A painted lane on Boulevard Gréber would take ${saved} minutes off what the direct ride counts for.`,`Une bande peinte sur le boulevard Gréber enlèverait ${saved} minutes à ce que compte le trajet direct.`));
}

/* Charts have no width while their section is closed: draw on opening. */
const folds=[...document.querySelectorAll('.fold')];
function sync(){const all=folds.every(d=>d.open);$('all').textContent=all?L('Close all','Tout fermer'):L('Open all','Tout ouvrir');$('all').setAttribute('aria-expanded',all)}
const plots={cost:drawLive,ride:drawBuilt,longer:drawTraces,winter:drawLimit,change:drawChange,sure:drawSens};
folds.forEach(d=>d.ontoggle=()=>{if(d.open)plots[d.id]?.();sync()});
$('all').onclick=()=>{const open=!folds.every(d=>d.open);folds.forEach(d=>d.open=open)};
function resize(){drawLive();for(const d of folds)if(d.open)plots[d.id]?.()}
function draw(){
  n=F.number(fr);document.title=L('How the score works · VéloTempo','Comment la note est calculée · VéloTempo');
  $('rule').setAttribute('aria-label',L('Long busy stretch rule','Règle du long tronçon achalandé'));$('wet').setAttribute('aria-label','Conditions');
  drawKm();drawParams();drawBuilt();drawRides();drawHard();drawProof();drawAnswers();drawLimit();drawChange();drawSens();drawLive();drawTraces();sync();
}
$('language').onclick=()=>{fr=!fr;VTNav.sync(fr);const u=new URL(location.href);u.searchParams.set('lang',fr?'fr':'en');history.replaceState(null,'',u);draw()};
const linked=()=>{const d=folds.find(x=>'#'+x.id===location.hash);if(d){d.open=true;d.scrollIntoView()}};
draw();linked();onhashchange=linked;
let width=innerWidth;onresize=()=>{if(innerWidth!==width){width=innerWidth;resize()}};
}
