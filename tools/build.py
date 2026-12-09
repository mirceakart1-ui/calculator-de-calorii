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
rep('`<img src="/_blob/${i.photo}" alt="" loading="lazy" onerror="this.remove()">`', '`<img data-pid="${i.photo}" alt="">`')
rep('`<img src="/_blob/${it.photo}" alt="Poza mesei">`', '`<img data-pid="${it.photo}" alt="Poza mesei">`')
# settings section
rep('''    <h2>Despre date</h2>
    <p class="hint">Datele se salvează în baza de date a aplicației (colecțiile <b>days</b> și <b>settings</b>), cu datele calendaristice în fusul orar Europe/Bucharest. Pozele se păstrează ca fișiere ale aplicației. Estimările din poză sau descriere sunt aproximative și pot fi corectate înainte de salvare.</p>''',
'''    <h2>Motor AI</h2>
    <p class="hint">Pentru estimarea caloriilor din poză sau din descriere, alege un furnizor și lipește cheia ta API. Cheia rămâne doar pe acest telefon și se trimite doar furnizorului ales.</p>
    <label for="aiProv">Furnizor</label>
    <select class="inp" id="aiProv"><option value="">Fără AI</option><option value="anthropic">Claude (Anthropic)</option><option value="openai">ChatGPT (OpenAI)</option><option value="gemini">Gemini (Google)</option></select>
    <div id="aiBox" hidden>
      <label for="aiKey">Cheie API <span id="aiKeyName" class="hint"></span></label>
      <div style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px"><input class="inp" id="aiKey" type="password" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="sb" id="aiShow">Arată</button></div>
      <p class="hint">Obții cheia de la <a id="aiLink" target="_blank" rel="noopener" style="color:var(--acc)"></a></p>
      <label for="aiModel">Model (opțional)</label>
      <input class="inp" id="aiModel" autocomplete="off" autocapitalize="off" spellcheck="false">
    </div>
    <div class="row2" style="margin-top:12px"><button class="btn" id="aiSave">Salvează</button><button class="btn s" id="aiTest">Testează</button></div>
    <p class="hint" id="aiState" aria-live="polite"></p>
    <h2>Copie de siguranță</h2>
    <p class="hint">Datele stau doar pe acest telefon, în browser. Fă periodic o copie și păstreaz-o (de ex. în Google Drive). Dacă ștergi datele browserului sau schimbi telefonul, le recuperezi cu Importă.</p>
    <label class="chk"><input type="checkbox" id="bkPh" checked> Include pozele</label>
    <div class="row2" style="margin-top:8px"><button class="btn" id="bkExp">Exportă</button><button class="btn s" id="bkImp">Importă</button></div>
    <input type="file" id="bkFile" accept="application/json,.json" class="vh" tabindex="-1" aria-hidden="true">
    <p class="hint" id="bkInfo"></p>
    <h2>Instalare pe telefon</h2>
    <button class="btn s" id="instBtn" hidden>Instalează aplicația</button>
    <p class="hint"><b>Android (Chrome):</b> meniul ⋮ → „Instalează aplicația” sau „Adaugă pe ecranul de pornire”.<br><b>iPhone (Safari):</b> butonul Partajare → „Adaugă pe ecranul principal”.<br>După instalare, aplicația pornește și fără internet. Datele calendaristice folosesc fusul orar Europe/Bucharest.</p>''')
# status texts
rep("$('sync').textContent='Sincronizat'", "$('sync').textContent='Salvat pe telefon'")
rep("'Datele nu pot fi încărcate încă. Verifică conexiunea și că ești autentificat în Claude.'", "'Datele locale nu pot fi încărcate. Reîncarcă pagina.'")
rep("'Baza de date nu este disponibilă în această vizualizare. Deschide aplicația din Claude, autentificat.'", "'Stocarea locală nu este disponibilă în acest browser.'")
rep('<span class="status" id="sync">Se conectează…</span>', '<span class="status" id="sync">Se încarcă…</span>')
rep('<p class="hint" id="pNoAi" ${sample?\'hidden\':\'\'}>Estimarea automată nu este disponibilă aici. Completează alimentele mai jos.</p>',
    '<p class="hint" id="pNoAi" ${sample?\'hidden\':\'\'}>Estimarea automată nu este disponibilă aici. Completează alimentele mai jos.</p>')
# AI error messages
rep("""else $('pState').innerHTML=`<p class="hint">${c==='rate_limited'?'Prea multe cereri acum. Încearcă puțin mai târziu.':c==='refused'?'Nu am putut analiza această poză.':'Estimarea nu a reușit. Încearcă din nou.'}</p>`}""",
"""else if(c==='no_key'){$('pState').innerHTML='<p class="hint">Nu ai ales un motor AI. Mergi la Setări → Motor AI (Claude, ChatGPT sau Gemini) sau completează alimentele manual mai jos.</p>';if(!rows.length)$('pAdd').click()}
      else $('pState').innerHTML=`<p class="hint">${c==='rate_limited'?'Prea multe cereri sau credit epuizat la furnizorul AI. Încearcă mai târziu.':c==='bad_key'?'Cheia API nu este acceptată. Verifică în Setări → Motor AI.':c==='bad_request'?'Furnizorul a refuzat cererea (model greșit?): '+esc(String(e.message||'').slice(0,160)):c==='network'?'Fără internet sau serverul AI nu răspunde.':c==='refused'?'Nu am putut analiza această poză.':'Estimarea nu a reușit: '+esc(String(e&&e.message||'').slice(0,160))}</p>`}""")
# meta description
rep('<meta name="claude:search" content="', '<meta name="description" content="Contor de calorii pe telefon: pictograme, poză, estimare AI, date salvate local."><meta name="claude:search" content="')
# inject shim before main script, settings after
rep('<script>\n{\nconst TZ', '<script>\n' + shim + '\n</script>\n<script>\n{\nconst TZ')
src = src.replace('}\n</script>\n</body>', '}\n</script>\n<script>\n' + sett + '\n</script>\n</body>')
assert 'window.DC' in src and 'aiProv' in src and "$('bkExp')" in src
out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else root)
out.mkdir(parents=True, exist_ok=True)
(out / 'index.html').write_text(src)
print('ok', len(src))
