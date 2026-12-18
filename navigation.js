// Shared header. Language follows links without keeping a history of the rider's trips.
const VTNav=(()=>{
  const root=document.getElementById('vtHeader');
  const routes=[
    ['planner','index','Route planner','Itinéraires','Plan','Carte','M9 5l6-2 6 3v14l-6-3-6 3-6-3V3zM9 5v15m6-17v14'],
  ];
  const planner=root.dataset.page==='planner';
  const links=planner?'<button id="myRides" aria-haspopup="dialog"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="16" r="3.5"/><circle cx="19" cy="16" r="3.5"/><path d="M5 16 9 8l5 8H5m4-8h7l-2 8m5 0-4-11h-3M7 5h3"/></svg><span data-en="My rides" data-fr="Mes trajets">My rides</span><b hidden></b></button>':routes.map(([id,file,en,fr,short,local,path])=>
    '<a id="'+id+'Nav" href="./'+file+'.html" '+(root.dataset.page===id?'aria-current="page"':'')+'><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg><span data-en="'+en+'" data-fr="'+fr+'">'+en+'</span><span class="compactName" data-en="'+short+'" data-fr="'+local+'">'+short+'</span></a>').join('');
  root.innerHTML='<nav class="vtNav"><a class="vtBrand" href="./index.html"><img src="velotempo.svg" alt="VéloTempo"></a><div class="vtLinks">'+links+'</div><button type="button" id="language">FR</button></nav>';
  function sync(french){
    const lang=french?'fr':'en';
    document.documentElement.lang=lang;
    root.querySelector('nav').setAttribute('aria-label',french?'Navigation principale':'Main navigation');
    root.querySelectorAll('[data-en]').forEach(node=>node.textContent=node.dataset[lang]);
    root.querySelectorAll('a').forEach(link=>link.search='?lang='+lang);
    if(planner){
      root.querySelector('.vtBrand').href='#map';
      root.querySelector('.vtBrand').setAttribute('aria-label',french?'VéloTempo · Carte':'VéloTempo · Map');
    }
    const switcher=document.getElementById('language');
    switcher.lang=french?'en':'fr';switcher.textContent=french?'EN':'FR';
    switcher.setAttribute('aria-label',french?'English':'Français');
  }
  sync(new URLSearchParams(location.search).get('lang')==='fr');
  return {sync};
})();
