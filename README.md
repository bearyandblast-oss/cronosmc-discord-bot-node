# CRONOSMC Discord Bot

Bot Discord con comandi slash, regolamento privato, ban moderato e ticket con canali privati.

## Funzioni

- `/rules`: mostra in privato il regolamento completo, diviso in pagine navigabili con pulsanti.
- `/ban utente motivo`: banna con controllo dei permessi e del ruolo del bot; il motivo è registrato nell'audit log di Discord.
- `/ticket-panel canale`: pubblica un pannello con menu a tendina per supporto Discord, Survival, LifeSteal, store, segnalazioni e revisione sanzioni.
- Il menu raccoglie le informazioni iniziali con un modulo, poi apre un ticket privato visibile solo a chi lo apre, allo staff e al bot. Il proprietario o lo staff può chiuderlo con il pulsante.
- Un utente può avere un solo ticket aperto alla volta.

## Avvio

1. Crea un'app e un bot dal [Discord Developer Portal](https://discord.com/developers/applications), copia il token e non condividerlo.
2. Invita il bot nel server con gli scope `bot` e `applications.commands`. Concedi **View Channels**, **Send Messages**, **Embed Links**, **Manage Channels** e **Ban Members**. Per la moderazione, il ruolo del bot deve stare sopra i ruoli degli utenti che può bannare.
3. Copia `.env.example` in `.env` e inserisci `DISCORD_TOKEN`, `CLIENT_ID` e `GUILD_ID`. Imposta `SUPPORT_ROLE_ID` con l'ID del ruolo staff. `TICKET_CATEGORY_ID` è facoltativo.
4. Installa e avvia:

   ```sh
   npm install
   npm run deploy
   npm start
   ```

`GUILD_ID` registra subito i comandi nel server di test/produzione. Se lo ometti, i comandi sono globali e potrebbero impiegare più tempo a comparire. Il regolamento completo fornito è in `src/rules.js`; ogni pagina viene inviata solo alla persona che esegue `/rules`.

Discord non consente al bot di modificare i permessi generali del server con questi comandi: i ticket ricevono invece i permessi privati descritti sopra. Conserva `.env` fuori da Git e non incollare mai il token in chat.
