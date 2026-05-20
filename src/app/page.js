"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";

/* ===== Icons ===== */
const Icon = ({ name, size = 18, color = "currentColor" }) => {
  const s = size, c = color, sw = 1.7;
  switch (name) {
    case "arrow-right":
      return <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>;
    case "send":
      return <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 2 11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg>;
    case "plus":
      return <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12h14"/></svg>;
    case "mail":
      return <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>;
    case "phone":
      return <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.68 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.32 1.85.55 2.81.68A2 2 0 0 1 22 16.92z"/></svg>;
    default: return null;
  }
};

/* ===== Brand ===== */
const BrandLogo = () => (
  <Link href="/" className="brand">
    <div className="brand-mark">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
        <path d="M5 19 L12 5 L19 19 L12 14 Z" fill="#1A0F00"/>
      </svg>
    </div>
    <div>
      <div className="brand-name">NOVA UNI<span className="ai">AI</span></div>
    </div>
  </Link>
);

/* ===== Nav ===== */
const Nav = () => (
  <header className="nav">
    <div className="container nav-inner">
      <BrandLogo />
      <nav className="nav-links">
        <a href="#cosa-fa">/cosa-fa</a>
        <a href="#faq">/faq</a>
        <a href="#contatti">/contatti</a>
      </nav>
      <div style={{display:"flex", gap:12, alignItems:"center"}}>
        <Link href="/chat" className="btn btn-primary">
          Accedi al tutor
          <Icon name="arrow-right" size={15}/>
        </Link>
      </div>
    </div>
  </header>
);

/* ===== Animated chat demo ===== */
const CHAT_SCRIPT = [
  { from: "user", text: "Ho dato 10 esami a Mercatorum: quando posso iniziare la tesi?" },
  { from: "bot",
    think: ["query → regolamento didattico Mercatorum", "match → assegnazione tesi", "verifica → CFU minimi"],
    thinkMs: 1400,
    text: (
      <>
        Per <b>Università Mercatorum</b> puoi richiedere l&apos;assegnazione tesi dopo aver raggiunto <b>almeno 120 CFU</b> del piano di studi.
        <br/><br/>Con 10 esami sei sotto soglia: ti servono indicativamente <b>altri 30–35 CFU</b> prima di poter avviare la procedura. Se mi dici quanti CFU hai già conseguito, ti faccio il calcolo corretto.
        <div className="src">Regolamento didattico Mercatorum · ultimo agg. 2026</div>
      </>
    )},
  { from: "user", text: "E la rata di marzo come la pago?" },
  { from: "bot",
    think: ["intent → pagamento rata", "ateneo → Mercatorum", "lookup → modalità + scadenza"],
    thinkMs: 1100,
    text: (
      <>
        <span className="pill">PAGAMENTI</span>
        Dalla piattaforma, sezione <b>Area Contabile</b>: <b>PagoPA</b> o <b>carta</b>.
        Scadenza <b>31 marzo</b>.
      </>
    )},
];

const Thinking = ({ steps }) => {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI(x => (x + 1) % steps.length), 450);
    return () => clearInterval(id);
  }, [steps.length]);
  return (
    <div className="thinking">
      <span className="spin"/>
      <span>{steps[i]}</span>
    </div>
  );
};

