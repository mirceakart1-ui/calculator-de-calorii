/* Daily Calories — local settings: AI engine, backup, install */
{
const $=id=>document.getElementById(id);const D=window.DC;
const say=m=>{const t=$('toast');t.textContent=m;t.hidden=false;clearTimeout(say.t);say.t=setTimeout(()=>t.hidden=true,2600)};
/* AI engines (all three) */
let opened=null;
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&opened){const c=document.querySelector(`#aiCards [data-p="${opened}"]`);if(c){c.querySelector('[data-tip]').hidden=false;c.scrollIntoView({block:'center',behavior:'smooth'})}opened=null}});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function cards(){const c=D.cfg();$('aiCards').innerHTML=Object.entries(D.PROV).map(([p,P])=>{const k=c.keys[p]||{};return `<div class="est" data-p="${p}" style="margin-top:12px">
  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b>${esc(P.name)}</b><span class="hint" data-st style="margin:0">${k.key?'conectat'+((k.more||[]).length?' · '+(1+(k.more||[]).length)+' chei':''):'neconectat'}</span></div>
  <div class="row2" style="margin-top:10px"><button class="btn" data-get>${P.login?'Conectează-te ↗':'Obține cheia ↗'}</button><button class="btn s" data-paste>Lipește cheia</button></div>
  <div data-more>${(k.more||[]).map((x,i)=>`<div style="display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:6px;align-items:center;margin-top:8px"><span class="hint num" style="margin:0">Cheia ${i+2}: ${esc(mask(x))} <span data-xs="${i}"></span></span><button class="sb" data-xt="${i}">Testează</button><button class="sb" data-xd="${i}" aria-label="Șterge cheia ${i+2}">✕</button></div>`).join('')}</div>
  <button class="sb" data-addk style="margin-top:8px;width:100%"${k.key?'':' hidden'}>+ Adaugă altă cheie (alt cont)</button>
  <p class="hint" data-tip hidden style="font-weight:600;color:var(--acc)">Ai copiat cheia? Apasă „Lipește cheia”.</p>
  <p class="hint">${esc(P.how)}</p>
  <details style="margin-top:6px"><summary class="hint" style="cursor:pointer;min-height:32px">Introducere manuală și model</summary>
  <label>Cheie API</label><div style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px"><input class="inp" data-k type="password" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(k.key||'')}" aria-label="Cheie API ${esc(P.name)}"><button class="sb" data-show>Arată</button></div>
  <label>Model (opțional)</label><input class="inp" data-m ${P.models?`list="dl-${p}"`:''} autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${esc(P.model)}" value="${esc(k.model||'')}" aria-label="Model ${esc(P.name)}">${P.models?`<datalist id="dl-${p}">${P.models.map(m=>`<option value="${esc(m)}">`).join('')}</datalist><p class="hint">Exemple: ${P.models.map(esc).join(', ')}. Lista completă: openrouter.ai/models</p>`:''}
  <div class="row2" style="margin-top:10px"><button class="btn s" data-test>Testează</button><button class="btn s" data-clear>Deconectează</button></div></details></div>`}).join('');
  $('aiFb').checked=c.fallback!==false;actives(c.active);state()}
const mask=k=>k.length>12?k.slice(0,6)+'…'+k.slice(-4):'…';
function read(){const c=D.cfg();const keys={};document.querySelectorAll('#aiCards [data-p]').forEach(el=>{const p=el.dataset.p,key=el.querySelector('[data-k]').value.trim(),model=el.querySelector('[data-m]').value.trim(),more=((c.keys[p]||{}).more||[]).filter(x=>x&&x!==key);
  if(key)keys[p]={key,model,more};else if(more.length)keys[p]={key:more[0],model,more:more.slice(1)}});
  return{active:$('aiActive').value||c.active,fallback:$('aiFb').checked,keys}}
function actives(sel){const keys=[...document.querySelectorAll('#aiCards [data-p]')].filter(el=>el.querySelector('[data-k]').value.trim()).map(el=>el.dataset.p);
  $('aiActive').innerHTML=keys.length?keys.map(p=>`<option value="${p}"${p===sel?' selected':''}>${esc(D.PROV[p].name)}</option>`).join(''):'<option value="">— conectează un motor mai sus —</option>'}
