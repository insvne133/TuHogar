# TuHogar

**Apri l’app:** https://insvne133.github.io/TuHogar/ (si aggiorna da sola a ogni modifica di `main`).

App web gratuita per chi vive insieme (coinquilini e coppie): compiti, spesa, menu con ricettario, soldi, blocco note e chat. Ognuno la usa nella propria lingua madre.

Si installa dal browser come app (PWA): niente App Store, niente costi, funziona anche senza internet. I telefoni di casa si collegano con un **codice invito** e si aggiornano in tempo reale.

## Avvio

```bash
npm install
cp .env.example .env.local   # indirizzo e chiave pubblica di Supabase (senza: niente condivisione)
npm run dev        # sviluppo su http://localhost:5173
npm run build      # versione da pubblicare in dist/
npm run preview    # prova la versione pubblicata su http://localhost:4173
npm test           # test automatici
npm run lint && npm run typecheck
```

Per installarla sul telefono: aprire https://insvne133.github.io/TuHogar/ → iPhone: Condividi → «Aggiungi alla schermata Home»; Android: menu ⋮ → «Installa app».

## Cosa fa

| Sezione | Funzioni |
|---|---|
| Primo accesso | Ognuno sceglie la propria **lingua madre** (lingue principali: italiano ed español; anche English, français, Deutsch, português): tutta l’app è in quella lingua. Si crea una casa nuova o si entra con un **codice invito**. |
| 🏠 Oggi | Proposte da approvare in alto, compiti di oggi, compiti nuovi degli altri («Nuovo da …»), chi deve a chi, ultimi messaggi. |
| ✅ Compiti | Bacheca con data, persona, ripetizione e **turni automatici**; i fatti vanno in «Compiti completati». |
| 🛒 Spesa | **Proposta di spesa** in alto a tutti: «Accetto» o «Modifico» (si ripropone e le approvazioni ripartono), **commenti**; quando tutti accettano i prodotti entrano nella lista. Lista per reparto e dispensa. |
| 🍽 Menu | **Menu della settimana** (colazione/merenda, pranzo, cena) scelto con una proposta che tutti accettano o modificano; ricettario con **commenti** su ogni ricetta; ingredienti mancanti nella spesa con un tocco. |
| 💶 Soldi | Entrate e uscite, grafico, spese divise, «chi deve quanto a chi», spese fisse mensili. |
| ☰ Altro | 📅 **Calendario di casa** (ognuno segna i suoi impegni e vede quelli degli altri), 🗒 Note, 💬 Chat, 🛟 Assistenza (email + domande frequenti), ⚙️ Opzioni. |
| Opzioni | Tema scuro/chiaro e **ruota della tonalità**: cambia i colori di tutta l’app **e l’icona**; persone e lingue; casa condivisa; calendario e backup. |

### Abbattere la barriera della lingua

Ognuno scrive nella propria lingua; **sotto ogni testo scritto da un altro** (messaggi, commenti, compiti, proposte, ricette, note, impegni) compare la traduzione nella lingua di chi legge.
1. Prima si usano le traduzioni già fatte (salvate sul telefono).
2. Poi il traduttore integrato nel browser (Chrome/Edge: gratis e sul dispositivo).
3. Altrimenti il servizio gratuito **MyMemory** (funziona anche su iPhone; il testo da tradurre viene inviato a quel servizio; limite gratuito giornaliero).
4. Se nessuno risponde, compare il link «Traduci ↗» a Google Traduttore. Nessuna traduzione inventata.

### Calendario Apple e Google

- **Esporta nel calendario** crea un file `.ics` con i compiti datati e le voci fisse mensili: si apre con Calendario Apple e si importa in Google Calendar (Impostazioni → Importa).
- Ogni compito con data ha il pulsante 📅 che lo apre già compilato in Google Calendar.

## Cosa non fa (ancora)

