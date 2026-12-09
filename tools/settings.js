/* Daily Calories — local settings: AI engine, backup, install */
{
const $=id=>document.getElementById(id);const D=window.DC;
const say=m=>{const t=$('toast');t.textContent=m;t.hidden=false;clearTimeout(say.t);say.t=setTimeout(()=>t.hidden=true,2600)};
/* AI engine */
function fillAI(){const c=D.cfg();$('aiProv').value=c.provider||'';$('aiKey').value=c.key||'';$('aiModel').value=c.model||'';syncAI()}
function syncAI(){const p=$('aiProv').value,P=D.PROV[p];$('aiBox').hidden=!p;
  if(P){$('aiModel').placeholder=P.model;$('aiLink').href=P.keyUrl;$('aiLink').textContent=P.keyUrl.replace('https://','');$('aiKeyName').textContent=P.name}
  const c=D.cfg();$('aiState').textContent=c.provider&&c.key?'Activ: '+D.PROV[c.provider].name+' · '+(c.model||D.PROV[c.provider].model):'Niciun motor AI activ. Estimarea din poză și din descriere este oprită.'}
$('aiProv').onchange=syncAI;
$('aiShow').onclick=()=>{const k=$('aiKey');k.type=k.type==='password'?'text':'password';$('aiShow').textContent=k.type==='password'?'Arată':'Ascunde'};
$('aiSave').onclick=()=>{const p=$('aiProv').value,k=$('aiKey').value.trim();if(p&&!k)return say('Lipește cheia API');
  D.saveCfg(p?{provider:p,key:k,model:$('aiModel').value.trim()}:{})?say(p?'Motor AI salvat':'Motor AI dezactivat'):say('Nu s-a putut salva');syncAI()};
$('aiTest').onclick=async()=>{const p=$('aiProv').value,k=$('aiKey').value.trim();if(!p||!k)return say('Alege furnizorul și lipește cheia');
  const old=D.cfg();D.saveCfg({provider:p,key:k,model:$('aiModel').value.trim()});$('aiTest').disabled=true;$('aiState').textContent='Se testează…';
  try{const r=D.parseJSON(await D.ask('Răspunde doar cu JSON: {"ok":true}'));$('aiState').textContent=r&&r.ok?'Conexiune reușită. Motorul AI este salvat și activ.':'Răspuns neașteptat, dar cheia funcționează.'}
  catch(e){D.saveCfg(old);$('aiState').textContent='Test eșuat: '+(e&&e.code==='bad_key'?'cheia nu este acceptată':e&&e.code==='bad_request'?'model sau cerere invalidă ('+(e.message||'')+')':e&&e.message||'eroare')+'. Setările anterioare au rămas.'}
  finally{$('aiTest').disabled=false}};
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
document.querySelector('.tabs').addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b&&b.dataset.v==='set'){fillAI();info()}});
fillAI();
/* PWA */
if('serviceWorker' in navigator&&location.protocol==='https:')addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
let bip=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();bip=e;$('instBtn').hidden=false});
$('instBtn').onclick=async()=>{if(!bip)return;bip.prompt();await bip.userChoice.catch(()=>{});bip=null;$('instBtn').hidden=true};
}
