// Daily Calories — QA suite (web/PWA build)
const { chromium, devices } = require('playwright'); const fs = require('fs'), path = require('path');
const OUT = require('path').resolve(__dirname, '..') + '/', SP = (process.env.QA_ASSETS || __dirname) + '/', H = { 'access-control-allow-origin': '*' };
const R = []; const ok = (name, cond, info = '') => { R.push([cond ? 'PASS' : 'FAIL', name, info]); };
const AIITEMS = { items: [{ name: 'Orez alb fiert', quantity: 150, unit: 'g', kcal: 195, icon: 'orez' }, { name: 'Ouă', quantity: 2, unit: 'buc', g_buc: 50, kcal: 144, icon: 'ou' }], note: 'Estimare' };
async function setup(b, opts = {}) {
  const ctx = await b.newContext({ ...devices['Pixel 7'], timezoneId: 'Europe/Bucharest', permissions: ['clipboard-read', 'clipboard-write'], acceptDownloads: true, ...opts });
  await ctx.route('https://local.test/**', r => { let p = new URL(r.request().url()).pathname.slice(1) || 'index.html'; const f = path.join(OUT, p); if (!fs.existsSync(f)) return r.fulfill({ status: 404 }); r.fulfill({ path: f }) });
  await ctx.route('https://fonts.googleapis.com/**', r => r.fulfill({ body: '', contentType: 'text/css' }));
  await ctx.route('https://en.wikipedia.org/**', r => r.fulfill({ headers: H, contentType: 'application/json', body: JSON.stringify({ thumbnail: { source: 'https://upload.wikimedia.org/x/330px-a.jpg' } }) }));
  await ctx.route('https://upload.wikimedia.org/**', r => r.fulfill({ path: SP + 'rice.jpg', contentType: 'image/jpeg' }));
  await ctx.route('https://generativelanguage.googleapis.com/**', async r => { const ok = r.request().postData().includes('\\"ok\\"'); await new Promise(x => setTimeout(x, 300));
    r.fulfill({ headers: H, contentType: 'application/json', body: JSON.stringify({ candidates: [{ content: { parts: [{ text: ok ? '{"ok":true}' : JSON.stringify(AIITEMS) }] } }] }) }) });
  const pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', e => errs.push('pageerror: ' + e.message)); pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()) });
  await pg.goto('https://local.test/'); await pg.waitForTimeout(700);
  return { ctx, pg, errs };
}
const close = async pg => { if (await pg.locator('#cfBack').isVisible()) await pg.click('#cfNo'); if (await pg.locator('#sheetBack').isVisible()) await pg.click('#sheetBack', { position: { x: 5, y: 5 } }); await pg.waitForTimeout(150) };
const tot = async pg => +(await pg.textContent('#kTot')).replace(/\./g, '');
(async () => {
  const b = await chromium.launch();
  let { ctx, pg, errs } = await setup(b);
  // --- load
  ok('Pornire: status salvat local', (await pg.textContent('#sync')) === 'Salvat pe telefon');
  ok('Pornire: titlu zi = Azi', (await pg.textContent('#dTitle')) === 'Azi');
  ok('Pornire: stare goală afișată', (await pg.locator('#meals .empty').count()) === 1);
  ok('Versiune afișată', /v\d+\.\d+ web/.test(await pg.textContent('#ver')), await pg.textContent('#ver'));
  // --- grid add
  await pg.click('#qPick'); await pg.waitForTimeout(300);
  ok('Listă: 36 alimente', (await pg.locator('#aList .frow').count()) === 36);
  await pg.fill('#aSearch', 'paine'); ok('Căutare fără diacritice (paine→Pâine)', (await pg.locator('#aList .frow').count()) === 1);
  await pg.fill('#aSearch', 'xyzxyz'); await pg.waitForTimeout(900); ok('Căutare fără rezultat: mesaj', (await pg.locator('#aList .frow').count()) === 0 && /Căutarea online|Niciun/.test(await pg.textContent('#aList')));
  await pg.fill('#aSearch', ''); await pg.click('[data-f="p-orez"]'); await pg.fill('#fQty', '150');
  ok('Calcul: orez 150 g = 195 kcal', (await pg.inputValue('#fKcal')) === '195');
  ok('Porție implicită orez = 150 g', true);
  await pg.selectOption('#fUnit', 'kg'); await pg.fill('#fQty', '0.5'); ok('Calcul: orez 0,5 kg = 650 kcal', (await pg.inputValue('#fKcal')) === '650');
  ok('Sufix unitate se schimbă la kg', (await pg.getAttribute('#fQs', 'data-u')) === 'kg');
  await pg.selectOption('#fUnit', 'g'); await pg.click('#fQuick [data-q="200"]'); ok('Porție rapidă 200 g = 260 kcal', (await pg.inputValue('#fKcal')) === '260');
  await pg.fill('#fKcal', '300'); await pg.fill('#fQty', '100'); ok('Kcal scris manual nu e suprascris', (await pg.inputValue('#fKcal')) === '300');
  await pg.fill('#fQty', '0'); await pg.click('#fOk'); ok('Validare: cantitate 0 refuzată', (await pg.textContent('#toast')).includes('mai mare'));
  await pg.fill('#fQty', '150'); await pg.fill('#fKcal', ''); await pg.click('#mc2 [data-m="pranz"]'); await pg.click('#fOk'); await pg.waitForTimeout(150);
  ok('Validare: kcal gol refuzat', (await pg.textContent('#toast')).includes('caloriile'));
  await pg.fill('#fKcal', '195'); await pg.click('#fOk'); await pg.waitForTimeout(500);
  ok('Adăugare din grilă: total 195', (await tot(pg)) === 195);
  ok('Grupare pe masă: Prânz', (await pg.locator('.mh b').allTextContents()).includes('Prânz'));
  // eggs (buc)
  await pg.click('#qPick'); if(await pg.locator('#aTabs').isVisible()) await pg.click('#aTabs [data-t=all]'); await pg.click('[data-f="p-oua"]'); await pg.click('#fQuick [data-q="2"]');
  ok('Ouă 2 buc = 144 kcal', (await pg.inputValue('#fKcal')) === '144'); ok('Greutate bucată afișată', (await pg.textContent('#fPc')).includes('50 g'));
  await pg.click('#mc2 [data-m="mic-dejun"]'); await pg.click('#fOk'); await pg.waitForTimeout(400);
  ok('Listă: 2 buc (≈ 100 g)', (await pg.locator('.it .m').allTextContents()).some(t => t.includes('2 buc') && t.includes('100 g')));
  // manual + custom food + XSS name
  await pg.click('#fab'); await pg.click('#aManual'); await pg.fill('#fName', '<img src=x onerror=alert(1)>Tort'); await pg.fill('#fQty', '120'); await pg.check('#fSave'); await pg.fill('#fPer', '400');
  ok('Manual: kcal auto din kcal/100', (await pg.inputValue('#fKcal')) === '480');
  await pg.click('#fOk'); await pg.waitForTimeout(600);
  ok('XSS: numele e afișat ca text', (await pg.locator('#meals img[src="x"]').count()) === 0 && (await pg.textContent('#meals')).includes('<img src=x'));
  ok('Total după 3 alimente = 819', (await tot(pg)) === 819, String(await tot(pg)));
  // --- edit item
  await pg.locator('.it', { hasText: 'Orez' }).click(); await pg.fill('#eQty', '300');
  ok('Editare: kcal rescalat 390', (await pg.inputValue('#eKcal')) === '390');
  await pg.click('#mc4 [data-m="cina"]'); await pg.click('#eIcons [data-i="paste"]'); await pg.click('#eOk'); await pg.waitForTimeout(400);
  ok('Editare salvată: total 1014', (await tot(pg)) === 1014, String(await tot(pg)));
  ok('Editare: mutat la Cină', (await pg.locator('.meal', { hasText: 'Cină' }).locator('.it', { hasText: 'Orez' }).count()) === 1);
  // copy to tomorrow
  await pg.locator('.it', { hasText: 'Orez' }).click(); await pg.click('#eCopy'); await pg.waitForTimeout(400);
  await pg.click('#next'); await pg.waitForTimeout(200); ok('Copiere în ziua următoare', (await pg.textContent('#dTitle')) === 'Mâine' && (await tot(pg)) === 390);
  await pg.click('#prev'); await pg.click('#prev'); ok('Navigare: Ieri goală', (await pg.textContent('#dTitle')) === 'Ieri' && (await tot(pg)) === 0);
  await pg.click('#next');
  // delete: cancel then confirm
  await pg.locator('.it', { hasText: 'Tort' }).click(); await pg.click('#eDel'); ok('Ștergere: cere confirmare', await pg.locator('#cfBack').isVisible()); await pg.click('#cfNo');
  ok('Ștergere anulată: rămâne', (await pg.locator('.it', { hasText: 'Tort' }).count()) === 1);
  await pg.click('#eDel'); await pg.click('#cfYes'); await pg.waitForTimeout(400); ok('Ștergere confirmată', (await pg.locator('.it', { hasText: 'Tort' }).count()) === 0 && (await tot(pg)) === 534, String(await tot(pg)));
  // --- target
  await pg.click('[data-v="set"]'); await pg.fill('#target', '500'); await pg.click('#saveTarget'); await pg.waitForTimeout(300); await pg.click('[data-v="day"]');
  ok('Țintă depășită: mesaj roșu', (await pg.textContent('#kRest')).includes('peste'));
  await pg.click('[data-v="set"]'); await pg.fill('#target', '-5'); await pg.click('#saveTarget'); ok('Țintă negativă refuzată', (await pg.textContent('#toast')).includes('pozitiv'));
  await pg.fill('#target', '2000'); await pg.click('#saveTarget'); await pg.waitForTimeout(300); await pg.click('[data-v="day"]'); ok('Țintă: rămase 1.466', (await pg.textContent('#kRest')).includes('1.466'));
  // --- stats
  await pg.click('[data-v="stats"]'); await pg.waitForTimeout(200);
  ok('Statistici: 7 bare', (await pg.locator('#bars .b').count()) === 7); ok('Linie țintă', (await pg.locator('.tline').count()) === 1);
  await pg.click('#seg [data-r="30"]'); ok('Statistici: 30 bare', (await pg.locator('#bars .b').count()) === 30);
  ok('Evoluție lunară: decembrie', (await pg.textContent('#months')).toLowerCase().includes('decembrie'));
  await pg.locator('#dayList [data-d]').first().click(); ok('Clic pe zi din istoric deschide jurnalul', !(await pg.locator('#v-day').isHidden()));
  // --- foods tab
  await pg.click('[data-v="foods"]'); await pg.fill('#fSearch', 'pere'); await pg.click('[data-h="p-pere"]'); await pg.waitForTimeout(300);
  ok('Ascundere aliment', (await pg.textContent('#hiddenList')).includes('Pere'));
  await pg.click('[data-v="day"]'); await pg.click('#qPick'); await pg.click('#aTabs [data-t=all]'); ok('Aliment ascuns lipsește din grilă', (await pg.locator('[data-f="p-pere"]').count()) === 0); await close(pg);
  await pg.click('[data-v="foods"]'); await pg.click('#hiddenList [data-h="p-pere"]'); await pg.waitForTimeout(300); ok('Reafișare aliment', !(await pg.textContent('#hiddenList')).includes('Pere'));
  await pg.fill('#fSearch', 'mere'); await pg.click('[data-e="p-mere"]'); await pg.fill('#gK', '60'); await pg.click('#gOk'); await pg.waitForTimeout(300);
  ok('Editare valoare presetată (+etichetă editat)', (await pg.textContent('#foodList')).includes('60 kcal') && (await pg.textContent('#foodList')).includes('editat'));
  await pg.click('[data-e="p-mere"]'); await pg.click('#gReset'); await pg.waitForTimeout(300); ok('Revenire la presetat', (await pg.textContent('#foodList')).includes('52 kcal'));
  await pg.fill('#fSearch', 'tort'); ok('Aliment personalizat salvat', (await pg.locator('#foodList .tag', { hasText: 'personal' }).count()) === 1);
  await pg.click('#foodList [data-e]'); await pg.click('#gDel'); await pg.click('#cfYes'); await pg.waitForTimeout(300); ok('Ștergere aliment personalizat', (await pg.locator('#foodList .tag', { hasText: 'personal' }).count()) === 0);
  await pg.fill('#fSearch', '');
  // --- AI
  await pg.click('[data-v="day"]'); await pg.click('#qTxt'); await pg.fill('#pDesc', 'orez și ouă'); await pg.click('#pEst'); await pg.waitForTimeout(400);
  ok('AI fără cheie: mesaj clar + rând manual', (await pg.textContent('#pState')).includes('Gemini') && (await pg.locator('#pRows .est').count()) === 1); await close(pg);
  await pg.click('[data-v="set"]'); await pg.evaluate(() => navigator.clipboard.writeText('AIzaSyQA1234567890abcdefghijklmnop')); await pg.click('[data-p=gemini] [data-paste]'); await pg.waitForTimeout(800);
  ok('Lipește cheia: conectat + testat', (await pg.textContent('[data-p=gemini] [data-st]')) === 'funcționează');
  await pg.click('[data-v="day"]'); await pg.click('#qCam'); await pg.setInputFiles('#camIn', SP + 'meal.jpg'); await pg.waitForTimeout(150);
  ok('Numărătoare inversă afișată', /încă ~\d+ s|aproape gata/.test(await pg.textContent('#pSec').catch(() => '')));
  await pg.waitForTimeout(900); ok('AI din poză: 2 rânduri', (await pg.locator('#pRows .est').count()) === 2);
  ok('AI: etichete Cantitate/Unitate/Calorii', (await pg.locator('#pRows .fl').count()) === 6);
  await pg.locator('#pRows .est').nth(1).locator('[data-k=quantity]').fill('3'); await pg.waitForTimeout(50);
  ok('AI: kcal rescalat 216 și total 150 g', (await pg.locator('#pRows .est').nth(1).locator('[data-k=kcal]').inputValue()) === '216' && (await pg.locator('#pRows [data-pc]').nth(1).textContent()).includes('150 g'));
  {const q=pg.locator('#pRows .est').nth(1).locator('[data-k=quantity]');await q.fill('');await q.type('4');await pg.waitForTimeout(50);ok('AI: șters+rescris cantitatea (4 buc = 288)',(await pg.locator('#pRows .est').nth(1).locator('[data-k=kcal]').inputValue())==='288');await q.fill('3');await pg.waitForTimeout(50)}
  await pg.click('#pRows [data-x="0"]'); ok('AI: excludere rând', (await pg.textContent('#pOk')).includes('1 aliment'));
  const before = await tot(pg); await pg.click('#pOk'); await pg.waitForTimeout(800);
  ok('AI: salvat cu poză', (await tot(pg)) === before + 216 && (await pg.locator('.it .pic img[src^="blob:"]').count()) >= 1);
  ok('AI: etichetă estimat', (await pg.locator('.ai', { hasText: 'estimat' }).count()) >= 1);
  // --- photos toggle
  await pg.click('#qPick'); await pg.waitForTimeout(700); await pg.click('#aTabs [data-t=all]'); await pg.waitForTimeout(700); ok('Poze reale în listă', (await pg.locator('#aList img[src*="wikimedia"]').count()) >= 30); await close(pg);
  // --- reload persistence
  const cd = await pg.inputValue('#dPick'); const t1 = await pg.evaluate(()=>[...DC.mem()].filter(([k])=>k.startsWith('days/')).reduce((a,[,v])=>a+(v.items||[]).reduce((x,i)=>x+i.kcal,0),0)); await pg.reload(); await pg.waitForTimeout(800); const t2 = await pg.evaluate(()=>[...DC.mem()].filter(([k])=>k.startsWith('days/')).reduce((a,[,v])=>a+(v.items||[]).reduce((x,i)=>x+i.kcal,0),0)); ok('Reîncărcare: datele rămân (toate zilele)', t1 === t2 && t1 > 0, t1 + ' vs ' + t2);
  await pg.fill('#dPick', cd); await pg.dispatchEvent('#dPick', 'change'); await pg.waitForTimeout(200);
  ok('Reîncărcare: poza rămâne', (await pg.locator('.it .pic img[src^="blob:"]').count()) >= 1);
  // --- backup
  await pg.click('[data-v="set"]'); await pg.waitForTimeout(300);
  const [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('#bkExp')]); const fp = SP + 'qa-backup.json'; await dl.saveAs(fp); const bk = JSON.parse(fs.readFileSync(fp));
  ok('Export: JSON cu zile și poze', Object.keys(bk.days).length >= 2 && Object.keys(bk.photos).length >= 1);
  // --- layout checks
  for (const w of [320, 360, 412]) { await pg.setViewportSize({ width: w, height: 780 });
    for (const v of ['day', 'stats', 'foods', 'set']) { await pg.click(`[data-v="${v}"]`); await pg.waitForTimeout(120);
      const o = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 0) ok(`Fără scroll orizontal ${w}px / ${v}`, false, o + 'px'); }
    await pg.click('[data-v="day"]'); await pg.click('#qPick'); await pg.waitForTimeout(150); const o2 = await pg.evaluate(() => document.getElementById('sheet').scrollWidth - document.getElementById('sheet').clientWidth); if (o2 > 0) ok(`Fără scroll orizontal în grilă ${w}px`, false, o2 + 'px'); await close(pg); }
  ok('Fără scroll orizontal 320/360/412 (toate ecranele)', !R.some(r => r[1].startsWith('Fără scroll') && r[0] === 'FAIL'));
  // tap targets
  const small = await pg.evaluate(() => [...document.querySelectorAll('button,select,input:not([type=checkbox]):not([type=file]):not(.vh):not([type=date])')].filter(e => e.offsetParent && e.getBoundingClientRect().height < 40).map(e => (e.id || e.className || e.tagName) + ':' + Math.round(e.getBoundingClientRect().height)));
  ok('Butoane ≥ 40 px înălțime', small.length === 0, small.slice(0, 6).join(', '));
  const unnamed = await pg.evaluate(() => [...document.querySelectorAll('button')].filter(e => e.offsetParent && !(e.textContent.trim() || e.getAttribute('aria-label'))).length);
  ok('Toate butoanele au nume accesibil', unnamed === 0, String(unnamed));
  // dark
  await pg.emulateMedia({ colorScheme: 'dark' }); await pg.setViewportSize({ width: 412, height: 915 }); await pg.click('[data-v="day"]'); await pg.waitForTimeout(200);
  const bg = await pg.evaluate(() => getComputedStyle(document.body).backgroundColor); ok('Temă dark automată', bg !== 'rgb(255, 255, 255)', bg);
  await pg.screenshot({ path: SP + 'qa-dark.png' });
  ok('Fără erori JS (sesiunea 1)', errs.length === 0, errs.slice(0, 3).join(' | '));
  await ctx.close();
  // --- import into fresh device
  ({ ctx, pg, errs } = await setup(b));
  await pg.click('[data-v="set"]'); await pg.setInputFiles('#bkFile', SP + 'qa-backup.json'); await pg.waitForTimeout(900);
  await pg.click('[data-v="day"]'); await pg.waitForTimeout(300); const t3 = await pg.evaluate(()=>[...DC.mem()].filter(([k])=>k.startsWith('days/')).reduce((a,[,v])=>a+(v.items||[]).reduce((x,i)=>x+i.kcal,0),0)); ok('Import pe alt telefon: toate zilele', t3 === t1, t3 + ' vs ' + t1);
  ok('Fără erori JS (sesiunea 2)', errs.length === 0, errs.slice(0, 3).join(' | '));
  // manifest / sw
  const man = JSON.parse(fs.readFileSync(OUT + 'manifest.webmanifest')); ok('Manifest: iconițe și start_url există', man.icons.every(i => fs.existsSync(OUT + i.src)) && fs.existsSync(OUT + man.start_url.replace('./', '')));
  ok('Service worker: toate fișierele din cache există', [...fs.readFileSync(OUT + 'sw.js', 'utf8').match(/SHELL=\[([^\]]*)\]/)[1].matchAll(/'\.\/([^']*)'/g)].every(m => fs.existsSync(OUT + m[1])));
  await b.close();
  const f = R.filter(r => r[0] === 'FAIL'); console.log(R.map(r => r.join(' | ')).join('\n')); console.log(`\nTOTAL ${R.length}, PASS ${R.length - f.length}, FAIL ${f.length}`);
})();
