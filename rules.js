/* "Rules and fines". The rules, amounts and links are in rules-data.js. */
{
'use strict';
const $=i=>document.getElementById(i);let fr=new URLSearchParams(location.search).get('lang')==='fr',toOttawa=true;
const t=v=>Array.isArray(v)?(fr?v[1].replace(/(\d) (?=\d{3}|\$|m\b|W\b|km)/g,'$1\u00a0').replace(/ ([$:;%?!»])/g,'\u00a0$1').replace(/« /g,'«\u00a0'):v[0]):v,L=(a,b)=>fr?b:a,D=VTRules;
const link=k=>'<a class="src" href="'+t(D.sources[k].url)+'">'+t(D.sources[k].name)+'</a>';
const side=s=>'<div class="side"><span class="say '+s.tone+'">'+t(s.say)+'</span>'+(s.fine?'<span class="fine">'+t(s.fine)+(s.note?'<small>'+t(s.note)+'</small>':'')+'</span>':'')+'<p>'+t(s.text)+'</p>'+s.src.map(link).join('<br>')+'</div>';
const banks=()=>'<div class="banks"><b>Québec</b><i></i><b>Ontario</b></div>';
const bridge=list=>'<div class="topics">'+list.map(q=>'<section class="topic" id="'+q.id+'"><h3 class="deck">'+t(q.name)+'</h3><div class="sides">'+side(q.qc)+side(q.on)+'</div></section>').join('')+'</div>';
function show(){
  document.title=L('Rules and fines','Règles et amendes')+' · VéloTempo';
  $('rules').innerHTML='<h1>'+t(D.title)+'</h1><p class="lead">'+t(D.lead)+'</p>'
  +'<section class="cross"><header><h2>'+L('Before you cross','Avant de traverser')+'</h2><div class="toggle" role="group" aria-label="'+L('Direction','Direction')+'"><button type="button" id="toOttawa" aria-pressed="'+toOttawa+'">'+L('Gatineau to Ottawa','De Gatineau à Ottawa')+'</button><button type="button" id="toGatineau" aria-pressed="'+!toOttawa+'">'+L('Ottawa to Gatineau','D’Ottawa à Gatineau')+'</button></div></header><ol>'
  +D.crossing[toOttawa?'ottawa':'gatineau'].map(([a,b])=>'<li><b>'+t(a)+'</b><p>'+t(b)+'</p></li>').join('')+'</ol></section>'
  +D.groups.map(g=>'<section class="group"><h2>'+t(g.name)+'</h2>'+(g.lead?'<p>'+t(g.lead)+'</p>':'')+(g.topics?banks()+bridge(g.topics):'<ul class="same">'+g.same.map(s=>'<li><b>'+t(s.name)+'</b><div><p>'+t(s.text)+'</p>'+s.src.map(link).join('')+'</div>'+(s.qc||s.on?'<div class="costs">'+(s.qc?'<div><span>Québec</span> <b>'+t(s.qc)+'</b></div>':'')+(s.on?'<div><span>Ontario</span> <b>'+t(s.on)+'</b></div>':'')+'</div>':'')+'</li>').join('')+'</ul>')+'</section>').join('')
  +'<section class="about"><h2>'+L('Reading the amounts','Comprendre les montants')+'</h2>'+D.about.map(p=>'<p>'+t(p)+'</p>').join('')+''+['csr','set'].map(link).join('')+'</section>';
}
$('rules').addEventListener('click',e=>{const b=e.target.closest('.toggle button');if(!b)return;toOttawa=b.id==='toOttawa';show();$(b.id).focus({preventScroll:true})});
$('language').onclick=()=>{fr=!fr;VTNav.sync(fr);show()};
show();
// The subjects are drawn here, so a link such as rules.html#helmet needs help.
if(location.hash)$(location.hash.slice(1))?.scrollIntoView();
}