const ChatDemo = () => {
  const [shown, setShown] = useState([]);
  const [thinking, setThinking] = useState(null);
  const timers = useRef([]);

  useEffect(() => {
    let cancelled = false;
    const speed = 1;
    const run = async () => {
      setShown([]);
      setThinking(null);
      await new Promise(r => timers.current.push(setTimeout(r, 500 / speed)));
      for (let i = 0; i < CHAT_SCRIPT.length; i++) {
        if (cancelled) return;
        const msg = CHAT_SCRIPT[i];
        if (msg.think) {
          setThinking(msg.think);
          await new Promise(r => timers.current.push(setTimeout(r, msg.thinkMs / speed)));
          if (cancelled) return;
          setThinking(null);
        }
        setShown(prev => [...prev, msg]);
        await new Promise(r => timers.current.push(setTimeout(r, (msg.from === "user" ? 750 : 1700) / speed)));
      }
    };
    run();
    const localTimers = timers.current;
    return () => {
      cancelled = true;
      localTimers.forEach(clearTimeout);
      localTimers.length = 0;
    };
  }, []);

  return (
    <div className="chat-wrap">
      <div className="chat-shell">
        <div className="chat-head">
          <div className="chat-head-left">
            <div className="chat-dots"><span/><span/><span/></div>
            <span>nova-uni-ai</span>
          </div>
          <div className="chat-head-right">
            <span className="live">online</span>
          </div>
        </div>
        <div className="chat-body">
          {shown.map((m, i) => (
            <div key={i} className={`msg ${m.from}`}>
              {m.from === "user" && <span className="prompt-prefix">›</span>}
              {m.text}
            </div>
          ))}
          {thinking && <Thinking steps={thinking}/>}
        </div>
        <div className="chat-input">
          <span className="caret">›</span>
          <div className="ph">Scrivi la tua domanda</div>
          <span className="kbd">↵</span>
        </div>
      </div>
    </div>
  );
};

/* ===== Hero ===== */
const Hero = () => (
  <section className="hero bg-grid">
    <div className="container hero-grid">
      <div>
        <span className="hero-status">
          <span className="pulse"/>
          tutor AI · attivo · risposta media 10s
        </span>
        <h1 className="display">
          <span className="grad">Ogni dubbio sull&apos;università,</span>{" "}
          <span className="violet">risposto al volo.</span>
        </h1>
        <p className="lede">
          NOVA UNI AI è il chatbot del Polo: risponde su <code>esami</code>, <code>burocrazia</code>, <code>pagamenti</code>, <code>didattica</code>, <code>tesi</code> e <code>project work</code> per Pegaso, Mercatorum e San Raffaele. 24/7, in linguaggio naturale.
        </p>
        <div className="hero-ctas">
          <Link href="/chat" className="btn btn-primary btn-lg">
            Accedi al tutor
            <Icon name="arrow-right" size={16}/>
          </Link>
          <a href="#cosa-fa" className="btn btn-ghost btn-lg">Vedi esempi</a>
        </div>
        <div className="hero-meta">
          <div className="hero-meta-block">
            <div className="lbl">// COPERTURA</div>
            <div className="uni-tags">
              <span className="uni-tag pegaso">pegaso</span>
              <span className="uni-tag merca">mercatorum</span>
              <span className="uni-tag raffa">san-raffaele</span>
            </div>
          </div>
          <div className="hero-meta-block">
            <div className="lbl">// SLA</div>
            <div className="val">~10s · 24/7</div>
          </div>
        </div>
      </div>
      <ChatDemo/>
    </div>
  </section>
);

/* ===== Divider bar ===== */
const DividerBar = () => (
  <div className="divider-bar">
    <div className="container row">
      <div className="seg">
        <span className="blink"/>
        <span>system status: operational</span>
      </div>
      <div className="seg">
        <span>build 2026.05 · models: GPT-5 mini · vector index: regolamenti-2025</span>
      </div>
    </div>
  </div>
);

/* ===== Ribbon ===== */
const Ribbon = () => (
  <section className="ribbon">
    <div className="container ribbon-inner">
      <div className="ribbon-cell">
        <div className="lbl">Risposta media</div>
        <div className="val">~10<small>s</small></div>
      </div>
      <div className="ribbon-cell">
        <div className="lbl">Atenei coperti</div>
        <div className="val">3</div>
      </div>
      <div className="ribbon-cell">
        <div className="lbl">Disponibilità</div>
        <div className="val">24/7</div>
      </div>
      <div className="ribbon-cell">
        <div className="lbl">Costo</div>
        <div className="val">0<small>€ · gratis</small></div>
      </div>
    </div>
  </section>
);

