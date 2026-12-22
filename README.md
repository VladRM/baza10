# Baza 10: Echipa de Clone

Joc 3D în browser pentru exersarea adunării, scăderii, înmulțirii și împărțirii. Fiecare robot oprește un extraterestru. Când numerele sunt egale, roboții pornesc automat la atac.

## Misiuni și dificultate

Alege misiunea și timpul pe val înainte de START. Poți reveni la meniu cu butonul în formă de casă, după o confirmare.

| Misiune | Cum joci |
|---|---|
| Adunări și scăderi | Alege pe tava de jos câte puncte adaugi sau scoți: apasă pe un punct, glisează până la cantitatea dorită și ridică degetul sau butonul mouse-ului. Valoarea apare într-un balon deasupra degetului. Dacă ieși din tavă înainte de a ridica degetul sau apeși Escape, alegerea se anulează. |
| Înmulțire ghidată | Prima coloană fixează numărul de rânduri. Apasă pe grilă pentru a alege numărul de coloane și ridică degetul pe aceeași coloană. Pentru 18 extratereștri și 3 rânduri, alege coloana 6. |
| Înmulțire liberă | Desenează un dreptunghi de cel puțin 2 × 2. Trage de oricare colț pentru a-l redimensiona. |
| Împărțire în echipe | Alege câți roboți intră în fiecare hangar. La 18 roboți și 3 echipe, alege 6. Roboții se distribuie pe rând, apoi pornesc la atac. |

La împărțire, fiecare exercițiu are o soluție exactă. Sunt 2–5 echipe, cu câte 2–8 roboți fiecare. Totalurile cresc în grupe de câte patru valuri, până la 9, 16, 25 și apoi 40 de roboți. Înainte de împărțire, roboții și extratereștrii stau pe rânduri inegale. După o greșeală vezi înmulțirea corespunzătoare alegerii tale. Hangarele păstrează semnul întrebării până la răspunsul corect sau până la expirarea timpului. Dacă timpul expiră, jocul arată soluția și extratereștrii lovesc baza.

La adunări și scăderi, sus sunt patru rânduri de câte 10 roboți (maximum 40). Jos alegi între 1 și 20 de unități. Fiecare rând este împărțit în două grupe de 5. Pentru a adăuga 16, ajungi la al șaisprezecelea punct al tăvii. La fiecare încercare pornești de la numărul inițial. Cine folosește tastatura sau un cititor de ecran poate alege cantitatea apăsând direct pe un punct.

Auriul arată roboții păstrați, albastrul arată ce adaugi, iar un X marchează fiecare loc eliberat. La adunare, jocul arată și pașii de completare a zecilor. De exemplu, pentru 24 + 16 = 40 afișează și 24 + 6 + 10 = 40. La scădere, cantitatea selectată apare ca un singur număr. Cât timp poți încerca din nou, culorile arată numai ce ai adăugat sau scos. După o greșeală vezi calculul încercat și ținta, fără indicații despre cât trebuie să corectezi. Dacă timpul expiră fără niciun răspuns, jocul arată calculul rezolvat.

Exercițiile de adunare și scădere sunt alese aleatoriu din patru etape, câte patru valuri obișnuite fiecare, și alternează ca operație. Primele patru rămân sub 10, următoarele trec peste 10, apoi peste 20. Din valul 13 apar diferențe de 14–20 de unități și rezultate până la 40. Două exerciții consecutive nu folosesc aceeași pereche de numere.

Greșelile se plătesc imediat. Fiecare răspuns greșit confirmat costă 5 puncte de scut și resetează combo-ul, iar valul nu mai poate fi perfect. Bonusul de reparație de 5 puncte se acordă doar la un răspuns corect din prima. Dacă timpul expiră, se aplică și regulile pentru roboții trimiși (vezi secțiunea 4).

La ambele înmulțiri, după o greșeală vezi produsul ales. Toate coloanele rămân albastre cât timp poți corecta răspunsul. La înmulțirea ghidată, dacă timpul expiră cu 3 × 4 roboți pentru 9 extratereștri, abia atunci se marchează coloana a patra și cei 3 roboți rămân la bază.

