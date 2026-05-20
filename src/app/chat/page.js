"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "@/lib/firebase-client";
import "./chat.css";

/* ===== Icons ===== */
const Icon = ({ name, size = 16, color = "currentColor" }) => {
  const s = size, c = color, sw = 1.7;
  switch (name) {
    case "plus":   return <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12h14"/></svg>;
    case "search": return <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={sw} strokeLinecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>;
    case "send":   return <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>;
    case "menu":   return <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round"><path d="M3 12h18M3 6h18M3 18h18"/></svg>;
    case "panel":  return <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/></svg>;
    case "logout": return <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>;
    default: return null;
  }
};

/* ===== Brand ===== */
const BrandLogo = () => (
  <Link href="/" className="brand">
    <div className="brand-mark" style={{ width: 26, height: 26 }}>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
        <path d="M5 19 L12 5 L19 19 L12 14 Z" fill="#1A0F00"/>
      </svg>
    </div>
    <div>
      <div className="brand-name" style={{ fontSize: 13 }}>
        NOVA UNI<span className="ai" style={{ fontSize: 10, padding: "1px 5px" }}>AI</span>
      </div>
    </div>
  </Link>
);


/* ===== Suggested prompts ===== */
const PROMPTS = [
  { tag: "/esami",      q: "Come funziona la room tour?" },
  { tag: "/pagamenti",  q: "Quando scade la prossima rata e come la pago?" },
  { tag: "/tesi",       q: "Sono al 60% dei CFU: posso già scegliere il relatore?" },
  { tag: "/didattica",  q: "Come funziona la didattica sincrona per Pegaso?" },
];

/* ===== Helper: etichetta gruppo per data ===== */
function dateGroup(ms) {
  if (!ms) return "Precedenti";
  const now = new Date();
  const d = new Date(ms);
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dayMs = 86400000;
  if (ms >= startOfToday) return "Oggi";
  if (ms >= startOfToday - dayMs) return "Ieri";
  if (ms >= startOfToday - 7 * dayMs) return "Ultimi 7 giorni";
  if (ms >= startOfToday - 30 * dayMs) return "Ultimi 30 giorni";
  return "Precedenti";
}

/* ===== Sidebar ===== */
const Sidebar = ({ conversations, activeId, onSelect, onNew, open, onClose }) => {
  const [query, setQuery] = useState("");
  const filtered = useMemo(
    () => conversations.filter(c => (c.titolo || "").toLowerCase().includes(query.toLowerCase())),
    [conversations, query]
  );
  const grouped = useMemo(() => {
    const g = {};
    filtered.forEach(c => {
      const label = dateGroup(c.updatedAt);
      (g[label] = g[label] || []).push(c);
    });
    return g;
  }, [filtered]);

  return (
    <>
      <div className={`scrim ${open ? "show" : ""}`} onClick={onClose}/>
      <aside className={`sb ${open ? "open" : ""}`}>
        <div className="sb-top">
          <div className="sb-brand">
            <BrandLogo/>
            <button className="sb-collapse" onClick={onClose} aria-label="Chiudi">
              <Icon name="panel" size={14}/>
            </button>
          </div>
          <button className="new-chat-btn" onClick={onNew}>
            <span style={{display:"flex", alignItems:"center", gap:8}}>
              <Icon name="plus" size={15}/>
              Nuova chat
            </span>
            <span className="kbd">⌘N</span>
          </button>
        </div>

        <div className="sb-search">
          <span className="icon"><Icon name="search" size={13}/></span>
          <input
            type="text"
            placeholder="Cerca chat…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="convo-list">
          {Object.entries(grouped).map(([group, items]) => (
            <div key={group}>
              <div className="convo-group">{group}</div>
              {items.map(c => (
                <div
                  key={c.id}
                  className={`convo-item ${activeId === c.id ? "active" : ""}`}
                  onClick={() => onSelect(c.id)}
                >
                  <span className="convo-title">{c.titolo}</span>
                </div>
              ))}
            </div>
          ))}
          {filtered.length === 0 && (
            <div style={{padding:"24px 12px", textAlign:"center", color:"var(--ink-3)", fontSize:12, fontFamily:"var(--font-mono)"}}>
              {conversations.length === 0 ? "ancora nessuna chat" : "nessuna chat trovata"}
            </div>
          )}
        </div>

        <div className="sb-bottom">
          <div className="powered">
            <span className="powered-lbl">powered by</span>
            <span className="powered-brand">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                <path d="M22.28 9.82a5.93 5.93 0 0 0-.51-4.86 6 6 0 0 0-6.47-2.88A6 6 0 0 0 4.98 4.18 5.93 5.93 0 0 0 1 7.06a6 6 0 0 0 .74 7.04 5.93 5.93 0 0 0 .51 4.86 6 6 0 0 0 6.47 2.88 5.99 5.99 0 0 0 4.5 2.03 6 6 0 0 0 5.82-4.21 5.93 5.93 0 0 0 3.98-2.88 6 6 0 0 0-.74-7.04zM13.22 21.5a4.45 4.45 0 0 1-2.86-1.03l.14-.08 4.78-2.76a.78.78 0 0 0 .39-.67v-6.74l2.02 1.17a.07.07 0 0 1 .04.06v5.59a4.5 4.5 0 0 1-4.5 4.46zM3.56 17.4a4.45 4.45 0 0 1-.54-3l.14.08 4.78 2.76a.78.78 0 0 0 .78 0l5.84-3.37v2.33a.07.07 0 0 1-.03.06l-4.83 2.79a4.5 4.5 0 0 1-6.14-1.65zM2.31 7.93a4.5 4.5 0 0 1 2.34-1.97v5.69a.78.78 0 0 0 .39.67l5.81 3.35-2.02 1.17a.07.07 0 0 1-.07 0L3.93 14.05a4.5 4.5 0 0 1-1.62-6.12zm16.6 3.86L13.06 8.4l2.02-1.16a.07.07 0 0 1 .07 0l4.83 2.79a4.5 4.5 0 0 1-.68 8.1V12.4a.78.78 0 0 0-.39-.61zm2.01-3.03-.14-.08-4.77-2.78a.78.78 0 0 0-.79 0L9.39 9.27V6.94a.07.07 0 0 1 .03-.06l4.83-2.79a4.5 4.5 0 0 1 6.67 4.66zM8.29 12.91l-2.02-1.16a.07.07 0 0 1-.04-.06V6.11a4.5 4.5 0 0 1 7.38-3.46l-.14.08L8.69 5.5a.78.78 0 0 0-.4.67v6.74zm1.1-2.37 2.6-1.5 2.6 1.5v3l-2.6 1.5-2.6-1.5z"/>
              </svg>
              OpenAI
            </span>
          </div>
        </div>
      </aside>
    </>
  );
};

