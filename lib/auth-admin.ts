import "server-only"; // Pastikan file ini tidak bocor ke Client Bundle
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

// Inisialisasi saat pertama dipakai (bukan saat import), agar build tidak butuh kredensial.
function adminAuth() {
  const existing = getApps()[0];
  if (existing) return getAuth(existing);

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  // Private Key di .env sering menyimpan newline sebagai teks "\n".
  const privateKey = (process.env.FIREBASE_PRIVATE_KEY || "").replace(/\\n/g, "\n");

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error(
      "Firebase Admin: FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, dan FIREBASE_PRIVATE_KEY wajib diisi."
    );
  }

  return getAuth(initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) }));
}

/** Tukar ID token (umur 1 jam) menjadi session cookie Firebase. Throw jika token tidak valid. */
export function createSessionCookie(idToken: string, expiresInMs: number) {
  return adminAuth().createSessionCookie(idToken, { expiresIn: expiresInMs });
}

/** Verifikasi tanda tangan dan masa berlaku session cookie. Throw jika tidak valid. */
export function verifySessionCookie(cookie: string) {
  return adminAuth().verifySessionCookie(cookie);
}
