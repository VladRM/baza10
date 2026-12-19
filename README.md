# Baza 10: Echipa de Clone

Joc 3D in browser pentru exersarea adunarii, scaderii, inmultirii si impartirii. Fiecare robot opreste un extraterestru. Cand numerele sunt egale, robotii pornesc automat la atac.

## Misiuni si dificultate

Alege misiunea si timpul pe val inainte de START. Poti reveni la meniu cu butonul in forma de casa.

| Misiune | Cum joci |
|---|---|
| Adunari si scaderi | Alege pe tabla de jos grupul de adaugat sau de scos. Apasa pe ultimul punct din grup ca sa confirmi alegerea. |
| Inmultire ghidata | Prima coloana fixeaza numarul de randuri. Apasa pe grila pentru a alege numarul de coloane. Pentru 18 extraterestri si 3 randuri, alege coloana 6. |
| Inmultire libera | Deseneaza un dreptunghi de cel putin 2 × 2. Trage de oricare colt pentru a-l redimensiona. |
| Impartire in echipe | Alege cati roboti intra in fiecare hangar. La 18 roboti si 3 echipe, alege 6. Robotii se distribuie pe rand, apoi pornesc la atac. |

La impartire, fiecare exercitiu are o solutie exacta. Sunt 2–5 echipe, cu cate 2–8 roboti fiecare. Totalurile cresc in grupe de cate patru valuri, pana la 9, 16, 25 si apoi 40 de roboti. Inainte de impartire, robotii si extraterestrii stau pe randuri inegale. Dupa o greseala vezi inmultirea corespunzatoare alegerii tale. Hangarele pastreaza semnul intrebarii pana la raspunsul corect sau pana la expirarea timpului. Daca timpul expira, jocul arata solutia si extraterestrii lovesc baza.

La adunari si scaderi, sus sunt patru randuri de cate 10 roboti. Jos alegi pana la 20 de unitati pe doua randuri de cate 10. Fiecare rand este impartit in doua grupe de 5. Pentru a adauga 16, selecteaza al saselea patrat de pe randul al doilea. La fiecare incercare pornesti de la numarul initial.

Auriul arata robotii pastrati, albastrul arata ce adaugi, iar un X marcheaza fiecare loc eliberat. La adunare, jocul arata si pasii de completare a zecilor. De exemplu, pentru 24 + 16 = 40 afiseaza si 24 + 6 + 10 = 40. La scadere, cantitatea selectata apare ca un singur numar. Cat timp poti incerca din nou, culorile arata numai ce ai adaugat sau scos. Dupa o greseala vezi calculul incercat si tinta, fara indicatii despre cat trebuie sa corectezi.

Exercitiile de adunare si scadere sunt alese aleatoriu de la primul val si alterneaza ca operatie. Primele patru raman sub 10, urmatoarele trec peste 10, apoi peste 20. Din valul 13 apar diferente de 14–20 de unitati si rezultate pana la 40.

In toate misiunile, fiecare raspuns gresit confirmat costa imediat 5 puncte de scut. Bonusul de reparatie de 5 puncte se acorda doar la un raspuns corect din prima. Daca timpul expira, se aplica regulile obisnuite pentru robotii trimisi.

La ambele inmultiri, dupa o greseala vezi produsul ales. Toate coloanele raman albastre cat timp poti corecta raspunsul. La inmultirea ghidata, daca timpul expira cu 3 × 4 roboti pentru 9 extraterestri, abia atunci se marcheaza coloana a patra si cei 3 roboti raman la baza.

Ai **30 s pe Usor**, **15 s pe Mediu** sau **10 s pe Greu**. Viteza extraterestrilor se adapteaza timpului ales. La pornire sunt selectate misiunea de adunari si scaderi si dificultatea medie.

- **Stack:** TypeScript, Vite, Three.js, HTML/CSS
- **Platformă:** browser desktop si mobil (mouse sau ecran tactil), fara backend si fara conturi
- **Limba jocului:** română
- **Stare:** prototip jucabil (v0.1.0), verificat cu `npm run build` și în browser

---

## 1. Obiectiv

Copiii pot vedea cum se schimba rezultatul cand modifica un singur termen al unui calcul. In modul liber pot descoperi mai multe dreptunghiuri cu aceeasi arie.

## 2. Cum rulezi