/* ===== Welcome (empty) state ===== */
const Welcome = ({ onPrompt }) => (
  <div className="welcome">
    <span className="badge">tutor · online</span>
    <h1>
      <span className="grad">Ciao,</span>{" "}
      <span className="violet">come ti aiuto oggi?</span>
    </h1>
    <p>
      Chiedimi qualsiasi cosa su esami, burocrazia, pagamenti, didattica, tesi e
      project work per Pegaso, Mercatorum o San Raffaele.
    </p>
    <div className="prompt-grid">
      {PROMPTS.map((p, i) => (
        <button key={i} className="prompt-card" onClick={() => onPrompt(p.q)}>
          <span className="tag">{p.tag}</span>
          <span className="q">{p.q}</span>
          <span className="arrow">↵</span>
        </button>
      ))}
    </div>
  </div>
);

/* ===== Thinking ===== */
const Thinking = () => {
  const steps = useMemo(() => [
    "query → indice regolamenti",
    "match → articoli pertinenti",
    "verifica → versione corrente",
    "compose → risposta + fonte",
  ], []);
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI(x => (x + 1) % steps.length), 600);
    return () => clearInterval(id);
  }, [steps.length]);
  return (
    <div className="row assistant">
      <div className="av">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
          <path d="M5 19 L12 5 L19 19 L12 14 Z" fill="#1A0F00"/>
        </svg>
      </div>
      <div className="thinking-bubble">
        <span className="spin"/>
        <span>{steps[i]}</span>
      </div>
    </div>
  );
};

/* ===== Bubble ===== */
const Bubble = ({ msg }) => {
  if (msg.role === "user") {
    return (
      <div className="row user">
        <div className="av av-user">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
            <circle cx="12" cy="7" r="4"/>
          </svg>
        </div>
        <div className="bubble"><p>{msg.text}</p></div>
      </div>
    );
  }
  return (
    <div className="row assistant">
      <div className="av">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
          <path d="M5 19 L12 5 L19 19 L12 14 Z" fill="#1A0F00"/>
        </svg>
      </div>
      <div>
        <div className="bubble">
          {msg.pill && <span className="pill">{msg.pill}</span>}
          {msg.body}
          {msg.source && <div className="source">{msg.source}</div>}
        </div>
        <div className="msg-actions">
          <button className="msg-action">Copia</button>
          <button className="msg-action">Rigenera</button>
        </div>
      </div>
    </div>
  );
};

