const { chromium, devices } = require('playwright');const fs=require('fs'),path=require('path');
const OUT=require('path').resolve(__dirname,'..')+'/';const SP=(process.env.QA_ASSETS||__dirname)+'/';const H={'access-control-allow-origin':'*'};const R=[];const ok=(n,c,i='')=>R.push([c?'PASS':'FAIL',n,i]);
const PLAN={days:[{meals:[{meal:'mic-dejun',name:'Omletă cu legume',kcal:420,c:12,f:28,p:30,ingredients:[{name:'ouă',qty:3,unit:'buc'}],steps:['Bate ouăle.','Prăjește.']},{meal:'pranz',name:'Ciorbă de legume',kcal:350,c:40,f:10,p:12,ingredients:[],steps:[]}]},{meals:[{meal:'cina',name:'Pui cu orez',kcal:600,c:60,f:15,p:45}]}]};
(async()=>{const b=await chromium.launch();const errs=[];const ctx=await b.newContext({...devices['Pixel 7'],timezoneId:'Europe/Bucharest'});
await ctx.addInitScript(()=>localStorage.setItem('dc-ai',JSON.stringify({active:'gemini',fallback:true,keys:{gemini:{key:'AIzaX',model:''}}})));
await ctx.route('https://local.test/**',r=>{let p=new URL(r.request().url()).pathname.slice(1)||'index.html';const f=path.join(OUT,p);if(!fs.existsSync(f))return r.fulfill({status:404});r.fulfill({path:f})});
await ctx.route('https://fonts.googleapis.com/**',r=>r.fulfill({body:''}));await ctx.route(/wiki|pollinations/,r=>r.abort());
await ctx.route('https://world.openfoodfacts.org/cgi/search.pl**',r=>r.fulfill({headers:H,contentType:'application/json',body:JSON.stringify({products:[{code:'5941234567890',product_name:'Iaurt grecesc 10%',brands:'Olympus',nutriments:{'energy-kcal_100g':133,carbohydrates_100g:4,fat_100g:10,proteins_100g:6.5,fiber_100g:0},serving_quantity:150,serving_size:'1 pahar (150 g)',image_front_small_url:'https://images.openfoodfacts.org/x.jpg'}]})}));
await ctx.route('https://world.openfoodfacts.org/api/v2/product/**',r=>{const c=r.request().url().split('/product/')[1].split('.json')[0];if(c!=='5940000000001')return r.fulfill({status:404,headers:H,body:'{}'});r.fulfill({headers:H,contentType:'application/json',body:JSON.stringify({status:1,product:{product_name:'Biscuiți cu cacao',brands:'Eugenia',nutriments:{'energy-kcal_100g':480,carbohydrates_100g:68,fat_100g:20,proteins_100g:6}}})})});
await ctx.route('https://images.openfoodfacts.org/**',r=>r.fulfill({path:SP+'cut.jpg',contentType:'image/jpeg'}));
await ctx.route('https://generativelanguage.googleapis.com/**',r=>{const d=r.request().postData();const rc=d.includes('rețetă');r.fulfill({headers:H,contentType:'application/json',body:JSON.stringify({candidates:[{content:{parts:[{text:JSON.stringify(rc?{meal:'pranz',name:'Tortilla de cartofi',kcal:380,c:30,f:20,p:18,servings:2,ingredients:[{name:'cartofi',qty:300,unit:'g'}],steps:['Taie cartofii.']}:PLAN)}]}}]})})});
const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(e.message));await pg.goto('https://local.test/');await pg.waitForTimeout(700);
ok('Versiune v3.0',(await pg.textContent('#ver')).includes('v3.0'));
ok('Buton Cod bare vizibil',await pg.locator('#qScan').isVisible());ok('Tab Plan există',(await pg.locator('.tabs [data-v=plan]').count())===1);
// portions
await pg.click('#qPick');await pg.click('#aTabs [data-t=all]');ok('Rând cu porție de casă (1 piept (150 g))',(await pg.locator('#aList .frow').first().textContent()).includes('1 piept (150 g)'));
await pg.click('[data-f="p-paine"]');await pg.click('#fPor [data-pl="2 felii"]');ok('Porție 2 felii = 60 g, 159 kcal',(await pg.inputValue('#fQty'))==='60'&&(await pg.inputValue('#fKcal'))==='159');
await pg.click('#fFav');await pg.waitForTimeout(400);ok('Favorit marcat',(await pg.getAttribute('#fFav','aria-pressed'))==='true');
await pg.click('#fOk');await pg.waitForTimeout(400);ok('Listă arată porția (2 felii (60 g))',(await pg.locator('.it .m').first().textContent()).includes('2 felii (60 g)'));
await pg.click('#qPick');await pg.click('#aTabs [data-t=fav]');ok('Tab Favorite: Pâine',(await pg.textContent('#aList')).includes('Pâine'));
// online search
await pg.click('#aTabs [data-t=all]');await pg.fill('#aSearch','iaurt grecesc');await pg.waitForTimeout(1200);ok('Căutare online: produs găsit',(await pg.textContent('#aList')).includes('Iaurt grecesc 10% (Olympus)'));
ok('Imagine produs online',(await pg.locator('#aList img[src*="openfoodfacts"]').count())>=1);
await pg.locator('[data-qa^="off-"]').click();await pg.waitForTimeout(600);ok('Adăugare rapidă produs online (1 pahar 150 g = 200 kcal)',(await pg.textContent('#toast')).includes('200 kcal'));
await pg.fill('#aSearch','iaurt grec');await pg.waitForTimeout(300);ok('Produsul online salvat în alimentele mele',(await pg.locator('#aList [data-f^="off-"]').count())>=1);
// barcode manual
await pg.click('#aScan');await pg.fill('#scCode','5940000000001');await pg.click('#scGo');await pg.waitForTimeout(600);ok('Cod de bare → produs (Biscuiți cu cacao)',(await pg.textContent('#sheet h3')).includes('Biscuiți'));
await pg.click('#fCancel');await pg.click('#aScan');await pg.fill('#scCode','5940000000099');await pg.click('#scGo');await pg.waitForTimeout(600);ok('Cod necunoscut: mesaj',(await pg.textContent('#toast')).includes('negăsit'));
await pg.click('#sheetBack',{position:{x:5,y:5}});await pg.waitForTimeout(400);
// water
await pg.click('#waterCard [data-wd="250"]');await pg.waitForTimeout(300);await pg.click('#waterCard [data-wd="250"]');await pg.waitForTimeout(300);ok('Apă 500 ml',(await pg.textContent('#waterCard')).includes('500 / 2.000'));
await pg.click('#waterCard [data-g="3"]');await pg.waitForTimeout(300);ok('Apă: atingere pahar 4 = 1.000 ml',(await pg.textContent('#waterCard')).includes('1.000 /'));
const tot0=await pg.textContent('#kTot');await pg.reload();await pg.waitForTimeout(600);ok('Apa rămâne după reîncărcare și nu strică totalul',(await pg.textContent('#waterCard')).includes('1.000 /')&&(await pg.textContent('#kTot'))===tot0);
// fasting
await pg.click('#fastCard [data-h="14"]');await pg.waitForTimeout(300);await pg.click('#fastStart');await pg.waitForTimeout(400);ok('Post început (14 h)',(await pg.textContent('#fastCard')).includes('14 h')&&(await pg.locator('#fastStop').count())===1);
await pg.click('#fastStop');await pg.waitForTimeout(400);ok('Post oprit + ultimul afișat',(await pg.textContent('#fastCard')).includes('ultimul'));
// weight
await pg.click('[data-v="stats"]');await pg.fill('#wIn','85.4');await pg.click('#wAdd');await pg.waitForTimeout(400);ok('Greutate salvată',(await pg.textContent('#wInfo')).includes('85,4 kg'));
ok('Obiceiuri: mesaj pentru <3 zile',(await pg.textContent('#habits')).includes('3 zile'));
// plan
await pg.click('[data-v="plan"]');await pg.click('#plDays [data-n="3"]');await pg.fill('#plPref','fără porc');await pg.click('#plGen');await pg.waitForTimeout(900);
ok('Plan generat: 2 zile, omletă',(await pg.locator('.pday').count())===2&&(await pg.textContent('#plOut')).includes('Omletă cu legume'));
await pg.locator('[data-pa="p:0:0"]').click();await pg.waitForTimeout(500);ok('Masă din plan adăugată în jurnal',(await pg.textContent('#toast')).includes('Omletă'));
await pg.fill('#rcIn','cartofi, ouă');await pg.click('#rcGen');await pg.waitForTimeout(700);ok('Rețetă propusă',(await pg.textContent('#rcOut')).includes('Tortilla de cartofi'));
await pg.reload();await pg.waitForTimeout(600);await pg.click('[data-v="plan"]');ok('Planul rămâne salvat',(await pg.textContent('#plOut')).includes('Omletă'));
// settings
await pg.click('[data-v="set"]');await pg.fill('#wTarget','2500');await pg.click('#wTargetSave');await pg.waitForTimeout(300);await pg.click('[data-v="day"]');ok('Țintă apă 2.500',(await pg.textContent('#waterCard')).includes('2.500 ml'));
await pg.click('[data-v="set"]');await pg.fill('#rmB','00:00');await pg.fill('#rmL','00:01');await pg.fill('#rmD','00:02');await pg.click('#rmSave');await pg.waitForTimeout(300);await pg.click('[data-v="day"]');
const now=await pg.evaluate(()=>new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Bucharest',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date()));
ok('Memento masă uitată în Jurnal',now<'00:35'||(await pg.locator('#remind').isVisible()),now);
// swipe order includes plan
await pg.click('[data-v="foods"]');const bb=await pg.locator('#v-foods h2').first().boundingBox();await pg.dispatchEvent('#v-foods .search','touchstart',{touches:[{identifier:3,clientX:300,clientY:bb.y+5}],changedTouches:[{identifier:3,clientX:300,clientY:bb.y+5}]});await pg.dispatchEvent('#v-foods .search','touchend',{touches:[],changedTouches:[{identifier:3,clientX:120,clientY:bb.y+8}]});
ok('Glisare Alimente → Plan',!(await pg.locator('#v-plan').isHidden()));
for(const w of[320,360]){await pg.setViewportSize({width:w,height:780});for(const v of['day','stats','foods','plan','set']){await pg.click(`[data-v="${v}"]`);await pg.waitForTimeout(80);const o=await pg.evaluate(()=>document.documentElement.scrollWidth-innerWidth);if(o>0)ok(`Fără scroll orizontal ${w}/${v}`,false,o+'px')}}
ok('Fără scroll orizontal (5 pagini, 320/360)',!R.some(r=>r[1].startsWith('Fără scroll orizontal ')&&r[0]==='FAIL'));
await pg.setViewportSize({width:412,height:915});await pg.click('[data-v="day"]');await pg.screenshot({path:SP+'v18-day.png',fullPage:true});
ok('Fără erori JS',errs.length===0,errs.join('|'));
console.log(R.map(r=>r.join(' | ')).join('\n'));console.log('FAIL',R.filter(r=>r[0]==='FAIL').length,'/',R.length);await b.close()})();