```bash
npm install
npm run dev      # http://127.0.0.1:5173/
npm run build    # type-check + build de producție
npm test         # teste pentru grila, selectie, scor, atac si temporizare (Node.js 22.6+)
npm run preview  # servește build-ul
```

Necesita Node.js 22.6 sau mai nou pentru teste si npm. Nu sunt necesare variabile de mediu sau servicii backend. Fontul Fredoka se incarca din Google Fonts cand exista conexiune, cu fonturi de rezerva disponibile local.

---

## 3. Inmultirea libera

1. Alege **Inmultire libera** si apasa **START**.
2. Deseneaza un dreptunghi de cel putin 2 × 2 din orice colt.
3. Cat timp desenezi sau tragi de un colt, vezi robotii si factorii, de exemplu `2 × 3 = ?`. Calculeaza produsul si compara-l cu numarul de extraterestri.
4. Elibereaza butonul sau ridica degetul ca sa verifici. Daca ai raspuns corect, robotii pornesc dupa aproximativ 0,4 s.
5. O greseala costa 5 puncte de scut. Poti ajusta dreptunghiul sau desena altul. Daca atingi un colt si lasi dimensiunile neschimbate, pastrezi scutul.
6. La expirarea timpului, jocul trimite formatia de pe grila. Robotii in plus consuma scutul, iar extraterestrii ramasi lovesc baza.
7. Fiecare val incepe cu grila goala. Jocul continua pana cand scutul ajunge la 0.

### Controale

Apasa pe o celula si trage cu mouse-ul sau cu degetul. Un punct sau o linie apare gri. Robotii apar de la 2×2. Poti depasi marginea in timpul desenului. Selectia se opreste la ultima celula. O linie eliberata sau tasta Escape in timpul desenului restabilesc ultima formatie valida.

Dupa desen, trage de una dintre cele patru sageti sau de celula din colt. Coltul opus ramane fix, iar formatia nu poate scadea sub 2×2. Pentru o selectie noua, porneste din alta celula.

Butonul de pauza sau Escape opreste jocul, inclusiv atacul si trecerea la urmatorul val. Jocul intra automat in pauza cand fila este ascunsa. Butonul cu o casa cere confirmare inainte de a reveni la meniul principal.

---

## 4. Reguli și mecanică

| Situație | Efect |
|---|---|
| Formatie exacta | Scor `(100 + 4 × tinta) × combo + bonus de timp`, scut `+5` doar din prima incercare, combo `+1` |
| Prea puțini roboți | Extratereștrii rămași scurg: scut `−(lipsă × 8)`, combo resetat, scor `max(10, trimiși × 4)` |
| Prea multi roboti | Scut `−5` pentru fiecare robot in plus, maxim 40 pe val. Zero puncte si combo resetat. |
| Timp expirat cu pad gol | Extratereștrii lovesc baza: scut `−(14 + rotunjire(1,5 × tinta))`, combo resetat |

- **Combo multiplicator:** ×1, ×1.5 (2 valuri la rând), ×2 (3), ×2.5 (4+).
- **Scut:** 0–100. La 35% sau mai putin bara indica nivelul scazut. La 0 se termină jocul.
- **Pad:** 8 rânduri × 9 coloane. Originea vizuală e în stânga-jos, dar copilul nu primește explicații scrise despre asta — se vede din joc.
- **Durata unui val** depinde de dificultate. Pentru o formatie exacta, fiecare secunda ramasa aduce 10 puncte, rotunjite la cel mai apropiat punct. Bonusul se fixeaza la eliberarea selectiei, inaintea animatiei de atac. Pauza nu consuma timp.

---

## 5. Valurile de inmultire

Pad-ul 8×9 limitează valorile formabile la produse `r × c` cu `2 ≤ r ≤ 8` și `2 ≤ c ≤ 9`. Sunt exact **30 de valori distincte**, grupate pe dificultate:

| Grup | Valori | Valuri |
|---|---|---|
| 0 | 4, 6, 8, 9, 10, 12 | 1–6 |
| 1 | 14, 15, 16, 18, 20 | 7–11 |
| 2 | 21, 24, 25, 27, 28 | 12–16 |
| 3 | 30, 32, 35, 36, 40 | 17–21 |
| 4 | 42, 45, 48, 49, 54 | 22–26 |
| 5 | 56, 63, 64, 72 | 27–30 |

