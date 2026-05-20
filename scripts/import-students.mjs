// Import una tantum della whitelist studenti da Google Sheet a Firestore.
//

import { adminDb } from "../src/lib/firebase-admin.js";

const SHEET_ID = "1ayZcofw3Sa_i-uILrYXQqlWti1YZ_Agx9R9epuASbqc";
const SHEET_URL = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv`;
const COLLECTION = "students_whitelist";

const DRY_RUN = !process.argv.includes("--write");

// Parser CSV minimale (gestisce virgolette e virgole dentro campi)
function parseCSV(text) {
	const rows = [];
	let row = [];
	let field = "";
	let inQuotes = false;
	for (let i = 0; i < text.length; i++) {
		const c = text[i];
		if (inQuotes) {
			if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
			else if (c === '"') { inQuotes = false; }
			else { field += c; }
		} else {
			if (c === '"') { inQuotes = true; }
			else if (c === ",") { row.push(field); field = ""; }
			else if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
			else if (c === "\r") { /* skip */ }
			else { field += c; }
		}
	}
	if (field !== "" || row.length) { row.push(field); rows.push(row); }
	return rows;
}

async function main() {
	console.log(`Modalita': ${DRY_RUN ? "DRY-RUN (no scritture)" : "WRITE (scritture attive)"}`);
	console.log(`Scarico Sheet: ${SHEET_URL}`);

	const res = await fetch(SHEET_URL);
	if (!res.ok) throw new Error(`HTTP ${res.status} scaricando il Sheet`);
	const text = await res.text();

	const rows = parseCSV(text);
	if (rows.length === 0) throw new Error("Sheet vuoto");

	const header = rows[0].map(h => h.trim().toLowerCase());
	const idxEmail = header.indexOf("email");
	const idxNome = header.indexOf("nome_studente");
	if (idxEmail < 0) throw new Error("Colonna 'email' non trovata nello Sheet");

	console.log(`\nHeader: ${header.join(" | ")}`);
	console.log(`Righe dati: ${rows.length - 1}\n`);

	let ok = 0, skipped = 0;
	const now = new Date();

	for (let i = 1; i < rows.length; i++) {
		const r = rows[i];
		const email = (r[idxEmail] || "").trim().toLowerCase();
		const nome = idxNome >= 0 ? (r[idxNome] || "").trim() : "";

		if (!email) { skipped++; continue; }
		if (!email.includes("@")) { console.log(`  ! skip riga ${i + 1}: email non valida '${email}'`); skipped++; continue; }

		const docRef = adminDb.collection(COLLECTION).doc(email);
		const payload = {
			email,
			nome: nome || null,
			createdAt: now,
			source: "google_sheet_migration",
		};

		console.log(`  ${i.toString().padStart(2, " ")}. ${email}  ->  ${nome || "(nessun nome)"}`);

		if (!DRY_RUN) {
			await docRef.set(payload, { merge: true });
		}
		ok++;
	}

	console.log(`\nRisultato: ${ok} processate, ${skipped} saltate`);
	if (DRY_RUN) console.log("(nessuna scrittura effettuata, lancia con --write per importare davvero)");
	else console.log("Import completato.");
}

main().catch(e => { console.error("ERRORE:", e); process.exit(1); });
