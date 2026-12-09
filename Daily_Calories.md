# Daily Calories — documentație

## Aplicația

- **Link:** https://claude.ai/artifact/GsphDv8GqxvGZEmyWSkawu
- **Slug artifact (pentru instrumentele Claude):** `8091a91a-7983-4977-a91b-df30d367697c`
- **Proprietar:** Mircea Olar (artifact privat până la partajare)
- **Stocare:** capabilitatea `db` a artifactului (bază de date partajată, persistentă). Nu se folosește localStorage.
- **Capabilități declarate:** `db: { rules: [{ path: "", read: "interact", write: "interact" }] }`, `user: {}`, `assets: {}` (pozele meselor), `sample: { images: true }` (estimarea caloriilor din poză sau descriere).

## Cum se introduce mâncarea

- **Pictograme:** grilă cu 36 de alimente presetate, fiecare cu pictograma lui; atingi alimentul, alegi cantitatea (sau o porție rapidă) și caloriile se calculează automat.
- **Poză:** faci o poză sau alegi una din galerie; Claude identifică alimentele și estimează cantitatea și caloriile; poți corecta fiecare rând, exclude rânduri sau adăuga rânduri înainte de salvare. Poza rămâne atașată la masă.
- **Descriere:** scrii ce ai mâncat (ex: „2 ouă ochiuri și o felie de pâine”) și primești aceeași listă editabilă.
- **Manual:** nume, cantitate, kcal, pictogramă și poză opțională.
- Fiecare înregistrare aparține unei mese: Mic dejun, Prânz, Cină sau Gustare.

Estimările din poză sau descriere sunt aproximative și sunt marcate „estimat” până le corectezi.

## Fus orar și formate

- Fus orar: **Europe/Bucharest** pentru toate datele calendaristice.
- Dată: `YYYY-MM-DD` (ex: `2026-12-10`) — este și ID-ul documentului din `days`.
- Ora înregistrării (`t`): ISO 8601 cu offsetul României, ex: `2026-12-10T08:15:30+02:00` (vara `+03:00`).

## Colecții

### `days` — un document per zi, ID = data

Cale: `days/<YYYY-MM-DD>`

```json
{
  "date": "2026-12-10",
  "items": [
    {
      "id": "mxgo8d4o395zpi",
      "name": "Orez alb (fiert)",
      "quantity": 150,
      "unit": "g",
      "kcal": 195,
      "t": "2026-12-10T13:05:12+02:00",
      "meal": "pranz",
      "icon": "orez",
      "photo": "3f2a9c0d1e4b5a6c7d8e9f0a1b2c3d4e",
      "ai": true
    }
  ]
}
```

| Câmp | Tip | Descriere |
|---|---|---|
| `date` | string | Aceeași valoare ca ID-ul documentului |
| `items[].id` | string | ID unic al înregistrării (orice șir unic; aplicația folosește base36 timp+aleator) |
| `items[].name` | string | Numele alimentului |
| `items[].quantity` | number | Cantitatea (> 0) |
| `items[].unit` | string | Una din: `g`, `kg`, `ml`, `L`, `buc` (bucăți) |
| `items[].kcal` | number | Caloriile totale ale înregistrării (întreg, deja calculate) |
| `items[].t` | string | Data și ora înregistrării, ISO 8601 cu offset Europe/Bucharest |
| `items[].meal` | string, opțional | `mic-dejun`, `pranz`, `cina` sau `gustare`. Dacă lipsește, aplicația deduce masa din ora `t` |
| `items[].icon` | string, opțional | ID-ul pictogramei (lista mai jos). Dacă lipsește, se ghicește din nume |
| `items[].photo` | string, opțional | ID-ul pozei (asset al artifactului, 32 caractere). Se afișează de la `/_blob/<id>` |
| `items[].pieceG` | number, opțional | Doar pentru `unit: "buc"`: greutatea estimată a unei bucăți, în grame (afișată discret: „1 buc ≈ 50 g”) |
| `items[].fid` | string, opțional | ID-ul alimentului din listă (ex. `p-orez`), când înregistrarea vine din pictograme |
| `items[].nutr` | obiect, opțional | Valori nutritive pentru porție, în grame: `{ "c": carbohidrați, "f": grăsimi, "p": proteine, "fi": fibre }` |
| `items[].portion` | string, opțional | Porția de casă aleasă (ex: „2 felii”, „1 bol”); `quantity` rămâne în g/ml/buc |
| `items[].ai` | boolean, opțional | `true` dacă valorile vin dintr-o estimare din poză/descriere și nu au fost corectate |

