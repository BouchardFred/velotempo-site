// The same popup belongs to whichever endpoint is being edited. Keep focus on
// the input so keyboard navigation and mobile keyboards keep working.
const VTSuggestions=(()=>{
  const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
    .replace(/\b(boul?|blvd)\b/g,'boulevard').replace(/\bst\b/g,'saint');
  function streetIndex(rows){
    return rows.map(([name,lon,lat])=>({label:name+', Gatineau',key:normalize(name),street:true,lon,lat}));
  }
  function localMatches(query,streets,landmarks){
    const key=normalize(query);
    if(key.length<2)return [];
    const matches=landmarks.filter(p=>normalize(p.label).startsWith(key)||
      (' '+normalize(p.label.split(',')[0])).includes(' '+key)||
      normalize(p.label).startsWith(key.replace(/^(\d+) boulevard /,'$1 ')));
    // Never suggest a representative street point for a numbered address.
    const street=key.replace(/ gatineau( quebec| qc)?$/,'');
    if(/^\d+\b/.test(street)||!street)return matches;
    const found=streets.filter(p=>(' '+p.key).includes(' '+street));
    const score=p=>p.key===street?0:p.key.endsWith(' '+street)?1:p.key.startsWith(street)?2:3;
    found.sort((a,b)=>score(a)-score(b)||a.key.length-b.key.length);
    return matches.concat(found).slice(0,4);
  }

  // National results can miss local house numbers. Ask the likelier city
  // first, then append matches across the river without moving existing rows.
  function addressQueries(q,streets){
    const house=q.match(/^(\d+[a-z]?)\s*,?\s+(.{2,})$/i);
    if(!house||house[2].includes(',')||VTRouter.hasCity(q))return [q];
    const [,number,street]=house;
    const matches=localMatches(street,streets,[]);
    let gatineau=q+', Gatineau',ottawa=q+', Ottawa';
    if(matches.length===1){
      // Complete a unique street prefix, but accept only geocoded addresses.
      const name=matches[0].label.split(',')[0];
      gatineau=number+' '+name+', Gatineau';
      const bare=name.replace(/^(Rue|Boulevard|Chemin|Avenue) /i,'');
      if(normalize(bare).startsWith(normalize(street)))ottawa=number+' '+bare+', Ottawa';
    }
    return matches.length?[gatineau,ottawa]:[ottawa,gatineau];
  }

  function attach(fields,tr,landmarks,choose){
    const panel=document.getElementById('suggestions'),list=document.getElementById('places');
    const notice=document.getElementById('lookupStatus');
    let index,session;
    function loadIndex(){
      return index??=fetch('street-index.json').then(r=>r.json())
        .then(data=>streetIndex(data.streets)).catch(()=>[]);
    }
    function close(){
      if(!session)return;
      clearTimeout(session.timer);
      session.controller.abort();
      session.input.setAttribute('aria-expanded','false');
      session.input.removeAttribute('aria-activedescendant');
      session=null;
      panel.hidden=true;list.replaceChildren();notice.textContent='';
    }
    function open(i,submitted){
      close();
      const input=fields[i],box=input.parentElement;
      session={i,input,submitted,controller:new AbortController(),items:[],active:-1};
      panel.style.top=(box.offsetTop+box.offsetHeight+5)+'px';
      panel.hidden=false;
      input.setAttribute('aria-expanded','true');
      list.setAttribute('aria-label',tr('Suggestions for ','Suggestions pour ')+input.getAttribute('aria-label'));
      list.scrollTop=0;
      return session;
    }
    function select(s,item,keyboard=false){
      if(session!==s)return;
      close();
      choose(s.i,item,s.submitted,keyboard);
    }
    function append(s,items){
      if(session!==s)return;
      for(const item of items){
        if(s.items.length===5)break;
        if(s.items.some(p=>normalize(p.label)===normalize(item.label)||
          Math.abs(p.lat-item.lat)<.00012&&Math.abs(p.lon-item.lon)<.00018))continue;
        const row=document.createElement('div');
        row.id='place-'+s.items.length;
        row.setAttribute('role','option');row.setAttribute('aria-selected','false');
        const parts=item.label.split(/,\s*/);
        const main=document.createElement('strong'),detail=document.createElement('small');
        main.textContent=parts.shift();
        if(/^\d+[a-z]?$/i.test(main.textContent)&&parts.length)main.textContent+=' '+parts.shift();
        detail.textContent=parts.join(', ')+(item.street?tr(' · Approximate point',' · Point approximatif'):'');
        row.append(main,detail);
        row.onclick=()=>select(s,item);
        s.items.push(item);list.append(row);
      }
    }
    function finish(s,message){
      if(session!==s)return;
      const n=s.items.length;
      notice.classList.toggle('visuallyHidden',n>0);
      notice.textContent=n===1?tr('1 suggestion available','1 suggestion disponible'):
        n?tr(n+' suggestions available',n+' suggestions disponibles'):message;
    }
    function show(i,items){
      const s=open(i,true);
      fields[i].focus();
      append(s,items);finish(s,'');
    }
    function start(i){
      close();
      const q=fields[i].value.trim();
      if(q.length<2||!/[a-zÀ-ÿ]/i.test(q))return;
      const s=open(i,false);
      notice.classList.remove('visuallyHidden');
      notice.textContent=tr('Looking for places…','Recherche en cours…');
      loadIndex().then(streets=>{
        if(session!==s)return;
        s.streets=streets;
        append(s,localMatches(q,streets,landmarks));
        if(s.items.length||q.length<3)finish(s,tr('Keep typing…','Continuez à saisir…'));
      });
      if(q.length<3)return;
      s.timer=setTimeout(async()=>{
        try{
          for(const term of addressQueries(q,s.streets||[])){
            if(session!==s||s.items.length===5)return;
            const hits=await VTRouter.suggest(term,tr('en','fr'),s.controller.signal);
            if(session!==s)return;
            append(s,hits);
            if(s.items.length)finish(s,'');
          }
          finish(s,tr('No matches yet. Add the city or try Find routes.','Aucun résultat. Ajoutez la ville ou essayez Trouver des trajets.'));
        }catch{
          finish(s,tr('Address suggestions unavailable. Try the map.','Suggestions indisponibles. Essayez la carte.'));
        }
      },300);
    }
    // Prevent a click on a result from blurring the textbox before selection.
    panel.addEventListener('mousedown',e=>e.preventDefault());
    fields.forEach((input,i)=>{
      input.addEventListener('focus',loadIndex);
      input.addEventListener('blur',()=>{if(session?.input===input)close()});
      input.addEventListener('keydown',e=>{
        if(e.isComposing)return;
        const s=session;
        if(!s){
          if(e.key==='ArrowDown'&&input.value.trim()){start(i);e.preventDefault()}
          return;
        }
        if(e.key==='Escape'){e.preventDefault();close();return}
        if(e.key==='Enter'&&s.active>=0){e.preventDefault();select(s,s.items[s.active],true);return}
        if(!['ArrowDown','ArrowUp'].includes(e.key)||!s.items.length)return;
        e.preventDefault();
        const count=s.items.length;
        if(s.active>=0)list.children[s.active].setAttribute('aria-selected','false');
        s.active=e.key==='ArrowDown'?(s.active+1)%count:(s.active<=0?count-1:s.active-1);
        const row=list.children[s.active];
        row.setAttribute('aria-selected','true');
        input.setAttribute('aria-activedescendant',row.id);
        row.scrollIntoView({block:'nearest'});
      });
    });
    return {close,start,show};
  }
  return {attach,streetIndex,localMatches,addressQueries};
})();
if(typeof module!=='undefined')module.exports=VTSuggestions;