function state(){const c=D.cfg(),o=D.order(c);$('aiState').textContent=o.length?'Activ: '+o.map((p,i)=>(i?'apoi ':'')+D.PROV[p].name).join(', '):'Niciun motor AI conectat. Estimarea din poză și din descriere este oprită.'}
$('aiCards').addEventListener('input',e=>{if(e.target.matches('[data-k]')){actives($('aiActive').value);const st=e.target.closest('[data-p]').querySelector('[data-st]');st.style.color='';st.textContent=e.target.value.trim()?'conectat (netestat)':'neconectat';e.target.closest('[data-p]').querySelector('[data-addk]').hidden=!e.target.value.trim()}});
$('aiCards').addEventListener('click',async e=>{const card=e.target.closest('[data-p]');if(!card)return;const p=card.dataset.p,inp=card.querySelector('[data-k]'),stEl=card.querySelector('[data-st]');
  if(e.target.closest('[data-get]')&&D.PROV[p].login){await orLogin();return}
  if(e.target.closest('[data-get]')){opened=p;const w=window.open(D.PROV[p].keyUrl,'dc-key','popup,width=520,height=760');if(!w)location.href=D.PROV[p].keyUrl;card.querySelector('[data-tip]').hidden=false;return}
  if(e.target.closest('[data-paste]')){let t='';try{t=(await navigator.clipboard.readText()||'').trim()}catch(err){}
    if(!t){const d=card.querySelector('details');d.open=true;inp.focus();return say('Nu pot citi clipboard-ul. Ține apăsat în câmpul Cheie API → Lipire, apoi Testează.')}
    const who=Object.keys(D.PROV).find(q=>D.PROV[q].re.test(t));
    if(!who&&!/^[\x21-\x7e]{20,}$/.test(t))return say('Textul copiat nu pare o cheie API. Copiază din nou cheia.');
    const target=who?document.querySelector(`#aiCards [data-p="${who}"]`):card;
    if(who&&who!==p)say('Cheia este pentru '+D.PROV[who].name+' — am pus-o acolo.');
    const tp=target.dataset.p,c0=D.cfg(),cur=c0.keys[tp]||{};
    if(t===cur.key||(cur.more||[]).includes(t))return say('Cheia aceasta este deja salvată.');
    if(cur.key&&target.querySelector('[data-k]').value.trim()){cur.more=[...(cur.more||[]),t];c0.keys[tp]=cur;D.saveCfg(c0);cards();
      const i=cur.more.length-1;say('Adăugată ca cheia '+(i+2)+' pentru '+D.PROV[tp].name);document.querySelector(`#aiCards [data-p="${tp}"] [data-xt="${i}"]`).click();return}
    target.querySelector('[data-k]').value=t;target.querySelector('[data-tip]').hidden=true;actives($('aiActive').value||who||p);
    target.querySelector('[data-test]').click();return}
  if(e.target.closest('[data-addk]')){card.querySelector('[data-paste]').click();return}
  const xt=e.target.closest('[data-xt]'),xd=e.target.closest('[data-xd]');
  if(xd){const c=D.cfg();const k=c.keys[p]||{};k.more=(k.more||[]).filter((_,i)=>i!==+xd.dataset.xd);c.keys[p]=k;D.saveCfg(c);cards();return say('Cheie ștearsă')}
  if(xt){const c=D.cfg();const key=((c.keys[p]||{}).more||[])[+xt.dataset.xt];const st=card.querySelector(`[data-xs="${xt.dataset.xt}"]`);if(!key)return;xt.disabled=true;st.textContent='· se testează…';st.style.color='';
    try{await D.ask('Răspunde doar cu JSON: {"ok":true}',{only:p,key});st.textContent='· funcționează';st.style.color='var(--ok)'}
    catch(err){st.textContent='· '+(err&&err.code==='bad_key'?'cheie respinsă':err&&err.code==='rate_limited'?'limită/credit epuizat':err&&err.code==='network'?'fără conexiune':'eroare');st.style.color='var(--bad)'}
    finally{xt.disabled=false}return}
  if(e.target.closest('[data-show]')){inp.type=inp.type==='password'?'text':'password';e.target.textContent=inp.type==='password'?'Arată':'Ascunde'}
  if(e.target.closest('[data-clear]')){inp.value='';card.querySelector('[data-m]').value='';const c=read();D.saveCfg(c);actives(c.active);state();stEl.textContent='neconectat';say(D.PROV[p].name+' deconectat')}
  if(e.target.closest('[data-test]')){const key=inp.value.trim();if(!key)return say('Lipește cheia API');const b=e.target.closest('[data-test]');b.disabled=true;card.querySelector('details').open=false;stEl.textContent='se testează…';
    const old=D.cfg();const c=read();c.keys[p]={key,model:card.querySelector('[data-m]').value.trim()};D.saveCfg(c);
    try{await D.ask('Răspunde doar cu JSON: {"ok":true}',{only:p,key});stEl.textContent='funcționează';stEl.style.color='var(--ok)';card.querySelector('[data-addk]').hidden=false;const had=D.order(old).length;actives(had?($('aiActive').value||p):p);D.saveCfg(read());state();say(D.PROV[p].name+' conectat și salvat')}
    catch(err){D.saveCfg(old);stEl.textContent='eroare: '+(err&&err.code==='bad_key'?'cheie respinsă':err&&err.code==='bad_request'?'model invalid':err&&err.code==='network'?'fără conexiune':err&&err.code==='rate_limited'?'limită/credit epuizat':'nu răspunde');stEl.style.color='var(--bad)'}
    finally{b.disabled=false}}});
