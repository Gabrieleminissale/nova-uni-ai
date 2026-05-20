// Helper condiviso: estrae e verifica il token Firebase da una request,
// e ritorna l'email dell'utente (lowercased). Usato dalle API route.

import { adminAuth } from "@/lib/firebase-admin";

export async function getUserEmail(req) {
	const authHeader = req.headers.get("authorization") || "";
	const idToken = authHeader.replace(/^Bearer\s+/i, "");
	if (!idToken) return { error: "missing token", status: 401 };

	try {
		const decoded = await adminAuth.verifyIdToken(idToken);
		const email = (decoded.email || "").trim().toLowerCase();
		if (!email) return { error: "no email", status: 400 };
		return { email };
	} catch {
		return { error: "invalid token", status: 401 };
	}
}