Câmp opțional al zilei: `water` (number) — ml de apă băuți în acea zi.

Totalul zilei = suma `items[].kcal`. O zi fără document = zi fără înregistrări. O zi cu `items: []` este tot o zi goală.

### `settings` — un singur document, ID = `main`

Cale: `settings/main`

```json
{
  "dailyTarget": 2000,
  "customFoods": [
    { "id": "c-mxgo8e4rd5fqaq", "name": "Ciocolată X", "kcalPer100": 540, "unit": "g" },
    { "id": "p-mere", "name": "Mere", "kcalPer100": 55, "unit": "g" }
  ],
  "hidden": ["p-pere"]
}
```

| Câmp | Tip | Descriere |
|---|---|---|
| `dailyTarget` | number sau `null` | Ținta zilnică de kcal; `null` = fără țintă (fără indicator de progres) |
| `customFoods[].id` | string | `c-...` pentru alimente personalizate; un ID `p-...` suprascrie un aliment presetat |
| `customFoods[].name` | string | Nume |
| `customFoods[].kcalPer100` | number | kcal per 100 g (`unit: "g"`), per 100 ml (`unit: "ml"`), sau **per bucată** (`unit: "buc"`) |
| `customFoods[].unit` | string | Unitatea de bază: `g`, `ml` sau `buc` |
| `customFoods[].icon` | string, opțional | ID-ul pictogramei |
| `customFoods[].mac` | number[4], opțional | `[carbohidrați, grăsimi, proteine, fibre]` per 100 g / 100 ml (sau per bucată la `buc`) |
| `customFoods[].photo` | string, opțional | ID-ul pozei reale a alimentului (înlocuiește pictograma). O intrare cu ID `p-...` poate conține doar câmpurile suprascrise, de ex. `{ "id": "p-orez", "photo": "…" }` |
| `profile` | obiect, opțional | Date pentru calculul țintei: `{ sex: "m"|"f", age, heightCm, weightKg, activity (1.2–1.9), goal (kcal/zi: -500, -250, 0, 250) }` |
| `favorites` | string[] | ID-urile alimentelor favorite (★) |
| `waterTarget` | number, opțional | Ținta de apă pe zi, ml (implicit 2000) |
| `fastGoal` | number, opțional | Durata postului ales, ore (12/14/16/18) |
| `reminders` | obiect, opțional | `{ on, water, times: { "mic-dejun": "09:00", "pranz": "13:30", "cina": "19:30" } }` |
| `hidden` | string[] | ID-uri de alimente (presetate sau personalizate) ascunse din listă |

Documentul poate lipsi la început; aplicația îl tratează ca `{ dailyTarget: null, customFoods: [], hidden: [] }`.

### `weights` — document `weights/main`

```json
{ "entries": [ { "date": "2026-12-10", "kg": 85.4 } ] }
```
O intrare pe zi (data în Europe/Bucharest); scrierea pentru aceeași zi înlocuiește valoarea.

### `fasting` — document `fasting/main`

```json
{ "active": { "start": "2026-12-10T20:00:00+02:00", "goalH": 16 } , "sessions": [ { "start": "…", "end": "…", "goalH": 16 } ] }
```
`active` este `null` când nu ții post. Se păstrează ultimele 200 de sesiuni.

### `plans` — document `plans/current`

```json
{ "created": "2026-12-10T…Z", "target": 1980, "pref": "fără porc",
  "days": [ { "meals": [ { "meal": "mic-dejun", "name": "Omletă cu legume", "kcal": 420, "c": 12, "f": 28, "p": 30,
                            "ingredients": [ { "name": "ouă", "qty": 3, "unit": "buc" } ], "steps": ["…"] } ] } ] }
```
Ultimul plan de mese generat.

### Alimente din Open Food Facts (versiunea web)

Produsele găsite online sau prin cod de bare se salvează în `customFoods` cu ID `off-<cod>`, plus `imgUrl` (poza produsului), `portions` (`[["1 pahar (150 g)", 150]]`) și `src: "off"`.

