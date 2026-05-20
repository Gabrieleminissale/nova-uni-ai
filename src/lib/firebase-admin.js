// Firebase Admin SDK — usato SOLO lato server (API routes Next.js).
// Bypassa le Security Rules: ha accesso pieno a Firestore.
//
// Credenziali, in ordine di priorità:
//  1. FIREBASE_ADMIN_KEY_BASE64  -> JSON della service account in base64 (produzione/Vercel)
//  2. FIREBASE_ADMIN_PROJECT_ID + CLIENT_EMAIL + PRIVATE_KEY  -> 3 env vars separate
//  3. file locale ./firebase-admin-key.json  -> solo sviluppo locale

import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

function loadCredentials() {
	// 1. Base64 dell'intero JSON (Vercel)
	if (process.env.FIREBASE_ADMIN_KEY_BASE64) {
		const json = Buffer.from(process.env.FIREBASE_ADMIN_KEY_BASE64, "base64").toString("utf8");
		return cert(JSON.parse(json));
	}

	// 2. Tre variabili separate
	if (process.env.FIREBASE_ADMIN_PROJECT_ID && process.env.FIREBASE_ADMIN_PRIVATE_KEY) {
		return cert({
			projectId: process.env.FIREBASE_ADMIN_PROJECT_ID,
			clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
			privateKey: process.env.FIREBASE_ADMIN_PRIVATE_KEY.replace(/\\n/g, "\n"),
		});
	}

	// 3. File locale (solo dev). require dinamico per non far tracciare il fs in produzione.
	const keyPath = process.env.FIREBASE_ADMIN_KEY_PATH || "./firebase-admin-key.json";
	// eslint-disable-next-line @typescript-eslint/no-require-imports
	const fs = require("node:fs");
	const path = require("node:path");
	const abs = path.isAbsolute(keyPath) ? keyPath : path.join(process.cwd(), keyPath);
	if (!fs.existsSync(abs)) {
		throw new Error(`Firebase Admin: credenziali mancanti (né env var né file ${abs})`);
	}
	return cert(JSON.parse(fs.readFileSync(abs, "utf8")));
}

const adminApp = getApps().length ? getApps()[0] : initializeApp({ credential: loadCredentials() });

export const adminAuth = getAuth(adminApp);
export const adminDb = getFirestore(adminApp);
export default adminApp;
