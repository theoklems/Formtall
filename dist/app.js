
const $=s=>document.querySelector(s),page=$('#page'),dlg=$('dialog'),names=['Premier League','Bundesliga','La Liga','Serie A','Ligue 1','NFL','NBA'],codes=[47,54,87,55,53],flags=['linear-gradient(transparent 39%,#cf263b 39% 61%,transparent 61%),linear-gradient(90deg,white 42%,#cf263b 42% 58%,white 58%)','linear-gradient(#191919 33%,#e4373a 33% 67%,#fcce31 67%)','linear-gradient(#df293b 25%,#ffce36 25% 75%,#df293b 75%)','linear-gradient(90deg,#12a672 33%,white 33% 67%,#eb4751 67%)','linear-gradient(90deg,#2549a4 33%,white 33% 67%,#eb4751 67%)']
let db,base,L=0,T=0,view='Oversikt',sort=-1,dir=-1,minimum=0,term='',metric=-1
const read=(k,f)=>JSON.parse(localStorage.getItem('ft1'+k)||'null')??f,save=(k,v)=>localStorage.setItem('ft1'+k,JSON.stringify(v)),fav=read('fav',[]),log=read('log',[])
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),fmt=x=>x==null?'–':typeof x==='number'?x.toLocaleString('nb-NO',{maximumFractionDigits:2}):esc(x),norm=x=>String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ø','o'),round=x=>Math.round(100*x)/100
const tabs=['Oversikt','Lag','Spillere','Sammenlign'],kind=(t,l=L)=>!t?'Lag':l===5?['','Passing','Rushing','Receiving'][t]:'Spillere',key=(l,t,r)=>JSON.stringify([l,t,r[0],typeof r[1]==='string'?r[1]:'']),flag=i=>i<5?`<i class="flag" style="background:${flags[i]}"></i>`:`<img width="21" height="21" src="${i-4}.svg" alt="">`
function icon(d){return `<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" fill="none"><path d="${d}"/></svg>`}
function shirt(n){
let color=['#e23840','#6fbbeb','#2368d8','#b91530','#e34143','#f8ac26','#e7edf1','#2255b1','#83324c','#343940','#b72c37','#eef2fa','#264fc2','#f12e3b','#71bde8','#ededed','#de3946','#2064cc','#dd282b','#295bd3'][db[0][0].r.findIndex(r=>r[0]===n)]||['#cf4750','#186b9d','#226a5c','#8d5cb4','#ebad38'][n.length%5]
return `<svg class="shirt" viewBox="0 0 26 26"><path d="M9 3Q13 8 17 3L21 4 25 10 20 13 19 11V23H7V11L6 13 1 10 5 4Z" fill="${color}" stroke="#142a2930"/><path d="M9 3Q13 10 17 3M2 9l5 3m12 0 5-3" fill="none" stroke="white" stroke-width="1.6"/></svg>`}
function sidebar(){
$('aside').innerHTML=`<div class="logo"><div class="mark"><i></i><i></i><i></i></div>Formtall</div><label>Fotball</label>`+names.map((n,i)=>`${i===5?'<label>USA</label>':''}<button class="${L===i&&tabs.includes(view)?'on':''}" onclick="go(${i})">${flag(i)}${n}</button>`).join('')+'<hr><label>Mitt område</label>'+['Favoritter','Oddsverktøy','Spillhistorikk'].map((n,i)=>`<button class="${view===n?'on':''}" onclick="go(L,'${n}')">${icon(['M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z','M5 2h14v20H5zM8 6h8M8 11h2m4 0h2m-8 5h2m4 0h2','M3 3v18h18M7 16l5-6 3 3 6-8'][i])}${n}</button>`).join('')+`<button onclick="sources()">${icon('M3 5q5-2 9 1 4-3 9-1v15q-5-2-9 0-4-2-9 0ZM12 6v14')}Datakilder</button>`
}
function go(i,v='Oversikt',t=v==='Spillere'?1:0){
 L=i;view=v;T=t;sort=metric=-1;dir=-1;minimum=0;term='';document.body.classList.remove('open');dlg.close();render();window.scrollTo(0,0)
}
let perGame=true
function changeMode(v){perGame=v;sort=-1;dir=-1;table()}
function hydrate(s,old){
 if(!old)return s
 if(!s.sb||old.head.length===s.head.length)return old
 return {...old,head:s.head,r:old.r.map(x=>[...x,null,null,null,null,null])}
}
function notes(s){return s.sb&&!s.custom?'StatsBench · '+s.sd+' · Øvrige tall fra StatsNext ('+s.date+') der tilgjengelig.':'Egen import · '+s.date}
function dataset(t=T,l=L){
 let {head,r,...info}=db[l][t]
 if(t&&l<5)return {...info,head:[...head.slice(0,8),'Kamper for snitt','Gule kort/kamp','Taklinger/kamp','Skudd/kamp','Skudd på mål/kamp','Mål/90','Assist/90','xG/90'],r:r.map(x=>[...x.slice(0,9),...x.slice(9,13).map(v=>x[8]>0&&v!=null?v/x[8]:null),...x.slice(4,7).map(y=>x[3]&&y!=null?round(y*90/x[3]):null)])}
 return {head,r,...info}
}
function rank(t,l=L){return !t?l<5?8:l===5?4:3:l<5?4:l===5?t===3?2:1:5}
function ordered(s,m,d=-1){
return s.r.map((r,i)=>({r,i})).sort(({r:a},{r:b})=>a[m]==null?b[m]==null?0:1:b[m]==null?-1:d*(typeof a[m]==='number'?a[m]-b[m]:a[m].localeCompare(b[m],'nb')))}
function summary(){
 let s=dataset(1),m=rank(1),a=ordered(s,m).slice(0,5),{r,i}=a[0],title=L<5?'Toppscorere':L===5?'Flest pasningsyards':'Poeng per kamp'
 return `<div class="grid"><article class="hero"><img src="${Math.max(0,L-4)}.svg" alt=""><div><div class="cap">${L<5?'Ligaens toppscorer':L===5?'Passing · Flest yards':'Flest poeng per kamp'}</div><h2>${esc(r[0])}</h2><small>${L===5?'NFL · Grunnserie':esc(r[1])}</small></div><div class="metrics">${(L<5?[4,5,6]:L===5?[1,6,8]:[5,6,7]).map(j=>`<div><b>${fmt(r[j])}</b><small>${s.head[j]}</small></div>`).join('')}</div><button onclick="detail(L,1,${i})">Se spillerprofil　↗</button></article><article class="panel leaders"><div class="title"><h2>${title}</h2><button class="link" onclick="go(L,'Spillere')">Alle spillere →</button></div>${a.map(({r,i},j)=>`<button class="entry" onclick="detail(L,1,${i})"><small>${j+1}</small><strong>${esc(r[0])}</strong><span class="track"><i style="width:${100*r[m]/(a[0].r[m]||1)}%"></i></span><b>${fmt(r[m])}</b></button>`).join('')}<div class="muted gap">${s.date} · ${s.r.length} spillere</div></article></div>`
}
function types(){return `<select aria-label="Velg statistikk" onchange="go(L,view,+this.value)">${db[L].map((s,i)=>i||view==='Sammenlign'?`<option value="${i}" ${i===T?'selected':''}>${kind(i)}</option>`:'').join('')}</select>`}
function render(){
sidebar()
if(!tabs.includes(view)){page.innerHTML=`<h1>${view}</h1><div class="gap" id="private"></div>`;return personal()}
page.innerHTML=`<div class="title"><h1>${names[L]}</h1><div class="pill">Sesong ${L===5?'2026':'2026/27'}</div></div><nav>${tabs.map(n=>`<button class="${view===n?'on':''}" onclick="go(L,'${n}')">${n}</button>`).join('')}</nav>`
if(view==='Sammenlign')return compare()
page.innerHTML+=(view==='Oversikt'?summary():'')+`<article class="panel"><div class="tools"><h2>${T?'Spillerstatistikk':L<5?'Ligatabell':'Lagstatistikk'}</h2><div class="row tight">${L===5&&T?types():''}${T&&L<5?'<select aria-label="Minutter" onchange="minimum=+this.value;table()"><option value="0">Alle minutter</option><option value="270">270+ min</option><option value="450">450+ min</option><option value="900">900+ min</option></select>':''}${view==='Oversikt'?`<button class="link" onclick="go(L,'Lag')">Alle lag →</button>`:`<input placeholder="Filtrer listen …" oninput="term=norm(this.value);table()">`}</div></div><div id="table"></div></article><footer>${T?L===6?'Snitt per kamp, bortsett fra antall kamper. 3PM = trepoengere satt.':L===5?'Utvalgte spillere i grunnserien. Tall for hele sesongen så langt.':'K = kamper · xG = forventede mål · /90 = per 90 spilte minutter. Manglende tall vises med strek.':'V = vunnet · T = tapt · '+(L<5?'U = uavgjort · Mål = scorede mål · Inn = innslupne mål · P = poeng.':L===5?'U = uavgjort · Siste 5 viser V–T–U.':'Poeng/k og Inn/k er snitt per kamp.')}</footer>`;table()
}
function cell(r,j,foot){return foot&&j>=9&&j<=12&&r[j]!=null?r[j].toLocaleString('nb-NO',{minimumFractionDigits:2,maximumFractionDigits:2}):fmt(r[j])}
function table(){
let s=dataset(),foot=T&&L<5,pm=foot&&perGame
let cols=foot?(pm?[0,1,8,9,10,11,12]:[0,1,2,3,4,5,6,7,13,14,15]):s.head.map((_,j)=>j)
let m=sort<0?(pm?11:rank(T)):sort,a=ordered(s,m,dir).filter(({r})=>(!minimum||r[3]>=minimum)&&norm(r.join(' ')).includes(term))
$('#table').innerHTML=`${foot?`<div class="switch"><button class="${pm?'active':''}" onclick="changeMode(true)">Per kamp</button><button class="${!pm?'active':''}" onclick="changeMode(false)">Sesong og per 90</button></div><div class="help">${pm?'Snitt per kamp med spilletid, inkludert innhopp. Sorter ved å trykke på en kolonne.':'Sesongtall og snitt per 90 spilte minutter.'}<br>${notes(s)}</div>`:''}<div class="scroll"><table><thead><tr><th>#</th>${cols.map(j=>`<th class="${j===0?'name':j===m?'metric':''}"><button onclick="dir=${m===j?-dir:j===0?1:-1};sort=${j};table()">${pm&&j===8?'Kamper':s.head[j]}${j===m?dir<0?' ↓':' ↑':''}</button></th>`).join('')}<th>★</th></tr></thead><tbody>${a.map(({r,i},k)=>`<tr><td>${k+1}</td><td class="name"><button class="row" onclick="detail(L,T,${i})">${!T&&L<5?shirt(r[0]):''}${esc(r[0])}</button></td>${cols.slice(1).map(j=>`<td class="${j===m?'metric':''}">${cell(r,j,foot)}</td>`).join('')}<td>${star(L,T,i,r)}</td></tr>`).join('')}</tbody></table></div><div class="tools muted">${a.length} treff · ${pm&&!s.custom?s.sd:s.date} · ${pm&&!s.custom?'StatsBench':s.custom?'Egen import':s.url.includes('/open-matchday/')?'<a target="_blank" rel="noopener" href="https://github.com/oladeeayo/open-matchday">open-matchday ↗</a>':new URL(s.url).hostname.replace('www.','')}<button class="link" onclick="sources()">Kilder og import</button></div>`
}
function star(l,t,i,r){let on=fav.includes(key(l,t,r));return `<button aria-label="Favoritt" class="star ${on?'gold':''}" onclick="toggle(${l},${t},${i},this)">${on?'★':'☆'}</button>`}
function toggle(l,t,i,el){let r=db[l][t].r[i],k=key(l,t,r),j=fav.indexOf(k);if(j<0)fav.push(k);else fav.splice(j,1);save('fav',fav);el.outerHTML=star(l,t,i,r);if(view==='Favoritter')personal();else if($('#table')&&dlg.open)table()}
function modal(title,html){dlg.innerHTML=`<div class="title"><h2>${esc(title)}</h2><button class="outline" onclick="dlg.close()" aria-label="Lukk">✕</button></div>`+html;dlg.showModal();dlg.scrollTop=0}
function detail(l,t,i){let s=dataset(t,l),r=s.r[i];modal(r[0],`<div class="title">${names[l]} · ${kind(t,l)} ${star(l,t,i,r)}</div>${(t&&l<5?[1,8,9,10,11,12,2,3,4,5,6,7,13,14,15]:r.map((_,j)=>j)).map(j=>j?`<div class="stat"><span>${s.head[j]}</span><b>${cell(r,j,t&&l<5)}</b></div>`:'').join('')}<footer>${t&&l<5?notes(s):s.date+' · '+(s.custom?'Egen import':new URL(s.url).hostname)}</footer><button class="solid" onclick="go(${l},'Sammenlign',${t});$('#left').value=${i};draw()">Sammenlign med andre</button>`)}
function compare(){let s=dataset(),a=ordered(s,rank(T));page.innerHTML+=`<article class="panel pad"><div class="title"><h2>Sammenlign</h2>${types()}</div><div class="form gap">${['left','right'].map((id,j)=>`<select id="${id}" aria-label="Valg ${j+1}" onchange="draw()">${a.map(({r,i},k)=>`<option value="${i}" ${j===k?'selected':''}>${esc(r[0])} ${T&&L!==5?'· '+esc(r[1]):''}</option>`).join('')}</select>`).join('')}</div><div class="comp gap"></div><footer>${T&&L<5?notes(s):s.date}</footer></article>`;draw()}
function draw(){let s=dataset(),x=$('#left'),y=$('#right');if(x.value===y.value&&y.length>1){let other=document.activeElement===y?x:y;other.selectedIndex=x.selectedIndex===0?1:0;}$('.comp').innerHTML=(T&&L<5?[0,1,8,9,10,11,12,2,3,4,5,6,7,13,14,15]:s.head.map((_,j)=>j)).map(j=>`<b>${cell(s.r[x.value],j,T&&L<5)}</b><span>${s.head[j]}</span><b>${cell(s.r[y.value],j,T&&L<5)}</b>`).join('')}
function matches(fn){return db.flatMap((z,l)=>z.flatMap(({r},t)=>r.map((row,i)=>fn(row,l,t)?`<button class="stat" onclick="detail(${l},${t},${i})">${esc(row[0])}<small>${names[l]} · ${kind(t,l)}</small></button>`:'').filter(Boolean)))}
$('#query').oninput=e=>{if(!db)return;let q=norm(e.target.value.trim()),h=$('#hits');h.hidden=!q;if(q)h.innerHTML=matches(r=>norm(r[0]).includes(q)).slice(0,9).join('')||'Ingen treff'}
document.addEventListener('click',e=>{if(!e.target.closest('#search'))$('#hits').hidden=true;if(!e.target.closest('aside,#menu'))document.body.classList.remove('open')})
document.onkeydown=e=>{if(e.key==='Escape')$('#hits').hidden=true;if(e.key==='/'&&!dlg.open&&!e.target.matches('input,textarea')){e.preventDefault();$('#query').focus()}}