/* ===== Capabilities ===== */
const CAPS = [
  { tag: "exams",     title: "Esami",
    desc: "Modalità, prenotazioni, appelli, scadenze e prove intermedie.",
    tags: ["prenotazione", "calendario", "modalità", "CFU"] },
  { tag: "admin",     title: "Burocrazia",
    desc: "Iscrizioni, certificati, autocertificazioni, passaggi e trasferimenti.",
    tags: ["certificati", "iscrizione", "trasferimenti"] },
  { tag: "fees",      title: "Pagamenti & retta",
    desc: "Rate, scadenze e modalità di pagamento.",
    tags: ["MAV/PagoPA", "rate", "scadenze"] },
  { tag: "teaching",  title: "Didattica",
    desc: "Piattaforma, lezioni in differita e materiali del corso.",
    tags: ["piattaforma", "lezioni", "materiali"] },
  { tag: "thesis",    title: "Tesi",
    desc: "CFU minimi richiesti e procedura generale di assegnazione.",
    tags: ["CFU minimi", "procedura"] },
  { tag: "projects",  title: "Project work",
    desc: "CFU minimi richiesti e procedura generale di registrazione.",
    tags: ["CFU minimi", "procedura"] },
];

const Capabilities = () => (
  <section className="section-cap" id="cosa-fa">
    <div className="container">
      <div className="cap-head">
        <div>
          <span className="mono-tag">cosa.fa</span>
          <h2 className="display">
            <span className="grad">Conosce il tuo ateneo</span>
            <br/>
            <span className="violet">a memoria.</span>
          </h2>
        </div>
        <p>
          Addestrato sui regolamenti e sulle procedure ufficiali di Pegaso, Mercatorum
          e San Raffaele. Risponde a quello che chiederesti alla segreteria — in pochi
          secondi, a qualsiasi ora, citando l&apos;articolo di riferimento.
        </p>
      </div>

      <div className="cap-grid">
        {CAPS.map((c, i) => (
          <div className="cap-card" key={i}>
            <div className="cap-card-head">
              <span className="cap-tag">/{c.tag}</span>
              <span className="cap-num">{String(i + 1).padStart(2, "0")}</span>
            </div>
            <h3>{c.title}</h3>
            <p>{c.desc}</p>
            <div className="cap-examples">
              {c.tags.map(t => <span className="ex-chip" key={t}>{t}</span>)}
            </div>
          </div>
        ))}
      </div>

      <div className="howitworks" style={{gridTemplateColumns: "repeat(2, 1fr)"}}>
        <div className="how-step">
          <div className="how-num">01 — prompt</div>
          <h4>Chiedi in italiano</h4>
          <p>Scrivi come parleresti in segreteria, specificando il tuo ateneo. Niente moduli, codici o attese.</p>
        </div>
        <div className="how-step">
          <div className="how-num">02 — response</div>
          <h4>Ricevi con fonte</h4>
          <p>Ogni risposta cita l&apos;articolo di regolamento. Se serve un umano, ti rimanda al Polo.</p>
        </div>
      </div>
    </div>
  </section>
);

/* ===== FAQ ===== */
const FAQS = [
  { q: "È davvero gratuito?",
    a: "Sì. NOVA UNI AI è incluso nei servizi del Polo per tutti gli studenti iscritti tramite Nova Uni. Nessun abbonamento, nessuna carta richiesta." },
  { q: "Su quali università può rispondere?",
    a: "Università Telematica Pegaso, Università Mercatorum e Università San Raffaele Roma. Il tutor consulta i regolamenti ufficiali aggiornati di tutti e tre gli atenei." },
  { q: "Quanto sono affidabili le risposte?",
    a: "Essendo un'intelligenza artificiale, per sua natura il tutor può commettere errori. Le informazioni importanti (esami, scadenze, pagamenti, tesi) vanno sempre verificate direttamente con la segreteria del Polo o con l'ateneo di riferimento." },
  { q: "Cosa succede se l'AI non sa rispondere?",
    a: "Se la domanda esce dall'ambito o richiede una verifica umana, il tutor ti invita a contattare un orientatore del Polo via email o WhatsApp." },
  { q: "I miei dati restano privati?",
    a: "Le conversazioni vengono salvate nel tuo profilo del Polo solo per darti uno storico delle chat. Non vengono usate per addestrare modelli AI esterni." },
  { q: "Posso usarlo anche da telefono?",
    a: "Sì. Funziona via browser su mobile, ti basta aprire il sito e accedere con la tua email." },
];

