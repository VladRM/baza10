# Baza X: Echipa de Clone

Joc 3D în browser în care copilul apără o bază de extratereștri desenând dreptunghiuri de roboți pe un pad 8×9. Fiecare formație este o înmulțire: **rânduri × roboți pe rând = numărul de roboți**. Dacă totalul e exact cât ținta valului, roboții pornesc singuri la atac.

- **Stack:** TypeScript, Vite, Three.js, HTML/CSS
- **Platformă:** browser desktop (mouse), fără backend, fără conturi
- **Limba jocului:** română
- **Stare:** prototip jucabil (v0.1.0), verificat cu `npm run build` și în browser

---

## 1. Context și obiectiv

Jocul ii ajuta pe copiii de clasa a doua sa exerseze tabla inmultirii. Constrângerile și țintele de design care au ghidat jocul:

- **Matematica e mecanica principală**, nu un quiz lipit peste joc: formația desenată pe pad *este* produsul, iar numărul de roboți *este* rezultatul.
- **Înmulțirea e obligatorie**: fiecare formație are cel puțin 2 rânduri și 2 coloane, deci un tap sau o linie simplă nu creează niciodată o formație.
- **Sesiuni scurte:** 3–10 minute, un val durează ~12 secunde plus rezolvarea.
- **Diversiune în primele 30 de secunde**, text minim de citit, acțiune imediată.
- **Agenție, progres, replayability:** valuri cu dificultate crescătoare, scor, combo, scut, dar fiecare run e altfel.
- **Presiune de timp excitantă, nu descurajantă:** cronometru pe val, dar primul val e blând și greșelile costă proporțional.
- **Vizual 3D plăcut, indie-polished**, cu pad-ul ca element central.
- **Fără backend și fără conturi**; eventuală persistență locală (localStorage/IndexedDB) pentru scor și setări.
- **Browser desktop**; input principal mouse-ul (click & drag).

---

## 2. Cum rulezi

```bash
npm install
npm run dev      # http://127.0.0.1:5173/
npm run build    # type-check + build de producție
npm test         # teste pentru grila, selectie, scor, atac si temporizare (Node.js 22.6+)
npm run preview  # servește build-ul
```

Necesită Node.js și npm. Nu există variabile de mediu sau servicii externe.

---

## 3. Cum se joacă

1. Ecranul de titlu → **START**.
2. Pe pad-ul 3D apasă și trage un dreptunghi de **minim 2×2**. Poți porni din orice colț: dreptunghiul crește în orice direcție.
3. Langa dreptunghi vezi in timp real `rânduri × pe rând = total`.
4. Deasupra pistei vezi cati extraterestri vin, timpul ramas si cati roboti ai pregatit.
5. Cand totalul e exact, elibereaza butonul sau ridica degetul. Robotii pornesc automat dupa ~0,4 s.
6. Fiecare robot poate opri un extraterestru. Robotii in plus apar pe rosu. Daca raman fara tinta la expirarea timpului, consuma scutul. Corecteaza dreptunghiul pana atunci pentru a evita penalizarea. Daca nu ai desenat nimic, extraterestrii lovesc scutul.
7. Fiecare val începe cu pad-ul gol, ca formația să fie desenată de fiecare dată.
8. Jocul continuă până când scutul ajunge la 0.

### Controale

Apasa pe o celula si trage cu mouse-ul sau cu degetul. Un punct sau o linie apare gri. Robotii apar de la 2×2. Poti depasi marginea in timpul desenului. Selectia se opreste la ultima celula. O linie eliberata sau tasta Escape in timpul desenului restabilesc ultima formatie valida.

Dupa desen, trage de una dintre cele patru sageti sau de celula din colt. Coltul opus ramane fix, iar formatia nu poate scadea sub 2×2. Pentru o selectie noua, porneste din alta celula.

Butonul de pauza sau Escape opreste jocul, inclusiv atacul si trecerea la urmatorul val. Jocul intra automat in pauza cand fila este ascunsa. Butonul cu o casa cere confirmare inainte de a reveni la meniul principal.

---

## 4. Reguli și mecanică

| Situație | Efect |
|---|---|
| Formatie exacta | Scor `(100 + 4 × tinta) × combo + bonus de timp`, scut `+5`, combo `+1` |
| Prea puțini roboți | Extratereștrii rămași scurg: scut `−(lipsă × 8)`, combo resetat, scor `max(10, trimiși × 4)` |
| Prea multi roboti | Scut `−5` pentru fiecare robot in plus, maxim 40 pe val. Zero puncte si combo resetat. |
| Timp expirat cu pad gol | Extratereștrii lovesc baza: scut `−(14 + 1,5 × țintă)`, combo resetat |

