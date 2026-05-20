// /api/conversations
//   GET  -> lista delle conversazioni dell'utente (id, titolo, updatedAt)
//   POST -> crea o aggiorna una conversazione { id?, messages }
//
// Tutto filtrato per email utente (presa dal token Firebase).

import { adminDb } from "@/lib/firebase-admin";
import { getUserEmail } from "@/lib/auth-helper";
import { FieldValue } from "firebase-admin/firestore";
import { NextResponse } from "next/server";

const COLLECTION = "conversations";
const MAX_TITLE = 60;

export async function GET(req) {
	const auth = await getUserEmail(req);
	if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

	try {
		// Solo where (equality): non serve indice composito.
		// L'ordinamento per data lo facciamo qui sotto in JS.
		const snap = await adminDb
			.collection(COLLECTION)
			.where("userEmail", "==", auth.email)
			.limit(200)
			.get();

		const conversations = snap.docs
			.map(d => {
				const data = d.data();
				return {
					id: d.id,
					titolo: data.titolo || "Chat senza titolo",
					updatedAt: data.updatedAt?.toMillis?.() || 0,
				};
			})
			.sort((a, b) => b.updatedAt - a.updatedAt);

		return NextResponse.json({ conversations });
	} catch (e) {
		console.error("GET conversations error:", e);
		return NextResponse.json({ error: "internal" }, { status: 500 });
	}
}

export async function POST(req) {
	const auth = await getUserEmail(req);
	if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

	let body;
	try {
		body = await req.json();
	} catch {
		return NextResponse.json({ error: "invalid body" }, { status: 400 });
	}

	const messages = Array.isArray(body.messages) ? body.messages : [];
	if (messages.length === 0) {
		return NextResponse.json({ error: "no messages" }, { status: 400 });
	}

	// Titolo = prima domanda dell'utente, troncata
	const firstUser = messages.find(m => m.role === "user");
	const titolo = (firstUser?.text || firstUser?.content || "Chat")
		.toString()
		.slice(0, MAX_TITLE)
		.trim();

	// Normalizza i messaggi salvati (no campi React tipo streaming)
	const cleanMessages = messages.map(m => ({
		role: m.role === "assistant" ? "assistant" : "user",
		text: m.role === "user" ? (m.text || m.content || "") : (m.body || m.text || ""),
	}));

	try {
		if (body.id) {
			// Update di una conversazione esistente (verifica owner)
			const ref = adminDb.collection(COLLECTION).doc(body.id);
			const existing = await ref.get();
			if (!existing.exists || existing.data().userEmail !== auth.email) {
				return NextResponse.json({ error: "not found" }, { status: 404 });
			}
			await ref.update({
				messaggi: cleanMessages,
				titolo,
				updatedAt: FieldValue.serverTimestamp(),
			});
			return NextResponse.json({ id: body.id });
		} else {
			// Crea nuova conversazione
			const ref = await adminDb.collection(COLLECTION).add({
				userEmail: auth.email,
				titolo,
				messaggi: cleanMessages,
				createdAt: FieldValue.serverTimestamp(),
				updatedAt: FieldValue.serverTimestamp(),
			});
			return NextResponse.json({ id: ref.id });
		}
	} catch (e) {
		console.error("POST conversations error:", e);
		return NextResponse.json({ error: "internal" }, { status: 500 });
	}
}
