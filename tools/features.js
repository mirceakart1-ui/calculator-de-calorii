/* ================= features v3: portions, favorites, online foods, barcode, voice, water, weight, fasting, habits, reminders, meal plans ================= */
const WEB=!!window.DC;
/* ---------- household portions: [label, amount in the food's unit (g / ml / buc)] ---------- */
const POR={'p-pui':[['1 piept',150],['1 porție',120]],'p-orez':[['1 bol',150],['1 lingură',15]],'p-cartofi':[['1 cartof mediu',150],['1 porție',200]],'p-paste':[['1 farfurie',200],['1 bol',150]],
 'p-oua':[['1 ou',1],['2 ouă',2],['3 ouă',3]],'p-paine':[['1 felie',30],['2 felii',60]],'p-lapte':[['1 pahar',250],['1 cană',300],['1 lingură',15]],'p-iaurt':[['1 pahar',150],['1 lingură',20]],
 'p-branza':[['1 felie',30],['1 porție',50]],'p-mere':[['1 măr mediu',180]],'p-pere':[['1 pară medie',180]],'p-banane':[['1 banană medie',120]],'p-legume':[['1 bol',150],['1 porție',200]],
 'p-fructe':[['1 bol',150]],'p-ulei':[['1 lingură',13],['1 linguriță',5]],'p-ovaz':[['1 bol',50],['1 lingură',10]],'p-porc':[['1 cotlet',150]],'p-vita':[['1 friptură',200]],'p-peste':[['1 file',150]],
 'p-rosii':[['1 roșie medie',120]],'p-castraveti':[['1 castravete',200],['3 felii',40]],'p-morcovi':[['1 morcov',70]],'p-salata':[['1 bol',100]],'p-ciorba':[['1 farfurie',350],['1 bol',250]],
 'p-mamaliga':[['1 porție',200],['1 felie',100]],'p-fasole':[['1 bol',200]],'p-pizza':[['1 felie',110],['1 pizza',450]],'p-struguri':[['1 ciorchine mic',150]],'p-portocale':[['1 portocală',180]],
 'p-nuci':[['1 mână',30]],'p-ciocolata':[['1 rând',25],['1 tabletă',100]],'p-inghetata':[['1 cupă',100],['1 cornet',70]],'p-cafea':[['1 ceașcă',150],['1 espresso',30]],'p-suc':[['1 pahar',250]],
 'p-bere':[['1 sticlă',500],['1 halbă',400]],'p-vin':[['1 pahar',150]]};
const porOf=f=>f?(POR[f.id]||(Array.isArray(f.portions)?f.portions.filter(p=>Array.isArray(p)&&p[0]&&+p[1]>0):[])):[];
const porTxt=(l,q,u)=>u==='buc'?l:`${l} (${fmtQ(q)} ${u})`;
const favSet=()=>new Set(Array.isArray(settings.favorites)?settings.favorites:[]);
function toggleFav(f){const on=!favSet().has(f.id);return setS(s=>{s.favorites=on?[...new Set([...s.favorites,f.id])]:s.favorites.filter(x=>x!==f.id);
  if(on&&f.off&&!s.customFoods.some(x=>x&&x.id===f.id))s.customFoods.push(offStore(f));return s},s=>s.favorites.includes(f.id)===on).then(()=>on)}
/* ---------- Open Food Facts (free, ODbL) — web version only ---------- */
const OFF_F='code,product_name,product_name_ro,brands,nutriments,image_front_small_url,serving_quantity,serving_size';
function offFood(p){if(!p)return null;const n=p.nutriments||{};let kcal=+n['energy-kcal_100g'];if(!(kcal>=0)&&+n.energy_100g>0)kcal=n.energy_100g/4.184;if(!(kcal>=0))return null;
  const name=String(p.product_name_ro||p.product_name||'').trim();if(!name)return null;const brand=String(p.brands||'').split(',')[0].trim();
  const ml=n['energy-kcal_100ml']!=null&&n['energy-kcal_100g']==null;const sq=+p.serving_quantity;
  const img=typeof p.image_front_small_url==='string'&&p.image_front_small_url.startsWith('https://')?p.image_front_small_url:'';
  return{id:'off-'+String(p.code||'').replace(/[^0-9A-Za-z]/g,'').slice(0,40),name:(brand&&!name.toLowerCase().includes(brand.toLowerCase())?`${name} (${brand})`:name).slice(0,90),kcalPer100:Math.round(kcal*10)/10,unit:ml?'ml':'g',
    mac:[r1(n.carbohydrates_100g),r1(n.fat_100g),r1(n.proteins_100g),r1(n.fiber_100g)],imgUrl:img,off:true,icon:guessIcon(name),portions:sq>0&&sq<5000?[[String(p.serving_size||'1 porție').slice(0,30),Math.round(sq)]]:[]}}
