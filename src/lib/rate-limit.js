// Rate limit per utente, contatore giornaliero su Firestore.
// Documento: rate_limits/{email}_{YYYY-MM-DD}, campo count.
// Usa una transazione per incrementare in modo atomico.

import { adminDb } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";

const COLLECTION = "rate_limits";

// Data odierna nel fuso Europe/Rome, formato YYYY-MM-DD
function todayRome() {
	return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" }).format(new Date());
}

// Verifica e incrementa il contatore. Ritorna { allowed, count, limit }.
export async function checkAndIncrement(email, limit) {
	const date = todayRome();
	const ref = adminDb.collection(COLLECTION).doc(`${email}_${date}`);

	return adminDb.runTransaction(async (tx) => {
		const doc = await tx.get(ref);
		const count = doc.exists ? doc.data().count || 0 : 0;

		if (count >= limit) {
			return { allowed: false, count, limit };
		}

		tx.set(
			ref,
			{
				email,
				date,
				count: count + 1,
				updatedAt: FieldValue.serverTimestamp(),
			},
			{ merge: true }
		);

		return { allowed: true, count: count + 1, limit };
	});
}

// Lista delle email admin (esenti dal rate limit)
export function getAdminEmails() {
	return (process.env.ADMIN_EMAILS || "")
		.split(",")
		.map((s) => s.trim().toLowerCase())
		.filter(Boolean);
}
