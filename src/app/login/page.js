"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
	sendSignInLinkToEmail,
	isSignInWithEmailLink,
	signInWithEmailLink,
	signOut,
} from "firebase/auth";
import { auth } from "@/lib/firebase-client";
import "./login.css";

const STORAGE_KEY = "novauni_pending_email";

// Brand logo (riusa lo stile della landing)
const Brand = () => (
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

export default function LoginPage() {
	const router = useRouter();

	// Stato: "form" (inserisce email), "sent" (link inviato), "completing" (callback in corso), "error"
	const [stage, setStage] = useState("form");
	const [email, setEmail] = useState("");
	const [busy, setBusy] = useState(false);
	const [message, setMessage] = useState(null); // { type: 'info'|'success'|'error', text }

	// Applica classe al body per stili pagina
	useEffect(() => {
		document.body.classList.add("login-route");
		return () => document.body.classList.remove("login-route");
	}, []);

	// All'ingresso: se siamo qui per via di un link magico, completa il login
	useEffect(() => {
		const href = typeof window !== "undefined" ? window.location.href : "";
		if (!isSignInWithEmailLink(auth, href)) return;

		setStage("completing");
		setMessage({ type: "info", text: "Completamento accesso..." });

		// L'email giào salvata quando l'utente ha chiesto il link
		let pendingEmail = window.localStorage.getItem(STORAGE_KEY);
		if (!pendingEmail) {
			// Caso: ha aperto il link su un altro browser/dispositivo.
			// Chiedi conferma dell'email.
			pendingEmail = window.prompt("Conferma l'email per completare l'accesso:");
		}
		if (!pendingEmail) {
			setStage("error");
			setMessage({ type: "error", text: "Email non disponibile per completare l'accesso." });
			return;
		}

		(async () => {
			try {
				const result = await signInWithEmailLink(auth, pendingEmail, href);
				window.localStorage.removeItem(STORAGE_KEY);

				// Controllo whitelist via backend
				const idToken = await result.user.getIdToken();
				const res = await fetch("/api/auth/check-whitelist", {
					method: "POST",
					headers: { Authorization: `Bearer ${idToken}` },
				});
				const data = await res.json();

				if (!res.ok || !data.allowed) {
					// Email non in whitelist: caccia
					await signOut(auth);
					setStage("error");
					setMessage({
						type: "error",
						text: "La tua email non risulta tra gli studenti del Polo. Contatta info@novauni.it se pensi sia un errore.",
					});
					return;
				}

				// Pulisci l'URL dai parametri Firebase
				window.history.replaceState({}, document.title, "/login");
				router.replace("/chat");
			} catch (e) {
				setStage("error");
				setMessage({
					type: "error",
					text: "Link non valido o scaduto. Richiedi un nuovo link di accesso.",
				});
				console.error(e);
			}
		})();
	}, [router]);

	async function handleSendLink(e) {
		e.preventDefault();
		const cleanEmail = email.trim().toLowerCase();
		if (!cleanEmail || !cleanEmail.includes("@")) {
			setMessage({ type: "error", text: "Inserisci un'email valida." });
			return;
		}

		setBusy(true);
		setMessage(null);

		try {
			const actionCodeSettings = {
				url: `${window.location.origin}/login`,
				handleCodeInApp: true,
			};
			await sendSignInLinkToEmail(auth, cleanEmail, actionCodeSettings);
			window.localStorage.setItem(STORAGE_KEY, cleanEmail);
			setStage("sent");
			setMessage({
				type: "success",
				text: `Ti abbiamo inviato un link di accesso a ${cleanEmail}. Apri la mail e clicca il link per entrare.`,
			});
		} catch (e) {
			console.error("sendSignInLinkToEmail error:", e);
			const code = e?.code || "unknown";
			let txt = `Errore nell'invio del link (${code}).`;
			if (code === "auth/operation-not-allowed") {
				txt = "Email Link non abilitato in Firebase. Vai su Authentication → Metodo di accesso → Email/password e attiva 'Link via email'.";
			} else if (code === "auth/unauthorized-domain") {
				txt = "Dominio non autorizzato. Aggiungi 'localhost' nelle impostazioni Auth → Domini autorizzati.";
			} else if (code === "auth/invalid-email") {
				txt = "Formato email non valido.";
			} else if (code === "auth/quota-exceeded") {
				txt = "Troppi tentativi, riprova tra qualche minuto.";
			}
			setMessage({ type: "error", text: txt });
		} finally {
			setBusy(false);
		}
	}

	return (
		<div className="login-wrap">
			<div className="login-card">
				<div className="login-brand"><Brand/></div>

				{stage === "completing" ? (
					<>
						<h1 className="login-title">
							<span className="login-spinner"/>
							Accesso in corso...
						</h1>
						{message && <div className={`login-msg ${message.type}`}>{message.text}</div>}
					</>
				) : stage === "sent" ? (
					<>
						<h1 className="login-title">Controlla la tua casella</h1>
						<p className="login-sub">Ti abbiamo inviato un link per accedere al tutor.</p>
						{message && <div className={`login-msg ${message.type}`}>{message.text}</div>}
						<div className="login-foot" style={{marginTop: 20}}>
							Non ricevi nulla? Controlla in spam.{" "}
							<button
								onClick={() => { setStage("form"); setMessage(null); }}
								style={{color: "var(--amber)", background: "none", border: "none", cursor: "pointer", padding: 0, font: "inherit"}}
							>
								Cambia email
							</button>
						</div>
					</>
				) : stage === "error" ? (
					<>
						<h1 className="login-title">Accesso non riuscito</h1>
						{message && <div className={`login-msg ${message.type}`}>{message.text}</div>}
						<div style={{marginTop: 20}}>
							<button className="login-btn" onClick={() => { setStage("form"); setMessage(null); setEmail(""); }}>
								Riprova
							</button>
						</div>
					</>
				) : (
					<>
						<h1 className="login-title">Accedi al tutor</h1>
						<p className="login-sub">
							Inserisci la tua email del Polo. Ti invieremo un link per entrare,
							senza password.
						</p>
						<form className="login-form" onSubmit={handleSendLink}>
							<input
								className="login-input"
								type="email"
								placeholder="mario.rossi@example.com"
								value={email}
								onChange={(e) => setEmail(e.target.value)}
								required
								autoFocus
							/>
							<button className="login-btn" type="submit" disabled={busy}>
								{busy ? <><span className="login-spinner"/>Invio in corso...</> : "Invia link di accesso"}
							</button>
							{message && <div className={`login-msg ${message.type}`}>{message.text}</div>}
						</form>
						<div className="login-foot">
							Non sei iscritto al Polo? <a href="https://www.novauni.it" target="_blank" rel="noopener noreferrer">Scopri Nova Uni</a>
						</div>
					</>
				)}
			</div>
		</div>
	);
}
