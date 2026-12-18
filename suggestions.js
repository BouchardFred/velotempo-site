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
    let index,session,previous;
    function loadIndex(){
      return index??=fetch('street-index.json').then(r=>r.json())
        .then(data=>streetIndex(data.streets)).catch(()=>{index=null;return []});
    }
    function close(keepPreview=false){
      if(!keepPreview)previous=null;
      if(!session)return;
      clearTimeout(session.timer);
      session.controller.abort();
      session.input.setAttribute('aria-expanded','false');
      session.input.removeAttribute('aria-activedescendant');
      session=null;
      panel.hidden=true;list.replaceChildren();notice.textContent='';
    }
    function open(i,submitted){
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
        // A full lookup can add five more results without removing an option
        // from under a finger or changing the active keyboard selection.
        if(s.items.length>=(s.submitted?10:5))break;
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
      notice.classList.toggle('visuallyHidden',n>0&&!s.submitted);
      if(n&&s.submitted){
        notice.textContent=tr('Choose a place to continue.','Choisissez un lieu pour continuer.');
        return;
      }
      notice.textContent=n===1?tr('1 suggestion available','1 suggestion disponible'):
        n?tr(n+' suggestions available',n+' suggestions disponibles'):message;
    }
    function start(i,submitted=false){
      const q=fields[i].value.trim(),lang=tr('en','fr');
      // Clicking Find routes blurs the input before submit. Retain only the
      // current preview, in memory, and only reuse it for that exact lookup.
      const prior=previous;
      close();
      if(!submitted&&(q.length<2||!/[a-zÀ-ÿ]/i.test(q)))return;
      const s=open(i,submitted);
      previous={i,q,lang,items:s.items};
      if(submitted)fields[i].focus();
      notice.classList.remove('visuallyHidden');
      notice.textContent=tr('Looking for places…','Recherche en cours…');
      const receive=items=>{
        if(session!==s||!items.length)return;
        append(s,items);
        finish(s,'');
      };
      if(submitted&&prior?.i===i&&prior.q===q&&prior.lang===lang)receive(prior.items);
      // Example landmarks need no network request or street index.
      receive(localMatches(q,[],landmarks));
      loadIndex().then(streets=>{
        if(session!==s)return;
        s.streets=streets;
        receive(localMatches(q,streets,[]));
        if(!submitted&&q.length<3)finish(s,tr('Keep typing…','Continuez à saisir…'));
      });
      const unavailable=()=>finish(s,tr('Address search unavailable. Pick on the map or enter coordinates.',
        'Recherche indisponible. Choisissez sur la carte ou entrez des coordonnées.'));
      if(submitted){
        // Share the list's lifetime, including Escape, blur, swap and reset.
        // Reserve room for both cities until the interleaved results arrive.
        VTRouter.search(q,lang,s.controller.signal,false,hits=>receive(hits.slice(0,2)))
          .then(items=>{
            receive(items);
            finish(s,tr('No matches. Add the city or pick a point on the map.',
              'Aucun résultat. Ajoutez la ville ou choisissez un point sur la carte.'));
          }).catch(unavailable);
        return;
      }
      if(q.length<3)return;
      s.timer=setTimeout(async()=>{
        let failed=false;
        for(const term of addressQueries(q,s.streets||[])){
          if(session!==s||s.items.length===5)return;
          try{
            receive(await VTRouter.suggest(term,lang,s.controller.signal));
          }catch{failed=true}
        }
        if(failed)unavailable();
        else finish(s,tr('No matches yet. Add the city or try Find routes.','Aucun résultat. Ajoutez la ville ou essayez Trouver des trajets.'));
      },300);
    }
    // Prevent a click on a result from blurring the textbox before selection.
    panel.addEventListener('mousedown',e=>e.preventDefault());
    fields.forEach((input,i)=>{
      input.addEventListener('focus',loadIndex);
      input.addEventListener('blur',()=>{if(session?.input===input)close(true)});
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
    return {close,start};
  }
  return {attach,streetIndex,localMatches,addressQueries};
})();
if(typeof module!=='undefined')module.exports=VTSuggestions;
