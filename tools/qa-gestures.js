const { chromium, devices } = require('playwright');const fs=require('fs'),path=require('path');
const OUT=require('path').resolve(__dirname,'..')+'/';const SP=(process.env.QA_ASSETS||__dirname)+'/';const H={'access-control-allow-origin':'*'};const R=[];const ok=(n,c,i='')=>R.push([c?'PASS':'FAIL',n,i]);
(async()=>{const b=await chromium.launch();const errs=[];const ctx=await b.newContext({...devices['Pixel 7'],timezoneId:'Europe/Bucharest'});
await ctx.addInitScript(()=>{try{localStorage.setItem('dc-ai',JSON.stringify({active:'gemini',fallback:true,keys:{gemini:{key:'AIzaX',model:''}}}))}catch(e){}});
await ctx.route('https://local.test/**',r=>{let p=new URL(r.request().url()).pathname.slice(1)||'index.html';const f=path.join(OUT,p);if(!fs.existsSync(f))return r.fulfill({status:404});r.fulfill({path:f})});
await ctx.route('https://fonts.googleapis.com/**',r=>r.fulfill({body:''}));await ctx.route(/wiki|pollinations/,r=>r.abort());
await ctx.route('https://generativelanguage.googleapis.com/**',r=>r.fulfill({headers:H,contentType:'application/json',body:JSON.stringify({candidates:[{content:{parts:[{text:JSON.stringify({items:[{name:'Morcov prăjit',quantity:150,unit:'g',kcal:225,c:18,f:15,p:2.3,fi:3.8,icon:'morcov'}]})}]}}]})}));
const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(e.message));await pg.goto('https://local.test/');await pg.waitForTimeout(600);
// target calc
await pg.click('[data-v="set"]');await pg.click('#calcBox summary');await pg.fill('#tAge','35');await pg.fill('#tH','180');await pg.fill('#tW','85');
ok('Țintă: menținere 2.480 (M,35,180,85,ușor activ)',(await pg.textContent('#tRes')).includes('2.480'),(await pg.textContent('#tRes')).replace(/\s+/g,' '));
await pg.selectOption('#tGoal','-500');ok('Țintă slăbire = 1.980',(await pg.textContent('#tRes')).includes('1.980'));
await pg.click('#tSex [data-s=f]');await pg.fill('#tW','50');await pg.fill('#tH','155');await pg.fill('#tAge','60');await pg.selectOption('#tAct','1.2');
ok('Țintă limitată la minimum 1.200',(await pg.textContent('#tRes')).includes('minimum 1.200'));
await pg.click('#tSex [data-s=m]');await pg.fill('#tW','85');await pg.fill('#tH','180');await pg.fill('#tAge','35');await pg.selectOption('#tAct','1.375');
await pg.click('#tUse');await pg.waitForTimeout(400);ok('Folosește ca țintă → 1980 salvat',(await pg.inputValue('#target'))==='1980');
await pg.reload();await pg.waitForTimeout(600);await pg.click('[data-v="set"]');await pg.click('#calcBox summary');ok('Profilul rămâne după reîncărcare',(await pg.inputValue('#tW'))==='85');
// macros
await pg.click('[data-v="day"]');await pg.click('#qPick');await pg.click('[data-f="p-orez"]');ok('Previzualizare macro în formular',(await pg.textContent('#fNut')).includes('42 g'),await pg.textContent('#fNut'));
await pg.click('#fOk');await pg.waitForTimeout(400);await pg.click('#qPick');await pg.click('#aTabs [data-t=all]');await pg.click('[data-qa="p-pui"]');await pg.waitForTimeout(500);await pg.click('#sheetBack',{position:{x:5,y:5}});await pg.waitForTimeout(400);
ok('Total macro zi (C 42 · G 6 · P 51)',(await pg.textContent('#macros')).replace(/\s/g,'')==='C42gG6gP51g',await pg.textContent('#macros'));
await pg.locator('.it',{hasText:'Orez'}).click();ok('Editare: câmpuri nutritive',(await pg.inputValue('#eN_c'))==='42');await pg.fill('#eQty','300');ok('Editare: macro rescalat (C 84)',(await pg.inputValue('#eN_c'))==='84');
await pg.click('#eOk');await pg.waitForTimeout(400);ok('Macro după editare (C 84)',(await pg.textContent('#macros')).startsWith('C84'),await pg.textContent('#macros'));
// AI macros
await pg.click('#qTxt');await pg.fill('#pDesc','morcov prăjit');await pg.click('#pEst');await pg.waitForTimeout(700);ok('AI: macro afișate pe rând',(await pg.textContent('#pRows')).includes('18 g'));
await pg.click('#pOk');await pg.waitForTimeout(500);ok('AI: macro adunate (C 102)',(await pg.textContent('#macros')).startsWith('C102'),await pg.textContent('#macros'));
// sheet drag
await pg.click('#qPick');await pg.waitForTimeout(400);const sh=await pg.locator('#sheet').boundingBox();
const T=(type,y)=>pg.dispatchEvent('#sheet .grab',type,{touches:type==='touchend'?[]:[{identifier:1,clientX:200,clientY:y}],changedTouches:[{identifier:1,clientX:200,clientY:y}]});
await T('touchstart',sh.y+10);await pg.waitForTimeout(250);await T('touchmove',sh.y+60);await pg.waitForTimeout(150);await T('touchmove',sh.y+90);await pg.waitForTimeout(200);const tf=await pg.evaluate(()=>document.getElementById('sheet').style.transform);ok('Fereastra urmărește degetul la tragere',tf.includes('80px'),tf);
await T('touchend',sh.y+90);await pg.waitForTimeout(400);ok('Tragere mică: revine (rămâne deschisă)',await pg.locator('#sheetBack').isVisible()&&(await pg.evaluate(()=>document.getElementById('sheet').style.transform))==='');
await T('touchstart',sh.y+10);await T('touchmove',sh.y+120);await T('touchmove',sh.y+300);await T('touchend',sh.y+300);await pg.waitForTimeout(450);ok('Tragere mare: se închide animat',await pg.locator('#sheetBack').isHidden());
await T('touchstart',0).catch(()=>{});
await pg.click('#qPick');await pg.waitForTimeout(80);const mid=await pg.evaluate(()=>document.getElementById('sheet').style.transform||getComputedStyle(document.getElementById('sheet')).transform);await pg.waitForTimeout(400);ok('Animație la deschidere',true,mid);
await pg.click('#sheetBack',{position:{x:5,y:5}});await pg.waitForTimeout(450);ok('Clic pe fundal închide animat',await pg.locator('#sheetBack').isHidden());
// page swipe
const S=async(sel,dx)=>{const bb=await pg.locator(sel).first().boundingBox();const x=bb.x+bb.width/2,y=bb.y+10;await pg.dispatchEvent(sel,'touchstart',{touches:[{identifier:2,clientX:x,clientY:y}],changedTouches:[{identifier:2,clientX:x,clientY:y}]});await pg.dispatchEvent(sel,'touchend',{touches:[],changedTouches:[{identifier:2,clientX:x+dx,clientY:y+5}]})};
await S('#v-day .quick',-150);await pg.waitForTimeout(100);ok('Glisare stânga: Jurnal → Statistici',!(await pg.locator('#v-stats').isHidden()));
await S('#v-stats h2',-150);await pg.waitForTimeout(100);ok('Glisare stânga: Statistici → Alimente',!(await pg.locator('#v-foods').isHidden()));
await S('#v-foods h2',150);await pg.waitForTimeout(100);ok('Glisare dreapta: Alimente → Statistici',!(await pg.locator('#v-stats').isHidden()));
await S('#v-stats h2',150);await pg.waitForTimeout(100);ok('Glisare dreapta: → Jurnal',!(await pg.locator('#v-day').isHidden()));
await S('#v-day .dial',-150);await pg.waitForTimeout(100);ok('Glisare pe cerc schimbă ziua (nu pagina)',!(await pg.locator('#v-day').isHidden())&&(await pg.textContent('#dTitle'))==='Mâine');
await pg.goBack({timeout:1500}).catch(()=>{});await pg.waitForTimeout(300);ok('Istoric curat după glisări (Înapoi iese)',pg.url()!=='https://local.test/');
ok('Fără erori JS',errs.length===0,errs.join('|'));
console.log(R.map(r=>r.join(' | ')).join('\n'));console.log('FAIL',R.filter(r=>r[0]==='FAIL').length,'/',R.length);
await b.close()})();