- **Combo multiplicator:** ×1, ×1.5 (2 valuri la rând), ×2 (3), ×2.5 (4+).
- **Scut:** 0–100. Sub 35% bara devine portocalie. La 0 se termină jocul.
- **Pad:** 8 rânduri × 9 coloane. Originea vizuală e în stânga-jos, dar copilul nu primește explicații scrise despre asta — se vede din joc.
- **Durata unui val** este de 12 secunde. Pentru o formatie exacta, fiecare secunda ramasa aduce 10 puncte, rotunjite la cel mai apropiat punct. Bonusul se fixeaza la eliberarea selectiei, inaintea animatiei de atac. Pauza nu consuma timp.

---

## 5. Design matematic

Pad-ul 8×9 limitează valorile formabile la produse `r × c` cu `2 ≤ r ≤ 8` și `2 ≤ c ≤ 9`. Sunt exact **30 de valori distincte**, grupate pe dificultate:

| Grup | Valori | Valuri |
|---|---|---|
| 0 | 4, 6, 8, 9, 10, 12 | 1–6 |
| 1 | 14, 15, 16, 18, 20 | 7–11 |
| 2 | 21, 24, 25, 27, 28 | 12–16 |
| 3 | 30, 32, 35, 36, 40 | 17–21 |
| 4 | 42, 45, 48, 49, 54 | 22–26 |
| 5 | 56, 63, 64, 72 | 27–30 |

La fiecare run, `createWavePlan()` parcurge grupurile în ordine (deci dificultatea crește), dar **amestecă valorile în interiorul fiecărui grup**, ca succesiunea să nu pară o listă ordonată. Primul val e mereu 4 sau 6. Nicio valoare nu se repetă în cele 30 de valuri; după 30, planul se reia.

**Numere prime:** nu pot apărea ca țintă cât timp regula e „rânduri × pe rând = total” cu ambii factori ≥ 2. Ar necesita o mecanică separată (de exemplu un val „boss prim” cu alt tip de provocare).

---

## 6. Ecrane și UI

### Ecranul de titlu
Card centrat peste scena 3D (HUD-ul de joc e ascuns):
- emblemă hexagonală cu „×”
- kicker „ECHIPA DE CLONE”
- logo „BAZA X”
- tagline scurt
- trei instructiuni scurte cu explicatii si exemple la apasare
- buton **START**

### In-game HUD
- **Top bar:** brand compact + pill-uri `VAL` și `SCOR`.
- **Deasupra pistei** se vad tinta, timpul ramas si numarul de roboti. Cronometrul se coloreaza in ultimele 4 secunde.
- **Sub baza** se vad bara scutului si procentul ramas. Extraterestrii care scapa se reped in bariera. La impact se aud lovitura si alarma, iar bara marcheaza cu rosu pierderea.
- **Langa selectie** apar ecuatia, indicatiile si rezultatul valului. Laturile dreptunghiului au aceleasi culori ca factorii inmultirii. Randurile sunt marcate cu galben, coloanele cu albastru. Celulele sunt albastre in timpul selectiei si verzi la potrivire. Doar robotii fara tinta sunt marcati cu rosu. Dungile de pe bara de scut arata pierderea posibila.
- **Anunț de val:** cardul de obiectiv face un „pop”, fără banner suprapus peste joc.

### Ecranul de final
Card cu emoji, titlu, scor, mesaj scurt și statistici: valuri, valuri perfecte, combo maxim. Buton „Joacă din nou”.

### Principii de UI
- Text scurt, în română, cu diacritice.
- Nimic care să acopere pad-ul sau extratereștrii.
- Fără explicații care se deduc din gameplay (de exemplu poziția rândului 1).
- Fără elemente decorative pe tabla de joc: doar grila, celulele selectate și inamicii.
- Font: Fredoka (Google Fonts).

---

## 7. Arhitectură

