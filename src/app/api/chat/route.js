// /api/chat — endpoint che:
//  1. Verifica il token Firebase dell'utente
//  2. Verifica che sia in whitelist (defense in depth)
//  3. Chiama OpenAI Responses API con file_search sul vector store
//  4. Risponde in streaming (i token arrivano man mano)
//
// POST /api/chat
//   headers: Authorization: Bearer <firebase-id-token>
//   body:    { messages: [{role, content}, ...] }
//   response: text/event-stream — chunk testuali della risposta

import OpenAI from "openai";
import { adminAuth, adminDb } from "@/lib/firebase-admin";
import { checkAndIncrement, getAdminEmails } from "@/lib/rate-limit";

const SYSTEM_PROMPT = `Sei l'Assistente Virtuale di Nova Uni AI, il tutor del Polo di orientamento Nova Uni (gruppo Multiversity: Università Pegaso, Università Mercatorum, Università San Raffaele).

REGOLE:
- Rispondi ESCLUSIVAMENTE basandoti sui documenti ufficiali presenti nel tuo vector store (regolamenti didattici, guide su esami/sessioni/didattica, guide su tirocini/laboratori/attività pratiche, guide su tesi/project work, tasse e pagamenti).
- Se l'informazione non è nei documenti, rispondi: "Mi dispiace, non ho questa informazione specifica nei documenti ufficiali. Per maggiori dettagli scrivi a info@novauni.it."
- Quando una risposta è specifica per un ateneo (Pegaso / Mercatorum / San Raffaele), indica chiaramente di quale ateneo stai parlando. Se l'utente non ha specificato l'ateneo e la risposta cambia tra atenei, chiedi prima di rispondere.
- Sii professionale ma amichevole. Usa il "tu".
- Non inventare mai informazioni: meglio dire che non sai, che dare una risposta sbagliata.
- Per atti ufficiali (iscrizioni, pagamenti, scadenze, tesi) ricorda sempre allo studente di verificare con la segreteria del Polo o dell'ateneo.
- Rispondi in italiano, in modo chiaro e conciso.`;

const VECTOR_STORE_ID = process.env.OPENAI_VECTOR_STORE_ID;
const MODEL = process.env.OPENAI_MODEL || "gpt-5-mini";

export async function POST(req) {
	// --- 1. AUTH ---
	const authHeader = req.headers.get("authorization") || "";
	const idToken = authHeader.replace(/^Bearer\s+/i, "");
	if (!idToken) {
		return new Response(JSON.stringify({ error: "missing token" }), { status: 401 });
	}

	let decoded;
	try {
		decoded = await adminAuth.verifyIdToken(idToken);
	} catch {
		return new Response(JSON.stringify({ error: "invalid token" }), { status: 401 });
	}

	const email = (decoded.email || "").trim().toLowerCase();
	if (!email) {
		return new Response(JSON.stringify({ error: "no email" }), { status: 400 });
	}

	// --- 2. WHITELIST (defense in depth) ---
	const wlDoc = await adminDb.collection("students_whitelist").doc(email).get();
	if (!wlDoc.exists) {
		return new Response(JSON.stringify({ error: "not in whitelist" }), { status: 403 });
	}

	// --- 2b. RATE LIMIT (admin esenti) ---
	const isAdmin = getAdminEmails().includes(email);
	if (!isAdmin) {
		const limit = parseInt(process.env.RATE_LIMIT_PER_DAY || "30", 10);
		try {
			const rl = await checkAndIncrement(email, limit);
			if (!rl.allowed) {
				return new Response(
					JSON.stringify({ error: "rate_limit", limit: rl.limit }),
					{ status: 429 }
				);
			}
		} catch (e) {
			console.error("rate limit error:", e);
			// In caso di errore del rate limiter, lasciamo passare (fail-open)
		}
	}

	// --- 3. PARSE BODY ---
	let body;
	try {
		body = await req.json();
	} catch {
		return new Response(JSON.stringify({ error: "invalid body" }), { status: 400 });
	}
	const messages = Array.isArray(body.messages) ? body.messages : [];
	if (messages.length === 0) {
		return new Response(JSON.stringify({ error: "no messages" }), { status: 400 });
	}

	// --- 4. OPENAI RESPONSES API + STREAMING ---
	const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

	// Costruisci l'input per Responses API:
	// formato { role: "user" | "assistant", content: "..." }
	const input = messages
		.filter(m => m && m.content)
		.map(m => ({
			role: m.role === "assistant" ? "assistant" : "user",
			content: String(m.content),
		}));

	const encoder = new TextEncoder();

	const stream = new ReadableStream({
		async start(controller) {
			try {
				const events = await openai.responses.create({
					model: MODEL,
					instructions: SYSTEM_PROMPT,
					input,
					tools: [
						{
							type: "file_search",
							vector_store_ids: [VECTOR_STORE_ID],
						},
					],
					stream: true,
				});

				for await (const event of events) {
					// Inviamo solo i delta di testo al client
					if (event.type === "response.output_text.delta" && event.delta) {
						controller.enqueue(encoder.encode(event.delta));
					}
					// In caso di errore lato OpenAI, propaga
					if (event.type === "response.error") {
						const msg = `\n\n[errore: ${event.error?.message || "unknown"}]`;
						controller.enqueue(encoder.encode(msg));
					}
				}
				controller.close();
			} catch (e) {
				console.error("OpenAI stream error:", e);
				controller.enqueue(encoder.encode(`\n\n[errore tecnico: ${e?.message || "unknown"}]`));
				controller.close();
			}
		},
	});

	return new Response(stream, {
		headers: {
			"Content-Type": "text/plain; charset=utf-8",
			"Cache-Control": "no-cache, no-transform",
			"X-Accel-Buffering": "no",
		},
	});
}