Timpul pe val este de **30 s pe Ușor**, **15 s pe Mediu**, **10 s pe Greu** sau **Fără timp**. Viteza extratereștrilor se adaptează timpului ales. Fără timp, extratereștrii înaintează până la jumătatea pistei și așteaptă, nu există bonus de viteză, iar valul se termină doar printr-un răspuns corect. La pornire sunt selectate misiunea de adunări și scăderi și dificultatea medie.

Exercițiile greșite revin: în aceeași rundă, la trei valuri după greșeală, și în rundele următoare (vezi secțiunea 5).

- **Stack:** TypeScript, Vite, Three.js, HTML/CSS
- **Platformă:** browser desktop și mobil (mouse sau ecran tactil), fără backend și fără conturi
- **Limba jocului:** română
- **Stare:** prototip jucabil (v0.1.0), verificat cu `npm test`, `npm run build` și în browser

---

## 1. Obiectiv

Copiii pot vedea cum se schimbă rezultatul când modifică un singur termen al unui calcul. În modul liber pot descoperi mai multe dreptunghiuri cu aceeași arie. Calculele pe care le greșesc revin la momentul potrivit, ca să le poată exersa.

## 2. Cum rulezi

```bash
npm install
npm run dev      # http://127.0.0.1:5173/
npm run build    # type-check + build de producție
npm test         # teste pentru reguli, scor, progres, misiuni, grilă și temporizare (Node.js 22.6+)
npm run preview  # servește build-ul
```

Necesită Node.js 22.6 sau mai nou pentru teste și npm. Nu sunt necesare variabile de mediu sau servicii backend. Fontul Fredoka vine din pachetul `@fontsource/fredoka` (greutăți 400, 500, 600 și 700) și este inclus în build, deci jocul nu cere conexiune pentru font.

Fluxul GitHub Actions din `.github/workflows/ci.yml` rulează la fiecare push pe `main` și la fiecare pull request: `npm ci`, `npm test` și `npm run build`, pe Node.js 22.

---

## 3. Înmulțirea liberă

1. Alege **Înmulțire liberă** și apasă **START**.
2. Desenează un dreptunghi de cel puțin 2 × 2 din orice colț.
3. Cât timp desenezi sau tragi de un colț, vezi roboții și factorii, de exemplu `2 × 3 = ?`. Calculează produsul și compară-l cu numărul de extratereștri.
4. Eliberează butonul sau ridică degetul ca să verifici. Dacă ai răspuns corect, roboții pornesc după aproximativ 0,4 s.
5. O greșeală costă 5 puncte de scut. Poți ajusta dreptunghiul sau desena altul. Dacă atingi un colț și lași dimensiunile neschimbate, păstrezi scutul.
6. La expirarea timpului, jocul trimite formația de pe grilă. Roboții în plus consumă scutul, iar extratereștrii rămași lovesc baza.
7. Fiecare val începe cu grila goală. Jocul continuă până când scutul ajunge la 0.

### Controale

Apasă pe o celulă și trage cu mouse-ul sau cu degetul. Un punct sau o linie apare gri. Roboții apar de la 2×2. Poți depăși marginea în timpul desenului. Selecția se oprește la ultima celulă. O linie eliberată sau tasta Escape în timpul desenului restabilesc ultima formație validă.

După desen, trage de una dintre cele patru săgeți sau de celula din colț. Colțul opus rămâne fix, iar formația nu poate scădea sub 2×2. Pentru o selecție nouă, pornește din altă celulă.

Butonul de pauză sau Escape oprește jocul, inclusiv atacul și trecerea la următorul val. Jocul intră automat în pauză când fila este ascunsă. Butonul cu o casă oprește jocul și cere confirmare înainte de a reveni la meniul principal.

---

## 4. Reguli și mecanică

| Situație | Efect |
|---|---|
| Formație exactă | Scor `(100 + 4 × țintă) × combo + bonus de timp`, combo `+1`. Scut `+5` doar dacă nu ai greșit în val |
| Răspuns greșit confirmat | Scut `−5` imediat, combo resetat. Valul nu mai poate fi perfect |
| Prea puțini roboți la expirare | Extratereștrii rămași scurg: scut `−(lipsă × 8)`, combo resetat. Puncte `max(10, trimiși × 4)` doar la înmulțiri, unde roboții au fost plasați de copil. La celelalte misiuni, 0 puncte |
| Prea mulți roboți la expirare | Scut `−5` pentru fiecare robot în plus. Zero puncte, combo resetat |
| Timp expirat fără roboți | Extratereștrii lovesc baza: scut `−(14 + rotunjire(1,5 × țintă))`, combo resetat, 0 puncte |