```
gamath/
├─ index.html            # scheletul HUD + overlay-uri
├─ src/
│  ├─ main.ts            # stare joc, buclă, selecție, valuri, scor, efecte
│  ├─ style.css          # tot stilul (HUD, overlay-uri, responsive)
│  ├─ game/
│  │  ├─ approach.ts     # avansul extraterestrilor pe pista
│  │  ├─ attack.ts       # pozitiile de atac si sincronizarea salvei
│  │  ├─ music.ts        # tema ambientala in 16 masuri
│  │  ├─ sound.ts        # efecte sintetizate cu Web Audio si controlul sunetului
│  │  ├─ scoring.ts      # punctaj, bonus de timp si costul surplusului
│  │  ├─ timeline.ts     # ceasul jocului, atacuri si tranzitii
│  │  ├─ board.ts        # coordonate, celule si dreptunghiuri
│  │  └─ missions.ts     # plan de valuri, buckets, factori, sugestii
│  └─ render/
│     ├─ finishes.ts     # texturi procedurale pentru pista, grila si reactoare
│     ├─ station.ts      # platforma orbitala si pista
│     ├─ handles.ts      # manerele pentru redimensionare
│     ├─ portraits.ts    # portretele 3D din meniu
│     ├─ scene.ts        # scenă Three.js, cameră, lumini, pad
│     └─ robots.ts       # modele procedurale robot + extraterestru
├─ package.json
└─ tsconfig.json
```

### Fluxul de date
- `state: GameState` ține faza (`start | playing | resolving | gameover`), valul curent, dreptunghiul selectat (rând/coloană de start + dimensiuni), scor, combo, scut, timp.
- Selectia se face prin raycasting pe planul grilei. `cellAt()` identifica celula, `rectFromAnchor()` calculeaza dreptunghiul si `applySelection()` actualizeaza robotii. Previzualizarea unei linii nu contribuie la total.
- `maybeAutoSend()` pornește atacul când totalul egalează ținta.
- `sendRobots()` rezolvă valul: calculează scor/daune, atribuie cate o tinta fiecarui tun cu plasma, spawn-ează particule, apoi trece la valul următor sau la game over.
- `animate()` rulează bucla de randare: mișcarea extratereștrilor, bobbing-ul roboților, efectele, shake-ul camerei, highlight-ul celulelor.

### Randare 3D
- Camera priveste de sus spre centrul grilei. Grila sta la baza ecranului. Pista se extinde pana langa marginea de sus, iar durata valului ramane aceeasi la redimensionare.
- Pad 8×9 centrat, `CELL_SIZE = 1`, `PAD_CENTER_Z = 3.4`, cu etichete HTML pozitionate prin proiectia coordonatelor 3D.
- Extraterestrii plutesc spre linia de aparare. Robotii avanseaza in formatie, franeaza in fata inamicilor si trag cu tunurile cu plasma. Robotii fara tinta raman pe grila.
- Lumini + environment map (`RoomEnvironment`), randare WebGL cu antialiasing.
- Modelele 3D sunt procedurale. Fundalul este salvat local in `src/assets/orbit.webp`. Vezi [detalii despre imagine](src/assets/README.md).

---

## 8. Persistență

Nota muzicala controleaza muzica de fundal, iar difuzorul controleaza efectele sonore. Cele doua preferinte se pastreaza separat in `localStorage` cand browserul permite acest lucru.

---

## 9. Limitări cunoscute și pași următori

- Fără persistență a scorului / progresului.
- Doar înmulțirea: adunarea, scăderea și împărțirea simplă nu au încă moduri dedicate.
- Pe telefoanele mici, celulele sunt mai greu de selectat cu degetul.
- Muzica si efectele sunt sintetizate local prin Web Audio.
- Numerele prime nu pot fi ținte în mecanica actuală.
- Testele automate acopera grila, redimensionarea, scorul si ceasul jocului. Verificarea vizuala si cea a interactiunilor se fac in browser.
- Modelele 3D sunt procedurale și minimaliste; pot fi înlocuite cu modele mai detaliate.

---

## 10. Decizii de design relevante

- **Grila goala** porneste fiecare val fara roboti. La prima apasare, celula de start apare gri.
- **Minimum 2×2** e impus în toate căile de input, ca fiecare formație să fie o înmulțire reală.
- **Origine în stânga-jos** pe pad, cu rândul 1 jos și coloana 1 în stânga, consecventă între pad-ul 3D și orice afișare.
- **Direct manipulation** în loc de steppere, tastatură sau panou de comenzi.
- **Puțin zgomot vizual:** fără inele pe sol, scanări, cadre de selecție 3D sau hint-uri de origine; celulele sunt separate de spatii intunecate.
- **Valuri unice, amestecate pe bucket**, ca run-ul să nu fie predictibil.
- **Extratereștri în loc de bug-uri**, cu texte și efecte consecvente.