### Alimente presetate (în codul aplicației, nu în baza de date)

Valori aproximative, editabile din aplicație (editarea creează o intrare în `customFoods` cu același ID):

| ID | Nume | kcal | per | Pictogramă |
|---|---|---|---|---|
| p-pui | Piept de pui (gătit) | 165 | 100 g | pui |
| p-orez | Orez alb (fiert) | 130 | 100 g | orez |
| p-cartofi | Cartofi (fierți) | 87 | 100 g | cartof |
| p-paste | Paste (fierte) | 158 | 100 g | paste |
| p-oua | Ouă (1 buc ≈ 50 g) | 72 | 1 buc | ou |
| p-paine | Pâine albă | 265 | 100 g | paine |
| p-lapte | Lapte 1,5% | 47 | 100 ml | lapte |
| p-iaurt | Iaurt natural 3% | 61 | 100 g | iaurt |
| p-branza | Brânză telemea | 264 | 100 g | branza |
| p-mere | Mere | 52 | 100 g | mar |
| p-pere | Pere | 57 | 100 g | para |
| p-banane | Banane | 89 | 100 g | banana |
| p-legume | Legume (medie) | 30 | 100 g | legume |
| p-fructe | Fructe (medie) | 50 | 100 g | fructe |
| p-ulei | Ulei de măsline | 884 | 100 g | ulei |
| p-ovaz | Ovăz (fulgi) | 379 | 100 g | ovaz |
| p-porc | Carne de porc (gătită) | 242 | 100 g | porc |
| p-vita | Carne de vită (gătită) | 250 | 100 g | vita |
| p-peste | Somon (gătit) | 206 | 100 g | peste |
| p-rosii | Roșii | 18 | 100 g | rosie |
| p-castraveti | Castraveți | 15 | 100 g | castravete |
| p-morcovi | Morcovi | 41 | 100 g | morcov |
| p-salata | Salată verde | 15 | 100 g | salata |
| p-ciorba | Ciorbă / supă (medie) | 40 | 100 ml | ciorba |
| p-mamaliga | Mămăligă | 70 | 100 g | mamaliga |
| p-fasole | Fasole boabe (fiartă) | 127 | 100 g | fasole |
| p-pizza | Pizza | 266 | 100 g | pizza |
| p-struguri | Struguri | 69 | 100 g | struguri |
| p-portocale | Portocale | 47 | 100 g | portocala |
| p-nuci | Nuci | 654 | 100 g | nuci |
| p-ciocolata | Ciocolată cu lapte | 535 | 100 g | ciocolata |
| p-inghetata | Înghețată | 207 | 100 g | inghetata |
| p-cafea | Cafea neagră | 2 | 100 ml | cafea |
| p-suc | Suc de portocale | 45 | 100 ml | suc |
| p-bere | Bere | 43 | 100 ml | bere |
| p-vin | Vin roșu | 85 | 100 ml | vin |

### Pictograme disponibile

`pui, orez, cartof, paste, ou, paine, lapte, iaurt, branza, mar, para, banana, legume, fructe, ulei, ovaz, porc, vita, peste, rosie, castravete, morcov, salata, ciorba, pizza, cafea, suc, ciocolata, inghetata, nuci, mamaliga, fasole, struguri, portocala, bere, vin, burger, sandvis, prajitura, farfurie` (`farfurie` = generic).

## Calculul caloriilor

- Bază `g`/`ml`: `kcal = round(cantitate × multiplicator / 100 × kcalPer100)`, cu multiplicator 1 pentru `g`/`ml` și 1000 pentru `kg`/`L`.
- Bază `buc`: `kcal = round(cantitate × kcalPer100)`.
- Exemplu: Orez, 150 g, 130 kcal/100 g → 195 kcal.
- La modificarea cantității unei înregistrări, kcal se rescalează proporțional (dacă unitatea rămâne în aceeași familie).

## Citirea și scrierea datelor din alte conversații Claude

Folosește instrumentele artifact-ului (serverul `claude-artifacts`) cu slug-ul `8091a91a-7983-4977-a91b-df30d367697c`.

### Citire