- **Plafon pe val:** pierderea de scut calculată la lansare (cele trei situații de expirare) nu depășește niciodată 40. Greșelile confirmate costă separat câte 5 puncte de scut.
- **Combo multiplicator:** ×1, ×1.5 (2 valuri la rând), ×2 (3), ×2.5 (4+). Un răspuns greșit sau un timp expirat resetează combo-ul.
- **Val perfect:** răspuns exact, dat din prima, fără greșeli și fără expirare. Doar el repară scutul.
- **Scut:** 0–100. La 35% sau mai puțin bara indică nivelul scăzut. La 0 se termină jocul.
- **Pad:** 8 rânduri × 9 coloane. Originea vizuală e în stânga-jos, dar copilul nu primește explicații scrise despre asta — se vede din joc.
- **Durata unui val** depinde de dificultate. Pentru o formație exactă, fiecare secundă rămasă aduce 10 puncte, rotunjite la cel mai apropiat punct. Bonusul se fixează la confirmarea răspunsului, înaintea animației de atac. Pauza nu consumă timp. Fără timp nu există bonus.

---

## 5. Valurile

Valurile de înmulțire și cele de adunări, scăderi și împărțire au o progresie proprie, iar în toate misiunile se inserează și valuri de recapitulare.

### Valurile de înmulțire

Pad-ul 8×9 limitează valorile formabile la produse `r × c` cu `2 ≤ r ≤ 8` și `2 ≤ c ≤ 9`. Sunt exact **30 de valori distincte**, grupate pe dificultate:

| Grup | Valori | Valuri |
|---|---|---|
| 0 | 4, 6, 8, 9, 10, 12 | 1–6 |
| 1 | 14, 15, 16, 18, 20 | 7–11 |
| 2 | 21, 24, 25, 27, 28 | 12–16 |
| 3 | 30, 32, 35, 36, 40 | 17–21 |
| 4 | 42, 45, 48, 49, 54 | 22–26 |
| 5 | 56, 63, 64, 72 | 27–30 |

La fiecare run, `createWavePlan()` parcurge grupurile în ordine (deci dificultatea crește), dar **amestecă valorile în interiorul fiecărui grup**, ca succesiunea să nu pară o listă ordonată. Primul val e mereu 4 sau 6. Nicio valoare nu se repetă în cele 30 de valuri obișnuite; după valul 30, jocul amestecă din nou doar ultima grupă. Valurile de recapitulare nu consumă pași din acest plan.

**Numere prime:** nu pot apărea ca țintă cât timp regula e „rânduri × pe rând = total” cu ambii factori ≥ 2. Ar necesita o mecanică separată (de exemplu un val „boss prim” cu alt tip de provocare).

### Recapitularea exercițiilor greșite

- Un exercițiu greșit (răspuns greșit confirmat sau timp expirat) revine **după 3 valuri**. Dacă e greșit din nou, revine iar după 3 valuri. Un răspuns corect din prima îl scoate din coadă.
- Între două valuri de recapitulare există mereu un val obișnuit, iar aceeași întrebare nu apare de două ori la rând. Valurile obișnuite își păstrează propria numărătoare.
- Valul de recapitulare e marcat pe card cu „Mai încercăm o dată!”.
- Dintre exercițiile greșite în rundele anterioare, cel mult 3 (cele mai des greșite) se strecoară în primele valuri, în jurul valurilor 4, 7 și 10.
- Se păstrează cel mult 12 exerciții slabe pentru fiecare misiune. Un exercițiu slab dispare din listă după suficiente răspunsuri corecte din prima.

---

## 6. Ecrane și UI

### Ecranul de titlu
Card centrat peste scena 3D (HUD-ul de joc e ascuns):
- emblemă hexagonală cu „10”
- kicker „ECHIPA DE CLONE”
- logo „BAZA 10”
- tagline scurt
- selectoare pentru misiune și timp (inclusiv **Fără timp**), cu explicații și exemple
- recordul pentru misiunea și timpul alese, dacă există, și lista „De exersat” cu exercițiile care vor reveni în runda următoare
- secțiunea pliabilă „Cum apăr baza?”
- buton **START**

