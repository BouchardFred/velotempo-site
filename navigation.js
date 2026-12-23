// Shared header. Language follows links without keeping a history of the rider's trips.
const VTNav=(()=>{
  const root=document.getElementById('vtHeader');
  const pages=[
    ['planner','index','Route planner','Itinéraires'],
    ['choices','choices','Which would you ride?','Lequel prendriez-vous?'],
    ['fun','fun','Ride for fun','Rouler pour le plaisir'],
    ['winter','winter','Winter riding','Rouler l’hiver'],
    ['gaps','gaps','Worst gaps','Pires lacunes'],
    ['rules','rules','Rules and fines','Règles et amendes'],
    ['score','score','The score','La cote'],
  ];
  const planner=root.dataset.page==='planner';
  const links=pages.map(([id,file,en,fr])=>
    '<a id="'+id+'Nav" href="./'+file+'.html"'+(root.dataset.page===id?' aria-current="page"':'')+' data-en="'+en+'" data-fr="'+fr+'">'+en+'</a>').join('');
  root.innerHTML='<nav class="vtNav"><a class="vtBrand" href="./index.html"><img src="velotempo.svg" alt="VéloTempo"></a><div class="vtLinks" id="vtLinks">'+links+'</div><button type="button" id="vtMenu" aria-expanded="false" aria-controls="vtLinks">Menu</button><button type="button" id="language">FR</button></nav>';
  // On a narrow screen the links open from the Menu button.
  const menu=document.getElementById('vtMenu');
  const open=on=>{menu.setAttribute('aria-expanded',on);root.classList.toggle('open',on)};
  menu.onclick=()=>open(!root.classList.contains('open'));
  document.addEventListener('click',e=>{if(!root.contains(e.target))open(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&root.classList.contains('open')){open(false);menu.focus()}});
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