- O zi: `db_get` cu `path: "days/2026-12-10"` → întoarce datele și `version`.
- Toate zilele: `db_list` cu `collection: "days"`.
- Un interval: `db_query` cu `collection: "days"`, `where: [{field:"date",op:">=",value:"2026-12-01"},{field:"date",op:"<=",value:"2026-12-31"}]`, `orderBy: "date"`.
- Setări: `db_get` cu `path: "settings/main"`.

### Scriere sigură (obligatoriu)

1. Citește documentul cu `db_get` și reține `version`.
2. Construiește documentul nou pornind de la datele citite: **păstrează toate înregistrările și câmpurile existente**, modifică doar ce s-a cerut (adaugă/înlocuiește/șterge un item după `id`).
3. Scrie cu `db_write`, `op: "set"`, `ifVersion: <version citit>`.
4. Dacă primești `version_mismatch` (409), altcineva a scris între timp: recitește, reaplică modificarea pe datele noi și reîncearcă. Nu scrie niciodată fără `ifVersion` peste un document existent.
5. Doar pentru o zi care **nu există** încă (`exists: false`) se scrie fără `ifVersion`.

Exemplu — adăugarea unui aliment în ziua 2026-12-10 (document existent, versiunea 3):

```json
{
  "slug": "8091a91a-7983-4977-a91b-df30d367697c",
  "ops": [{
    "op": "set",
    "path": "days/2026-12-10",
    "ifVersion": 3,
    "data": {
      "date": "2026-12-10",
      "items": [
        "...toate item-urile existente, neschimbate...",
        { "id": "cl-20261210-1", "name": "Banane", "quantity": 120, "unit": "g", "kcal": 107, "t": "2026-12-10T16:40:00+02:00", "meal": "gustare", "icon": "banana" }
      ]
    }
  }]
}
```

Alternativ, pentru setări se poate folosi `op: "update"` (merge) cu `ifVersion`, de ex. `{ "dailyTarget": 1800 }` — dar `customFoods` și `hidden` sunt array-uri și se înlocuiesc în întregime, deci trimite lista completă.

### Ce nu se face

- Nu șterge documente din `days` decât la cerere explicită.
- Pozele nu se pot încărca din alte conversații (doar din aplicație); păstrează câmpul `photo` existent neschimbat la editare.
- Nu adăuga câmpuri pentru proteine, carbohidrați, grăsimi etc. — aplicația este exclusiv pentru calorii.
- Nu folosi date în UTC: ziua se determină în Europe/Bucharest (ex: 00:30 ora României pe 11 dec = ziua `2026-12-11`).

## Cum gestionează aplicația conflictele

Fiecare modificare din aplicație: (1) intră într-o coadă (o singură scriere o dată), (2) ia un lease scurt pe document (`acquire`), (3) citește versiunea curentă, (4) aplică doar modificarea cerută peste datele proaspete, păstrând orice alte câmpuri, (5) scrie documentul, (6) recitește și verifică că modificarea există; dacă nu, reîncearcă (până la 4 ori). Aplicația ascultă live colecția `days` și documentul `settings/main`, deci modificările făcute din alte conversații apar imediat.

## Testare efectuată

- Versiunea 2 (simulare iPhone, cu stocare de poze și estimare simulate): grilă de 36 pictograme, porții rapide (pâine 50 g = 133 kcal), poză din galerie → 3 alimente estimate, modificare cantitate în estimare (orez 300 g → 390 kcal), excludere rând, salvare a 2 alimente cu aceeași poză, estimare din descriere, aliment manual cu pictogramă ghicită și poză, grupare pe mese, scoaterea pozei la editare, reîncărcare, temă dark, fără scroll orizontal, câmpuri existente păstrate.

- Simulare pe iPhone (Playwright, fus orar Europe/Bucharest, temă light și dark): adăugare (Orez 150 g = 195 kcal; Cartofi 0,5 kg = 435 kcal; aliment manual salvat ca personalizat), modificare cantitate (300 g → 390 kcal), copiere în altă zi, ștergere cu confirmare (inclusiv anulare), țintă și indicator, ascundere/editare alimente, navigare (anterior/următor/calendar), statistici, reîncărcarea paginii, păstrarea câmpurilor existente, fără scroll orizontal.
- Baza de date reală: scriere, citire, actualizare cu `ifVersion`, refuz `version_mismatch` la versiune veche și ștergere — pe un document de test `days/2000-01-01`, șters apoi.