function personal(){
let p=$('#private')
if(view==='Favoritter'){p.innerHTML=`<article class="panel pad" id="stars">${matches((r,l,t)=>fav.includes(key(l,t,r))).join('')||'Trykk på stjernen ved et lag eller en spiller for å lagre favoritter her.'}</article>`;return}
if(view==='Oddsverktøy'){
p.innerHTML=`<article class="panel pad"><h2>Forventet avkastning</h2><p>Oppgi desimalodds og din egen vurdering av vinnersjansen. Beregningen gjelder spill med to mulige oppgjør, gevinst eller tap.</p><form id="calc" class="form"><label>Odds<input name="odds" type="number" step="any" min="1.01" value="2" required></label><label>Sannsynlighet (%)<input name="prob" type="number" step="any" min="0" max="100" value="50" required></label></form><div id="answer" class="gap"></div><p>Forventet avkastning = (odds × sannsynlighet − 1) × 100 %. Et positivt tall avhenger av at anslaget ditt stemmer.</p></article>`
let c=$('#calc');c.onsubmit=e=>e.preventDefault();c.oninput=()=>{let o=+c.odds.value,v=+c.prob.value;$('#answer').innerHTML=c.checkValidity()?`<div class="stat">Nødvendig treffprosent<b>${fmt(100/o)} %</b></div><div class="stat">Fair odds<b>${v?fmt(100/v):'∞'}</b></div><div class="stat">Forventet avkastning<b>${fmt(o*v-100)} %</b></div>`:'Kontroller tallene.'};c.oninput();return}
let amount=0,profit=0
for(let b of log)if([1,2].includes(b.status)){amount+=b.stake;profit+=b.stake*(b.status===1?b.odds-1:-1)}
p.innerHTML=`<article class="panel pad"><div class="title"><h2>Resultat　${fmt(profit)} kr</h2><b>ROI　${amount?fmt(profit/amount*100)+' %':'–'}</b></div><p>Avgjort innsats ${fmt(amount)} kr. Åpne og annullerte spill er utelatt. Historikken lagres i denne nettleseren.</p><form class="form" id="bet"><label>Kamp og utfall<input required name="pick" maxlength="110"></label><label>Dato<input type="date" name="day" required value="${new Date().toLocaleDateString('sv-SE')}"></label><label>Odds<input name="odds" type="number" min="1.01" step="any" required></label><label>Innsats i kr<input name="stake" type="number" min=".01" step=".01" required></label><button class="solid">Registrer spill</button></form></article><div class="panel gap scroll"><table><tr><th></th><th>Spill</th><th>Dato</th><th>Odds</th><th>Innsats</th><th>Status</th><th></th></tr>${log.map((b,i)=>`<tr><td></td><td>${esc(b.pick)}</td><td>${esc(b.day)}</td><td>${fmt(b.odds)}</td><td>${fmt(b.stake)}</td><td><select onchange="log[${i}].status=+this.value;save('log',log);personal()">${['Åpen','Vunnet','Tapt','Annullert'].map((x,j)=>`<option value="${j}" ${j===b.status?'selected':''}>${x}</option>`).join('')}</select></td><td><button onclick="if(confirm('Slette spillet?')){log.splice(${i},1);save('log',log);personal()}">Slett</button></td></tr>`).join('')}</table></div>`
$('#bet').onsubmit=e=>{e.preventDefault();let b=Object.fromEntries(new FormData(e.target));log.unshift({...b,stake:+b.stake,odds:+b.odds,status:0});save('log',log);personal()}
}
function sources(t=T){if(!db)return;
let s=db[L][t],link=L<5?'https://www.fotmob.com/leagues/'+codes[L]+'/overview/'+['premier-league','bundesliga','laliga','serie-a','ligue-1'][L]:L===5?'https://www.nfl.com/stats/':'https://www.nba.com/stats/'
modal('Oppdater data',`<div class="title"><b>${names[L]}</b><select aria-label="Datasett" onchange="sources(+this.value)">${db[L].map((x,i)=>`<option value="${i}" ${i===t?'selected':''}>${kind(i)}</option>`).join('')}</select></div>
<p><b>${s.custom?"Egen import":base[L][t].origin}</b> · ${s.r.length} rader · ${s.custom?'Importert ':L>=5?'Kilde lest ': 'Tall per '}${s.date}. Siden sjekker GitHub ved åpning. Last inn på nytt for å se etter nyere tall. Egne importer har prioritet.</p>
${t&&L<5?`<a href="${base[L][t].sb}" target="_blank" rel="noopener">StatsBench ↗</a><p>${notes(s)} Legg inn kamper for snitt og sesongtotaler i de siste fem kolonnene. Import fra StatsNext alene gir ikke kampsnitt.</p>`:''}<a href="${s.url}" rel="noopener" target="_blank">${new URL(s.url).hostname} ↗</a><a href="${link}" rel="noopener" target="_blank">${L<5?'FotMob':names[L]} ↗</a>
<p>Last ned tabellen, oppdater den i et regneark og importer på nytt. Behold overskriftene og bruk semikolon eller tabulator. Tomme tallfelt vises som manglende data.</p>
<button class="outline" onclick="download(${t})">↓ Last ned CSV</button>
<p>Import erstatter denne tabellen for sesongen ${L===5?'2026':'2026/27'} i denne nettleseren. Du kan alltid hente tilbake originalen.</p>
<input style="width:100%" type="file" accept=".csv,.tsv,.txt" onchange="if(this.files[0])this.files[0].text().then(x=>$('#paste').value=x)">
<p>Du kan også lime inn datarader fra kilden over. Kopier alle kolonnene uten overskrifter, med tabulator mellom feltene. ${L<5&&t?'Ta med alle posisjoner fra StatsNext.':''}</p><textarea class="gap" rows="4" id="paste" placeholder="Lim inn tabell her …"></textarea>
<p id="err" role="alert"></p><div class="title"><button class="solid" onclick="importRows(${t})">Importer tabell</button>${s.custom?`<button onclick="restore(${t})">Gjenopprett original</button>`:''}</div>`)}
function download(t){
let s=db[L][t],a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+[s.head,...s.r].map(r=>r.map(x=>x==null?'':typeof x==='number'?String(x).replace('.',','):x).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download=names[L]+'-'+kind(t)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function restore(t){if(!confirm('Fjerne importen?'))return;localStorage.removeItem('ft1data'+L+t);db[L][t]=base[L][t];go(L,t?'Spillere':'Lag',t)}
function parseRows(txt,s){
let lines=txt.replace(/^\uFEFF/,'').replace(/[\r\n]+$/,'').split(/\r?\n/),sep=lines[0].includes('\t')?'\t':';',split=x=>x.split(sep).map(y=>y.trim().replace(/^"|"$/g,''));let fields=split(lines.shift()).join(';'),legacy=s.sb&&fields===s.head.slice(0,8).join(';');if(!legacy&&fields!==s.head.join(';'))throw Error('Overskriftene må være '+s.head.join(';'))
if(!lines.length||lines.length>5000)throw Error('Bruk 1–5000 datarader.')
let seen=new Set();return lines.map((line,i)=>{let r=split(line);if(legacy&&r.length===8)r.push('','','','','')
if(!r[0]||r.length!==s.head.length)throw Error('Sjekk antall felt og navn på linje '+(i+2))
let a=r.map((x,j)=>{if(s.r.some(z=>typeof z[j]==='string')){if(!x||x.length>100||/^[=+@-]|[;\t]/.test(x))throw Error('Ugyldig tekst på linje '+(i+2));return x}
if(!x||x==='–')return null
let v=Number(x.replace('−','-').replace(',','.'));if(!Number.isFinite(v)||Math.abs(v)>1e7||v<0&&s.head[j]!=='Diff')throw Error('Sjekk '+s.head[j]+' på linje '+(i+2));return v})
if(s.sb&&(a.slice(8).some(x=>x!=null&&!Number.isInteger(x))||a.slice(9).some(x=>x!==null)&&!a[8]||a[11]!=null&&a[12]>a[11]))throw Error('Sjekk kampantall og totaler på linje '+(i+2))
let id=a.slice(0,s.head[1]==='Lag'?2:1).join('|');if(seen.has(id))throw Error('Duplikat på linje '+(i+2));seen.add(id);return a})
}
function importRows(t){
try{let s=base[L][t],r=parseRows(convert($('#paste').value,s,t),s)
if(!confirm('Erstatte '+kind(t)+' med '+r.length+' rader?'))return
let x={...s,r,custom:true,date:new Date().toLocaleDateString('nb-NO')};save('data'+L+t,x);db[L][t]=x;go(L,t?'Spillere':'Lag',t)}catch(e){$('#err').textContent=e.message}}
function validated(local,incoming){
 if(!Array.isArray(incoming)||incoming.length!==local.length)throw Error('Datasett')
 return local.map((s,j)=>{
  let {head,r,date,sd}=incoming[j]
  if(JSON.stringify(head)!==JSON.stringify(s.head)||!Array.isArray(r)||r.length<s.r.length*.7||r.length>2500)throw Error('Tabell')
  for(let stamp of s.sb?[date,sd]:[date]){
   if(!/^\d{1,2}\. [a-zæøå]{3,6}\.? 202[67]$/.test(stamp))throw Error('Dato')
  }
  let textCols=head.map((_,k)=>s.r.some(x=>typeof x[k]==='string'))
  for(let x of r){
   if(!Array.isArray(x)||x.length!==head.length||!x[0]||x.some((v,k)=>textCols[k]?
     typeof v!=='string'||v.length>110||/^[=+@-]|[<>;\r\n\t]/.test(v):v!==null&&!Number.isFinite(v)))throw Error('Rad')
  }
  return {...s,r,date,...(s.sb?{sd}:{})}
 })
}
async function loadLeague(i){
 const local=await (await fetch(i+'.json')).json()
 const key='ft-snapshot-'+i
 try{
  const result=await fetch('https://raw.githubusercontent.com/theoklems/Formtall/main/dist/'+i+'.json',
   {signal:AbortSignal.timeout(6500),credentials:'omit',referrerPolicy:'no-referrer',cache:'no-cache'})
  if(!result.ok)throw Error('GitHub')
  const fresh=validated(local,await result.json())
  try{localStorage.setItem(key,JSON.stringify(fresh))}catch{}
  return fresh.map(s=>({...s,origin:'GitHub'}))
 }catch{
  try{return validated(local,JSON.parse(localStorage.getItem(key))).map(s=>({...s,origin:'Sist hentet kopi'}))}
  catch{return local.map(s=>({...s,origin:'Innebygd kopi'}))}
 }
}
Promise.all(names.map((_,i)=>loadLeague(i))).then(d=>{
 base=d
 db=d.map((a,i)=>a.map((s,j)=>hydrate(s,read('data'+i+j,null))))
 go(0)
}).catch(e=>{page.textContent='Kunne ikke laste statistikken. Last inn siden på nytt.';console.error(e)})
function convert(txt,s,t){
if(!txt.includes('\t')||txt.trimStart().startsWith(s.head[0]+'\t'))return txt
let out=[]
for(let line of txt.split(/\r?\n/)){
if(!line.trim())continue
let a=line.split('\t').map(x=>x.trim())
if(L<5&&!t&&a.length===10)a.shift()
if(L<5&&t){
if(a[0]==='Player'||/^(Forwards|Midfielders|Defenders|Goalkeepers) \(/.test(line))continue
if(a.length===5)a.splice(4,0,'','','')
if(a.length===7)a.push('');if(a.length===8)a.push('','','','','')
}
if(L===5&&t===0&&a.length===17)a=[...a.slice(0,4),round(Number(a[4])*100),...a.slice(5,10),a[16]]
if(L===5&&t===1&&a.length===16)a=a.slice(0,9)
if(L===6&&t&&a.length===10)a.pop()
if(L===6&&!t&&a.length>=15)a=[a[1],a[2],a[3],round(Number(a[4])*100),...a.slice(6,11),a[14]]
out.push(a.join('\t'))
}
return [s.head.join('\t'),...out].join('\n')
}
