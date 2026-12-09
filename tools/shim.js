/* Daily Calories — local engine: IndexedDB storage, local photos, AI via the user's own API key */
(()=>{
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}},lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const DBN='daily-calories',VER=1;let idb=null,mem=new Map(),photosMem=new Map(),idbOk=true;
const subs=new Set();const bc=('BroadcastChannel' in window)?new BroadcastChannel('dc-sync'):null;
function open(){return new Promise((res,rej)=>{let r;try{r=indexedDB.open(DBN,VER)}catch(e){return rej(e)}
  r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains('docs'))d.createObjectStore('docs');if(!d.objectStoreNames.contains('photos'))d.createObjectStore('photos')};
  r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
function tx(store,mode,fn){return new Promise((res,rej)=>{const t=idb.transaction(store,mode);const s=t.objectStore(store);let out;Promise.resolve(fn(s)).then(v=>out=v);t.oncomplete=()=>res(out);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})}
const reqP=r=>new Promise((res,rej)=>{r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
async function loadAll(){mem=new Map();if(!idb)return;await tx('docs','readonly',async s=>{const keys=await reqP(s.getAllKeys());const vals=await reqP(s.getAll());keys.forEach((k,i)=>mem.set(k,vals[i]))})}
const ready=(async()=>{try{idb=await open();await loadAll();try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}}catch(e){idbOk=false;idb=null}})();
const clone=o=>o==null?o:JSON.parse(JSON.stringify(o));
const meta={fromCache:false,hasPendingWrites:false};
const snapDoc=p=>{const d=mem.get(p);return{id:p.split('/').pop(),exists:d!==undefined,data:()=>clone(d),metadata:meta}};
function notify(){subs.forEach(f=>{try{f()}catch(e){console.error(e)}})}
async function putDoc(p,d){await ready;mem.set(p,clone(d));if(idb)await tx('docs','readwrite',s=>s.put(clone(d),p));notify();bc&&bc.postMessage('docs')}
async function delDoc(p){await ready;mem.delete(p);if(idb)await tx('docs','readwrite',s=>s.delete(p));notify();bc&&bc.postMessage('docs')}
if(bc)bc.onmessage=async()=>{await loadAll();notify()};
const db={
  doc(p){return{path:p,id:p.split('/').pop(),
    async get(){await ready;return snapDoc(p)},
    set:d=>putDoc(p,d),
    async update(d){await ready;if(!mem.has(p))throw{code:'invalid_argument',message:'missing'};await putDoc(p,{...mem.get(p),...d})},
    delete:()=>delDoc(p),
    async acquire(){return{acquired:true}},
    onSnapshot(n){const f=()=>n(snapDoc(p));subs.add(f);ready.then(f);return()=>subs.delete(f)}}},
  collection(c){const pre=c+'/';const list=()=>[...mem.keys()].filter(k=>k.startsWith(pre)&&k.split('/').length===c.split('/').length+1).sort().map(snapDoc);
    return{path:c,onSnapshot(n){const f=()=>{const docs=list();n({docs,size:docs.length,empty:!docs.length,metadata:meta,docChanges:()=>[]})};subs.add(f);ready.then(f);return()=>subs.delete(f)},
      async get(){await ready;const docs=list();return{docs,size:docs.length,empty:!docs.length,metadata:meta}},doc:id=>db.doc(pre+id)}}};
const rid=()=>{const a=new Uint8Array(16);crypto.getRandomValues(a);return [...a].map(b=>b.toString(16).padStart(2,'0')).join('')};
const assets={async upload(blob){await ready;const id=rid();if(idb)await tx('photos','readwrite',s=>s.put(blob,id));else photosMem.set(id,blob);return{id,url:URL.createObjectURL(blob),sizeBytes:blob.size,contentType:blob.type}},
  async get(id){await ready;if(!idb)return photosMem.get(id)||null;return await tx('photos','readonly',s=>reqP(s.get(id)))||null},
  async put(id,blob){await ready;if(idb)await tx('photos','readwrite',s=>s.put(blob,id));else photosMem.set(id,blob)},
  async keys(){await ready;if(!idb)return[...photosMem.keys()];return await tx('photos','readonly',s=>reqP(s.getAllKeys()))}};
/* photo <img data-pid> hydration */
const urls=new Map();
async function hydrate(img){const id=img.dataset.pid;if(!id||img.dataset.h)return;img.dataset.h='1';
  let u=urls.get(id);if(!u){const b=await assets.get(id).catch(()=>null);if(!b){img.remove();return}u=URL.createObjectURL(b);urls.set(id,u)}img.src=u}
new MutationObserver(()=>{document.querySelectorAll('img[data-pid]:not([data-h])').forEach(hydrate);document.querySelectorAll('img[data-wk]:not([data-h])').forEach(img=>wkHydrate(img))}).observe(document.documentElement,{childList:true,subtree:true});


/* ---------- real food photos from Wikipedia / Wikimedia Commons ---------- */
const WK={'p-pui':['Chicken_as_food'],'p-orez':['Cooked_rice','Rice'],'p-cartofi':['Boiled_potatoes','Potato'],'p-paste':['Pasta'],'p-oua':['Boiled_egg','Egg_as_food'],
 'p-paine':['White_bread','Bread'],'p-lapte':['Milk'],'p-iaurt':['Yogurt'],'p-branza':['Telemea','Feta'],'p-mere':['Apple'],'p-pere':['Pear'],'p-banane':['Banana'],
 'p-legume':['Vegetable'],'p-fructe':['Fruit'],'p-ulei':['Olive_oil'],'p-ovaz':['Rolled_oats','Oatmeal'],'p-porc':['Pork_chop','Pork'],'p-vita':['Steak','Beef'],
 'p-peste':['Salmon_as_food','Salmon'],'p-rosii':['Tomato'],'p-castraveti':['Cucumber'],'p-morcovi':['Carrot'],'p-salata':['Lettuce'],'p-ciorba':['Ciorbă','Sour_soup'],
 'p-mamaliga':['Mămăligă','Polenta'],'p-fasole':['Kidney_bean'],'p-pizza':['Pizza'],'p-struguri':['Grape'],'p-portocale':['Orange_(fruit)'],'p-nuci':['Walnut'],
 'p-ciocolata':['Milk_chocolate','Chocolate'],'p-inghetata':['Ice_cream'],'p-cafea':['Coffee'],'p-suc':['Orange_juice'],'p-bere':['Beer'],'p-vin':['Red_wine','Wine']};
const picMode=()=>{const m=lsGet('dc-pic');if(m==='icons'||m==='wiki'||m==='ai')return m;return lsGet('dc-wk-off')==='1'?'icons':'wiki'};
const wkOn=()=>picMode()!=='icons';
/* free AI images (Pollinations, no key; ~1 image / 45 s per device) */
const AIP={'p-pui':'grilled chicken breast slices','p-orez':'bowl of cooked white rice','p-cartofi':'boiled potatoes','p-paste':'plate of cooked pasta','p-oua':'two boiled eggs, one cut in half',
 'p-paine':'sliced white bread loaf','p-lapte':'glass of milk','p-iaurt':'bowl of plain white yogurt','p-branza':'cubes of Romanian telemea white cheese','p-mere':'red apples','p-pere':'green pears',
 'p-banane':'bunch of bananas','p-legume':'mixed fresh vegetables','p-fructe':'assorted fresh fruit','p-ulei':'olive oil in a glass bottle and a small bowl','p-ovaz':'bowl of rolled oats',
 'p-porc':'grilled pork chop','p-vita':'grilled beef steak','p-peste':'grilled salmon fillet','p-rosii':'fresh red tomatoes','p-castraveti':'fresh cucumbers','p-morcovi':'fresh carrots',
 'p-salata':'green lettuce salad','p-ciorba':'bowl of Romanian ciorba sour soup with vegetables','p-mamaliga':'Romanian mamaliga polenta on a wooden board','p-fasole':'bowl of cooked red kidney beans',
 'p-pizza':'slice of pizza','p-struguri':'bunch of grapes','p-portocale':'oranges','p-nuci':'walnuts','p-ciocolata':'pieces of milk chocolate','p-inghetata':'scoops of ice cream in a bowl',
 'p-cafea':'cup of black coffee','p-suc':'glass of orange juice','p-bere':'glass of beer','p-vin':'glass of red wine'};
const aiUrl=id=>'https://image.pollinations.ai/prompt/'+encodeURIComponent('Single serving of '+AIP[id]+', isolated cutout on pure white background, studio product photo, slight top-down angle, soft natural shadow, centered, whole item visible, no text, no props, no people')+'?width=384&height=384&seed=11&safe=true';
const aiReady=()=>{try{return JSON.parse(localStorage.getItem('dc-aipic2')||'{}')}catch(e){return{}}};
const aiQ=[];let aiBusy=false,aiNext=+(lsGet('dc-ainext')||0);const aiFails={};
function aiProgress(){const r=aiReady();return{done:Object.keys(AIP).filter(k=>r[k]).length,total:Object.keys(AIP).length,queued:aiQ.length,busy:aiBusy}}
function aiEnqueue(id){if(!AIP[id]||aiReady()[id]||aiQ.includes(id))return;aiQ.push(id);aiRun()}
async function aiRun(){if(aiBusy)return;aiBusy=true;
  while(aiQ.length&&picMode()==='ai'){const wait=aiNext-Date.now();if(wait>0)await sleep(wait);const id=aiQ[0];
    const ok=await new Promise(res=>{const im=new Image();im.referrerPolicy='no-referrer';const t=setTimeout(()=>res(false),120000);im.onload=()=>{clearTimeout(t);res(im.naturalWidth>50)};im.onerror=()=>{clearTimeout(t);res(false)};im.src=aiUrl(id)});
    if(ok){const r=aiReady();r[id]=1;lsSet('dc-aipic2',JSON.stringify(r));aiQ.shift();document.querySelectorAll(`img[data-wk="${id}"]`).forEach(i=>{i.onerror=()=>i.remove();i.classList.add('cut');i.src=aiUrl(id)});aiNext=Date.now()+46000;lsSet('dc-ainext',String(aiNext))}
    else{aiFails[id]=(aiFails[id]||0)+1;aiQ.shift();if(aiFails[id]<3)aiQ.push(id);aiNext=Date.now()+90000;lsSet('dc-ainext',String(aiNext))}
    document.dispatchEvent(new CustomEvent('dc-aipic'))}
  aiBusy=false;document.dispatchEvent(new CustomEvent('dc-aipic'))}
function wkCache(){try{return JSON.parse(localStorage.getItem('dc-wk')||'{}')}catch(e){return{}}}
const wkPend={};
function wkResolve(id){if(wkPend[id])return wkPend[id];
  wkPend[id]=(async()=>{const c=wkCache();if(c[id]&&c[id].u&&Date.now()-(c[id].t||0)<30*864e5)return c[id];
    for(const title of WK[id]||[]){try{const r=await fetch('https://en.wikipedia.org/api/rest_v1/page/summary/'+encodeURIComponent(title));if(!r.ok)continue;const j=await r.json();
      const th=j.thumbnail&&j.thumbnail.source;if(!th)continue;const orig=(j.originalimage&&j.originalimage.source)||th;const file=decodeURIComponent(orig.split('/').pop()).replace(/^\d+px-/,'');
      const v={u:th,file,page:(j.content_urls&&j.content_urls.desktop&&j.content_urls.desktop.page)||('https://en.wikipedia.org/wiki/'+title),title:j.title,t:Date.now()};
      const c2=wkCache();c2[id]=v;lsSet('dc-wk',JSON.stringify(c2));return v}catch(e){}}
    return null})();return wkPend[id]}
async function wkHydrate(img){const id=img.dataset.wk;if(!id||img.dataset.h)return;img.dataset.h='1';if(!wkOn()||!WK[id]){img.remove();return}
  if(picMode()==='ai'){img.referrerPolicy='no-referrer';if(aiReady()[id]){img.classList.add('cut');img.onerror=()=>{const r=aiReady();delete r[id];lsSet('dc-aipic2',JSON.stringify(r));img.remove()};img.src=aiUrl(id);return}aiEnqueue(id)}
  const v=await wkResolve(id);if(!v){img.remove();return}img.onerror=()=>{img.remove();wkPend[id]=null;const c=wkCache();delete c[id];lsSet('dc-wk',JSON.stringify(c))};img.referrerPolicy='no-referrer';img.src=v.u}
async function wkCredits(){const c=wkCache();const out=[];for(const id of Object.keys(WK)){const v=c[id]||await wkResolve(id);if(!v)continue;let author='',lic='';
  try{const r=await fetch('https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiprop=extmetadata&titles='+encodeURIComponent('File:'+v.file));const j=await r.json();
    const pg=Object.values((j.query||{}).pages||{})[0]||{};const m=((pg.imageinfo||[])[0]||{}).extmetadata||{};author=String((m.Artist||{}).value||'').replace(/<[^>]*>/g,'').trim();lic=String((m.LicenseShortName||{}).value||'').trim()}catch(e){}
  out.push({id,file:v.file,author,lic,url:'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(v.file)})}return out}

/* ---------- AI engines ---------- */
const PROV={
  gemini:{name:'Gemini (Google) — GRATUIT',model:'gemini-3.1-flash-lite',free:['gemini-3.1-flash-lite','gemini-3.5-flash','gemini-2.5-flash-lite','gemini-2.5-flash'],keyUrl:'https://aistudio.google.com/apikey',re:/^AIza[0-9A-Za-z_-]{20,}$/,
    how:'Gratuit, fără card. Apeși „Obține cheia”, intri cu Gmail-ul, apeși „Create API key”, copiezi cheia (începe cu AIza), revii și apeși „Lipește cheia”. Pe nivelul gratuit Google poate folosi pozele trimise ca să-și îmbunătățească produsele.'},
  openrouter:{name:'OpenRouter (Claude, GPT, Gemini — un singur cont)',model:'~anthropic/claude-haiku-latest',keyUrl:'https://openrouter.ai/settings/keys',re:/^sk-or-[0-9A-Za-z_-]{20,}$/,login:true,
    models:['~anthropic/claude-haiku-latest','~anthropic/claude-sonnet-latest','~openai/gpt-sol-latest'],
    how:'Apeși „Conectează-te”, intri cu Google sau email pe OpenRouter, apeși „Authorize” și revii automat aici, cu cheia pusă. Adaugă credit la openrouter.ai/settings/credits. Din același cont alegi modelul: Claude, GPT sau Gemini.'},

  anthropic:{name:'Claude (Anthropic)',model:'claude-haiku-5-5',keyUrl:'https://console.anthropic.com/settings/keys',re:/^sk-ant-[0-9A-Za-z_-]{20,}$/,
    how:'Intră în cont → „Create Key” → dă-i un nume → copiază cheia. Începe cu sk-ant-. Ai nevoie de credit la Billing (separat de abonamentul Claude).'},
  openai:{name:'ChatGPT (OpenAI)',model:'gpt-6-luna',keyUrl:'https://platform.openai.com/api-keys',re:/^sk-(?!ant-|or-)[0-9A-Za-z_-]{20,}$/,
    how:'Intră în cont → „Create new secret key” → copiază cheia. Începe cu sk-. Ai nevoie de credit la Billing (separat de ChatGPT Plus).'}};
function cfg(){let c={};try{c=JSON.parse(localStorage.getItem('dc-ai')||'{}')||{}}catch(e){}
  if(c.provider&&!c.keys){c={active:c.provider,fallback:true,keys:{[c.provider]:{key:c.key||'',model:c.model||''}}}}
  c.keys=c.keys&&typeof c.keys==='object'?c.keys:{};if(!('fallback' in c))c.fallback=true;return c}
const hasKey=(c,p)=>!!(c.keys[p]&&(c.keys[p].key||(c.keys[p].more||[]).length));
function order(c){const all=Object.keys(PROV).filter(p=>hasKey(c,p));const first=hasKey(c,c.active)?c.active:all[0];if(!first)return[];return c.fallback?[first,...all.filter(p=>p!==first)]:[first]}
function saveCfg(c){try{localStorage.setItem('dc-ai',JSON.stringify(c));return true}catch(e){return false}}
const b64=blob=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]);r.onerror=rej;r.readAsDataURL(blob)});
function parseJSON(t){t=String(t||'').trim();try{return JSON.parse(t)}catch(e){}
  const f=t.match(/```(?:json)?\s*([\s\S]*?)```/);if(f){try{return JSON.parse(f[1])}catch(e){}}
  const a=t.indexOf('{'),b=t.lastIndexOf('}');if(a>=0&&b>a){try{return JSON.parse(t.slice(a,b+1))}catch(e){}}
  throw{code:'invalid_json',message:'Răspuns invalid',text:t}}
let last=null;
async function ask(prompt,o={}){const c=cfg();const ord=o.only?[o.only]:order(c);if(!ord.length)throw{code:'no_key',message:'Niciun motor AI configurat'};
  let err=null;for(const p of ord){const k=c.keys[p]||{};
    let keyList=o.key?[o.key]:[k.key,...(Array.isArray(k.more)?k.more:[])].filter(Boolean);if(!keyList.length)continue;
    const gk=+lsGet('dc-okk-'+p)||0;if(!o.key&&gk>0&&gk<keyList.length)keyList=[keyList[gk],...keyList.filter((_,i)=>i!==gk)];
    let models=k.model?[k.model.trim()]:(PROV[p].free||[PROV[p].model]);const good=lsGet('dc-ok-'+p);if(!k.model&&good&&models.includes(good))models=[good,...models.filter(x=>x!==good)];
    let stop=false;
    for(const key of keyList){
      for(const m of models){try{const t=await askOne(p,key,m,prompt,o);last=p;if(!k.model)lsSet('dc-ok-'+p,m);if(!o.key){const all=[k.key,...(k.more||[])];lsSet('dc-okk-'+p,String(Math.max(0,all.indexOf(key))))}return t}
        catch(e){if(e&&e.code==='cancelled')throw e;err=e;if(e)e.provider=PROV[p].name;
          if(e&&e.code==='bad_key')break;            // next key
          if(e&&e.code==='network'){stop=true;break}  // no internet: no point trying more keys
          if(!(e.code==='bad_request'||e.code==='rate_limited'))break}}
      if(stop)break}
  }
  throw err||{code:'no_key',message:'Niciun motor AI configurat'}}
async function askOne(provider,key,model,prompt,{signal,images,long}={}){
  const c={provider,key};
  const imgs=[];for(const b of [].concat(images||[]))imgs.push({mt:b.type||'image/jpeg',data:await b64(b)});
  let r,j;
  try{
    if(c.provider==='anthropic'){
      r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',signal,headers:{'content-type':'application/json','x-api-key':c.key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},
        body:JSON.stringify({model,max_tokens:long?8000:1200,messages:[{role:'user',content:[...imgs.map(i=>({type:'image',source:{type:'base64',media_type:i.mt,data:i.data}})),{type:'text',text:prompt}]}]})});
      j=await r.json().catch(()=>({}));if(r.ok)return(j.content||[]).filter(x=>x.type==='text').map(x=>x.text).join('\n');
    }else if(c.provider==='openai'){
      r=await fetch('https://api.openai.com/v1/responses',{method:'POST',signal,headers:{'content-type':'application/json','authorization':'Bearer '+c.key},
        body:JSON.stringify({model,input:[{role:'user',content:[{type:'input_text',text:prompt},...imgs.map(i=>({type:'input_image',image_url:`data:${i.mt};base64,${i.data}`}))]}]})});
      j=await r.json().catch(()=>({}));if(r.ok)return j.output_text||(j.output||[]).flatMap(o=>o.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join('\n');
    }else if(c.provider==='openrouter'){
      r=await fetch('https://openrouter.ai/api/v1/chat/completions',{method:'POST',signal,headers:{'content-type':'application/json','authorization':'Bearer '+c.key,'HTTP-Referer':location.origin+location.pathname,'X-Title':'Daily Calories'},
        body:JSON.stringify({model,messages:[{role:'user',content:[{type:'text',text:prompt},...imgs.map(i=>({type:'image_url',image_url:{url:`data:${i.mt};base64,${i.data}`}}))]}]})});
      j=await r.json().catch(()=>({}));if(r.ok&&!j.error){const m=(j.choices||[])[0]?.message?.content;return Array.isArray(m)?m.map(x=>x.text||'').join('\n'):String(m||'')}
      if(r.ok&&j.error){r={status:j.error.code===401?401:j.error.code===402?429:400}}
    }else if(c.provider==='gemini'){
      const tk='dc-nothink-'+model,useT=!lsGet(tk);
      const call=t=>fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,{method:'POST',signal,headers:{'content-type':'application/json','x-goog-api-key':c.key},
        body:JSON.stringify({contents:[{role:'user',parts:[{text:prompt},...imgs.map(i=>({inline_data:{mime_type:i.mt,data:i.data}}))]}],generationConfig:{responseMimeType:'application/json',maxOutputTokens:long?8192:1500,...(t?{thinkingConfig:{thinkingLevel:'low'}}:{})}})});
      r=await call(useT);j=await r.json().catch(()=>({}));
      if(useT&&r.status===400&&/think/i.test(JSON.stringify(j))){lsSet(tk,'1');r=await call(false);j=await r.json().catch(()=>({}))}if(r.ok)return((j.candidates||[])[0]?.content?.parts||[]).map(p=>p.text||'').join('\n');
    }else throw{code:'no_key',message:'Furnizor necunoscut'};
  }catch(e){if(e&&e.name==='AbortError')throw{code:'cancelled',message:'Oprit'};if(e&&e.code)throw e;throw{code:'network',message:'Nu se poate contacta serverul AI. Verifică internetul.'}}
  const msg=(j&&(j.error&&(j.error.message||j.error.type)))||('HTTP '+r.status);
  if(r.status===401||r.status===403)throw{code:'bad_key',message:msg};
  if(r.status===429||r.status===402)throw{code:'rate_limited',message:msg};
  if(r.status===404||r.status===400)throw{code:'bad_request',message:msg};
  throw{code:'upstream_error',message:msg}}
const sample=async(p,o)=>({text:await ask(p,o),truncated:false});
sample.json=async(p,o)=>{const r=parseJSON(await ask(p,o));if(r&&typeof r==='object'&&!Array.isArray(r)&&last){const n=String(r.note||'').replace(/[.\s]+$/,'');r.note=(n?n+' ':'')+'(motor: '+PROV[last].name+')'}return r};
sample.limits=async()=>({maxPromptBytes:262144,images:{maxCount:4,maxInputBytes:20e6,mediaTypes:['image/jpeg','image/png','image/webp']}});
window.DC={WK,wkOn,picMode,aiProgress,AIP,aiEnqueue,wkCredits,db,assets,ready,idbOk:()=>idbOk,cfg,saveCfg,PROV,ask,order,lastProvider:()=>last,parseJSON,mem:()=>mem,putDoc};
window.claude={use:async n=>{await ready;return n==='db'?db:n==='assets'?assets:n==='sample'?sample:null}};
})();
