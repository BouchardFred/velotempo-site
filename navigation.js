// Shared header. Language follows links without keeping a history of the rider's trips.
const VTNav=(()=>{
  const root=document.getElementById('vtHeader');
  const routes=[
    ['planner','index','Route planner','Itinéraires','Plan','Carte','M9 5l6-2 6 3v14l-6-3-6 3-6-3V3zM9 5v15m6-17v14'],
    ['rides','rides','My rides','Mes trajets','My rides','Trajets','M8 6h8a4 4 0 0 1 0 8H8a3 3 0 0 0 0 6h8M8 6a2.5 2.5 0 1 0-5 0 2.5 2.5 0 0 0 5 0M16 20a2.5 2.5 0 1 0 5 0 2.5 2.5 0 0 0-5 0'],
    ['three','scene3d','3D streets','Rues en 3D','3D streets','Rues 3D','M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5'],
    ['study','study','Ride lab','Labo vélo','Ride lab','Labo vélo','M9 3h6M10 3v6l-6 10q-1 2 1.5 2h13Q21 21 20 19L14 9V3M8 13h8']
  ];
  const links=routes.map(([id,file,en,fr,short,local,path])=>
    '<a id="'+id+'Nav" href="./'+file+'.html" '+(root.dataset.page===id?'aria-current="page"':'')+'><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg><span data-en="'+en+'" data-fr="'+fr+'">'+en+'</span><span class="compactName" data-en="'+short+'" data-fr="'+local+'">'+short+'</span></a>').join('');
  root.innerHTML='<nav class="vtNav"><a class="vtBrand" href="./index.html"><img src="velotempo.svg" alt="VéloTempo"></a><div class="vtLinks">'+links+'</div><button type="button" id="language">FR</button></nav>';
  function sync(french){
    const lang=french?'fr':'en';
    document.documentElement.lang=lang;
    root.querySelector('nav').setAttribute('aria-label',french?'Navigation principale':'Main navigation');
    root.querySelectorAll('[data-en]').forEach(node=>node.textContent=node.dataset[lang]);
    root.querySelectorAll('a').forEach(link=>link.search='?lang='+lang);
    const switcher=document.getElementById('language');
    switcher.lang=french?'en':'fr';switcher.textContent=french?'EN':'FR';
    switcher.setAttribute('aria-label',french?'English':'Français');
  }
  sync(new URLSearchParams(location.search).get('lang')==='fr');
  return {sync};
})();