- Se due persone cambiano **la stessa cosa** nello stesso momento, vince l’ultima modifica (nessuna fusione).
- Il **codice invito** non scade: chi lo conosce può entrare. Non c’è ancora un modo per togliere qualcuno dalla casa condivisa.
- Senza internet le modifiche aspettano in coda e partono da sole al ritorno della connessione.
- I **promemoria** arrivano quando si apre l’app (le notifiche con l’app chiusa richiedono il server).
- Il **calendario** va dall’app al calendario, non al contrario.
- Le ricette e i compiti di esempio sono in italiano: sono contenuti dell’utente, si possono modificare o cancellare.

## Dati di esempio e reset

- Al primo accesso la casella «Inizia con dati di esempio» (spenta di base) carica ricette, compiti, spesa, movimenti e un messaggio in un’altra lingua, già nella lingua scelta. Nota: crea anche «Sam», persona di esempio senza telefono: in una casa vera va tolta, altrimenti le proposte aspettano il suo «Accetto».
- Impostazioni → **Ricomincia da capo** cancella tutto e torna al primo accesso.
- Impostazioni → **Esporta / Ripristina backup** salva o ricarica tutti i dati in un file `.json`.

## Come funziona la condivisione

- **Prima in locale:** l’app lavora sempre sui dati del telefono (`localStorage`); ogni modifica va in una coda che si svuota quando c’è rete; le modifiche degli altri arrivano con Supabase Realtime.
- **Accesso anonimo** di Supabase: niente email né password; la sessione resta sul telefono.
- **Database** (Supabase, tabelle `tuhogar_*`): una riga per ogni elemento (compito, ricetta, messaggio…). Le regole RLS fanno vedere a ogni telefono solo la propria casa. Lo SQL è in `supabase/migrations/`.
- Restano di ogni telefono: tema, colore, «Io sono» e promemoria.
- Le spese fisse mensili hanno un id fisso per mese, così due telefoni non le creano doppie.

## Design

Fatto con Lovable (spazio Pro, progetto di lavoro «design-TuHogar»): palette per tonalità, font Nunito/Inter, card e pulsanti morbidi, 6 illustrazioni WebP in `src/assets/`. Prompt in `PROMPT_DESIGN.md`.

## Mappa del progetto

```
src/
  App.tsx              struttura, menu di navigazione, promemoria
  store.tsx            stato dell’app e salvataggio nel browser
  hooks.ts             lingua della persona attiva, formati di date e importi
  theme.ts             palette calcolata dalla tonalità scelta
  seed.ts              dati di esempio
  i18n/                testi in 6 lingue + traduzione della chat
  logic/               regole senza interfaccia (con test):
    dates.ts           date, mesi, settimane
    tasks.ts           completamento, ripetizione e turni
    shopping.ts        reparti, ingredienti mancanti
    money.ts           importi, saldi, «chi deve a chi», spese fisse
    ics.ts             file calendario e link Google Calendar
    persist.ts         controllo e aggiornamento dei dati salvati
  sync/
    diff.ts            cosa è cambiato, applicazione delle modifiche altrui (con test)
    engine.ts          coda, invio, ricezione in tempo reale, codice invito
  logic/proposals.ts   proposte di spesa e menu, approvazioni (con test)
  components/Translated.tsx  testo originale + traduzione sotto
  pages/               una schermata per sezione (Oggi, Compiti, Spesa, Menu, Soldi, Calendario, …)
  components/          finestre, ruota della tonalità, elementi comuni
```

## Manutenzione

- **Aggiungere una lingua:** copiare `src/i18n/en.ts`, tradurre i testi e aggiungerla in `src/i18n/index.ts`. Il test controlla che non manchi nessun testo.
- **Aggiungere parole per i reparti:** `src/logic/shopping.ts` (elenco `KEYWORDS`).
- Ogni modifica passa da lint, controllo dei tipi, test e build (anche su GitHub, in `.github/workflows/ci.yml`).