/* ===== Composer ===== */
const Composer = ({ onSend, busy }) => {
  const [v, setV] = useState("");
  const ref = useRef(null);

  useEffect(() => {
    const ta = ref.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = Math.min(ta.scrollHeight, 200) + "px";
  }, [v]);

  const submit = () => {
    const t = v.trim();
    if (!t || busy) return;
    onSend(t);
    setV("");
  };
  const onKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); }
  };

  return (
    <>
      <div className="composer">
        <textarea
          ref={ref}
          className="composer-input"
          placeholder="Scrivi la tua domanda al tutor…"
          value={v}
          onChange={(e) => setV(e.target.value)}
          onKeyDown={onKey}
          rows={1}
        />
        <div className="composer-bar">
          <div className="composer-right">
            <span className="composer-hint"><kbd>↵</kbd> invia · <kbd>⇧↵</kbd> a capo</span>
            <button className="send-btn" disabled={!v.trim() || busy} onClick={submit} aria-label="Invia">
              <Icon name="send" size={15}/>
            </button>
          </div>
        </div>
      </div>
      <div className="composer-foot">
        nova-uni-ai può commettere errori · verifica sempre con il Polo per atti ufficiali
      </div>
    </>
  );
};

/* ===== Main ===== */
export default function ChatPage() {
  const router = useRouter();
  const [authState, setAuthState] = useState("loading"); // loading | authed | unauthed
  const [user, setUser] = useState(null);
  const [activeId, setActiveId] = useState(null);
  const [conversations, setConversations] = useState([]); // lista sidebar
  const [messages, setMessages] = useState([]);
  const [thinking, setThinking] = useState(false);
  const [sbOpen, setSbOpen] = useState(false);       // drawer mobile aperto
  const [collapsed, setCollapsed] = useState(false); // sidebar collassata (desktop)
  const scrollerRef = useRef(null);

  // Apre la sidebar: su mobile apre il drawer, su desktop la ri-espande
  const openSidebar = () => { setSbOpen(true); setCollapsed(false); };
  // Chiude la sidebar: su mobile chiude il drawer, su desktop la collassa
  const closeSidebar = () => { setSbOpen(false); setCollapsed(true); };

  // Helper: chiamata autenticata
  const authedFetch = async (url, opts = {}) => {
    const idToken = await auth.currentUser.getIdToken();
    return fetch(url, {
      ...opts,
      headers: { ...(opts.headers || {}), Authorization: `Bearer ${idToken}` },
    });
  };

  // Carica la lista conversazioni per la sidebar
  const loadConversations = async () => {
    try {
      const res = await authedFetch("/api/conversations");
      if (!res.ok) return;
      const data = await res.json();
      setConversations(data.conversations || []);
    } catch (e) {
      console.error("loadConversations error:", e);
    }
  };

  // Locked layout solo per questa pagina
  useEffect(() => {
    document.body.classList.add("chat-route");
    return () => document.body.classList.remove("chat-route");
  }, []);

  // Guard: solo utenti loggati possono stare qui
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      if (u) {
        setUser(u);
        setAuthState("authed");
        loadConversations();
      } else {
        setAuthState("unauthed");
        router.replace("/login");
      }
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  async function handleLogout() {
    await signOut(auth);
    router.replace("/");
  }

  const scrollDown = () => {
    requestAnimationFrame(() => {
      const el = scrollerRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    });
  };

  const send = async (text) => {
    const userMsg = { id: Date.now(), role: "user", text };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setThinking(true);  // mostra l'indicatore animato "thinking"
    scrollDown();

    // Costruisci la history da inviare al backend (formato {role, content})
    const apiMessages = nextMessages.map(m => ({
      role: m.role,
      content: m.role === "user" ? m.text : (m.body || m.text || ""),
    }));

    const assistantId = Date.now() + 1;
    let assistantCreated = false;

    try {
      const idToken = await user.getIdToken();
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ messages: apiMessages }),
      });

      if (!res.ok) {
        const errText = res.status === 429
          ? "Hai raggiunto il limite di domande per oggi. Riprova domani, oppure scrivi a info@novauni.it."
          : res.status === 403
          ? "Il tuo accesso non è autorizzato. Contatta info@novauni.it."
          : res.status === 401
          ? "Sessione scaduta. Esci e accedi di nuovo."
          : "Errore tecnico, riprova tra qualche secondo.";
        setThinking(false);
        setMessages(prev => [...prev, { id: assistantId, role: "assistant", body: errText, error: true }]);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        if (!chunk) continue;
        acc += chunk;

        if (!assistantCreated) {
          // Primo token: nascondi il thinking e crea la bolla dell'assistant
          assistantCreated = true;
          setThinking(false);
          setMessages(prev => [...prev, { id: assistantId, role: "assistant", body: acc, streaming: true }]);
        } else {
          setMessages(prev => prev.map(m => m.id === assistantId
            ? { ...m, body: acc }
            : m));
        }
        scrollDown();
      }

      // Stream chiuso
      if (assistantCreated) {
        setMessages(prev => prev.map(m => m.id === assistantId
          ? { ...m, streaming: false }
          : m));

        // Salva la conversazione su Firestore
        const finalMessages = [
          ...nextMessages,
          { role: "assistant", body: acc },
        ];
        saveConversation(finalMessages);
      } else {
        // Nessun token ricevuto -> messaggio vuoto, mostra fallback
        setThinking(false);
        setMessages(prev => [...prev, { id: assistantId, role: "assistant", body: "Non ho ricevuto risposta. Riprova.", error: true }]);
      }
    } catch (e) {
      console.error("chat error:", e);
      setThinking(false);
      setMessages(prev => [...prev, { id: assistantId, role: "assistant", body: "Errore di rete. Controlla la connessione e riprova.", error: true }]);
    }
    scrollDown();
  };

  // Salva (crea o aggiorna) la conversazione corrente su Firestore
  const saveConversation = async (finalMessages) => {
    try {
      const res = await authedFetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: activeId || undefined, messages: finalMessages }),
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.id && !activeId) setActiveId(data.id);
      loadConversations(); // aggiorna la sidebar
    } catch (e) {
      console.error("saveConversation error:", e);
    }
  };

  const newChat = () => {
    setMessages([]);
    setActiveId(null);
    setSbOpen(false);
  };

  const selectConvo = async (id) => {
    setActiveId(id);
    setSbOpen(false);
    try {
      const res = await authedFetch(`/api/conversations/${id}`);
      if (!res.ok) return;
      const data = await res.json();
      // Converte i messaggi salvati nel formato usato dalla UI
      const loaded = (data.messaggi || []).map((m, i) => (
        m.role === "user"
          ? { id: i + 1, role: "user", text: m.text }
          : { id: i + 1, role: "assistant", body: m.text }
      ));
      setMessages(loaded);
      scrollDown();
    } catch (e) {
      console.error("selectConvo error:", e);
    }
  };

  useEffect(() => { scrollDown(); }, [messages.length, thinking]);

  const currentTitle = activeId
    ? (conversations.find(c => c.id === activeId)?.titolo ?? "Chat")
    : messages[0]?.text?.slice(0, 60) ?? "Nuova chat";

  // Mentre verifichiamo lo stato di login, mostriamo solo uno spinner discreto.
  // Se l'utente non e' loggato, l'useEffect sopra reindirizza a /login.
  if (authState !== "authed") {
    return (
      <div style={{display:"grid", placeItems:"center", minHeight:"100vh", background:"var(--bg-0)", color:"var(--ink-3)", fontFamily:"var(--font-mono)", fontSize:13}}>
        Verifica accesso...
      </div>
    );
  }

  return (
    <div className={`app ${collapsed ? "sb-collapsed" : ""}`}>
      <Sidebar
        conversations={conversations}
        activeId={activeId}
        onSelect={selectConvo}
        onNew={newChat}
        open={sbOpen}
        onClose={closeSidebar}
      />
      <main className="main">
        <div className="main-top">
          <div className="main-top-left">
            <button className="icon-btn sb-toggle" onClick={openSidebar} aria-label="Apri menu">
              <Icon name="menu" size={16}/>
            </button>
            <div className="main-title">{currentTitle}</div>
          </div>
          <div className="main-top-right">
            <span style={{fontFamily:"var(--font-mono)", fontSize:11, color:"var(--ink-3)"}}>
              {user?.email}
            </span>
            <button className="icon-btn" onClick={handleLogout} aria-label="Esci" title="Esci">
              <Icon name="logout" size={15}/>
            </button>
          </div>
        </div>

        <div className="msgs-wrap" ref={scrollerRef}>
          {messages.length === 0 ? (
            <Welcome onPrompt={send}/>
          ) : (
            <div className="msgs">
              {messages.map(m => <Bubble key={m.id} msg={m}/>)}
              {thinking && <Thinking/>}
            </div>
          )}
        </div>

        <div className="composer-wrap">
          <Composer onSend={send} busy={thinking}/>
        </div>
      </main>
    </div>
  );
}
