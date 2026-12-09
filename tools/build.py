import re, sys, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
src = (root / 'claude-artifact/index.html').read_text()
shim = (root / 'tools/shim.js').read_text()
sett = (root / 'tools/settings.js').read_text()

def rep(old, new, count=1):
    global src
    if old not in src:
        sys.exit('MISSING: ' + old[:80])
    src = src.replace(old, new, count)

# head: PWA tags
rep('<link rel="preconnect"', '''<meta name="theme-color" content="#ff5a36">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon-192.png" type="image/png">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Calorii">
<link rel="preconnect"''')
# photos: local blobs via data-pid
rep('const phImg=(id,alt=\'\')=>`<img src="/_blob/${id}" alt="${esc(alt)}" loading="lazy" onerror="this.remove()">`;', 'const phImg=(id,alt=\'\')=>`<img data-pid="${id}" alt="${esc(alt)}">`;')
# settings section
rep('''    <h2>Despre date</h2>
    <p class="hint">Datele se salvează în baza de date a aplicației (colecțiile <b>days</b> și <b>settings</b>), cu datele calendaristice în fusul orar Europe/Bucharest. Pozele se păstrează ca fișiere ale aplicației. Estimările din poză sau descriere sunt aproximative și pot fi corectate înainte de salvare.</p>''',
'''    <h2>Motoare AI</h2>
    <p class="hint">Pentru estimarea din poză sau descriere poți conecta unul, două sau toate trei motoarele. Cheile rămân doar pe acest telefon și fiecare se trimite doar furnizorului ei.</p>
    <div id="aiCards"></div>
    <label for="aiActive">Motor principal</label>
    <select class="inp" id="aiActive"></select>
    <label class="chk"><input type="checkbox" id="aiFb"> Dacă motorul principal nu răspunde, încearcă automat celelalte</label>
    <button class="btn" id="aiSave" style="margin-top:12px">Salvează motoarele</button>
    <p class="hint" id="aiState" aria-live="polite"></p>
    <h2>Poze alimente</h2>
    <div class="seg" id="wkSeg" role="group" aria-label="Aspect alimente"><button data-w="icons" aria-pressed="false">Iconițe</button><button data-w="photos" aria-pressed="false">Poze reale</button></div>
    <p class="hint">Fotografii libere de drepturi (Wikimedia Commons), descărcate o singură dată și păstrate pe telefon. Pozele tale (Alimente → Editează) au prioritate.</p>
    <button class="btn s" id="wkCred" style="margin-top:8px">Vezi sursele și autorii pozelor</button>
    <ul class="list" id="wkList" style="margin-top:8px"></ul>
    <h2>Copie de siguranță</h2>
    <p class="hint">Datele stau doar pe acest telefon, în browser. Fă periodic o copie și păstreaz-o (de ex. în Google Drive). Dacă ștergi datele browserului sau schimbi telefonul, le recuperezi cu Importă.</p>
    <label class="chk"><input type="checkbox" id="bkPh" checked> Include pozele</label>
    <div class="row2" style="margin-top:8px"><button class="btn" id="bkExp">Exportă</button><button class="btn s" id="bkImp">Importă</button></div>
    <input type="file" id="bkFile" accept="application/json,.json" class="vh" tabindex="-1" aria-hidden="true">
    <p class="hint" id="bkInfo"></p>
    <h2>Instalare pe telefon</h2>
    <button class="btn s" id="instBtn" hidden>Instalează aplicația</button>
    <p class="hint"><b>Android (Chrome):</b> meniul ⋮ → „Instalează aplicația” sau „Adaugă pe ecranul de pornire”.<br><b>iPhone (Safari):</b> butonul Partajare → „Adaugă pe ecranul principal”.<br>După instalare, aplicația pornește și fără internet. Datele calendaristice folosesc fusul orar Europe/Bucharest.</p>''')