### In-game HUD
- **Top bar:** brand compact + pill-uri `VAL` și `SCOR`, insigna de combo și butoanele pentru muzică, efecte sonore, pauză și meniu.
- **Deasupra pistei** se văd ținta, timpul rămas (sau ∞, fără timp) și numărul de roboți. Cronometrul se colorează în ultimele 4 secunde.
- **Sub bază** se văd bara scutului și procentul rămas. Extratereștrii care scapă se reped în barieră. La impact se aud lovitura și alarma, iar bara evidențiază segmentul pierdut în roșu. Când scutul se repară, segmentul recuperat se colorează în verde. Un halou scurt marchează ambele schimbări.
- **Lângă selecție** apar ecuația, indicațiile și rezultatul valului. Laturile dreptunghiului au aceleași culori ca factorii înmulțirii. Rândurile sunt marcate cu galben, coloanele cu albastru. Celulele devin verzi după confirmarea răspunsului corect. În toate misiunile, comparația vizuală cu ținta apare doar după blocarea răspunsului. Scutul arată doar pierderea sau reparația efectivă.
- **Anunț de val:** cardul de obiectiv face un „pop”, fără banner suprapus peste joc. La un val de recapitulare apare și „Mai încercăm o dată!”.
- **Pauza:** dialog cu valul și scorul curent, butoanele „Continuă” și „Meniu principal”.

### Ecranul de final
Card cu emoji, titlu, scor și recordul misiunii la timpul ales („Record nou!” când a fost depășit), mesaj scurt și statistici: valuri, valuri perfecte, combo maxim. Dacă ai greșit calcule, secțiunea „De exersat” listează până la 6 dintre ele, cele mai recente primele, fiecare cu răspunsul corect (de exemplu `18 : 3 = 6`). Butoane: „Joacă din nou” și „Meniu principal”.

### Principii de UI
- Text scurt, în română, cu diacritice.
- Nimic care să acopere pad-ul sau extratereștrii.
- Fără explicații care se deduc din gameplay (de exemplu poziția rândului 1).
- Grila păstrează contrastul dintre celule, selecție și marcajele numerice.
- Font: Fredoka, servit local prin `@fontsource/fredoka`.

---

## 7. Arhitectură

