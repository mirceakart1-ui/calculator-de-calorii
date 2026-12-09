# Daily Calories

Aplicație pentru monitorizarea caloriilor zilnice, optimizată pentru telefon, în limba română.

- Introducere din pictograme (36 de alimente), din poză sau din descriere (estimare AI, editabilă)
- Mese: mic dejun, prânz, cină, gustare
- Țintă zilnică opțională cu indicator de progres
- Istoric pe zile, statistici pe 7 și 30 de zile și pe luni
- Temă light/dark automată

## Funcții (v3)

- **Alimente:** 36 presetate cu porții de casă (bol, felie, lingură, pahar), favorite ★, recente, căutare vocală, **produse din magazin** (Open Food Facts) și **cod de bare** — versiunea web
- **Poză / descriere → estimare AI** (Claude, ChatGPT, Gemini gratuit, OpenRouter), cu valori nutritive (carbohidrați, grăsimi, proteine, fibre)
- **Apă** pe zi, **greutate** cu grafic și IMC, **post intermitent** cu cronometru, **obiceiuri** (ultimele 30 de zile)
- **Țintă calculată** (Mifflin-St Jeor), **mementouri** pentru mese și apă, **plan de mese** și **rețete** generate de AI
- Glisare între pagini, ferestre care urmăresc degetul, temă light/dark, offline

## Două versiuni

| | Versiunea web (acest depozit, rădăcina) | Versiunea Claude (`claude-artifact/`) |
|---|---|---|
| Unde rulează | Orice browser, instalabilă pe telefon (PWA), merge offline | Ca artifact în Claude: https://claude.ai/artifact/GsphDv8GqxvGZEmyWSkawu |
| Unde stau datele | Local, în telefon (IndexedDB), cu export/import JSON | Baza de date partajată a artifactului, citibilă din alte conversații Claude |
| Estimare din poză | Cu cheia ta API: Claude (Anthropic), ChatGPT (OpenAI) sau Gemini (Google) | Prin contul Claude |

Cele două versiuni **nu** își sincronizează datele între ele.

## Publicare cu GitHub Pages

Activ la: https://mirceakart1-ui.github.io/calculator-de-calorii/


1. În depozit: **Settings → Pages**.
2. La **Source** alege **Deploy from a branch**.
3. La **Branch** alege `main` și folderul `/ (root)`, apoi **Save**.
4. După 1–2 minute aplicația e la `https://mirceakart1-ui.github.io/calculator-de-calorii/`.

## Instalare pe telefon

- **Android (Chrome):** deschide linkul → meniul ⋮ → „Instalează aplicația”.
- **iPhone (Safari):** deschide linkul → Partajare → „Adaugă pe ecranul principal”.

## Motor AI

În aplicație: **Setări → Motoare AI**. Poți conecta toate trei deodată: lipești cheia fiecăruia, apeși **Testează**, alegi **Motorul principal** și **Salvează motoarele**. Cu opțiunea „încearcă automat celelalte”, dacă motorul principal nu răspunde (cheie greșită, credit epuizat, server căzut), estimarea trece la următorul. Mesajul estimării arată ce motor a răspuns.

**Mai multe chei per motor:** în fiecare card, „+ Adaugă altă cheie (alt cont)” (lipește din clipboard). Ordinea la o estimare: cheile motorului principal (pornind de la ultima care a mers), apoi motoarele următoare.

**Cel mai simplu: OpenRouter.** Apeși **Conectează-te**, intri pe OpenRouter (cu Google sau email), apeși **Authorize** și aplicația primește automat cheia. Din același cont folosești modele Claude, GPT sau Gemini (câmpul Model, ex. `~anthropic/claude-haiku-latest`, `~anthropic/claude-sonnet-latest`, `~openai/gpt-sol-latest`). Necesită credit la https://openrouter.ai/settings/credits.

| Furnizor | Unde obții cheia | Model implicit |
|---|---|---|
| OpenRouter | butonul Conectează-te (automat) | `~anthropic/claude-haiku-latest` |
| Claude (Anthropic) | https://console.anthropic.com/settings/keys | `claude-haiku-5-5` |
| ChatGPT (OpenAI) | https://platform.openai.com/api-keys | `gpt-6-luna` |
| Gemini (Google) — **gratuit** | https://aistudio.google.com/apikey | `gemini-3.1-flash-lite` (rapid; apoi automat `gemini-3.5-flash`, `gemini-2.5-flash-lite`, `gemini-2.5-flash`) |

Cheia se salvează doar în browserul telefonului și se trimite direct furnizorului ales. Abonamentele Claude Pro, ChatGPT Plus sau Gemini Advanced nu dau acces API: cheia API se plătește separat, după utilizare (Gemini are și un nivel gratuit). Modelul se poate schimba în câmpul „Model”.

## Poze reale

În versiunea web, alimentele presetate folosesc fotografii libere de drepturi de pe Wikipedia / Wikimedia Commons (descărcate la prima folosire și păstrate pe telefon). Autorii și licențele: Setări → Poze alimente → „Vezi sursele și autorii pozelor”. Se pot opri din același loc. Pozele proprii (Alimente → Editează) au prioritate.

## Structură

- `index.html`, `manifest.webmanifest`, `sw.js`, iconițe — versiunea web
- `claude-artifact/index.html` — versiunea Claude (sursa)
- `tools/` — `shim.js` (stocare locală + motoare AI), `settings.js` (setări, backup, instalare), `build.py` (generează `index.html` din versiunea Claude: `python3 tools/build.py`)
- `tools/qa.js` — test automat (68 verificări, Playwright): `QA_ASSETS=<folder cu meal.jpg și rice.jpg> node tools/qa.js`
- `Daily_Calories.md` — schema datelor (aceeași în ambele versiuni)