const offStore=f=>({id:f.id,name:f.name,kcalPer100:f.kcalPer100,unit:f.unit,mac:f.mac,imgUrl:f.imgUrl,portions:f.portions,icon:f.icon,src:'off'});
async function offSearch(q,signal){const u='https://world.openfoodfacts.org/cgi/search.pl?'+new URLSearchParams({search_terms:q,search_simple:1,action:'process',json:1,page_size:24,sort_by:'unique_scans_n',fields:OFF_F});
  const r=await fetch(u,{signal});if(!r.ok)throw new Error('HTTP '+r.status);const j=await r.json();return(j.products||[]).map(offFood).filter(Boolean)}
async function offCode(code){const r=await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${OFF_F}`);if(r.status===404)return null;if(!r.ok)throw new Error('HTTP '+r.status);const j=await r.json();return j.status===1||j.product?offFood({...j.product,code}):null}
function saveOffFood(f){if(!f||!f.off)return;if((settings.customFoods||[]).some(x=>x&&x.id===f.id))return;run(setS(s=>{if(!s.customFoods.some(x=>x&&x.id===f.id))s.customFoods.push(offStore(f));return s},s=>s.customFoods.some(x=>x&&x.id===f.id)),null)}
/* ---------- voice (web browsers with SpeechRecognition) ---------- */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
function micBtn(id){return SR?`<button class="sb mic" id="${id}" aria-label="Spune cu vocea"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>`:''}
function listen(btn,onText){if(!SR||!btn)return;btn.onclick=()=>{let rec;try{rec=new SR()}catch(e){return toast('Recunoașterea vocală nu e disponibilă')}rec.lang='ro-RO';rec.interimResults=true;rec.maxAlternatives=1;
  btn.classList.add('rec');rec.onresult=e=>{let t='';for(const r of e.results)t+=r[0].transcript;onText(t.trim(),e.results[e.results.length-1].isFinal)};rec.onerror=e=>{btn.classList.remove('rec');if(e.error==='not-allowed')toast('Permite accesul la microfon')};rec.onend=()=>btn.classList.remove('rec');try{rec.start()}catch(e){btn.classList.remove('rec')}}}
/* ---------- barcode scanner (camera + BarcodeDetector) ---------- */
function openScan(){
  if(!db)return toast('Baza de date nu este încă disponibilă');selMeal=selMeal||defMeal();
  const canCam=WEB&&!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia)&&'BarcodeDetector' in window;
  openSheet(`<h3>Scanează codul de bare</h3>${canCam?'<div class="photo" style="aspect-ratio:4/3;position:relative"><video id="scV" playsinline muted style="width:100%;height:100%;object-fit:cover"></video><div class="scanbox"></div></div><p class="hint" id="scSt">Ține codul în cadru…</p>':'<p class="hint">Camera pentru coduri de bare nu e disponibilă în acest browser. Scrie cifrele de sub codul de bare.</p>'}
  <label for="scCode">Cod de bare (cifre)</label><div style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px"><input class="inp num" id="scCode" inputmode="numeric" autocomplete="off" placeholder="ex: 5941234567890"><button class="btn" id="scGo" style="width:auto">Caută</button></div>
  <p class="hint">Date despre produse: Open Food Facts (bază gratuită, completată de voluntari).</p><div class="acts"><button class="btn s" id="scBack">Înapoi</button></div>`);
  let stream=null,stop=false;sheetCleanup=()=>{stop=true;if(stream)stream.getTracks().forEach(t=>t.stop())};
  const lookup=async code=>{code=String(code).replace(/\D/g,'');if(code.length<6)return toast('Cod prea scurt');if($('scSt'))$('scSt').textContent='Caut produsul '+code+'…';
    try{const f=await offCode(code);if(!f){if($('scSt'))$('scSt').textContent='Produsul '+code+' nu e în baza Open Food Facts. Îl poți adăuga manual.';toast('Produs negăsit');return}addForm(f)}
    catch(e){toast('Nu pot căuta produsul (internet?)')}};
  $('scGo').onclick=()=>lookup($('scCode').value);$('scBack').onclick=openAdd;
  if(canCam)(async()=>{try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});if(stop){stream.getTracks().forEach(t=>t.stop());return}const v=$('scV');v.srcObject=stream;await v.play();
      const det=new BarcodeDetector({formats:['ean_13','ean_8','upc_a','upc_e']});
      while(!stop){try{const r=await det.detect(v);if(r&&r[0]&&r[0].rawValue){stop=true;navigator.vibrate&&navigator.vibrate(60);stream.getTracks().forEach(t=>t.stop());lookup(r[0].rawValue);break}}catch(e){}await new Promise(x=>setTimeout(x,250))}}
    catch(e){if($('scSt'))$('scSt').textContent='Nu pot porni camera. Permite accesul la cameră sau scrie codul.'}})();
}
/* ---------- water ---------- */
const GL=250;
function updWater(date,delta,abs){let want=null;return enqueue(()=>mutate(dayPath(date),b=>{const o=b||{};o.date=date;if(!Array.isArray(o.items))o.items=[];const cur0=+o.water||0;want=Math.max(0,Math.min(10000,abs!=null?abs:cur0+delta));o.water=want;return o},c=>c&&+c.water===want))}
function renderWater(){const el=$('waterCard');if(!el)return;const w=+((days[cur]||{}).water)||0,tg=+settings.waterTarget||2000,n=Math.max(4,Math.min(12,Math.round(tg/GL))),full=Math.floor(w/GL);
  el.innerHTML=`<div class="ch"><b>Apă</b><span class="num">${fmtN(w)} / ${fmtN(tg)} ml</span></div><div class="glasses">${Array.from({length:n},(_,i)=>`<button class="gl${i<full?' on':''}" data-g="${i}" aria-label="${(i+1)*GL} ml">${glassSvg}</button>`).join('')}</div>
  <div class="row2" style="margin-top:6px"><button class="sb" data-wd="-${GL}" aria-label="Scade un pahar (${GL} ml)" style="font-size:22px">−</button><button class="sb" data-wd="${GL}" aria-label="Adaugă un pahar (${GL} ml)" style="font-size:22px">+</button></div>`}
const glassSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h14l-2 18H7z" fill="none" stroke="currentColor" stroke-width="1.6"/><path class="wf" d="M6.2 9h11.6l-1.4 11.2H7.6z"/></svg>';
$('waterCard').addEventListener('click',e=>{const g=e.target.closest('[data-g]'),d=e.target.closest('[data-wd]');const w=+((days[cur]||{}).water)||0;
  if(g){const v=(+g.dataset.g+1)*GL;run(updWater(cur,0,v===w?v-GL:v))}else if(d)run(updWater(cur,+d.dataset.wd))});
/* ---------- fasting ---------- */
let fasting={active:null,sessions:[]};
const fmtDur=ms=>{const m=Math.max(0,Math.floor(ms/60000));return Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')+' min'};
function setFast(fn,verify){return enqueue(()=>mutate('fasting/main',b=>{const o=b||{};if(!Array.isArray(o.sessions))o.sessions=[];if(!('active' in o))o.active=null;return fn(o)},c=>verify(c||{})))}
function renderFast(){const el=$('fastCard');if(!el)return;const a=fasting.active;
  if(a&&a.start){const el0=Date.now()-Date.parse(a.start),goal=(+a.goalH||16)*3600000,pct=Math.min(100,el0/goal*100);
    el.innerHTML=`<div class="ch"><b>Post</b><span class="num">${fmtN(+a.goalH||16)} h</span></div><div class="big3 num" id="fastT">${fmtDur(el0)}</div><div class="pbar"><i style="width:${pct}%"></i></div>
    <p class="hint" style="margin:4px 0 6px">${pct>=100?'Obiectiv atins! ':''}Început: ${esc(hm(a.start))}${pct<100?' · rămas '+fmtDur(goal-el0):''}</p><button class="sb" id="fastStop" style="width:100%">Oprește postul</button>`}
  else{const last=(fasting.sessions||[]).slice(-1)[0];
    el.innerHTML=`<div class="ch"><b>Post</b><span class="hint" style="margin:0">${last?'ultimul: '+fmtDur(Date.parse(last.end)-Date.parse(last.start)):'inactiv'}</span></div>
    <div class="chips" id="fastG" style="gap:6px;margin:6px 0">${[12,14,16,18].map(h=>`<button class="chip num" data-h="${h}" aria-pressed="${h===(+settings.fastGoal||16)}" style="min-height:44px;padding:0 10px">${h}:${24-h}</button>`).join('')}</div>
    <button class="sb" id="fastStart" style="width:100%">Începe postul</button>`}}
$('fastCard').addEventListener('click',e=>{const g=e.target.closest('[data-h]');
  if(g){const h=+g.dataset.h;run(setS(s=>{s.fastGoal=h;return s},s=>s.fastGoal===h))}
  if(e.target.closest('#fastStart')){const start=nowISO(),h=+settings.fastGoal||16;run(setFast(o=>{o.active={start,goalH:h};return o},c=>c.active&&c.active.start===start),'Post început ('+h+' h)')}
  if(e.target.closest('#fastStop')){const a=fasting.active;if(!a)return;const end=nowISO();run(setFast(o=>{if(o.active)o.sessions=[...o.sessions,{start:o.active.start,end,goalH:o.active.goalH}].slice(-200);o.active=null;return o},c=>!c.active),'Post oprit: '+fmtDur(Date.parse(end)-Date.parse(a.start)))}});
setInterval(()=>{const a=fasting.active,t=$('fastT');if(a&&t&&!$('v-day').hidden)renderFast()},30000);
/* ---------- weight ---------- */
let weights=[];
function renderWeight(){const svg=$('wSvg');if(!svg)return;const es=weights.slice().sort((a,b)=>a.date.localeCompare(b.date)).slice(-120);const last=es[es.length-1];
  if(document.activeElement!==$('wIn'))$('wIn').placeholder=last?String(last.kg):'ex: 82,5';
  const h=settings.profile&&+settings.profile.heightCm;const m30=es.filter(e=>e.date>=addDays(today(),-30));
  $('wInfo').textContent=last?`Ultima: ${fmtQ(last.kg)} kg (${last.date.split('-').reverse().join('.')})`+(m30.length>1?` · 30 de zile: ${m30[m30.length-1].kg-m30[0].kg>0?'+':''}${fmtQ(Math.round((m30[m30.length-1].kg-m30[0].kg)*10)/10)} kg`:'')+(h?` · IMC ${fmtQ(Math.round(last.kg/((h/100)**2)*10)/10)}`:''):'Adaugă greutatea ca să vezi evoluția.';
  const draw=()=>{const W=svg.clientWidth,H=svg.clientHeight;if(!W||es.length<2){svg.innerHTML=es.length===1?`<text x="50%" y="50%" text-anchor="middle" fill="currentColor" font-size="14">${fmtQ(es[0].kg)} kg</text>`:'';return}
    const ks=es.map(e=>+e.kg),mn=Math.min(...ks)-0.5,mx=Math.max(...ks)+0.5,t0=Date.parse(es[0].date),t1=Date.parse(last.date)||t0+1,P=28;
    const X=d=>P+(Date.parse(d)-t0)/Math.max(1,t1-t0)*(W-P-12),Y=k=>10+(mx-k)/(mx-mn)*(H-34);
    const pts=es.map(e=>`${X(e.date).toFixed(1)},${Y(+e.kg).toFixed(1)}`).join(' ');
    svg.innerHTML=`<g fill="var(--mut)" font-size="11">${[mx-0.5,(mx+mn)/2,mn+0.5].map(k=>`<text x="2" y="${Y(k)+4}">${fmtQ(Math.round(k*10)/10)}</text><line x1="${P}" x2="${W}" y1="${Y(k)}" y2="${Y(k)}" stroke="var(--line)"/>`).join('')}
      <text x="${P}" y="${H-4}">${esc(es[0].date.slice(5).split('-').reverse().join('.'))}</text><text x="${W-4}" y="${H-4}" text-anchor="end">${esc(last.date.slice(5).split('-').reverse().join('.'))}</text></g>
      <polyline points="${pts}" fill="none" stroke="var(--acc)" stroke-width="2.5" stroke-linejoin="round"/>${es.map(e=>`<circle cx="${X(e.date)}" cy="${Y(+e.kg)}" r="3" fill="var(--acc)"/>`).join('')}`};
  draw();if(!svg._ro){svg._ro=new ResizeObserver(draw);svg._ro.observe(svg)}else svg._draw=draw}
$('wAdd').onclick=()=>{const kg=Math.round(numv('wIn')*10)/10;if(!(kg>=25&&kg<=350))return toast('Greutate invalidă');const date=cur>today()?today():cur;
  run(enqueue(()=>mutate('weights/main',b=>{const o=b||{};const es=(Array.isArray(o.entries)?o.entries:[]).filter(e=>e&&e.date!==date);es.push({date,kg});o.entries=es.sort((a,b)=>a.date.localeCompare(b.date)).slice(-1500);return o},c=>c&&(c.entries||[]).some(e=>e.date===date&&e.kg===kg))),'Greutate salvată: '+fmtQ(kg)+' kg');
  if(settings.profile&&date===today())run(setS(s=>{if(s.profile)s.profile.weightKg=kg;return s},()=>true),null);$('wIn').value=''};
/* ---------- habits (last 30 days) ---------- */
function renderHabits(){const el=$('habits');if(!el)return;const t=today(),ds=[];for(let i=29;i>=0;i--)ds.push(addDays(t,-i));
  const logged=ds.filter(d=>itemsOf(days[d]).length);if(logged.length<3){el.innerHTML='<li style="border:0"><div class="empty">Ai nevoie de cel puțin 3 zile înregistrate pentru analiză.</div></li>';return}
  const mealOf=i=>MN[i.meal]?i.meal:mealFor(hourOf(i.t));const per={};let first=[],lastT=[],snacks=0,bf=0,water=[];
  for(const d of logged){const its=dayItems(d);its.forEach(i=>{const m=mealOf(i);per[m]=(per[m]||0)+(+i.kcal||0)});if(its.some(i=>mealOf(i)==='mic-dejun'))bf++;snacks+=its.filter(i=>mealOf(i)==='gustare').length;
    const hs=its.map(i=>{const x=new Date(i.t);return isNaN(x)?null:+new Intl.DateTimeFormat('en-GB',{timeZone:TZ,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(x).split(':').reduce((a,b,j)=>j?a+ +b/60:+b,0)}).filter(x=>x!=null);
    if(hs.length){first.push(Math.min(...hs));lastT.push(Math.max(...hs))}if(+(days[d]||{}).water)water.push(+days[d].water)}
  const avg=a=>a.reduce((x,y)=>x+y,0)/Math.max(1,a.length),hh=x=>{const m=Math.round(x*60);return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
  const tot=Object.values(per).reduce((a,b)=>a+b,0)||1,top=Object.entries(per).sort((a,b)=>b[1]-a[1])[0];
  const rows=[['Zile înregistrate',`${logged.length} din 30`],['Media pe zi',`${fmtN(avg(logged.map(d=>sum(itemsOf(days[d])))))} kcal`],['Mic dejun',`${Math.round(bf/logged.length*100)}% din zile`],
    ['Prima masă (medie)',first.length?hh(avg(first)):'–'],['Ultima masă (medie)',lastT.length?hh(avg(lastT)):'–'],['Fereastra de mâncat',first.length?fmtQ(Math.round((avg(lastT)-avg(first))*10)/10)+' h':'–'],
    ['Gustări pe zi',fmtQ(Math.round(snacks/logged.length*10)/10)],['Cele mai multe calorii',top?`${MN[top[0]]} (${Math.round(top[1]/tot*100)}%)`:'–'],['Apă (medie)',water.length?fmtN(avg(water))+' ml':'–'],
    ['Posturi încheiate (30 zile)',String((fasting.sessions||[]).filter(s=>s.end>=addDays(t,-30)).length)]];
  el.innerHTML=rows.map(([a,b])=>`<li><div class="it" style="grid-template-columns:minmax(0,1fr) auto;min-height:48px"><span class="n" style="align-self:center">${a}</span><span class="k num" style="grid-row:auto">${esc(b)}</span></div></li>`).join('')}
/* ---------- reminders ---------- */
const RM_DEF={on:true,water:false,times:{'mic-dejun':'09:00','pranz':'13:30','cina':'19:30'}};
const rmCfg=()=>{const r=settings.reminders||{};return{...RM_DEF,...r,times:{...RM_DEF.times,...(r.times||{})}}};
const hmNow=()=>new Intl.DateTimeFormat('en-GB',{timeZone:TZ,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date());
function missingMeal(){if(cur!==today())return null;const r=rmCfg();if(!r.on)return null;const its=dayItems(cur),now=hmNow();
  for(const[k]of MEALS){if(k==='gustare')continue;const t=r.times[k];if(!t)continue;const[h,m]=t.split(':').map(Number);const late=String(h+(m+30>=60?1:0)).padStart(2,'0')+':'+String((m+30)%60).padStart(2,'0');
    if(now>=late&&!its.some(i=>(MN[i.meal]?i.meal:mealFor(hourOf(i.t)))===k))return k}return null}
function renderRemind(){const el=$('remind');if(!el)return;const k=missingMeal();if(!k){el.hidden=true;return}el.hidden=false;el.innerHTML=`Ai uitat să înregistrezi <b>${MN[k].toLowerCase()}</b>? <button class="chip" id="rmAdd" style="min-height:44px;margin-left:6px">Adaugă</button>`}
$('remind').addEventListener('click',e=>{if(e.target.closest('#rmAdd')){selMeal=missingMeal()||defMeal();openAdd()}});
function notify(title,body,tag){try{if(!('Notification' in window)||Notification.permission!=='granted')return;const o={body,tag,icon:'icon-192.png',badge:'icon-192.png'};
  if(navigator.serviceWorker&&navigator.serviceWorker.controller)navigator.serviceWorker.ready.then(r=>r.showNotification(title,o));else new Notification(title,o)}catch(e){}}
setInterval(()=>{if(!WEB||!loaded)return;const r=rmCfg();if(!r.on&&!r.water)return;const now=hmNow(),d=today(),key='dc-nt-'+d;let done={};try{done=JSON.parse(localStorage.getItem(key)||'{}')}catch(e){}
  const save=()=>{try{localStorage.setItem(key,JSON.stringify(done))}catch(e){}};
  if(r.on)for(const[k,l]of MEALS){const t=r.times[k];if(!t||done[k]||now<t)continue;done[k]=1;save();if(!itemsOf(days[d]).some(i=>(MN[i.meal]?i.meal:mealFor(hourOf(i.t)))===k))notify(`${l}`,`Ai mâncat? Înregistrează ${l.toLowerCase()} în Daily Calories.`,'meal-'+k)}
  if(r.water){const h=+now.slice(0,2);if(h>=9&&h<=21&&h%2===1&&!done['w'+h]){done['w'+h]=1;save();const w=+((days[d]||{}).water)||0,tg=+settings.waterTarget||2000;if(w<tg*(h-8)/13)notify('Apă','E timpul pentru un pahar de apă.','water')}}
  renderRemind()},60000);
/* ---------- meal plans & recipes (AI) ---------- */
let plan=null;
const planCard=(m,addKey)=>`<div class="pcard"><div class="ch"><b>${esc(m.name)}</b><span class="num">${fmtN(m.kcal)} kcal</span></div>
  <p class="npv num" style="margin:2px 0 6px">${MN[m.meal]?esc(MN[m.meal])+' · ':''}${['c','f','p'].map(k=>mbadge(k)+' '+fmtQ(r1(m[k]))+' g').join(' &nbsp; ')}</p>
  ${Array.isArray(m.ingredients)&&m.ingredients.length?`<p class="hint" style="margin:0"><b>Ingrediente:</b> ${m.ingredients.slice(0,12).map(i=>esc(typeof i==='string'?i:`${i.name||''} ${i.qty!=null?fmtQ(i.qty):''} ${i.unit||''}`.trim())).join(', ')}</p>`:''}
  ${Array.isArray(m.steps)&&m.steps.length?`<details><summary class="hint" style="min-height:32px;cursor:pointer">Mod de preparare</summary><ol class="hint" style="margin:4px 0;padding-left:20px">${m.steps.slice(0,8).map(s=>`<li>${esc(s)}</li>`).join('')}</ol></details>`:''}
  <button class="sb" data-pa="${addKey}" style="width:100%;margin-top:6px">+ Adaugă în jurnal (${esc(longDate(cur).split(',')[0])})</button></div>`;
function normMeal(m){return m&&typeof m==='object'?{meal:MN[m.meal]?m.meal:'pranz',name:String(m.name||'Masă').slice(0,80),kcal:Math.max(0,Math.round(+m.kcal||0)),c:r1(m.c),f:r1(m.f),p:r1(m.p),
  ingredients:Array.isArray(m.ingredients)?m.ingredients.slice(0,15):[],steps:Array.isArray(m.steps)?m.steps.map(String).slice(0,8):[]}:null}
function renderPlan(){const o=$('plOut');if(!o)return;if(!plan||!Array.isArray(plan.days)||!plan.days.length){o.innerHTML='';return}
  o.innerHTML=`<p class="hint">Plan creat ${esc(String(plan.created||'').slice(0,10).split('-').reverse().join('.'))} · țintă ${fmtN(plan.target)} kcal/zi</p>`+plan.days.map((d,di)=>`<details${di===0?' open':''} class="pday"><summary><b>Ziua ${di+1}</b> <span class="num hint" style="margin:0">${fmtN((d.meals||[]).reduce((a,m)=>a+(+m.kcal||0),0))} kcal</span></summary>${(d.meals||[]).map((m,mi)=>planCard(m,`p:${di}:${mi}`)).join('')}</details>`).join('')}
function addPlanned(m){if(!m)return;const it={id:newId(),name:m.name,quantity:1,unit:'buc',portion:'1 porție',kcal:Math.round(+m.kcal||0),t:nowISO(),meal:m.meal,icon:guessIcon(m.name),ai:true};
  if(['c','f','p'].some(k=>m[k]!=null))it.nutr={c:r1(m.c),f:r1(m.f),p:r1(m.p),fi:r1(m.fi)};const d=cur;run(addItem(d,it)).then(ok=>ok&&toast('Adăugat: '+m.name,'Anulează',()=>run(delItem(d,it.id),'Anulat')))}
let rcLast=null;
async function aiCall(btn,stateEl,prompt,big){if(!sample){stateEl.innerHTML='<p class="hint">Ai nevoie de un motor AI (Setări → Motoare AI).</p>';return null}
  btn.disabled=true;const ctl=new AbortController();const t0=Date.now();stateEl.innerHTML=`<div class="spin"><i></i><span>Generez… <b class="num" id="aiSec">0 s</b></span><button class="sb" id="aiStop" style="margin-left:auto">Oprește</button></div>`;
  $('aiStop').onclick=()=>ctl.abort();const tk=setInterval(()=>{const e=$('aiSec');if(e)e.textContent=Math.round((Date.now()-t0)/1000)+' s'},500);
  try{const r=await sample.json(prompt,{signal:ctl.signal,modelTier:big?'default':'quick',long:true});stateEl.innerHTML='';return r}
  catch(e){const c=e&&e.code;stateEl.innerHTML=c==='cancelled'?'':`<p class="hint">${c==='no_key'?'Conectează un motor AI în Setări → Motoare AI.':c==='rate_limited'?'Limită atinsă la furnizorul AI. Încearcă mai târziu.':'Nu a reușit: '+esc(String(e&&e.message||'eroare').slice(0,140))}</p>`;return null}
  finally{clearInterval(tk);btn.disabled=false}}
const plN=()=>+(($('plDays').querySelector('[aria-pressed=true]')||{}).dataset||{}).n||1;
$('plDays').onclick=e=>{const b=e.target.closest('[data-n]');if(b)$('plDays').querySelectorAll('[data-n]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))};
$('plGen').onclick=async()=>{const n=plN(),tg=+settings.dailyTarget||2000,pref=$('plPref').value.trim().slice(0,400);
  const r=await aiCall($('plGen'),$('plState'),`Creează un plan de mese pentru ${n} ${n===1?'zi':'zile'}, pentru o persoană din România, cu aproximativ ${tg} kcal pe zi (±5%).
Fiecare zi are 4 mese: mic-dejun, pranz, cina, gustare. Folosește alimente obișnuite în România, ușor de găsit, rețete simple.
${pref?'Preferințe și restricții: """'+pref+'"""':''}
Pentru fiecare masă: name (scurt, în română), meal (mic-dejun|pranz|cina|gustare), kcal (întreg), c, f, p (grame carbohidrați, grăsimi, proteine), ingredients (max 6 obiecte {name, qty, unit} cu unit g|ml|buc), steps (max 4 pași scurți).
Răspunde DOAR cu JSON: {"days":[{"meals":[{"meal":"mic-dejun","name":"Omletă cu legume","kcal":420,"c":12,"f":28,"p":30,"ingredients":[{"name":"ouă","qty":3,"unit":"buc"}],"steps":["Bate ouăle."]}]}]}`,n>1);
  if(!r)return;const ds=(Array.isArray(r.days)?r.days:[]).slice(0,7).map(d=>({meals:(Array.isArray(d&&d.meals)?d.meals:[]).map(normMeal).filter(Boolean).slice(0,6)})).filter(d=>d.meals.length);
  if(!ds.length){$('plState').innerHTML='<p class="hint">Răspunsul nu a conținut un plan. Încearcă din nou.</p>';return}
  plan={created:new Date().toISOString(),target:tg,pref,days:ds};renderPlan();run(enqueue(()=>mutate('plans/current',()=>JSON.parse(JSON.stringify(plan)),c=>!!c&&c.created===plan.created)),'Plan salvat')};
$('rcGen').onclick=async()=>{const ing=$('rcIn').value.trim().slice(0,400);if(!ing)return toast('Scrie ce ingrediente ai');
  const r=await aiCall($('rcGen'),$('rcOut'),`Propune o rețetă simplă, românească sau de zi cu zi, folosind în principal aceste ingrediente: """${ing}""". Poți adăuga doar condimente, ulei, sare.
Dă valorile pentru O porție. Răspunde DOAR cu JSON: {"meal":"pranz","name":"...","kcal":0,"c":0,"f":0,"p":0,"servings":2,"ingredients":[{"name":"...","qty":0,"unit":"g"}],"steps":["..."]}`,false);
  if(!r)return;rcLast=normMeal(r);if(!rcLast)return;$('rcOut').innerHTML=planCard(rcLast,'r')+(r.servings?`<p class="hint">Cantitățile sunt pentru ${esc(String(r.servings))} ${+r.servings===1?'porție':'porții'}; valorile sunt per porție.</p>`:'')};
document.addEventListener('click',e=>{const b=e.target.closest('[data-pa]');if(!b)return;const k=b.dataset.pa;if(k==='r')return addPlanned(rcLast);const[,di,mi]=k.split(':').map(Number);addPlanned(plan&&plan.days[di]&&plan.days[di].meals[mi])});
listen(document.getElementById('plMic'),(t)=>{$('plPref').value=t});listen(document.getElementById('rcMic'),(t)=>{$('rcIn').value=t});
/* ---------- settings: water target & reminders ---------- */
function renderExtraSet(){if(document.activeElement!==$('wTarget'))$('wTarget').value=+settings.waterTarget||2000;const r=rmCfg();
  if(!document.activeElement||!document.activeElement.closest('#rmBox')){$('rmOn').checked=!!r.on;$('rmW').checked=!!r.water;$('rmB').value=r.times['mic-dejun'];$('rmL').value=r.times.pranz;$('rmD').value=r.times.cina}
  $('rmPerm').hidden=!WEB||!('Notification' in window)||Notification.permission==='granted';$('rmWebOnly').hidden=WEB}
$('wTargetSave').onclick=()=>{const v=Math.round(numv('wTarget'));if(!(v>=500&&v<=6000))return toast('Între 500 și 6000 ml');run(setS(s=>{s.waterTarget=v;return s},s=>s.waterTarget===v),'Țintă apă: '+fmtN(v)+' ml')};
$('rmSave').onclick=()=>{const r={on:$('rmOn').checked,water:$('rmW').checked,times:{'mic-dejun':$('rmB').value||'09:00',pranz:$('rmL').value||'13:30',cina:$('rmD').value||'19:30'}};
  run(setS(s=>{s.reminders=r;return s},s=>JSON.stringify(s.reminders)===JSON.stringify(r)),'Mementouri salvate')};
$('rmPerm').onclick=async()=>{try{const p=await Notification.requestPermission();toast(p==='granted'?'Notificări permise':'Notificările sunt blocate din setările telefonului');renderExtraSet();if(p==='granted')notify('Daily Calories','Notificările funcționează.','test')}catch(e){toast('Notificările nu sunt disponibile')}};
