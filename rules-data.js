/* Rules and fines for everyday cycling, checked against the official texts on
   22 December 2026 (docs/rules-and-fines.md). An Ontario ticket is the set fine
   (Schedule 43), the victim fine surcharge (O. Reg. 161/00) and $5 in costs
   (Reg. 945), so on(85) shows $110. */
const VTRules=(()=>{
const s=(name,url)=>({name,url});
const sources={
 csr:s(['Highway Safety Code','Code de la sécurité routière'],['https://www.legisquebec.gouv.qc.ca/en/document/cs/c-24.2','https://www.legisquebec.gouv.qc.ca/fr/document/lc/C-24.2']),
 saaq:s(['SAAQ, what the law says','SAAQ, ce que dit la loi'],['https://saaq.gouv.qc.ca/en/road-safety/modes-transportation/bicycle/what-the-law-says','https://saaq.gouv.qc.ca/securite-routiere/moyens-deplacement/velo/ce-que-dit-la-loi']),
 saaqE:s(['SAAQ, electric bikes','SAAQ, vélo électrique'],['https://saaq.gouv.qc.ca/en/road-safety/modes-transportation/electric-bike','https://saaq.gouv.qc.ca/securite-routiere/moyens-deplacement/velo-electrique']),
 hta:s(['Highway Traffic Act','Code de la route'],['https://www.ontario.ca/laws/statute/90h08','https://www.ontario.ca/fr/lois/loi/90h08']),
 ont:s(['Ontario, bicycle safety','Ontario, sécurité à vélo'],['https://www.ontario.ca/page/bicycle-safety','https://www.ontario.ca/fr/page/securite-velo']),
 ontE:s(['Ontario, riding an e-bike','Ontario, vélo électrique'],['https://www.ontario.ca/page/riding-e-bike','https://www.ontario.ca/fr/page/conduite-dune-bicyclette-electrique']),
 set:s(['Ontario set fines','Amendes fixées, Ontario'],['https://www.ontariocourts.ca/ocj/provincial-offences/set-fines/set-fines-i/schedule-43/','https://www.ontariocourts.ca/ocj/fr/infractions-provinciales/amendes-fixees/amendes-fixees-i/annexe-43/']),
 ott:s(['Ottawa traffic by-law','Règlement de circulation d’Ottawa'],['https://ottawa.ca/en/living-ottawa/laws-licences-and-permits/laws/laws-z/traffic-and-parking-law-no-2017-301/part-rules-road','https://ottawa.ca/fr/vivre-ottawa/reglements-licences-et-permis/reglements/reglements-z/circulation-et-stationnement-reglement-ndeg-2017-301/partie-code-de-la-route']),
 ncc:s(['NCC, share the path','CCN, partageons les sentiers'],['https://ncc-ccn.gc.ca/places/share-the-path','https://ccn-ncc.gc.ca/endroits/partageons-les-sentiers'])
};
const surcharge=[[50,10],[75,15],[100,20],[150,25],[200,35],[250,50],[300,60],[350,75],[400,85],[450,95],[500,110]];
const ticket=set=>set+surcharge.find(([to])=>set<=to)[1]+5;
const q80=['$80 to $100','80 $ à 100 $'],on=set=>['$'+ticket(set),ticket(set)+' $'];
const red=on(260),usual=on(85),zone=on(400);
const no=['Not allowed','Interdit'],yes=['Allowed','Permis'],must=['Required','Obligatoire'],free=['No rule found','Aucune règle trouvée'];
const side=(tone,say,fine,text,...src)=>({tone,say,fine,text,src});
return {sources,
title:['Two provinces, two sets of rules','Deux provinces, deux séries de règles'],
lead:['What changes when you ride across the river, and what a ticket costs on each side.','Ce qui change quand vous traversez la rivière à vélo, et le prix d’une contravention de chaque côté.'],
crossing:{
 ottawa:[
  [['Wait for the green','Attendez le feu vert'],['In Québec you can go with the walking signal. In Ontario that is running a red light: '+red[0]+'.','Au Québec, vous pouvez partir avec le feu pour piétons. En Ontario, c’est brûler un feu rouge : '+red[1]+'.']],
  [['Walk your bike in crosswalks','Marchez à côté du vélo aux passages pour piétons'],['Riding across one costs '+usual[0]+' in Ontario.','Y rouler coûte '+usual[1]+' en Ontario.']],
  [['Have a bell','Ayez une sonnette'],['Ontario requires a bell or horn: '+usual[0]+' without one.','L’Ontario exige une sonnette ou un avertisseur : '+usual[1]+' sans.']]],
 gatineau:[
  [['Take both earphones out','Retirez vos deux écouteurs'],['Even one is not allowed in Québec: $80 to $100.','Même un seul est interdit au Québec : 80 $ à 100 $.']],
  [['Put your phone on a mount','Fixez votre téléphone au guidon'],['Holding it while you ride costs $80 to $100.','Le tenir en roulant coûte 80 $ à 100 $.']],
  [['Turn on a red rear light at night','Allumez un feu rouge arrière la nuit'],['A reflector alone is enough in Ontario, but not in Québec.','Un réflecteur seul suffit en Ontario, mais pas au Québec.']]]},
groups:[
{name:['Where the rules differ','Là où les règles diffèrent'],topics:[
 {id:'red',name:['Going on red with the walking signal','Partir au rouge avec le feu pour piétons'],
  qc:side('ok',yes,null,['Stop first, let pedestrians go, then ride slowly. A sign can forbid it.','Arrêtez-vous, laissez passer les piétons, puis roulez lentement. Un panneau peut l’interdire.'],'saaq'),
  on:side('no',no,on(260),['Wait for the green light, or for the bicycle signal if there is one.','Attendez le feu vert, ou le feu pour vélos s’il y en a un.'],'hta')},
 {id:'ears',name:['Earphones','Écouteurs'],
  qc:side('no',no,q80,['Not even in one ear.','Pas même dans une seule oreille.'],'saaq'),
  on:side('free',free,null,['Ontario’s Act does not mention them. The NCC asks you to put them away on its paths.','La loi ontarienne n’en parle pas. La CCN demande de les ranger sur ses sentiers.'],'hta','ncc')},
 {id:'phone',name:['Phone in your hand','Téléphone à la main'],
  qc:side('no',no,q80,['On a mount, you can look at your route or speed.','Sur un support, vous pouvez consulter votre trajet ou votre vitesse.'],'saaq'),
  on:side('free',['Rule is for drivers','Règle pour les automobilistes'],null,['Ontario’s hand-held ban covers motor vehicles. It is still a bad idea on a bike.','L’interdiction ontarienne vise les véhicules automobiles. À vélo, c’est quand même une mauvaise idée.'],'hta')},
 {id:'crosswalk',name:['Riding across in a crosswalk','Rouler dans un passage pour piétons'],
  qc:side('free',free,null,['We found no ban in Québec’s Code. Pedestrians always go first.','Nous n’avons trouvé aucune interdiction dans le Code. Les piétons ont toujours la priorité.'],'csr'),
  on:side('no',no,on(85),['Get off and walk, unless the crossing is marked for bikes.','Descendez et marchez, sauf si la traverse est marquée pour les vélos.'],'ont')},
 {id:'helmet',name:['Helmet on a regular bike','Casque sur un vélo ordinaire'],
  qc:side('free',['Recommended','Recommandé'],null,['Required only on an electric bike.','Obligatoire seulement sur un vélo électrique.'],'csr','saaqE'),
  on:side('must',['Required under 18','Obligatoire avant 18 ans'],on(60),['Recommended for adults.','Recommandé pour les adultes.'],'ont')},
 {id:'ebike',name:['Electric bike','Vélo électrique'],
  qc:side('must',['Age 18, with a helmet','18 ans, avec casque'],['$60 to $100','60 $ à 100 $'],['From 14 with a moped licence. Up to 500 W and 32 km/h.','Dès 14 ans avec un permis de cyclomoteur. Jusqu’à 500 W et 32 km/h.'],'saaqE'),
  on:side('must',['Age 16, with a helmet','16 ans, avec casque'],on(85),['The fine is for riding without a helmet. Up to 500 W and 32 km/h. The definition of an e-bike changes on 1 May 2027.','L’amende vise l’absence de casque. Jusqu’à 500 W et 32 km/h. La définition change le 1er mai 2027.'],'ontE')},
 {id:'bell',name:['Bell','Sonnette'],
  qc:side('free',free,null,['Québec’s Code does not require one on a bike. It helps on shared paths.','Le Code n’en exige pas à vélo. Elle est utile sur les sentiers partagés.'],'csr'),
  on:side('must',must,on(85),['A bell, gong or horn that works.','Une sonnette, un timbre ou un avertisseur qui fonctionne.'],'ont')},
 {id:'lights',name:['Lights at night','Éclairage la nuit'],
  qc:side('must',must,q80,['A white front light and a red rear light. You also need reflectors at the front, at the back, on the pedals and on the wheels, day and night.','Un feu blanc à l’avant et un feu rouge à l’arrière. Il faut aussi des réflecteurs à l’avant, à l’arrière, aux pédales et aux roues, jour et nuit.'],'csr'),
  on:side('must',must,on(85),['A white or amber front light, and a red rear light or reflector. From half an hour before sunset to half an hour after sunrise.','Un feu blanc ou jaune à l’avant, et un feu ou un réflecteur rouge à l’arrière. D’une demi-heure avant le coucher du soleil à une demi-heure après son lever.'],'hta')},
 {id:'abreast',name:['Riding side by side','Rouler côte à côte'],
  qc:side('no',no,q80,['Single file, 15 riders at most. Two side by side is allowed on a bicycle boulevard (vélorue).','En file, 15 cyclistes au plus. À deux côte à côte, c’est permis sur une vélorue.'],'csr'),
  on:side('free',free,null,['You must move right when someone faster catches up: '+usual[0]+' if you don’t.','Vous devez vous ranger à droite quand quelqu’un de plus rapide vous rattrape : '+usual[1]+' sinon.'],'hta')},
 {id:'sidewalk',name:['Sidewalk','Trottoir'],
  qc:side('no',no,q80,['Unless a sign allows it or you have no other choice.','Sauf si un panneau le permet ou en cas de nécessité.'],'saaq'),
  on:side('no',['Not allowed in Ottawa','Interdit à Ottawa'],null,['Unless a sign allows it. Each city decides. We could not find Ottawa’s fine.','Sauf si un panneau le permet. Chaque ville décide. Nous n’avons pas trouvé l’amende d’Ottawa.'],'ott')}]},
{name:['Same rule on both sides','Même règle des deux côtés'],same:[
 {name:['Stop at red lights','S’arrêter au feu rouge'],text:['A full stop, even when nobody is coming.','Un arrêt complet, même si personne ne vient.'],qc:q80,on:on(260),src:['saaq','set']},
 {name:['Stop at stop signs','S’arrêter aux arrêts'],text:['A full stop here too. Slowing down does not count.','Un arrêt complet ici aussi. Ralentir ne suffit pas.'],qc:q80,on:on(85),src:['saaq','set']},
 {name:['Ride with traffic','Rouler dans le sens de la circulation'],text:['Wrong-way riding is allowed only where signs say so.','Rouler à contresens est permis seulement là où des panneaux l’indiquent.'],qc:q80,on:on(85),src:['csr','set']},
 {name:['Signal your turns','Signaler vos virages'],text:['Left arm out for left. Right arm out for right.','Bras gauche tendu pour la gauche. Bras droit tendu pour la droite.'],qc:q80,on:on(85),src:['saaq','set']},
 {name:['Have a working rear brake','Avoir un frein arrière qui fonctionne'],text:['It must be able to lock the wheel on dry, flat pavement.','Il doit pouvoir bloquer la roue sur une chaussée sèche et plane.'],qc:q80,on:on(85),src:['csr','set']},
 {name:['One person per seat','Une personne par siège'],text:['Carry someone only on a seat made for a passenger.','Transportez quelqu’un seulement sur un siège prévu pour un passager.'],qc:q80,on:on(85),src:['saaq','set']},
 {name:['20 km/h on NCC paths','20 km/h sur les sentiers de la CCN'],text:['Keep right, ride in single file and ring before you pass. This is the NCC’s rule on both shores.','Gardez la droite, roulez en file et sonnez avant de dépasser. C’est la règle de la CCN sur les deux rives.'],src:['ncc']}]},
{name:['What drivers owe you','Ce que les automobilistes vous doivent'],topics:[
 {id:'pass',name:['Space when passing you','Espace pour vous dépasser'],
  qc:side('ok',['1 m, or 1.5 m','1 m, ou 1,5 m'],['$200 to $300','200 $ à 300 $'],['1 m up to 50 km/h, and 1.5 m on faster roads.','1 m jusqu’à 50 km/h, et 1,5 m sur les routes plus rapides.'],'csr'),
  on:side('ok',['1 m','1 m'],on(85),['Wherever it is practical.','Partout où c’est possible.'],'ont')},
 {id:'door',name:['Opening a door on you','Ouvrir une portière devant vous'],
  qc:side('no',no,['$200 to $300','200 $ à 300 $'],['They must check that it is safe first.','Il faut d’abord vérifier que c’est sans danger.'],'csr'),
  on:side('no',no,on(300),['They must check that it is safe first.','Il faut d’abord vérifier que c’est sans danger.'],'hta')}]}],
about:[
 ['Québec’s Code gives a range for each offence, and fees are added to it.','Le Code du Québec prévoit une fourchette pour chaque infraction, et des frais s’y ajoutent.'],
 ['Ontario’s amounts are what you pay on the ticket: the set fine, the victim fine surcharge and $5 in costs. A few are higher in a community safety zone, such as $490 for a red light.','Les montants de l’Ontario sont ceux à payer sur la contravention : l’amende fixée, la suramende compensatoire et 5 $ de frais. Certains sont plus élevés dans une zone de sécurité communautaire, comme 490 $ pour un feu rouge.'],
 ['“No rule found” means we did not find one in that province’s main traffic law. A city or a path can have its own.','« Aucune règle trouvée » veut dire que nous n’en avons pas trouvé dans la principale loi routière de la province. Une ville ou un sentier peut avoir la sienne.'],
 ['Checked on 22 December 2026. This is a guide, not legal advice. The official texts have the final word.','Vérifié le 22 décembre 2026. Ceci est un guide, pas un avis juridique. Les textes officiels ont le dernier mot.']]
};
})();
if(typeof module!=='undefined')module.exports=VTRules;
