/* Fix this: people with the password draw the way they would ride, or tap a
   street the map has wrong. The page follows the line on the map, compares it
   with the site's route using the site's own formulas, and sends a report to
   the answer store (answers/worker.js). Nothing changes on the map by itself.
   Loaded by app.js only when asked for. See docs/fixing.md. */
const VTFix=(()=>{
  'use strict';
  const X=78000,Y=111195;                       // metres per degree here
  const dist=(a,b)=>Math.hypot((a[0]-b[0])*X,(a[1]-b[1])*Y);
  const length=c=>c.slice(1).reduce((m,p,i)=>m+dist(c[i],p),0);
  const key=(a,b)=>[a,b].map(p=>p.map(v=>Math.round(v*1e6)).join()).join('>');
  const place=p=>p.map(v=>Math.round(v*1e6)).join();
  const equal=(a,b)=>place(a)===place(b);
  // Metres from a point to a line.
  function away(p,line){
    let best=1e9;
    for(let i=1;i<line.length;i++){
      const [ax,ay]=[(line[i-1][0]-p[0])*X,(line[i-1][1]-p[1])*Y],[bx,by]=[(line[i][0]-p[0])*X,(line[i][1]-p[1])*Y];
      const dx=bx-ax,dy=by-ay,q=dx*dx+dy*dy,t=q?Math.max(0,Math.min(1,-(ax*dx+ay*dy)/q)):0;
      best=Math.min(best,Math.hypot(ax+t*dx,ay+t*dy));
    }
    return best;
  }
  // Only the corners of a drawn line, within 9 m of it.
  function corners(line,tolerance=9){
    if(line.length<3)return line;
    let far=0,k=0;
    for(let i=1;i<line.length-1;i++){const d=away(line[i],[line[0],line.at(-1)]);if(d>far){far=d;k=i}}
    if(far<=tolerance)return [line[0],line.at(-1)];
    return [...corners(line.slice(0,k+1),tolerance).slice(0,-1),...corners(line.slice(k),tolerance)];
  }
  const closest=(p,c)=>c.reduce((b,q,i)=>dist(p,q)<dist(p,c[b])?i:b,0);
  // The line in riding order, with a point of the route before and after it, so
  // that the answer starts and ends on the route. Those two are held within 3 m:
  // a path often runs beside the street the route is on. {apart} is how far a
  // loose end is from the route.
  function trace(line,c,lead=45){
    const apart=Math.max(away(line[0],c),away(line.at(-1),c));
    if(apart>70)return {apart};
    let i=closest(line[0],c),j=closest(line.at(-1),c);
    if(i>j){line=line.slice().reverse();[i,j]=[j,i]}
    if(i===j&&length(line)<60)return {short:true};
    let a=i,b=j;
    while(a>0&&dist(c[a],c[i])<lead)a--;
    while(b<c.length-1&&dist(c[b],c[j])<lead)b++;
    return {line,i,j,points:[[...c[a],3],...corners(line),[...c[b],3]]};
  }
  // An end that stops up to 900 m short is joined by the way the router would
  // take from there, up to the first place on the route. way(a,b) asks it.
  async function extend(line,c,way){
    if(closest(line[0],c)>closest(line.at(-1),c))line=line.slice().reverse();
    const on=new Set(c.map(place)),held=p=>corners(p,5).map(q=>[q[0],q[1],3]);
    if(away(line[0],c)>70){
      const w=await way(c[0],line[0]);let k=w?w.length-1:-1;while(k>=0&&!on.has(place(w[k])))k--;
      if(k>=0&&length(w.slice(k))<900)line=[...held(w.slice(k)).slice(0,-1),...line];
    }
    if(away(line.at(-1),c)>70){
      const w=await way(line.at(-1),c.at(-1)),k=w?w.findIndex(p=>on.has(place(p))):-1;
      if(k>=0&&length(w.slice(0,k+1))<900)line=[...line,...held(w.slice(0,k+1)).slice(1)];
    }
    return line;
  }
  // Requests of at most ten points. Each shares two with the one before.
  function pieces(points){
    const out=[];
    for(let i=0;;i+=8){out.push(points.slice(i,i+10));if(i+10>=points.length)return out}
  }
  // Join answers where they pass the same place.
  function chain(answers){
    let all=answers[0].coordinates;
    for(const {coordinates:next} of answers.slice(1)){
      const at=new Map(next.map((p,i)=>[place(p),i]));
      let k=all.length-1;while(k>=0&&!at.has(place(all[k])))k--;
      if(k<0)return null;
      all=[...all.slice(0,k),...next.slice(at.get(place(all[k])))];
    }
    return all;
  }
  function cut(steps,from,to){
    const out=[];let at=0;
    for(const s of steps){const m=Math.min(at+s.meters,to)-Math.max(at,from);if(m>0)out.push({...s,meters:m});at+=s.meters}
    return out;
  }
  // Replace the part of the route that the line covers. Whole map edges only:
  // both sides meet at a point they share.
  function splice(base,middle,names,i,j){
    const c=base.coordinates,where=(p,near)=>{let best=-1;c.forEach((q,k)=>{if(equal(p,q)&&(best<0||Math.abs(k-near)<Math.abs(best-near)))best=k});return best};
    let a=0,b=middle.length-1,ia,ib;
    while(a<middle.length&&(ia=where(middle[a],i))<0)a++;
    while(b>=0&&(ib=where(middle[b],j))<0)b--;
    // They must meet near where the line starts and ends, not further along.
    if(a>=b||ia>=ib||length(middle.slice(0,a+1))>120||length(middle.slice(b))>120)return {loose:true};
    const all=[...c.slice(0,ia),...middle.slice(a,b),...c.slice(ib)];
    for(let k=1;k<all.length;)if(equal(all[k],all[k-1]))all.splice(k,1);else if(k>1&&equal(all[k],all[k-2])){all.splice(k-1,2);k=Math.max(1,k-2)}else k++;
    let u=0;while(u<c.length-1&&u<all.length-1&&equal(c[u+1],all[u+1]))u++;
    let v=0;while(v<c.length-1-u&&v<all.length-1-u&&equal(c.at(-2-v),all.at(-2-v)))v++;
    const piece=all.slice(u,all.length-v),old=c.slice(u,c.length-v);
    if(piece.length<2||old.length<2)return {same:true};
    const scale=base.meters/length(c),p0=length(c.slice(0,u+1))*scale,o=length(old)*scale,m=length(piece),steps=[];
    piece.slice(1).forEach((p,k)=>{
      const n=names.get(key(piece[k],p))?.name||'',d=dist(piece[k],p),last=steps.at(-1);
      if(last&&last.name===n)last.meters+=d;else steps.push({name:n,meters:d,type:'turn',modifier:''});
    });
    const total=base.steps.reduce((a,s)=>a+s.meters,0),meters=base.meters-o+m;
    // The time is an estimate: the route's own pace, and 8 s for each turn.
    return {from:u,to:all.length-1-v,oldFrom:u,oldTo:c.length-1-v,route:{...base,seasons:undefined,special:undefined,sidepath:undefined,coordinates:all,meters,
      seconds:base.seconds*meters/base.meters+8*Math.max(0,steps.length-3),steps:[...cut(base.steps,0,p0),...steps,...cut(base.steps,p0+o,total)]}};
  }
  // Nothing within 150 m of the start or the destination leaves the device.
  const discreet=(line,ends)=>line.filter(p=>ends.every(e=>dist(p,e)>150));

  const el=id=>document.getElementById(id),L=(en,french)=>fr?french:en;
  // The key this device received for the password, and the name given with it.
  const saved={get(){try{return JSON.parse(localStorage['vt-fix'])}catch{return null}},set(v){try{v?localStorage['vt-fix']=JSON.stringify(v):delete localStorage['vt-fix']}catch{}}};
  let helper=null,on=false,tool='draw',lines=[],base=null,found=null,over=new Map(),picked=[],openAt=null,note='',view='',reports=null,failed='',busy=null,sending=false,wheel=null;
  // What someone can say about a street. A code changes the score at once; the
  // others are checked by hand.
  const kinds=[
    {code:1,en:'Path or protected lane',fr:'Sentier ou piste protégée'},
    {code:3,en:'Painted lane',fr:'Bande peinte'},
    {id:'quiet',en:'Quiet street, no lane',fr:'Rue calme, sans bande'},
    {id:'busy',en:'Busy street, no lane',fr:'Rue achalandée, sans bande'},
    {id:'closed',en:'Closed to bikes',fr:'Fermé aux vélos'}];
  const besides=n=>fr?'Piste le long '+(/^Boulevard /.test(n)?'du boul. '+n.slice(10):/^(Rue|Montée|Place|Promenade) /.test(n)?'de la '+n[0].toLowerCase()+n.slice(1):/^Avenue /.test(n)?'de l’avenue '+n.slice(7):/^Chemin /.test(n)?'du chemin '+n.slice(7):'de '+n):'Path beside '+n.replace('Boulevard','Boul.');
  const winter=()=>preferences.season==='winter';
  const codeOf=()=>{const get=VTInfra.codeFor(VTInfra.seasonFor(preferences));return (a,b)=>over.get(key(a,b))?.code??get(a,b)};
  function measure(r){
    r.infra=VTInfra.analyze(r,codeOf(),VTInfra.seasonFor(preferences));
    r.profile=VTProfile.build(r);r.utility=VTUtility.evaluate([r],preferences)[0];
    return r;
  }
  async function post(body){
    const r=await fetch(el('fixDoor').dataset.store.replace(/\/$/,'')+'/fix',{method:'POST',body:JSON.stringify(body),referrerPolicy:'no-referrer',credentials:'omit'});
    if(!r.ok)throw Object.assign(Error('Store '+r.status),{status:r.status});
    const data=await r.json();reports=data.reports;return data;
  }
  async function match(){
    busy?.abort();busy=null;found=null;
    if(!lines.length)return;
    const drawn=lines.flat(),mine=busy=new AbortController(),end=x=>{if(busy!==mine)return;busy=null;found={line:drawn,...x};refresh();panel();VTMap.settle()};
    try{
      const spot=([lon,lat])=>({lon,lat});
      const line=await extend(drawn,base.coordinates,async(a,b)=>(await VTRouter.routes(spot(a),spot(b),fr?'fr':'en',mine.signal,[]))[0]?.coordinates);
      let t=trace(line,base.coordinates);
      if(!t.points){end(t);return}
      let answers,middle,joined;
      // If the line and the route do not meet, start further back along the route.
      for(const lead of [45,150]){
        t=trace(line,base.coordinates,lead);answers=[];
        for(const p of pieces(t.points)){const a=await VTRouter.follow(p,mine.signal);if(!a)break;answers.push(a)}
        middle=answers.length===pieces(t.points).length?chain(answers):null;
        joined=middle&&splice(base,middle,new Map(),t.i,t.j);
        if(joined&&!joined.loose)break;
      }
      if(!middle||joined.loose){end({missing:true});return}
      // A finger is less exact on a wide view.
      const reach=Math.max(28,14/VTMap.perMetre());
      if(drawn.filter(p=>away(p,middle)>reach).length/drawn.length>.3){end({missing:true});return}
      const names=new Map(answers.flatMap((a,n)=>a.steps.flatMap((s,k)=>s.coordinates.slice(1).map((p,i)=>[key(s.coordinates[i],p),{name:s.name,step:n+'.'+k}]))));
      end({...splice(base,middle,names,t.i,t.j),names});
      nameplates(mine.signal,found);
    }catch(error){if(!mine.signal.aborted)end({offline:true})}
  }
  // A path often has no name: use the street it runs along.
  async function nameplates(signal,mine){
    if(!mine?.route)return;
    const c=mine.route.coordinates,runs=new Map();
    for(let k=mine.from;k<mine.to;k++){const e=mine.names.get(key(c[k],c[k+1]));if(e&&!e.name)(runs.get(e.step)||runs.set(e.step,[]).get(e.step)).push([c[k],c[k+1],e])}
    const long=[...runs.values()].map(r=>[r,r.reduce((m,[a,b])=>m+dist(a,b),0)]).filter(([,m])=>m>60).sort((a,b)=>b[1]-a[1]).slice(0,5);
    for(const [run,m] of long){
      let at=0,mid=run[0];for(const x of run){at+=dist(x[0],x[1]);if(at>=m/2){mid=x;break}}
      const near=await VTRouter.nearest([(mid[0][0]+mid[1][0])/2,(mid[0][1]+mid[1][1])/2],signal).catch(()=>[]);
      const street=near.find(w=>w.name&&w.meters<45)?.name;
      if(street)for(const [,,e] of run)e.beside=street;
      if(!on||found!==mine)return;
      refresh();if(!openAt&&document.activeElement!==el('fixNote'))panel();
    }
  }
  function refresh(){
    measure(base);
    if(!found?.route)return;
    const r=measure(found.route),rows=[];
    for(let k=found.from;k<found.to;k++){
      const a=r.coordinates[k],b=r.coordinates[k+1],e=found.names.get(key(a,b)),s=r.infra.sections.find(s=>k>=s.from&&k<s.to);
      if(!s)continue;
      const path=s.code===1||s.code===2,mark=over.get(key(a,b));
      const name=e?.name||(path?e?.beside?besides(e.beside):L('Path','Sentier'):s.code===5?L('Crossing','Traversée'):e?.beside?L('Beside ','Le long de ')+e.beside:L('No name on the map','Sans nom sur la carte'));
      const last=rows.at(-1),row={name,ride:s.ride,kind:VTResult.kindOf(s,winter()),mark,m:dist(a,b),pairs:[[a,b]]};
      if(last&&last.name===name&&last.ride===row.ride&&last.mark===mark){last.m+=row.m;last.pairs.push([a,b])}
      else rows.push(row);
    }
    // Short crossings between two stretches of the same path add nothing.
    const clean=[];
    for(const x of rows){const last=clean.at(-1);if(x.m<30&&!x.mark)continue;if(last&&last.name===x.name&&last.ride===x.ride&&last.mark===x.mark){last.m+=x.m;last.pairs.push(...x.pairs)}else clean.push(x)}
    found.rows=clean;
    const part=(r,a,b)=>r.infra.sections.reduce((m,s)=>{for(let k=Math.max(a,s.from);k<Math.min(b,s.to);k++){const d=dist(r.coordinates[k],r.coordinates[k+1]),kind=VTResult.kindOf(s,winter());m.all+=d;m[kind]=(m[kind]||0)+d}return m},{all:0});
    found.now=part(base,found.oldFrom,found.oldTo);found.mine=part(r,found.from,found.to);
  }
  function verdict(){
    const {now,mine,route}=found,path=(mine.path||0)/mine.all,gain=(route.utility.score??0)-(base.utility.score??0);
    if(over.size)return [L('A wrong street','Une rue mal décrite'),L('Your correction is counted here. We check it before it goes live.','Votre correction est prise en compte ici. Nous la vérifions avant de la publier.')];
    if(path>.5&&gain>=0)return [L('A missed route','Un trajet oublié'),L('The map already had these paths. The search never tried them.','La carte connaissait déjà ces pistes. La recherche ne les a pas essayées.')];
    if((mine.traffic||0)>(now.traffic||0)+80)return [L('More traffic, according to the map','Plus de circulation, selon la carte'),L('It says ','Elle indique ')+VTResult.distance(mine.traffic,fr)+L(' of your line is in traffic. If that is wrong, correct the street below.',' dans la circulation sur votre ligne. Si c’est faux, corrigez la rue plus bas.')];
    return gain<0?[L('It scores lower, but you would ride it','La cote baisse, mais vous le prendriez'),L('Tell us why below. The score may be missing something.','Dites-nous pourquoi. Il manque peut-être quelque chose à la cote.')]
      :[L('A small change','Un petit changement'),L('The two are close. Add a word on why yours is better.','Les deux se ressemblent. Dites en un mot pourquoi le vôtre est mieux.')];
  }
  function row(x,i,group){
    const id=group+i,here=x.m?' · '+VTResult.distance(x.m,fr):'';
    const now=x.mark?L('Your correction: ','Votre correction : ')+L(x.mark.en,x.mark.fr)+here:x.m?VTInfra.rides[x.ride][fr?'fr':'en']+here:L('Not on this route','Hors de ce trajet');
    return '<div class="piece'+(x.mark?' changed':'')+(x.m?'':' off')+'"><button type="button" data-row="'+id+'" aria-expanded="'+(openAt===id)+'"><i style="--c:'+(x.m?VTResult.kinds[x.kind].color:'')+'"></i><span><b>'+esc(x.name)+'</b><small>'+esc(now)+'</small></span><em>'+L('Wrong?','Erreur?')+'</em></button>'+
      (openAt===id?'<div class="choices" role="group" aria-label="'+L('What is really there','Ce qu’il y a vraiment')+'">'+kinds.map((k,n)=>'<button type="button" data-kind="'+n+'" aria-pressed="'+(x.mark===k)+'">'+L(k.en,k.fr)+'</button>').join('')+'</div>':'')+'</div>';
  }
  const rowAt=id=>(id[0]==='r'?found?.rows:picked)?.[+id.slice(1)];
  const metres=m=>m<5?'0\u00a0m':VTResult.distance(m,fr);
  const states={new:['Received','Reçu'],private:['Fixed, not live yet','Corrigé, pas encore en ligne'],live:['Live','En ligne'],no:['No change needed','Rien à changer']};
  const fresh=()=>(reports||[]).filter(r=>r.state==='new');
  function list(){
    const n=fresh().length;
    return (failed?'<p class="bad" role="alert">'+failed+'</p>':'')+(!reports?failed?'':'<p class="soft">'+L('Loading…','Chargement…')+'</p>':reports.length?'<ul class="sentList">'+reports.map(r=>'<li><span><b>'+esc(r.title)+'</b><small>'+esc(r.place)+'</small><small>'+esc(r.who)+', '+esc(r.day)+'</small></span><span class="'+(r.state==='private'?'ok':r.state==='live'?'live':'')+'">'+L(...(states[r.state]||states.new))+'</span></li>').join('')+'</ul>':'<p class="soft">'+L('No reports yet.','Aucun signalement pour le moment.')+'</p>')+
      (n?'<button type="button" class="big" id="fixCopy">'+(n>1?L('Copy the '+n+' new reports','Copier les '+n+' nouveaux signalements'):L('Copy the new report','Copier le nouveau signalement'))+'</button><details><summary>'+L('Read them','Les lire')+'</summary><pre id="fixText">'+esc(fresh().map(r=>'#'+r.n+' '+r.body).join('\n\n'))+'</pre></details>':'');
  }
  function panel(){
    const box=el('fix');
    let s='<div class="tripHead"><h2>'+(view?L('Reports','Signalements'):L('Fix ','Corriger ')+esc(VTResult.label(base)||L('this route','ce trajet')))+'</h2><button type="button" id="fixClose">'+(view?L('Done','Terminé'):L('Cancel','Annuler'))+'</button></div>';
    if(view){
      if(view==='sent')s+='<p role="status"><b>'+L('Thank you, ','Merci, ')+esc(helper.name)+'.</b> '+L('Your report is in. Nothing changes on the map until it is checked.','Votre signalement est reçu. Rien ne change sur la carte avant une vérification.')+'</p>';
      s+=list()+'<button type="button" class="textLink" id="fixAgain">'+L('Report something else','Signaler autre chose')+'</button>';
    }else if(!lines.length&&!picked.length){
      s+='<ul class="howTo"><li><svg viewBox="0 0 54 44" aria-hidden="true" fill="none" stroke-linecap="round"><path d="M6 32H48" stroke="#e4531f" stroke-width="4"/><path d="M9 32C12 14 22 12 28 13S42 16 45 31" stroke="#152e34" stroke-width="4"/></svg><span><b>'+L('Draw the way you would ride','Tracez le chemin que vous prendriez')+'</b>'+L('Start and end your line on the coloured route.','Commencez et terminez sur le trajet en couleur.')+'</span></li><li><svg viewBox="0 0 54 44" aria-hidden="true" fill="none" stroke-linecap="round"><path d="M6 22H48" stroke="#3b78c4" stroke-width="5"/><circle cx="29" cy="22" r="9" stroke="#152e34" stroke-width="3"/></svg><span><b>'+L('Or tap a street','Ou touchez une rue')+'</b>'+L('If the map has the wrong kind of lane or path.','Si la carte y montre le mauvais type de voie.')+'</span></li></ul><button type="button" class="textLink" id="fixList">'+L('See the reports','Voir les signalements')+'</button>';
    }else{
      const say=(title,why)=>'<p class="verdict" role="status"><b>'+title+'</b>'+why+'</p>';
      if(busy)s+=say(L('Following your line…','Recherche de votre ligne…'),'');
      else if(found?.route){
        const side=(name,r,part)=>'<div><small>'+name+'</small><strong>'+(r.utility.score??'?')+'<i> / 100</i></strong><span>'+minutes(r)+' min</span><span>'+metres(part.traffic||0)+L(' in traffic here',' dans la circulation ici')+'</span></div>';
        s+='<div class="versus">'+side(L('The site’s route','Le trajet du site'),base,found.now)+side(L('Your line','Votre ligne'),found.route,found.mine)+'</div>'+say(...verdict())+'<h3>'+L('Along your line','Le long de votre ligne')+'</h3>'+found.rows.map((x,i)=>row(x,i,'r')).join('');
      }else if(found?.missing)s+=say(L('A missing path?','Un sentier manquant?'),L('The map has nothing along part of your line. Send it and we will check what is there.','La carte n’a rien le long d’une partie de votre ligne. Envoyez-la et nous vérifierons.'));
      else if(found?.offline)s+=say(L('Your line could not be checked','Votre ligne n’a pas pu être vérifiée'),L('The route service did not answer. You can still send it.','Le service de trajets n’a pas répondu. Vous pouvez quand même l’envoyer.'));
      else if(found?.apart)s+=say(L('Your line stops short of the route','Votre ligne s’arrête avant le trajet'),L('One end is '+VTResult.distance(found.apart,fr)+' from the coloured route. Draw the rest, or undo.','Un bout est à '+VTResult.distance(found.apart,fr)+' du trajet en couleur. Tracez la suite ou effacez.'));
      else if(found)s+=say(found.short?L('That line is too short','Cette ligne est trop courte'):L('That is the route already shown','C’est le trajet déjà affiché'),L('Draw a line that leaves the coloured route and comes back to it.','Tracez une ligne qui quitte le trajet en couleur et y revient.'));
      if(picked.length)s+='<h3>'+L('Streets you tapped','Rues touchées')+'</h3>'+picked.map((x,i)=>row(x,i,'p')).join('');
      const ready=!busy&&(found?.route||found?.missing||found?.offline||picked.some(x=>x.mark));
      if(ready)s+='<label for="fixNote">'+L('Anything to add? (optional)','Autre chose à ajouter? (facultatif)')+'</label><textarea id="fixNote" maxlength="400">'+esc(note)+'</textarea>'+(failed?'<p class="bad" role="alert">'+failed+'</p>':'')+'<button type="button" id="fixSend" class="big"'+(sending?' disabled':'')+'>'+(sending?L('Sending…','Envoi…'):L('Send report','Envoyer'))+'</button><p class="soft">'+L('Your start and destination are left out.','Votre départ et votre arrivée ne sont pas inclus.')+'</p>';
      else if(picked.length&&!busy)s+='<p class="soft">'+L('Choose what is really there, then send.','Choisissez ce qu’il y a vraiment, puis envoyez.')+'</p>';
    }
    box.innerHTML=s;
    const click=(id,f)=>{if(el(id))el(id).onclick=f};
    click('fixClose',close);click('fixSend',send);click('fixAgain',clear);
    click('fixList',()=>{view='list';failed='';setTool('move');panel();load()});
    click('fixCopy',async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText(el('fixText').textContent);b.textContent=L('Copied','Copié')}catch{el('fixText').closest('details').open=true;getSelection().selectAllChildren(el('fixText'));b.textContent=L('Selected: copy it from here','Sélectionné : copiez-le d’ici')}});
    box.querySelectorAll('[data-row]').forEach(b=>b.onclick=()=>{const id=b.dataset.row;openAt=openAt===id?null:id;panel();VTMap.settle();box.querySelector('[data-row="'+id+'"]')?.focus({preventScroll:true})});
    box.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>{
      const x=rowAt(openAt),k=kinds[b.dataset.kind],mark=x.mark===k?undefined:k;
      for(const [a,c] of x.pairs)for(const q of [key(a,c),key(c,a)])mark?over.set(q,mark):over.delete(q);
      if(openAt[0]==='p')x.mark=mark;
      openAt=null;refresh();panel();VTMap.settle();
    });
    if(el('fixNote'))el('fixNote').oninput=e=>{note=e.target.value};
    tools();
  }
  function load(){
    return post({key:helper.key}).then(()=>{failed=''},refused).then(()=>{if(on&&view)panel()});
  }
  function refused(error){
    // A new password: this device has to enter it. The drawing stays.
    if(error.status===401){helper=null;saved.set(null);ask(L('The password has changed.','Le mot de passe a changé.'));failed='';return}
    failed=error.status===429?L('Too many tries. Wait a minute.','Trop d’essais. Attendez une minute.'):L('The store did not answer. Try again in a moment.','Le serveur n’a pas répondu. Réessayez dans un instant.');
  }
  function report(){
    const five=p=>p[1].toFixed(5)+','+p[0].toFixed(5),ends=[base.coordinates[0],base.coordinates.at(-1)];
    const title=found?.route?verdict()[0]:found?.missing?L('A missing path','Un sentier manquant'):found?.offline?L('A line to check','Une ligne à vérifier'):L('A wrong street','Une rue mal décrite');
    const where=((way==='home'?L('Ride home','Retour'):L('Going there','Aller'))+', '+(VTResult.label(base)||L('unnamed route','trajet sans nom'))).slice(0,160);
    const out=[title,L('From: ','De : ')+helper.name,L('Route: ','Trajet : ')+where+' ('+[preferences.season,preferences.weather,preferences.light,preferences.bike].join(', ')+')'];
    if(found?.route)out.push(L('Score: ','Cote : ')+base.utility.score+' → '+found.route.utility.score+', '+minutes(base)+' → '+minutes(found.route)+' min',L('In traffic here: ','Circulation ici : ')+Math.round(found.now.traffic||0)+' → '+Math.round(found.mine.traffic||0)+' m',L('Along the line: ','Le long de la ligne : ')+found.rows.slice(0,20).map(x=>x.name+' '+Math.round(x.m)+' m').join('; '));
    for(const x of [...(found?.rows||[]),...picked].filter(x=>x.mark).slice(0,12)){const a=x.pairs[0][0],b=x.pairs.at(-1)[1];out.push(L('Correction: ','Correction : ')+x.name+' = '+L(x.mark.en,x.mark.fr)+(discreet([a,b],ends).length===2?' ('+five(a)+(x.m?' → '+five(b):'')+')':''))}
    if(found?.line&&!found.apart&&!found.short&&!found.same){const c=discreet(corners(found.line,5),ends).slice(0,60);if(c.length)out.push(L('Line: ','Ligne : ')+c.map(five).join(' '))}
    if(note.trim())out.push('Note: '+note.trim());
    return {who:helper.name,title,place:where,body:out.join('\n').slice(0,4000)};
  }
  async function send(){
    if(!helper){ask();return}
    sending=true;failed='';panel();
    try{await post({key:helper.key,...report()});view='sent';lines=[];found=null;over=new Map();picked=[];openAt=null;note='';setTool('move')}
    catch(error){refused(error)}
    sending=false;
    if(!on)return;
    panel();VTMap.settle();
    if(view){el('results').scrollTop=0;el('fixClose').focus({preventScroll:true})}
  }
  function blank(){busy?.abort();busy=null;lines=[];found=null;over=new Map();picked=[];openAt=null;note='';view='';failed=''}
  function clear(){blank();refresh();tool='draw';panel();VTMap.settle()}
  function start(){
    base={...state.routes[selection]};blank();on=true;tool='draw';
    measure(base);
    el('results').classList.add('fixing');el('fix').hidden=false;el('map').classList.add('fixingMap');
    panel();
    // Open on the hardest part: that is where most mistakes show.
    const hard=VTResult.facts(base).hard,mid=hard?VTProfile.locate(base,VTProfile.middle(base,hard)).point:base.coordinates[base.coordinates.length>>1];
    VTMap.sketch(paint,mid,small()?14.7:15.7);
    el('results').scrollTop=0;if(small())el('map').scrollIntoView({block:'start'});
  }
  function close(){
    blank();on=false;el('results').classList.remove('fixing');el('fix').hidden=true;el('map').classList.remove('fixingMap');
    drawResult();VTMap.sketch(null);el('fixThis').focus({preventScroll:true});
  }
  function setTool(t){tool=t;tools();VTMap.settle()}
  function tools(){
    const box=el('inkTools');
    box.hidden=!!view;
    box.innerHTML=[['draw',L('Draw','Tracer')],['move',L('Move map','Déplacer')]].map(([k,n])=>'<button type="button" data-tool="'+k+'" aria-pressed="'+(tool===k)+'">'+n+'</button>').join('')+'<button type="button" id="inkUndo"'+(lines.length||picked.length?'':' disabled')+'>'+L('Undo','Effacer')+'</button>';
    box.setAttribute('aria-label',L('Drawing tools','Outils de dessin'));
    box.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>setTool(b.dataset.tool));
    el('inkUndo').onclick=()=>{
      openAt=null;failed='';
      if(lines.length){lines.pop();over=new Map(picked.flatMap(x=>x.mark?x.pairs.flatMap(([a,b])=>[[key(a,b),x.mark],[key(b,a),x.mark]]):[]));match()}
      else{for(const [a,b] of picked.pop().pairs){over.delete(key(a,b));over.delete(key(b,a))}}
      refresh();panel();VTMap.settle();
    };
    el('ink').classList.toggle('draw',on&&tool==='draw'&&!view);
  }
  async function tapStreet(p){
    const reach=20/VTMap.perMetre(),c=base.coordinates;let k=-1,best=reach;
    for(let i=1;i<c.length;i++){const d=away(p,[c[i-1],c[i]]);if(d<best){best=d;k=i-1}}
    let x;
    if(k>=0){
      // On the route: the stretch of that street with the same kind of lane.
      const s=base.infra.sections.find(s=>k>=s.from&&k<s.to),along=[0];for(let i=1;i<c.length;i++)along.push(along[i-1]+dist(c[i-1],c[i]));
      const scale=base.meters/along.at(-1),street=i=>VTProfile.locate(base,(along[i]+along[i+1])/2*scale)?.street||'',name=street(k);
      let a=k,b=k;while(a>s.from&&street(a-1)===name)a--;while(b<s.to-1&&street(b+1)===name)b++;
      const path=s.code===1||s.code===2;
      x={name:name||(path?L('Path','Sentier'):L('No name on the map','Sans nom sur la carte')),ride:s.ride,kind:VTResult.kindOf(s,winter()),m:along[b+1]-along[a],pairs:c.slice(a,b+1).map((q,i)=>[q,c[a+i+1]])};
    }else{
      const near=await VTRouter.nearest(p).catch(()=>[]),hit=near.find(w=>w.name&&w.meters<Math.max(25,reach))||near.find(w=>w.meters<Math.max(25,reach));
      if(!on||view||!hit)return;
      x={name:hit.name||L('Path with no name','Sentier sans nom'),ride:0,kind:'other',m:0,pairs:[[hit.at,hit.at]]};
    }
    const at=picked.findIndex(y=>key(...y.pairs[0])===key(...x.pairs[0])||!x.m&&!y.m&&y.name===x.name);
    if(at<0)picked.push(x);
    openAt='p'+(at<0?picked.length-1:at);panel();VTMap.settle();
  }
  // A second finger cancels the stroke and moves the map instead.
  function bind(){
    const ink=el('ink'),pts=new Map();let stroke=null,pinch=false;
    const at=e=>{const r=ink.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
    // The map must not pan under the pencil.
    for(const box of [ink,el('inkTools')])for(const t of ['pointerdown','pointermove','pointerup','pointercancel','wheel'])box.addEventListener(t,e=>e.stopPropagation());
    const show=()=>{ink.innerHTML=stroke?'<polyline points="'+stroke.map(p=>p.map(v=>v.toFixed(1)).join()).join(' ')+'" fill="none" stroke="#0c1c20" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>':''};
    ink.onpointerdown=e=>{if(e.button)return;e.preventDefault();pts.set(e.pointerId,at(e));ink.setPointerCapture(e.pointerId);if(pts.size===1){stroke=[at(e)];pinch=false}else{stroke=null;pinch=true}show()};
    ink.onpointermove=e=>{
      if(!pts.has(e.pointerId))return;const p=at(e);
      if(pinch){
        if(pts.size!==2)return;
        const old=[...pts.values()];pts.set(e.pointerId,p);const now=[...pts.values()],mid=a=>[(a[0][0]+a[1][0])/2,(a[0][1]+a[1][1])/2],gap=a=>Math.max(12,Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]));
        VTMap.move(mid(old),mid(now),gap(now)/gap(old));return;
      }
      pts.set(e.pointerId,p);
      if(stroke){for(const q of e.getCoalescedEvents?.().map(at)||[p])if(Math.hypot(q[0]-stroke.at(-1)[0],q[1]-stroke.at(-1)[1])>3)stroke.push(q);show()}
    };
    const end=(e,ok)=>{
      if(!pts.delete(e.pointerId))return;
      if(pinch){if(!pts.size){pinch=false;VTMap.settle()}return}
      const s=stroke;stroke=null;show();
      if(!s||!ok)return;
      failed='';
      const run=s.slice(1).reduce((m,p,i)=>m+Math.hypot(p[0]-s[i][0],p[1]-s[i][1]),0);
      if(run<14){tapStreet(VTMap.at(s[0]));return}
      const line=s.map(VTMap.at);
      // A second stroke continues from the end it is closest to.
      if(lines.length){
        const a=lines[0][0],b=lines.at(-1).at(-1);
        [[dist(b,line[0]),()=>lines.push(line)],[dist(b,line.at(-1)),()=>lines.push(line.reverse())],[dist(a,line.at(-1)),()=>lines.unshift(line)],[dist(a,line[0]),()=>lines.unshift(line.reverse())]].sort((x,y)=>x[0]-y[0])[0][1]();
      }else lines.push(line);
      openAt=null;match();panel();VTMap.settle();
    };
    ink.onpointerup=e=>end(e,true);ink.onpointercancel=e=>end(e,false);
    ink.addEventListener('wheel',e=>{e.preventDefault();VTMap.move(at(e),at(e),2**Math.max(-.6,Math.min(.6,-e.deltaY/240)));clearTimeout(wheel);wheel=setTimeout(VTMap.settle,120)},{passive:false});
  }
  // Called by the map after the route.
  function paint(svg,pix){
    const line=(pts,o)=>svg('polyline',{points:pts.map(p=>pix(p).map(v=>v.toFixed(1)).join()).join(' '),fill:'none','stroke-linecap':'round','stroke-linejoin':'round',...o});
    if(found?.route){
      const r=found.route,all=r.coordinates.slice(found.from,found.to+1);
      line(all,{stroke:'#0c1c20','stroke-width':15});line(all,{stroke:'#fff','stroke-width':10});
      for(const s of r.infra.sections){const a=Math.max(s.from,found.from),b=Math.min(s.to,found.to);if(b>a)line(r.coordinates.slice(a,b+1),{stroke:VTResult.kinds[VTResult.kindOf(s,winter())].color,'stroke-width':7})}
    }
    for(const x of picked){
      if(x.m)line([x.pairs[0][0],...x.pairs.map(p=>p[1])],{stroke:'#0c1c20','stroke-width':12,opacity:.35});
      else{const [cx,cy]=pix(x.pairs[0][0]);svg('circle',{cx,cy,r:10,fill:'#fff','fill-opacity':.6,stroke:'#0c1c20','stroke-width':4})}
    }
    const open=openAt&&rowAt(openAt);
    if(open?.m)for(const p of open.pairs)line(p,{stroke:'#ffd43b','stroke-width':6});
    for(const s of lines)line(s,{stroke:'#0c1c20','stroke-width':found?.route?3:6,opacity:found?.route?.45:.85,'stroke-dasharray':found?.route?'2 7':'none'});
  }
  function ask(message=''){
    const box=el('lock');
    box.innerHTML='<div class="dtop"><h2 id="lockTitle">'+L('Fix mistakes','Corriger des erreurs')+'</h2><button type="button" id="lockClose" aria-label="'+L('Close','Fermer')+'"><svg viewBox="0 0 24 24"><path d="m6 6 12 12m0-12L6 18"/></svg></button></div><form><p>'+L('For people who help keep the map right. The others who help can see your name and your reports.','Pour les personnes qui aident à garder la carte exacte. Les autres peuvent voir votre nom et vos signalements.')+'</p><label for="lockName">'+L('Your name','Votre nom')+'</label><input id="lockName" name="username" maxlength="40" autocomplete="nickname" required><label for="lockWord">'+L('Password','Mot de passe')+'</label><input id="lockWord" name="password" type="password" maxlength="200" autocomplete="current-password" required><p class="bad" role="alert"'+(message?'':' hidden')+'>'+message+'</p><button class="big">'+L('Continue','Continuer')+'</button></form>';
    el('lockClose').onclick=()=>box.close();
    box.querySelector('form').onsubmit=async e=>{
      e.preventDefault();
      const bad=box.querySelector('.bad'),go=box.querySelector('.big'),name=el('lockName').value.trim();
      if(!name){el('lockName').focus();return}
      go.disabled=true;bad.hidden=true;
      try{
        const {key}=await post({word:el('lockWord').value});
        helper={name,key};saved.set(helper);box.close();sync();
        if(!on&&ready()){window.scrollTo({top:0,behavior:'instant'});start()}
      }catch(error){
        bad.hidden=false;
        bad.textContent=error.status===401?L('That is not the password.','Ce n’est pas le bon mot de passe.'):error.status===429?L('Too many tries. Wait a minute.','Trop d’essais. Attendez une minute.'):L('The password could not be checked. Try again in a moment.','Le mot de passe n’a pas pu être vérifié. Réessayez dans un instant.');
        go.disabled=false;el('lockWord').select();
      }
    };
    if(!box.open)box.showModal();
    el(el('lockName').value?'lockWord':'lockName').focus();
  }
  // The car route of the fastest pick cannot be compared with a bike line.
  const ready=()=>{const r=state?.routes?.[selection];return !!r&&!state.demo&&(!r.router||r.router==='bike')&&!el('results').hidden};
  // After anything changes on the page: the language, a new trip, a new route.
  function sync(){
    if(!el('fix'))return;
    const b=el('fixDoor');
    b.dataset.en=helper?'Turn off fixing':'Fix mistakes';b.dataset.fr=helper?'Désactiver les corrections':'Corriger des erreurs';b.textContent=L(b.dataset.en,b.dataset.fr);
    el('fixThis').hidden=!helper||!ready();
    el('fixThis').lastChild.textContent=L('Fix this route','Corriger ce trajet');
    if(on){refresh();panel()}
  }
  function door(){
    if(!helper){ask();return}
    helper=null;reports=null;saved.set(null);if(on)close();sync();
  }
  function setup(){
    const add=(where,how,html)=>el(where).insertAdjacentHTML(how,html);
    add('best','beforebegin','<div id="fix" hidden></div>');
    add('controls','beforebegin','<svg id="ink" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"></svg><div id="inkTools" role="group"></div>');
    add('details','afterend','<button type="button" id="fixThis" class="textLink" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19z M13.5 6.5l4 4"/></svg><span></span></button>');
    add('drawer','afterend','<dialog id="lock" aria-labelledby="lockTitle"></dialog>');
    helper=saved.get();if(!helper?.key||!helper.name)helper=null;
    bind();
    el('fixThis').onclick=start;
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&on&&!e.defaultPrevented&&!el('lock').open&&!el('drawer').open&&!el('workspace').classList.contains('mapLarge')){e.preventDefault();close()}});
    sync();
  }
  return {setup,door,sync,parts:{corners,trace,extend,pieces,chain,splice,discreet,length,key,away}};
})();
globalThis.VTFix=VTFix;
if(typeof module!=='undefined')module.exports=VTFix;