const FAQ = () => {
  const [open, setOpen] = useState(0);
  return (
    <section className="section-faq bg-grid" id="faq">
      <div className="container faq-grid">
        <div className="faq-head">
          <span className="mono-tag">faq</span>
          <h2 className="display">
            <span className="grad">Domande</span>
            <br/>
            <span className="violet">frequenti.</span>
          </h2>
          <p>Le risposte più comuni su come funziona il tutor. Per qualsiasi altra cosa, scrivici qui sotto.</p>
        </div>
        <div className="faq-list">
          {FAQS.map((f, i) => (
            <div key={i} className={`faq-item ${open === i ? "open" : ""}`}>
              <button className="faq-q" onClick={() => setOpen(open === i ? -1 : i)}>
                <span className="num">{String(i + 1).padStart(2, "0")}</span>
                <span>{f.q}</span>
                <span className="toggle"><Icon name="plus" size={14}/></span>
              </button>
              <div className="faq-a">
                <div className="faq-a-inner">{f.a}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

/* ===== Contacts + Footer ===== */
const Footer = () => (
  <>
    <section className="section-cta" id="contatti">
      <div className="container">
        <div className="cta-card">
          <div>
            <span className="mono-tag">ready</span>
            <h2 className="display" style={{marginTop:10}}>
              <span className="grad">Inizia ora.</span>
              <br/>
              <span className="violet">Il tutor è online.</span>
            </h2>
            <p>Gratuito per chi è iscritto o in orientamento con il Polo Nova Uni.</p>
            <div className="actions">
              <Link href="/chat" className="btn btn-primary btn-lg">
                Accedi al tutor
                <Icon name="arrow-right" size={16}/>
              </Link>
              <a href="mailto:info@novauni.it" className="btn btn-ghost btn-lg">Scrivici</a>
            </div>
          </div>
          <div className="contacts">
            <div className="contact-row">
              <div className="icon"><Icon name="mail" size={16}/></div>
              <div>
                <div className="lbl">EMAIL</div>
                <a className="val" href="mailto:info@novauni.it">info@novauni.it</a>
              </div>
            </div>
            <div className="contact-row">
              <div className="icon"><Icon name="phone" size={16}/></div>
              <div>
                <div className="lbl">TELEFONO · WHATSAPP</div>
                <a className="val" href="tel:+393793332878">+39 379 333 2878</a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <BrandLogo/>
            <p className="desc">
              Il Polo Universitario telematico che orienta e accompagna gli studenti negli atenei convenzionati. NOVA UNI AI è il tutor digitale interno.
            </p>
          </div>
          <div>
            <h5>// ATENEI</h5>
            <ul>
              <li>Università Pegaso</li>
              <li>Università Mercatorum</li>
              <li>Università San Raffaele</li>
            </ul>
          </div>
          <div>
            <h5>// POLO</h5>
            <ul>
              <li><a href="mailto:info@novauni.it">info@novauni.it</a></li>
              <li><a href="tel:+393793332878">+39 379 333 2878</a></li>
              <li><a href="#">Sedi</a></li>
            </ul>
          </div>
        </div>
        <div className="footer-meta">
          <div>© 2026 nova-uni · polo universitario · all systems operational</div>
          <div className="links">
            <a href="#">privacy</a>
            <a href="#">cookie</a>
            <a href="#">termini</a>
          </div>
        </div>
      </div>
    </footer>
  </>
);

export default function Page() {
  return (
    <>
      <Nav/>
      <Hero/>
      <DividerBar/>
      <Ribbon/>
      <Capabilities/>
      <FAQ/>
      <Footer/>
    </>
  );
}
