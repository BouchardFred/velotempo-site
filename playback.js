// Playback changes the clock only. All locations and headings are computed locally.
const VTRide=(()=>{
 const rates=[.5,1,1.5,2,3,5,10],rad=Math.PI/180;
 function metres(ms,rate){return Math.max(0,Math.min(ms,500))*16/3600*rate}
 function speed(button,tr){
   const speed=document.createElement('select');
   speed.id='speed';speed.title=tr('Playback speed','Vitesse de lecture');
   speed.setAttribute('aria-label',speed.title);
   let rate=1;
   try{const value=Number(sessionStorage.getItem('vt.rate'));if(rates.includes(value))rate=value}catch{}
   for(const r of rates)speed.add(new Option(String(r).replace('.',tr('.',','))+'×',r,false,r===rate));
   speed.onchange=()=>{rate=+speed.value;try{sessionStorage.setItem('vt.rate',rate)}catch{}};
   button.after(speed);
   return ms=>metres(ms,rate);
 }
 function coords(origin,bearing,[x,z]){
   const a=bearing*rad;
   return [origin[0]+(x*Math.cos(a)+z*Math.sin(a))/(111195*Math.cos(origin[1]*rad)),origin[1]+(z*Math.cos(a)-x*Math.sin(a))/111195];
 }
 function view([lng,lat],heading){
   return 'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+lat.toFixed(6)+'%2C'+lng.toFixed(6)+'&heading='+((Math.round(heading)%360+360)%360)+'&pitch=0&fov=90';
 }
 // Map inputs from the site, with manual spot checks in Google Maps. No
 // third-party pixels, pano identifiers or measurements are held by the site.
 function gallery(tr,pause){
   const refs=[
     ['Jacques-Cartier',-75.698252,45.456410,307,tr('Jun 2026','Juin 2026')],
     ['Gréber · Lady-Aberdeen',-75.700450,45.457790,209,tr('May 2026','Mai 2026')],
     ['Saint-Antoine',-75.700059,45.472044,356,tr('Apr 2026','Avr. 2026')],
     ['De la Savane',-75.700282,45.473874,176,tr('Apr 2026','Avr. 2026')],
     ['Saint-Louis',-75.672928,45.474009,171,tr('Apr 2026','Avr. 2026')],
     ['Maloney × Paiement',-75.674072,45.483094,185,tr('Apr 2026','Avr. 2026')],
     ['Buckingham · Joseph',-75.411972,45.589967,239,tr('May 2023','Mai 2023')]
   ];
   const panel=document.createElement('details');panel.className='panoList';
   const title=document.createElement('summary');title.textContent=tr('7 street views in Google Maps','7 vues dans Google Maps');
   const note=document.createElement('p');note.textContent=tr('Capture dates seen during our checks. Google may update the images or open a nearby street.','Dates des prises de vue lors de nos vérifications. Google peut actualiser les images ou ouvrir une rue voisine.');
   const list=document.createElement('div');panel.append(title,note,list);
   for(const [name,lng,lat,heading,date] of refs){
     const link=document.createElement('a');link.target='_blank';link.rel='noopener noreferrer';link.href=view([lng,lat],heading);
     link.textContent=name+' ↗';link.onclick=pause;
     const time=document.createElement('small');time.textContent=date;
     link.append(time);list.append(link);
   }
   panel.ontoggle=()=>{if(panel.open)pause()};
   return panel;
 }
 function controls(tr,pause){
   const el=id=>document.getElementById(id);
   const advance=speed(el('play'),tr);
   const bar=document.createElement('div');bar.className='streetPhotos';
   bar.innerHTML='<a id="panorama" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 6.5h4l2-3h6l2 3h4v14H3z" stroke-linejoin="round"/><circle cx="12" cy="13" r="4"/></svg>Google Street View ↗</a><small>'+tr('Nearest available panorama · 1× = 16 km/h','Panorama le plus proche disponible · 1× = 16 km/h')+'</small>';
   el('playback').after(bar);bar.append(gallery(tr,pause));
   const link=el('panorama');
   link.onclick=pause;
   return {advance,bar,update:(point,forward,bearing=0)=>{
     const url=view(point,bearing+Math.atan2(forward[0],forward[2])/rad);
     if(link.href!==url)link.href=url;
     const city=el('exploreCity');
     if(city){
       const q=new URLSearchParams(location.search),key=q.get('scene')||'aberdeen';
       city.search=new URLSearchParams({lang:document.documentElement.lang,layer:key==='aberdeen'||key==='antoine'?0:2,lng:point[0].toFixed(6),lat:point[1].toFixed(6)});
     }
   }};
 }
 return {rates,metres,coords,view,speed,controls};
})();
if(typeof module!=='undefined')module.exports=VTRide;