rep('<div class="ver" id="ver">v2.10</div>', '<div class="ver" id="ver">v2.10 web</div>')
rep("const foodPic=f=>svgI(f.icon||guessIcon(f.name))+(assetOk(f.photo)?phImg(f.photo):'');",
    "const foodPic=f=>svgI(f.icon||guessIcon(f.name))+(assetOk(f.photo)?phImg(f.photo):(window.DC&&DC.WK[f.id]&&DC.wkOn()?`<img data-wk=\"${f.id}\" alt=\"\">`:''));")
rep("function picHTML(i){return svgI(i.icon||guessIcon(i.name))+(assetOk(i.photo)?phImg(i.photo):'')}",
    "function picHTML(i){return svgI(i.icon||guessIcon(i.name))+(assetOk(i.photo)?phImg(i.photo):(i.fid&&window.DC&&DC.WK[i.fid]&&DC.wkOn()?(()=>{const f=foods().find(x=>x.id===i.fid);return f&&assetOk(f.photo)?phImg(f.photo):`<img data-wk=\"${i.fid}\" alt=\"\">`})():''))}")
rep("${assetOk(f.photo)?`<span class=\"tph\">${foodPic(f)}</span>`:svgI(f.icon||guessIcon(f.name))}","<span class=\"tph\">${foodPic(f)}</span>")
# status texts
rep("$('sync').textContent='Sincronizat'", "$('sync').textContent='Salvat pe telefon'")
rep("'Datele nu pot fi încărcate încă. Verifică conexiunea și că ești autentificat în Claude.'", "'Datele locale nu pot fi încărcate. Reîncarcă pagina.'")
rep("'Baza de date nu este disponibilă în această vizualizare. Deschide aplicația din Claude, autentificat.'", "'Stocarea locală nu este disponibilă în acest browser.'")
rep('<span class="status" id="sync">Se conectează…</span>', '<span class="status" id="sync">Se încarcă…</span>')
rep('<p class="hint" id="pNoAi" ${sample?\'hidden\':\'\'}>Estimarea automată nu este disponibilă aici. Completează alimentele mai jos.</p>',
    '<p class="hint" id="pNoAi" ${sample?\'hidden\':\'\'}>Estimarea automată nu este disponibilă aici. Completează alimentele mai jos.</p>')
# AI error messages
rep("""else $('pState').innerHTML=`<p class="hint">${c==='rate_limited'?'Prea multe cereri acum. Încearcă puțin mai târziu.':c==='refused'?'Nu am putut analiza această poză.':'Estimarea nu a reușit. Încearcă din nou.'}</p>`}""",
"""else if(c==='no_key'){$('pState').innerHTML='<p class="hint">Nu ai conectat un motor AI. Gratuit: Setări → Motoare AI → Gemini → „Obține cheia” → „Lipește cheia”. Până atunci, completează alimentele manual mai jos.</p>';if(!rows.length)$('pAdd').click()}
      else $('pState').innerHTML=`<p class="hint">${c==='rate_limited'?'Prea multe cereri sau credit epuizat la furnizorul AI. Încearcă mai târziu.':c==='bad_key'?'Cheia API nu este acceptată. Verifică în Setări → Motor AI.':c==='bad_request'?'Furnizorul a refuzat cererea (model greșit?): '+esc(String(e.message||'').slice(0,160)):c==='network'?'Fără internet sau serverul AI nu răspunde.':c==='refused'?'Nu am putut analiza această poză.':'Estimarea nu a reușit: '+esc(String(e&&e.message||'').slice(0,160))}</p>`}""")
# meta description
rep('<meta name="claude:search" content="', '<meta name="description" content="Contor de calorii pe telefon: pictograme, poză, estimare AI, date salvate local."><meta name="claude:search" content="')
# inject shim before main script, settings after
rep('<script>\n{\nconst TZ', '<script>\n' + shim + '\n</script>\n<script>\n{\nconst TZ')
src = src.replace('}\n</script>\n</body>', '}\n</script>\n<script>\n' + sett + '\n</script>\n</body>')
assert 'window.DC' in src and 'aiCards' in src and "$('bkExp')" in src
out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else root)
out.mkdir(parents=True, exist_ok=True)
(out / 'index.html').write_text(src)
print('ok', len(src))