```
gamath/
├─ index.html            # scheletul HUD + overlay-uri
├─ .github/workflows/
│  └─ ci.yml             # teste + build la push pe main și la pull request
├─ src/
│  ├─ main.ts            # asamblare: creează scena, modulele și ascultătorii globali
│  ├─ style.css          # tot stilul (HUD, overlay-uri, responsive)
│  ├─ game/              # reguli pure, fără DOM sau Three.js (testate în Node)
│  │  ├─ run.ts          # o rundă: val, scor, combo, scut, valuri perfecte, recapitulare
│  │  ├─ review.ts       # coada de recapitulare (revenire după 3 valuri, exerciții din runde vechi)
│  │  ├─ progress.ts     # recorduri și exerciții slabe în localStorage
│  │  ├─ exercise.ts     # tipul Exercise și cheia unică a unui exercițiu
│  │  ├─ missions.ts     # plan de valuri pentru înmulțire, grupe, secvența de ținte
│  │  ├─ levels.ts       # durate, probleme de adunare/scădere, factori valizi, feedback
│  │  ├─ division.ts     # împărțiri exacte și ordinea de distribuire
│  │  ├─ scoring.ts      # punctaj, bonus de timp, costul greșelilor, plafonul de 40
│  │  ├─ messages.ts     # mesaje de rezultat și acordul numeralelor în română
│  │  ├─ tray.ts         # de la poziția degetului la cantitatea aleasă pe tavă
│  │  ├─ board.ts        # coordonate, celule și dreptunghiuri
│  │  ├─ approach.ts     # avansul extratereștrilor pe pistă
│  │  ├─ attack.ts       # pozițiile de atac și sincronizarea salvei
│  │  ├─ timeline.ts     # ceasul jocului, atacuri și tranziții
│  │  ├─ music.ts        # tema ambientală în 16 măsuri
│  │  └─ sound.ts        # efecte sintetizate cu Web Audio și controlul sunetului
│  ├─ missions/          # câte un modul pentru fiecare misiune
│  │  ├─ mission.ts      # interfețele MissionDefinition, Mission și MissionHost
│  │  ├─ index.ts        # registrul misiunilor (cheile coincid cu butoanele din meniu)
│  │  ├─ segments.ts     # adunări și scăderi
│  │  ├─ guided.ts       # înmulțire ghidată
│  │  ├─ free.ts         # înmulțire liberă
│  │  ├─ multiplication.ts # formația de roboți comună celor două înmulțiri
│  │  ├─ division.ts     # împărțire în echipe
│  │  └─ panel.ts        # panoul plat folosit de adunări/scăderi și împărțire
│  ├─ play/              # firul unui joc, între misiuni, scenă și interfață
│  │  ├─ session.ts      # faze, valuri, răspunsuri, lansare, final, salvarea recordurilor
│  │  ├─ loop.ts         # bucla de randare și animațiile barierei
│  │  ├─ pointer.ts      # mouse/touch pe grilă transformat în celule pentru misiune
│  │  ├─ stage.ts        # roboții de pe grilă și extratereștrii care se apropie
│  │  ├─ assault.ts      # o lansare: salva, impactul, lovirea bazei
│  │  └─ effects.ts      # fragmente la impact și zguduirea camerei
│  ├─ ui/                # HUD și ecranele HTML
│  │  ├─ dom.ts          # accesor pentru elemente după id
│  │  ├─ hud.ts          # țintă, cronometru, scor, combo, ecuație, mesaje
│  │  ├─ menu.ts         # ecranul de titlu: misiune, timp, record, „De exersat”
│  │  ├─ results.ts      # ecranul de final
│  │  ├─ shield.ts       # bara scutului și efectele ei
│  │  ├─ pause.ts        # dialogul de pauză
│  │  └─ audio.ts        # butoanele de muzică și efecte
│  └─ render/            # Three.js
│     ├─ scene.ts        # scenă, cameră, lumini, pad
│     ├─ batches.ts      # desenare instanțiată: o apelare de desen per tip de unitate
│     ├─ fragments.ts    # fragmentele de impact desenate dintr-o singură apelare
│     ├─ robots.ts       # modele procedurale robot + extraterestru
│     ├─ station.ts      # platforma orbitală și pista
│     ├─ finishes.ts     # texturi procedurale pentru pistă, grilă și reactoare
│     ├─ teams.ts        # hangare și animația echipelor
│     ├─ segments.ts     # tava pentru alegerea unei cantități (apasă, glisează, ridică)
│     ├─ handles.ts      # mânerele pentru redimensionare
│     └─ portraits.ts    # portretele 3D din meniu
├─ tests/                # teste Node (`*.test.mjs`)
├─ package.json
└─ tsconfig.json
```

### Fluxul de date
- `main.ts` leagă piesele: `createScene`, `createStage`, `createProgress`, `createMenu`, `createSession` și `createLoop`. Nu conține reguli de joc.
- Meniul dă lui `session.start({ mode, time })` misiunea și timpul. Sesiunea creează un `Run` cu secvența de exerciții a misiunii (`mission.next`), cu cele mai slabe exerciții salvate (`progress.weakest`) și cu un apel `progress.recordAnswer`.
- Faza jocului (`menu | playing | resolving | gameover`) este ținută de `session.ts`. La fiecare val, `Run.nextWave()` alege exercițiul: unul de recapitulare, dacă e scadent, sau următorul obișnuit. Misiunea îl pregătește pe grilă (`mission.begin`).
- Gesturile ajung la misiune prin `pointer.ts` (raycasting pe planul grilei și `cellAt()`) sau prin tava de adunări/scăderi. Misiunea calculează selecția și roboții, iar sesiunea cere o confirmare.
- `confirm()` pornește atacul doar când totalul egalează ținta. Altfel, `reject()` apelează `Run.wrongAnswer()`: scut `−5`, combo resetat, valul marcat ca greșit, exercițiul notat pentru recapitulare.
- `launch()` apelează `Run.resolve()`, care folosește `scoreWave()` pentru scor, scut și combo. `launchAssault()` joacă salva, iar scutul scade la impact, sincronizat cu efectele vizuale și sonore. Apoi jocul trece la următorul val sau la ecranul de final.
- La fiecare lansare și la final, sesiunea salvează recordurile prin `progress.saveBest`. `Run` raportează fiecare val o singură dată prin `onAnswer`, iar `progress` ține minte exercițiile slabe.
- `createLoop` rulează bucla de randare: mișcarea extratereștrilor, bobbing-ul roboților, efectele, shake-ul camerei, highlight-ul celulelor.

