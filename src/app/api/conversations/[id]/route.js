// /api/conversations/[id]
//   GET    -> messaggi completi di una conversazione (solo se owner)
//   DELETE -> elimina una conversazione (solo se owner)

import { adminDb } from "@/lib/firebase-admin";
import { getUserEmail } from "@/lib/auth-helper";
import { NextResponse } from "next/server";

const COLLECTION = "conversations";

export async function GET(req, { params }) {
	const auth = await getUserEmail(req);
	if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

	const { id } = await params;

	try {
		const doc = await adminDb.collection(COLLECTION).doc(id).get();
		if (!doc.exists || doc.data().userEmail !== auth.email) {
			return NextResponse.json({ error: "not found" }, { status: 404 });
		}
		const data = doc.data();
		return NextResponse.json({
			id: doc.id,
			titolo: data.titolo || "",
			messaggi: data.messaggi || [],
		});
	} catch (e) {
		console.error("GET conversation error:", e);
		return NextResponse.json({ error: "internal" }, { status: 500 });
	}
}

export async function DELETE(req, { params }) {
	const auth = await getUserEmail(req);
	if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

	const { id } = await params;

	try {
		const ref = adminDb.collection(COLLECTION).doc(id);
		const doc = await ref.get();
		if (!doc.exists || doc.data().userEmail !== auth.email) {
			return NextResponse.json({ error: "not found" }, { status: 404 });
		}
		await ref.delete();
		return NextResponse.json({ ok: true });
	} catch (e) {
		console.error("DELETE conversation error:", e);
		return NextResponse.json({ error: "internal" }, { status: 500 });
	}
}