$('aiSave').onclick=()=>{const c=read();if(c.active&&!c.keys[c.active])c.active=Object.keys(c.keys)[0]||'';D.saveCfg(c)?say(Object.keys(c.keys).length?'Motoare salvate':'Toate motoarele deconectate'):say('Nu s-a putut salva');actives(c.active);state()};
/* OpenRouter login (OAuth PKCE) */
const b64u=buf=>btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const back=()=>location.origin+location.pathname;
async function orLogin(){const a=new Uint8Array(48);crypto.getRandomValues(a);const ver=b64u(a);const st=b64u(crypto.getRandomValues(new Uint8Array(12)));
  const ch=b64u(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ver)));
  try{localStorage.setItem('dc-or',JSON.stringify({ver,st,t:Date.now()}))}catch(e){return say('Browserul nu permite salvarea; folosește Lipește cheia.')}
  location.href='https://openrouter.ai/auth?'+new URLSearchParams({callback_url:back(),code_challenge:ch,code_challenge_method:'S256',state:st,key_label:'Daily Calories'})}
(async()=>{const q=new URLSearchParams(location.search);const code=q.get('code');if(!code)return;
  let pend=null;try{pend=JSON.parse(localStorage.getItem('dc-or')||'null')}catch(e){}
  history.replaceState(null,'',back()+location.hash);
  if(!pend||(q.get('state')&&q.get('state')!==pend.st))return say('Conectarea OpenRouter nu a putut fi verificată. Încearcă din nou.');
  try{const r=await fetch('https://openrouter.ai/api/v1/auth/keys',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({code,code_verifier:pend.ver,code_challenge_method:'S256'})});
    const j=await r.json().catch(()=>({}));if(!r.ok||!j.key)throw new Error(j.error&&j.error.message||('HTTP '+r.status));
    const c=D.cfg();c.keys.openrouter={key:j.key,model:(c.keys.openrouter||{}).model||''};if(!D.order(c).length||!c.active)c.active='openrouter';D.saveCfg(c);
    localStorage.removeItem('dc-or');document.querySelector('.tabs [data-v="set"]').click();say('Conectat la OpenRouter. Cheia a fost salvată automat.')}
  catch(e){say('Conectarea OpenRouter a eșuat: '+String(e.message||e).slice(0,120))}})();
/* real photos */
const lsS=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}};
const wkSync=()=>{const m=D.picMode();$('wkSeg').querySelectorAll('[data-w]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.w===m)));aiPicInfo()};
function aiPicInfo(){const el=$('aiPicState');if(D.picMode()!=='ai'){el.textContent='';return}const p=D.aiProgress();
  el.textContent=p.done>=p.total?`Poze AI gata: ${p.total}/${p.total}.`:`Poze AI generate: ${p.done}/${p.total}. Gratuit se face cam o poză la 45 s, doar cât aplicația e deschisă; până atunci apar pozele din Wikipedia. Pozele au un mic logo Pollinations.`}
document.addEventListener('dc-aipic',aiPicInfo);
$('wkSeg').onclick=e=>{const b=e.target.closest('[data-w]');if(!b)return;const m=b.dataset.w;if(m===D.picMode())return;
  lsS('dc-pic',m);lsS('dc-wk-off',null);wkSync();say(m==='icons'?'Iconițe activate':m==='wiki'?'Poze reale activate':'Poze AI activate — se generează treptat');
  if(m==='ai')Object.keys(D.AIP).forEach(D.aiEnqueue);setTimeout(()=>location.reload(),600)};
wkSync();if(D.picMode()==='ai')setTimeout(()=>Object.keys(D.AIP).forEach(D.aiEnqueue),3000);
$('wkCred').onclick=async()=>{$('wkCred').disabled=true;$('wkList').innerHTML='<li class="hint" style="border:0">Se încarcă sursele…</li>';
  try{const cr=await D.wkCredits();$('wkList').innerHTML=cr.length?cr.map(c=>`<li style="padding:6px 2px"><a href="${esc(c.url)}" target="_blank" rel="noopener" style="color:var(--ink);font-weight:600">${esc(c.file.replace(/_/g,' '))}</a><div class="hint" style="margin:0">${esc(c.author||'autor necunoscut')}${c.lic?' · '+esc(c.lic):''} · Wikimedia Commons</div></li>`).join(''):'<li class="hint" style="border:0">Nicio poză încărcată încă (necesită internet).</li>'}
  catch(e){$('wkList').innerHTML='<li class="hint" style="border:0">Nu s-au putut încărca sursele.</li>'}finally{$('wkCred').disabled=false}};
/* backup */
const toDataURL=b=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(b)});
async function info(){await D.ready;const m=D.mem();const days=[...m.keys()].filter(k=>k.startsWith('days/'));let items=0;days.forEach(k=>items+=((m.get(k)||{}).items||[]).length);
  const ph=(await D.assets.keys()).length;let s='';try{const e=await navigator.storage.estimate();s=` · ${(e.usage/1048576).toFixed(1)} MB folosiți`}catch(e){}
  $('bkInfo').textContent=`${days.length} zile, ${items} înregistrări, ${ph} poze${s}.`+(D.idbOk()?'':' Atenție: stocarea locală nu este disponibilă în acest browser (mod privat?) — datele se pierd la închidere.')}