La fiecare run, `createWavePlan()` parcurge grupurile în ordine (deci dificultatea crește), dar **amestecă valorile în interiorul fiecărui grup**, ca succesiunea să nu pară o listă ordonată. Primul val e mereu 4 sau 6. Nicio valoare nu se repetă în cele 30 de valuri; dupa valul 30, jocul amesteca din nou doar ultima grupa.

**Numere prime:** nu pot apărea ca țintă cât timp regula e „rânduri × pe rând = total” cu ambii factori ≥ 2. Ar necesita o mecanică separată (de exemplu un val „boss prim” cu alt tip de provocare).

---

## 6. Ecrane și UI

### Ecranul de titlu
Card centrat peste scena 3D (HUD-ul de joc e ascuns):
- emblemă hexagonala cu „10”
- kicker „ECHIPA DE CLONE”
- logo „BAZA 10”
- tagline scurt
- selectoare pentru misiune si timp, cu explicatii si exemple la apasare
- buton **START**

### In-game HUD
- **Top bar:** brand compact + pill-uri `VAL` și `SCOR`.
- **Deasupra pistei** se vad tinta, timpul ramas si numarul de roboti. Cronometrul se coloreaza in ultimele 4 secunde.
- **Sub baza** se vad bara scutului si procentul ramas. Extraterestrii care scapa se reped in bariera. La impact se aud lovitura si alarma, iar bara evidentiaza segmentul pierdut in rosu. Cand scutul se repara, segmentul recuperat se coloreaza in verde. Un halou scurt marcheaza ambele schimbari.
- **Langa selectie** apar ecuatia, indicatiile si rezultatul valului. Laturile dreptunghiului au aceleasi culori ca factorii inmultirii. Randurile sunt marcate cu galben, coloanele cu albastru. Celulele devin verzi dupa confirmarea raspunsului corect. In toate misiunile, comparatia vizuala cu tinta apare doar dupa blocarea raspunsului. Scutul arata doar pierderea sau reparatia efectiva.
- **Anunț de val:** cardul de obiectiv face un „pop”, fără banner suprapus peste joc.

### Ecranul de final
Card cu emoji, titlu, scor, mesaj scurt și statistici: valuri, valuri perfecte, combo maxim. Buton „Joacă din nou”.

### Principii de UI
- Text scurt, în română, cu diacritice.
- Nimic care să acopere pad-ul sau extratereștrii.
- Fără explicații care se deduc din gameplay (de exemplu poziția rândului 1).
- Grila pastreaza contrastul dintre celule, selectie si marcajele numerice.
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
│  │  ├─ division.ts     # impartiri exacte si ordinea de distribuire
│  │  ├─ levels.ts       # durate, factori valizi si probleme cu segmente
│  │  ├─ music.ts        # tema ambientala in 16 masuri
│  │  ├─ sound.ts        # efecte sintetizate cu Web Audio si controlul sunetului
│  │  ├─ scoring.ts      # punctaj, bonus de timp si costul surplusului
│  │  ├─ timeline.ts     # ceasul jocului, atacuri si tranzitii
│  │  ├─ board.ts        # coordonate, celule si dreptunghiuri
│  │  └─ missions.ts     # plan de valuri, buckets, factori, sugestii
│  └─ render/
│     ├─ finishes.ts     # texturi procedurale pentru pista, grila si reactoare
│     ├─ teams.ts        # hangare si animatia echipelor
│     ├─ segments.ts     # alegerea unui grup de unitati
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
- `sendRobots()` calculeaza rezultatul si atribuie cate o tinta fiecarui robot. Surplusul consuma scutul la lansare. Extraterestrii ramasi ataca baza, iar scutul scade la impact, sincronizat cu efectele vizuale si sonore. Apoi jocul trece la urmatorul val sau la ecranul de final.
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
- Pe telefoanele mici, celulele sunt mai greu de selectat cu degetul.
- Muzica si efectele sunt sintetizate local prin Web Audio si depind de suportul browserului pentru aceasta interfata.
- Numerele prime pot aparea doar la adunari si scaderi.
- Testele automate acopera grila, redimensionarea, scorul si ceasul jocului. Verificarea vizuala si cea a interactiunilor se fac in browser.
- Modelele 3D sunt generate procedural.
