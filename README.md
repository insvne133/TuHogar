# TuHogar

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

Per installarla sul telefono: aprire il sito → iPhone: Condividi → «Aggiungi alla schermata Home»; Android: menu ⋮ → «Installa app».

## Cosa fa

| Sezione | Funzioni |
|---|---|
| Primo accesso | Ognuno sceglie la propria **lingua madre** (italiano, español, English, français, Deutsch, português); l’app si mostra subito in quella lingua. Si può partire con dati di esempio o vuoti. |
| Compiti | Bacheca con data, persona, ripetizione (giorno/settimana/mese) e **turni automatici**. Quando un compito è fatto passa in «Compiti completati» (si può rimettere in bacheca o eliminare). Avviso dei compiti di oggi e in ritardo. |
| Spesa | Lista divisa **per reparto** (riconosciuto da solo, in più lingue) e **dispensa**: «Fatto!» sposta le cose comprate in dispensa; «Finito → lista» le rimette in lista. |
| Menu | Menu della settimana con **colazione/merenda, pranzo e cena**; ricettario diviso nelle stesse 3 sezioni, con ingredienti e preparazione. Un pulsante aggiunge alla spesa **solo gli ingredienti che mancano**. |
| Soldi | Entrate e uscite con data e categoria, **grafico del mese**, spese divise in parti uguali, **«chi deve quanto a chi»** con il minor numero di pagamenti, **spese fisse mensili** (affitto, bollette) create da sole ogni mese. |
| Note | Blocco note con ricerca e note in evidenza. |
| Chat | Messaggi fra inquilini. Ogni messaggio ricorda in che lingua è scritto: chi parla un’altra lingua preme **«Traduci»**. |
| Casa condivisa | Opzioni → «Condividi questa casa» crea un codice invito (es. `7HLF-BXKM`) e un link da mandare. Chi lo riceve sceglie «Ho un codice invito», nome e lingua, e scarica tutta la casa. Compiti, spesa, menu, soldi, note e chat arrivano a tutti in tempo reale. «Scollega questo telefono» lo toglie dalla condivisione. |
| Impostazioni | Tema **scuro** (predefinito) o chiaro, colore scelto con la **ruota della tonalità** (o colori rapidi); persone di casa con la loro lingua; «Io sono» per cambiare persona su un telefono condiviso; calendario, promemoria e backup. |

### Calendario Apple e Google

- **Esporta nel calendario** crea un file `.ics` con i compiti datati e le voci fisse mensili: si apre con Calendario Apple e si importa in Google Calendar (Impostazioni → Importa).
- Ogni compito con data ha il pulsante 📅 che lo apre già compilato in Google Calendar.

### Traduzione della chat (gratis)

1. Se il browser ha il traduttore integrato (Chrome ed Edge recenti), la traduzione avviene sul dispositivo, senza inviare il testo a nessuno.
2. Altrimenti, o se non risponde entro 8 secondi, compare il link **Google Translate ↗**, che apre il messaggio già tradotto in una nuova scheda.

## Cosa non fa (ancora)

- Se due persone cambiano **la stessa cosa** nello stesso momento, vince l’ultima modifica (nessuna fusione).
- Il **codice invito** non scade: chi lo conosce può entrare. Non c’è ancora un modo per togliere qualcuno dalla casa condivisa.
- Senza internet le modifiche aspettano in coda e partono da sole al ritorno della connessione.
- I **promemoria** arrivano quando si apre l’app (le notifiche con l’app chiusa richiedono il server).
- Il **calendario** va dall’app al calendario, non al contrario.
- Le ricette e i compiti di esempio sono in italiano: sono contenuti dell’utente, si possono modificare o cancellare.

## Dati di esempio e reset

- Al primo accesso la casella «Inizia con dati di esempio» carica ricette, compiti, spesa, movimenti e un messaggio in un’altra lingua.
- Impostazioni → **Ricomincia da capo** cancella tutto e torna al primo accesso.
- Impostazioni → **Esporta / Ripristina backup** salva o ricarica tutti i dati in un file `.json`.

## Come funziona la condivisione

- **Prima in locale:** l’app lavora sempre sui dati del telefono (`localStorage`); ogni modifica va in una coda che si svuota quando c’è rete; le modifiche degli altri arrivano con Supabase Realtime.
- **Accesso anonimo** di Supabase: niente email né password; la sessione resta sul telefono.
- **Database** (Supabase, tabelle `tuhogar_*`): una riga per ogni elemento (compito, ricetta, messaggio…). Le regole RLS fanno vedere a ogni telefono solo la propria casa. Lo SQL è in `supabase/migrations/`.
- Restano di ogni telefono: tema, colore, «Io sono» e promemoria.
- Le spese fisse mensili hanno un id fisso per mese, così due telefoni non le creano doppie.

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
  pages/               una schermata per sezione
  components/          finestre, ruota della tonalità, elementi comuni
```

## Manutenzione

- **Aggiungere una lingua:** copiare `src/i18n/en.ts`, tradurre i testi e aggiungerla in `src/i18n/index.ts`. Il test controlla che non manchi nessun testo.
- **Aggiungere parole per i reparti:** `src/logic/shopping.ts` (elenco `KEYWORDS`).
- Ogni modifica passa da lint, controllo dei tipi, test e build (anche su GitHub, in `.github/workflows/ci.yml`).