$('bkExp').onclick=async()=>{$('bkExp').disabled=true;try{await D.ready;const m=D.mem();const out={app:'daily-calories',format:1,exportedAt:new Date().toISOString(),days:{},settings:m.get('settings/main')||null,photos:{}};
  for(const[k,v]of m)if(k.startsWith('days/'))out.days[k.slice(5)]=v;
  if($('bkPh').checked)for(const id of await D.assets.keys()){const b=await D.assets.get(id);if(b)out.photos[id]=await toDataURL(b)}
  const blob=new Blob([JSON.stringify(out)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);
  a.download='daily-calories-'+new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Bucharest'}).format(new Date())+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);say('Copie de siguranță descărcată')}
  catch(e){say('Exportul a eșuat')}finally{$('bkExp').disabled=false}};
$('bkImp').onclick=()=>{$('bkFile').value='';$('bkFile').click()};
$('bkFile').onchange=async e=>{const f=e.target.files&&e.target.files[0];if(!f)return;
  let j;try{j=JSON.parse(await f.text())}catch(err){return say('Fișier invalid')}
  if(!j||j.app!=='daily-calories'||typeof j.days!=='object')return say('Nu este o copie Daily Calories');
  await D.ready;const m=D.mem();let n=0,nd=0;
  for(const[date,doc]of Object.entries(j.days)){if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!doc||!Array.isArray(doc.items))continue;
    const curD=m.get('days/'+date)||{date,items:[]};const byId=new Map((curD.items||[]).map(i=>[i.id,i]));
    doc.items.forEach(i=>{if(i&&i.id){if(!byId.has(i.id))n++;byId.set(i.id,i)}});
    await D.putDoc('days/'+date,{...doc,...curD,date,items:[...byId.values()]});nd++}
  if(j.settings&&typeof j.settings==='object'){const s=m.get('settings/main')||{dailyTarget:null,customFoods:[],hidden:[]};
    const cf=new Map((s.customFoods||[]).map(x=>[x.id,x]));(j.settings.customFoods||[]).forEach(x=>{if(x&&x.id&&!cf.has(x.id))cf.set(x.id,x)});
    await D.putDoc('settings/main',{...s,dailyTarget:s.dailyTarget??j.settings.dailyTarget??null,customFoods:[...cf.values()],hidden:[...new Set([...(s.hidden||[]),...(j.settings.hidden||[])])]})}
  let np=0;for(const[id,u]of Object.entries(j.photos||{})){if(!/^[A-Za-z0-9_-]{8,64}$/.test(id)||typeof u!=='string'||!u.startsWith('data:image/'))continue;
    try{const b=await (await fetch(u)).blob();await D.assets.put(id,b);np++}catch(err){}}
  say(`Importat: ${n} înregistrări noi în ${nd} zile, ${np} poze`);info()};
document.querySelector('.tabs').addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b&&b.dataset.v==='set'){cards();info()}});
cards();
/* PWA */
if('serviceWorker' in navigator&&location.protocol==='https:')addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
let bip=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();bip=e;$('instBtn').hidden=false});
$('instBtn').onclick=async()=>{if(!bip)return;bip.prompt();await bip.userChoice.catch(()=>{});bip=null;$('instBtn').hidden=true};
}
