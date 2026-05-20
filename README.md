# Nova Uni AI

Tutor virtuale del **Polo di orientamento Nova Uni** (gruppo Multiversity: Università Pegaso, Mercatorum e San Raffaele).

È un assistente AI, attivo 24/7, che risponde alle domande degli studenti su esami, burocrazia, pagamenti, didattica, tesi e project work, basandosi **esclusivamente** sui regolamenti e documenti ufficiali dei tre atenei.

> Servizio interno, riservato agli studenti iscritti tramite il Polo.

---

## Come funziona

1. Lo studente accede con la propria email (link magico, senza password).
2. Il sistema verifica che l'email sia tra quelle autorizzate (whitelist).
3. Lo studente fa una domanda in linguaggio naturale.
4. Il modello AI cerca la risposta dentro i PDF ufficiali (regolamenti, guide, bandi tasse) e risponde citando la fonte.
5. Ogni conversazione viene salvata nel profilo dello studente per consultarla di nuovo.

---

## Stack tecnico

| Componente | Tecnologia |
|---|---|
| Framework | Next.js 16 (App Router) + React 19 |
| Stile | CSS custom (tema dark/amber) |
| Autenticazione | Firebase Auth (email link, passwordless) |
| Database | Firestore (whitelist, conversazioni, rate limit) |
| AI | OpenAI Responses API + `file_search` su vector store |
| Modello | `gpt-5-mini` (configurabile) |
| Hosting | Vercel |

---

## Architettura

```
src/
├── app/
│   ├── page.js                  Landing pubblica
│   ├── login/                   Login con link via email
│   ├── chat/                    Interfaccia chat (protetta)
│   ├── admin/                   Pannello admin (solo amministratori)
│   └── api/
│       ├── chat/                Risposta AI in streaming (auth + whitelist + rate limit)
│       ├── conversations/       CRUD storico chat dell'utente
│       ├── auth/check-whitelist Verifica accesso
│       └── admin/conversations  Lettura di tutte le conversazioni (admin)
├── lib/
│   ├── firebase-client.js       SDK Firebase lato browser
│   ├── firebase-admin.js        SDK Firebase lato server (privilegiato)
│   ├── auth-helper.js           Verifica del token nelle API
│   └── rate-limit.js            Contatore giornaliero per utente
└── scripts/
    └── import-students.mjs      Import una tantum della whitelist da Google Sheet
```

**Principio di sicurezza**: il client non accede mai direttamente a Firestore. Tutte le letture/scritture passano dalle API route, che verificano il token Firebase e i permessi. Le Security Rules di Firestore sono in modalità *deny-all*.


---

## Gestione contenuti

I PDF ufficiali vivono in un **vector store OpenAI**. Per aggiornarli si usa lo script di setup dedicato, che carica i nuovi file mantenendo lo stesso vector store. L'app non va ridistribuita per aggiornare i contenuti.

---

## Note

- Le conversazioni sono salvate nel profilo dello studente solo per fornire uno storico; non vengono usate per addestrare modelli esterni.
- Il rate limit (default 30 domande/giorno per studente) protegge da abusi e tiene sotto controllo i costi. Gli admin ne sono esenti.
- L'assistente può commettere errori: le informazioni importanti vanno sempre verificate con la segreteria del Polo o dell'ateneo.
