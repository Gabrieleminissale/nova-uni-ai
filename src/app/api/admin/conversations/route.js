// /api/admin/conversations
//   GET -> TUTTE le conversazioni di tutti gli studenti.
//          Accessibile SOLO agli admin (email in ADMIN_EMAILS).

import { adminDb } from "@/lib/firebase-admin";
import { getUserEmail } from "@/lib/auth-helper";
import { getAdminEmails } from "@/lib/rate-limit";
import { NextResponse } from "next/server";

const COLLECTION = "conversations";

export async function GET(req) {
	const auth = await getUserEmail(req);
	if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

	// Solo admin
	if (!getAdminEmails().includes(auth.email)) {
		return NextResponse.json({ error: "forbidden" }, { status: 403 });
	}

	try {
		const snap = await adminDb.collection(COLLECTION).limit(2000).get();

		const conversations = snap.docs
			.map((d) => {
				const data = d.data();
				return {
					id: d.id,
					userEmail: data.userEmail || "",
					titolo: data.titolo || "",
					messaggi: data.messaggi || [],
					createdAt: data.createdAt?.toMillis?.() || 0,
					updatedAt: data.updatedAt?.toMillis?.() || 0,
				};
			})
			.sort((a, b) => b.updatedAt - a.updatedAt);

		// Statistiche rapide
		const utentiUnici = new Set(conversations.map((c) => c.userEmail)).size;
		const totMessaggi = conversations.reduce((s, c) => s + (c.messaggi?.length || 0), 0);

		return NextResponse.json({
			conversations,
			stats: {
				totConversazioni: conversations.length,
				utentiUnici,
				totMessaggi,
			},
		});
	} catch (e) {
		console.error("admin conversations error:", e);
		return NextResponse.json({ error: "internal" }, { status: 500 });
	}
}
