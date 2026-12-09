# Daily Calories

Aplicație web pentru monitorizarea caloriilor zilnice, optimizată pentru telefon, în limba română.

- Introducere din pictograme (36 de alimente), din poză sau din descriere (estimare automată, editabilă)
- Mese: mic dejun, prânz, cină, gustare
- Țintă zilnică opțională cu indicator de progres
- Istoric pe zile, statistici pe 7 și 30 de zile și pe luni
- Temă light/dark automată

**Aplicația publicată:** https://claude.ai/artifact/GsphDv8GqxvGZEmyWSkawu

## Important

`index.html` rulează ca artifact Claude. Salvarea datelor (`db`), pozele (`assets`) și estimarea din poză (`sample`) vin de la platforma Claude prin `window.claude.use(...)`. Deschis direct din acest depozit (sau prin GitHub Pages), fișierul arată interfața, dar afișează „Offline” și nu poate salva date.

Schema bazei de date și instrucțiunile de citire/scriere: [Daily_Calories.md](Daily_Calories.md).
