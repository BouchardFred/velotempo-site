function view(season,weather,busy,time){
const snow=season===3,fall=season===2,rain=weather>0,late=time===3;
let [leaf,light,dark]=snow?['#93b8b2','#f9ffff','#467e79']:fall?['#d57237','#f7b640','#913e28']:['#549e65','#a2cc64','#1a674f'];
let city='',water='',people='',drips='',trees='';
for(let i=0;i<34;i++){
let y=105+Math.sin(i*5)*12+Math.cos(i*1.5)*10;
city+='<rect x="'+(32+i*20)+'" y="'+y+'" width="'+(12+i%4*4)+'" height="55"/>'}
for(let i=0;i<62;i++)water+='<path d="M'+(i*93%734)+' '+(160+i*7%38)+'h'+(8+i*13%37)+'"/>';
for(let i=0;i<[0,2,5][busy];i++)people+='<use href="#walker" transform="translate('+[553,577,223,241,625][i]+' '+(215+i%2*4)+') scale('+[.9,1,.82,.96,1.1][i]+')" color="'+['#df7652','#237364','#395e72','#ae503d','#db9639'][i]+'"/>';
if(rain)for(let i=0;i<weather*75;i++)drips+='<path d="M'+(i*113%755)+' '+(i*53%243)+'l-4 9"/>';
for(let [x,y,s] of [[94,211,.81],[145,212,1.16],[704,216,1.64],[657,211,.98]])trees+='<use href="#tree" transform="translate('+x+' '+y+') scale('+s+')"/>';
document.getElementById('art').innerHTML=`<svg viewBox="0 0 760 300" preserveAspectRatio="xMidYMax slice">
<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${rain?'#aac5ce':late?'#9fb1d2':'#b9e5e6'}"/><stop offset=".64" stop-color="${late?'#ffcea4':'#f5f7db'}"/></linearGradient>
<g id="tree"><path d="M-3 0l-3-116H6L3 0" fill="#594b34"/>
<path d="M-6-30l-21-40M0-55l17-29" stroke="#594b34" stroke-width="4"/>
<path d="M0-37Q-58-40-42-93Q-44-128-23-135Q7-177 30-123Q60-103 43-72Q42-41 0-37" fill="${leaf}"/>
<path d="M-41-70Q-58-100-35-119Q-21-161 2-148Q26-145 27-115Q5-125 3-102Q-19-105-19-86Q-33-86-41-70" fill="${light}"/>
<path d="M-26-45Q-1-40 7-82Q23-69 46-97Q57-48 13-39L3-39V-9H-4V-39Z" fill="${dark}"/>
<path d="M1-6L-5-107M-2-64l-18-18m19 3 17-15" stroke="#304d37" fill="none" stroke-width="2.7"/></g>
<g id="walker" stroke="#22463f" stroke-width="4" stroke-linecap="round"><path d="M-3-21L4-10 8 0M1-20L-3-8 -9-1" fill="none"/><path d="M-4-32l-6 10M2-32l6 8" stroke-width="3"/><path d="M-1-33v12" stroke-width="11" stroke="currentColor"/><circle cy="-42" r="4.5" fill="#664637" stroke="none"/></g>
<g id="tire"><circle r="34" fill="none" stroke="#153734" stroke-width="5"/><circle r="29.5" fill="none" stroke="#80958a"/><path d="M0-30V30M-30 0H30M-21-21L21 21M21-21L-21 21" stroke="#77908c" opacity=".6"/></g></defs>
<path fill="url(#sky)" d="M0 0H760V300H0Z"/>
<circle cx="513" cy="74" r="42" fill="${rain?'#d7dedc':late?'#ffdf96':'#fff2b5'}"/>
<path d="M148 56q12-18 40-13q20-30 51 0q18-3 30 13ZM522 75q14-14 34-12q21-24 41 0q23-2 32 12Z" fill="#fff" opacity=".68"/>
<path fill="#9dbfb0" d="M0 136Q80 83 180 124T395 116Q429 110 455 121Q532 134 585 102T760 91V160H0"/>
<g fill="#7ea9a4">${city}</g>
<path fill="#517e7a" d="M260 148v-31h15v-12h23v-8h6V76l6-22 7 22v21h8v9h47v-9l5-12 5 12v10h7v41Z"/>
<circle cx="310" cy="83" r="3.4" fill="#e1efcd"/>
<path d="M0 142q111-23 267-3t271-5 222 0v23H0" fill="#528d79"/>
<path fill="#81c9c5" d="M0 151H760V222H0Z"/><g stroke="#daeee1" stroke-width="2">${water}</g>
<g fill="none" stroke="#315b59" stroke-width="3"><path d="M365 147H760M366 141H760M410 141l78-36 88 36 76-33 70 33M410 141l36-12 42-24 43 25 45 11"/>
<path stroke-width="1.6" d="M434 141v-10l17 10v-18l19 18v-28l18 28v-36l19 36v-28l19 28v-19l20 19v-12l21 12M605 141v-12l23 12v-22l24 22v-33"/></g>
<path fill="#416765" d="M403 148h18l-4 20h-10Zm165 0h19l-4 20h-11Z"/>
<path fill="${snow?'#f8ffff':'#9dcf86'}" d="M0 202H760V300H0Z"/>
<path d="M0 209H760V229H0Z" fill="#eae4d5"/>
<path fill="${rain?'#89aaa4':'#b3c6ba'}" d="M0 229H760V278H0Z"/>
<path d="M0 255H760" stroke="#fff8d5" stroke-dasharray="30 20" stroke-width="2.5"/>
<g stroke="#406c62" stroke-width="2.5"><path d="M12 183H760M12 192H760"/>${Array.from({length:19},(_,i)=>'<path d="M'+i*42+' 181v25"/>').join('')}</g>
${trees}${people}
<g transform="translate(393 232) scale(1.04)">
<ellipse cy="38" rx="107" ry="5" fill="#426a64" opacity=".3"/>
<use href="#tire" x="-55"/><use href="#tire" x="54"/>
<g stroke-linejoin="round" stroke-linecap="round" fill="none">
<path d="M-54-5L-65-48 -48-57" stroke-width="5" stroke="#294540"/>
<path d="M-83-43h58" stroke="#123b33" stroke-width="4"/>
<path d="M-76-41h34l-4 34h-23Z" fill="#295a50" stroke="#183e36" stroke-width="2"/>
<path d="M-55 0L-19-41H38L-6 2H-55ZM-26-58L-6 2M54 0 31-58H52l-5 7" stroke="#0b4f42" stroke-width="5"/>
<path d="M-36-57h21" stroke="#183328" stroke-width="6"/>
<path d="M-19-60L-32-28 -10-5" stroke="#233932" stroke-width="12"/>
<path d="M17-99L21-72 45-58" stroke="#94603f" stroke-width="9"/>
<circle cx="-6" cy="2" r="9" stroke="#254239" stroke-width="3"/>
<path d="M-6 2L2 19" stroke="#14372f" stroke-width="3"/>
<path d="M-22-62L9-42 0 17" stroke="#193c3a" stroke-width="14"/><path d="M-1 18l16 2M-11-5h10" stroke="#faf3e0" stroke-width="6"/>
<path d="M9-104l14-13" stroke="#b47247" stroke-width="13"/>
<path d="M-37-63Q-27-108 5-110Q31-105 18-86L-10-54Z" fill="#f47734"/>
<path d="M-37-63L-12-58 8-85Q-22-75-16-94Z" fill="#ce4d27"/>
<path d="M13-95L20-70 45-58" stroke="#d48a5a" stroke-width="9"/>
<path d="M10-100L16-84" stroke="#ff903a" stroke-width="17"/>
<path d="M-30-84Q-8-116 8-104" stroke="#214338" stroke-width="5"/>
<path d="M-41-79l-3-7 18-30 17 5-14 39Z" fill="#22584c"/>
<path d="M10-123Q16-143 34-132L38-118 42-113H37L34-105 20-109Z" fill="#ce8658"/>
<path d="M10-126L20-115 23-125H40Q34-147 16-139Z" fill="#173c33"/>
<path d="M6-123Q11-145 29-141Q40-139 42-128Z" fill="#f9fbdf" stroke="#24443b" stroke-width="2"/>
<path d="M16-133l6-4m3 4 5-3M30-122l9-1" stroke="#113e33" stroke-width="3"/>
</g></g>
<path d="M0 300V247Q90 219 163 277Q191 259 250 300M553 300Q591 265 628 280Q695 228 760 247V300" fill="${dark}"/>
<path d="M0 300V276Q46 236 85 282Q127 261 174 300M641 300q18-42 55-24q33-47 64-21v45" fill="${light}"/>
<g stroke="#edfaff" stroke-width="1.6" opacity=".65">${drips}</g></svg>`}
function draw(a,b,o,tr){let end=Math.ceil(Math.max(a.points[5][0],b.points[5][0],240)/60)*60,X=t=>80+520*t/end,Y=i=>208-85*i,s='<svg viewBox="0 0 625 255" role="img" aria-label="'+tr('Time and distance for one departure','Temps et distance pour un départ')+'" font-family="Arial" font-size="13" fill="#deede6">';
for(let t=0;t<=end;t+=60*Math.ceil(end/420))s+='<path stroke="#39615d" d="M'+X(t)+' 15v210"/><text x="'+X(t)+'" y="246" text-anchor="middle">'+t/60+' min</text>';
o.forEach((k,i)=>{s+='<text y="'+(Y(i)+5)+'" x="0">'+tr('Signal ','Feu ')+(i+1)+'</text>';for(let t=0;t<end;){let phase=(t+90-k)%90,g=phase<30,next=Math.min(end,t+(g?30:90)-phase);s+='<rect x="'+X(t)+'" y="'+(Y(i)-10)+'" width="'+(X(next)-X(t))+'" height="20" fill="'+(g?'#45bda0':'#d48373')+'" opacity=".78"/>';t=next}});
[a,b].forEach((r,i)=>{s+='<polyline fill="none" stroke="'+(i?'#c6f57b':'white')+'" stroke-width="'+(i?4:3)+'" stroke-dasharray="'+(i?'none':'6 4')+'" points="'+r.points.map(([t,j])=>X(t)+','+Y(j)).join(' ')+'"/>';let x=X(r.points[5][0]);s+='<circle cx="'+x+'" cy="38" r="6" fill="'+(i?'#c6f57b':'white')+'"/>'});document.getElementById('plot').innerHTML=s+'</svg>'}