### Cum adaugi a cincea misiune
1. Creează `src/missions/<nume>.ts` care exportă un `MissionDefinition`: `lesson`, `example`, `parse` (date salvate → exercițiu sau `null`), `question`, `solution` și `create(host)`, care întoarce un `Mission` (`next`, `begin`, `total`, `draw`, `readout`, `layout`, `launchDelay`, `attackColumns` etc.). Exercițiul extinde `Exercise` cu operanzii proprii.
2. Înregistreaz-o în `src/missions/index.ts`. Cheia ei devine `Mode` și numele din progresul salvat.
3. Adaugă în `index.html` un buton radio `name="mode"` cu aceeași valoare. Jocul nu are nicio altă listă de misiuni de actualizat; `tests/missions.test.mjs` verifică potrivirea cu meniul.

Sesiunea, recapitularea, recordurile, scorul și ecranul de final funcționează fără alte modificări.

### Randare 3D
- Camera privește de sus spre centrul grilei. Grila stă la baza ecranului. Pista se extinde până lângă marginea de sus, iar durata valului rămâne aceeași la redimensionare.
- Pad 8×9 centrat, `CELL_SIZE = 1`, `PAD_CENTER_Z = 3.4`, cu etichete HTML poziționate prin proiecția coordonatelor 3D.
- Extratereștrii plutesc spre linia de apărare. Roboții avansează în formație, frânează în fața inamicilor și trag cu tunurile cu plasmă. Roboții fără țintă rămân pe grilă.
- Desen instanțiat: fiecare robot, extraterestru și proiectil este un `Unit` din graful scenei. La fiecare cadru, `batches.ts` îi strânge pe cei vizibili și îi desenează cu o singură apelare per tip și material, iar `fragments.ts` face același lucru pentru fragmentele de impact.
- Lumini + environment map (`RoomEnvironment`), randare WebGL cu antialiasing.
- Modelele 3D sunt procedurale. Fundalul este salvat local în `src/assets/orbit.webp`. Vezi [detalii despre imagine](src/assets/README.md).

---

## 8. Persistență

Toate datele rămân în `localStorage`, în browserul copilului, fără backend. Dacă browserul blochează accesul, jocul funcționează normal, dar nu mai păstrează nimic după închidere.

- **Progres** (cheia `baza10-progress`, versiunea 1):
  - **Recorduri:** cel mai bun scor și cel mai mare număr de valuri rezistate, separat pentru fiecare combinație misiune + timp. Cele două recorduri pot proveni din runde diferite. Recordul se actualizează în timpul rundei și apare în meniu și pe ecranul de final.
  - **Exerciții slabe:** pentru fiecare misiune, până la 12 exerciții cu numărul de greșeli. O greșeală îl crește, un răspuns corect din prima îl scade, iar la 0 exercițiul dispare. Cele mai des greșite (cel mult 3) revin în runda următoare, iar meniul le listează la „De exersat”.
  - Date lipsă, corupte sau dintr-o altă versiune sunt ignorate, iar exercițiile salvate care nu încap pe grilă sunt sărite.
- **Sunet:** nota muzicală controlează muzica de fundal, iar difuzorul controlează efectele sonore. Cele două preferințe se păstrează separat (`baza-x-music-muted` și `baza-x-muted`).

---

## 9. Limitări cunoscute și pași următori

- Progresul este local: nu se sincronizează între dispozitive sau browsere și dispare dacă datele site-ului sunt șterse. Nu există profiluri separate pentru mai mulți copii.
- Pe telefoanele mici, celulele sunt mai greu de selectat cu degetul.
- Muzica și efectele sunt sintetizate local prin Web Audio și depind de suportul browserului pentru această interfață.
- Numerele prime pot apărea doar la adunări și scăderi.
- Testele automate acoperă regulile de joc (scor, rundă, recapitulare, progres), misiunile, grila, redimensionarea, tava de unități, mesajele și ceasul jocului. Verificarea vizuală, a randării 3D și a interacțiunilor se face în browser.
- Modelele 3D sunt generate procedural.
