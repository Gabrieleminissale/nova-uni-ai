// Backend endpoint che verifica se un'email è nella whitelist studenti.
//
// POST /api/auth/check-whitelist
//   body: { email: "..." }
//   risposta: { allowed: true|false, nome: "..." | null }
//
// Usato dopo che Firebase Auth ha verificato la mail dell'utente,
// per decidere se farlo entrare davvero nel tutor o cacciarlo.

import { adminDb, adminAuth } from "@/lib/firebase-admin";
import { NextResponse } from "next/server";

const COLLECTION = "students_whitelist";

export async function POST(req) {
	try {
		// Estrai l'id token Firebase dall'header Authorization
		const authHeader = req.headers.get("authorization") || "";
		const idToken = authHeader.replace(/^Bearer\s+/i, "");
		if (!idToken) {
			return NextResponse.json({ error: "missing token" }, { status: 401 });
		}

		// Verifica il token con Firebase Admin
		let decoded;
		try {
			decoded = await adminAuth.verifyIdToken(idToken);
		} catch {
			return NextResponse.json({ error: "invalid token" }, { status: 401 });
		}

		const email = (decoded.email || "").trim().toLowerCase();
		if (!email) {
			return NextResponse.json({ allowed: false, error: "no email in token" }, { status: 400 });
		}

		// Cerca su Firestore (doc id = email lowercased)
		const doc = await adminDb.collection(COLLECTION).doc(email).get();
		if (!doc.exists) {
			return NextResponse.json({ allowed: false, email });
		}

		const data = doc.data();
		return NextResponse.json({
			allowed: true,
			email,
			nome: data.nome || null,
		});
	} catch (e) {
		console.error("check-whitelist error:", e);
		return NextResponse.json({ error: "internal" }, { status: 500 });
	}
}
