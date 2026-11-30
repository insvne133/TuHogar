# Prompt di design per Lovable · TuHogar

Dove: spazio Pro «Vivir de IA», nuovo progetto «design-TuHogar» (lo spazio non permette di collegare GitHub ai membri).
Dopo: copio a mano stili, componenti e immagini nel repository `insvne133/TuHogar` e lascio «design-TuHogar» vuoto.
Regole per la chat di Lovable (tutti i membri vedono i progetti): niente email, chiavi, nomi reali né dati reali.

Crediti previsti: 1 prompt (più eventualmente 1 ritocco solo sulle differenze).

---

## Prompt (da incollare così com'è)

Crea il **design system e le schermate statiche** di «TuHogar», una app web mobile (PWA) per chi vive insieme: coinquilini e coppie. Serve SOLO l'aspetto: niente backend, niente login, niente database, niente logica reale. Usa dati di esempio inventati e statici. Voglio poter copiare poi stili, componenti e immagini in un'altra app.

**Sensazione:** casa accogliente, calda e tranquilla, facile anche per chi non è pratico di tecnologia. Deve sembrare fatta da uno studio professionale, non un modello generico. Testi brevi e chiari, in italiano.

**Identità visiva**
- Tema **scuro come predefinito**, più una variante chiara. Tutti i colori come variabili CSS su `:root` e `[data-theme="light"]`.
- Il colore d'accento deve dipendere da **una sola tonalità** (variabile `--hue`, 0–359): `--accent: hsl(var(--hue) 75% 62%)` e simili. Lo sfondo scuro deve avere una leggera sfumatura della stessa tonalità (non nero puro). Mostra 3 esempi di tonalità: viola 265, verde salvia 150, terracotta 20.
- Contrasto leggibile (WCAG AA) in entrambi i temi.
- Font: **Nunito** per i titoli e **Inter** per i testi (Google Fonts).
- Angoli morbidi (16–24 px), ombre leggere, spaziature generose, pulsanti grandi (almeno 48 px), icone **lucide** a tratto arrotondato.

**Immagini (generate su misura, stesso stile in tutta l'app)**
Illustrazioni calde in stile flat morbido, con persone di diverse età e origini che vivono insieme. Salvale nel progetto (`src/assets/`), in **WebP**, ottimizzate, con `loading="lazy"` sotto la piega:
1. benvenuto: due o tre coinquilini in un soggiorno luminoso con piante;
2. stato vuoto dei compiti: divano e tazza di tè («tutto fatto»);
3. stato vuoto della spesa: borsa della spesa con verdure;
4. stato vuoto della chat: due fumetti con lingue diverse che si incontrano;
5. ricettario: tavola apparecchiata vista dall'alto, per l'intestazione;
6. assistenza: una persona sorridente con cuffie.

**Animazioni sobrie:** entrata delle card allo scroll, pulsante «fatto» che si spunta con un piccolo rimbalzo, transizioni fra schede. Usa GSAP o CSS e rispetta `prefers-reduced-motion`.

**Navigazione:** barra in basso a 5 voci con icona ed etichetta (Oggi, Compiti, Spesa, Soldi, Altro). Su desktop, barra laterale. «Altro» apre: Menu e ricette, Note, Chat, Assistenza, Impostazioni.

**Schermate da disegnare (a 360 px, tablet e desktop)**
1. **Benvenuto / iscrizione:** illustrazione in alto; scelta della lingua madre con 6 grandi pulsanti con bandiera (Italiano, Español, English, Français, Deutsch, Português); nome; due schede «Crea una nuova casa» / «Ho un codice invito» con campo codice a 8 caratteri (stile ABCD-2345).
2. **Oggi (home):** saluto con nome e nome della casa; in alto una **card in evidenza «Proposta di spesa da approvare»**: chi l'ha proposta, elenco breve dei prodotti, totale stimato, avatar di chi ha già accettato (2 su 3), pulsanti «Accetto» (primario) e «Modifico» (secondario), link «3 commenti». Sotto: compiti di oggi con spunta, nuovi compiti con etichetta «Nuovo da Jonas», ultimi messaggi della chat, saldo «chi deve a chi».
3. **Compiti:** schede «Da fare» e «Completati»; card con titolo, data, ripetizione, avatar della persona, spunta tonda grande; pulsante flottante «+».
4. **Spesa:** in alto la proposta in attesa (come in Oggi) con stato «In attesa: 2/3»; lista divisa per reparto con caselle; dispensa; sezione **commenti** sotto la proposta (fumetti con avatar, campo per scrivere). Mostra anche lo stato «Approvata da tutti ✓» e una versione «Modificata da Sam — da riapprovare».
5. **Soldi:** tre tessere (Entrate, Uscite, Saldo), grafico a barre per categoria, card «Sam deve 7,20 € a Lucía» con «Segna pagato», elenco movimenti.
6. **Menu e ricette:** settimana con 3 momenti (Colazione/merenda, Pranzo, Cena), card ricetta con foto/illustrazione, tempo, porzioni.
7. **Chat:** fumetti, ogni messaggio tradotto con piccola nota «tradotto dal tedesco · mostra originale».
8. **Assistenza:** illustrazione, testo «Hai un problema o un'idea? Scrivici», pulsante grande «Scrivi all'assistenza» e domande frequenti a fisarmonica.
9. **Impostazioni:** ruota della tonalità circolare (anello arcobaleno con cursore tondo e anteprima al centro), interruttore scuro/chiaro, persone di casa con avatar e lingua, codice invito grande con «Invia invito».

**Componenti curati da includere:** pulsanti (primario, secondario, pericolo), card, chip, schede, avatar colorati con iniziale, badge «Nuovo», campi con errore chiaro sotto il campo, stati vuoti belli con illustrazione, toast di conferma, finestra modale.

**Da NON fare:** niente autenticazione, niente Supabase o altri servizi, niente chiamate di rete, niente logica di calcolo, niente librerie pesanti oltre a quelle indicate. Tutto statico e accessibile da tastiera, con etichette ARIA.

---

## Dopo il design (controlli)
- Copiare variabili CSS, font, immagini e stile dei componenti nell'app vera (che resta con la sua logica, i suoi test e le 6 lingue).
- Le immagini vanno nel repository (non link esterni) e restano leggere.
- Lint, tipi, test e build devono restare verdi; prova a 360 px e con la tastiera.
- Annotare in DIARIO.md i crediti spesi.
