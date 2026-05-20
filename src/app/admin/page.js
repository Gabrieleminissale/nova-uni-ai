"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase-client";
import "./admin.css";

function fmtDate(ms) {
	if (!ms) return "—";
	return new Date(ms).toLocaleString("it-IT", {
		day: "2-digit", month: "2-digit", year: "numeric",
		hour: "2-digit", minute: "2-digit",
	});
}

// Costruisce e scarica un CSV dalle conversazioni
function exportCSV(conversations) {
	const rows = [["Data", "Email", "Titolo", "Ruolo", "Testo"]];
	for (const c of conversations) {
		for (const m of c.messaggi || []) {
			rows.push([
				fmtDate(c.updatedAt),
				c.userEmail,
				c.titolo,
				m.role === "assistant" ? "Tutor" : "Studente",
				(m.text || "").replace(/\r?\n/g, " "),
			]);
		}
	}
	const csv = rows
		.map(r => r.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(","))
		.join("\n");
	const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
	const url = URL.createObjectURL(blob);
	const a = document.createElement("a");
	a.href = url;
	a.download = `nova-uni-conversazioni-${new Date().toISOString().slice(0, 10)}.csv`;
	a.click();
	URL.revokeObjectURL(url);
}

export default function AdminPage() {
	const router = useRouter();
	const [state, setState] = useState("loading"); // loading | ok | forbidden | unauthed
	const [conversations, setConversations] = useState([]);
	const [stats, setStats] = useState(null);
	const [query, setQuery] = useState("");
	const [selected, setSelected] = useState(null);

	useEffect(() => {
		const unsub = onAuthStateChanged(auth, async (u) => {
			if (!u) {
				setState("unauthed");
				router.replace("/login");
				return;
			}
			try {
				const idToken = await u.getIdToken();
				const res = await fetch("/api/admin/conversations", {
					headers: { Authorization: `Bearer ${idToken}` },
				});
				if (res.status === 403) { setState("forbidden"); return; }
				if (!res.ok) { setState("forbidden"); return; }
				const data = await res.json();
				setConversations(data.conversations || []);
				setStats(data.stats || null);
				setState("ok");
			} catch (e) {
				console.error(e);
				setState("forbidden");
			}
		});
		return unsub;
	}, [router]);

	const filtered = useMemo(() => {
		const q = query.trim().toLowerCase();
		if (!q) return conversations;
		return conversations.filter(c =>
			(c.userEmail || "").toLowerCase().includes(q) ||
			(c.titolo || "").toLowerCase().includes(q)
		);
	}, [conversations, query]);

	if (state === "loading") {
		return (
			<div style={{display:"grid", placeItems:"center", minHeight:"100vh", background:"var(--bg-0)", color:"var(--ink-3)", fontFamily:"var(--font-mono)", fontSize:13}}>
				Caricamento...
			</div>
		);
	}

	if (state === "forbidden") {
		return (
			<div style={{display:"grid", placeItems:"center", minHeight:"100vh", background:"var(--bg-0)", color:"var(--ink-2)", textAlign:"center", padding:24}}>
				<div>
					<h1 style={{fontFamily:"var(--font-display)", color:"var(--ink-0)", marginBottom:12}}>Accesso riservato</h1>
					<p style={{color:"var(--ink-3)", marginBottom:20}}>Questa area è riservata agli amministratori del Polo.</p>
					<Link href="/chat" className="admin-link">Torna alla chat</Link>
				</div>
			</div>
		);
	}

	return (
		<div className="admin-wrap">
			<div className="admin-top">
				<h1>Pannello Admin · Nova Uni AI</h1>
				<div className="right">
					<Link href="/chat" className="admin-link">Vai alla chat</Link>
					<button className="admin-btn" onClick={() => exportCSV(filtered)}>
						Esporta CSV
					</button>
				</div>
			</div>

			<div className="admin-container">
				{stats && (
					<div className="admin-stats">
						<div className="stat-card">
							<div className="lbl">Conversazioni</div>
							<div className="val">{stats.totConversazioni}</div>
						</div>
						<div className="stat-card">
							<div className="lbl">Studenti attivi</div>
							<div className="val">{stats.utentiUnici}</div>
						</div>
						<div className="stat-card">
							<div className="lbl">Messaggi totali</div>
							<div className="val">{stats.totMessaggi}</div>
						</div>
					</div>
				)}

				<div className="admin-toolbar">
					<input
						className="admin-search"
						placeholder="Cerca per email o titolo..."
						value={query}
						onChange={(e) => setQuery(e.target.value)}
					/>
				</div>

				<div className="conv-table">
					<div className="conv-row header">
						<div className="conv-cell">Studente</div>
						<div className="conv-cell">Titolo</div>
						<div className="conv-cell">Data</div>
						<div className="conv-cell">Messaggi</div>
					</div>
					{filtered.map(c => (
						<div key={c.id} className="conv-row" onClick={() => setSelected(c)}>
							<div className="conv-cell email">{c.userEmail}</div>
							<div className="conv-cell">{c.titolo || "—"}</div>
							<div className="conv-cell meta">{fmtDate(c.updatedAt)}</div>
							<div className="conv-cell meta">{c.messaggi?.length || 0}</div>
						</div>
					))}
					{filtered.length === 0 && (
						<div className="admin-empty">Nessuna conversazione trovata.</div>
					)}
				</div>
			</div>

			{selected && (
				<div className="conv-modal-scrim" onClick={() => setSelected(null)}>
					<div className="conv-modal" onClick={(e) => e.stopPropagation()}>
						<div className="conv-modal-head">
							<div className="info">
								<div className="title">{selected.titolo || "Conversazione"}</div>
								<div className="sub">{selected.userEmail} · {fmtDate(selected.updatedAt)}</div>
							</div>
							<button className="conv-modal-close" onClick={() => setSelected(null)} aria-label="Chiudi">✕</button>
						</div>
						<div className="conv-modal-body">
							{(selected.messaggi || []).map((m, i) => (
								<div key={i} className={`conv-msg ${m.role === "assistant" ? "assistant" : "user"}`}>
									<span className="who">{m.role === "assistant" ? "Tutor" : "Studente"}</span>
									<div className="txt">{m.text}</div>
								</div>
							))}
						</div>
					</div>
				</div>
			)}
		</div>
	);
}
