"use server";

import connectDB from "@/lib/db";
import User from "@/lib/models/User";
import { cookies } from "next/headers";
import { createSessionCookie } from "@/lib/auth-admin";
import { requireUser, SESSION_COOKIE } from "@/lib/session";

const SESSION_MAX_AGE = 60 * 60 * 24 * 5; // 5 Hari (detik)

// 1. Create Session: tukar ID token Firebase menjadi session cookie yang terverifikasi
export async function createSession(idToken: string) {
  // Throw jika token palsu/kedaluwarsa, sehingga cookie tidak pernah dibuat
  const sessionCookie = await createSessionCookie(idToken, SESSION_MAX_AGE * 1000);

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, sessionCookie, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: SESSION_MAX_AGE,
    path: "/",
  });

  return { success: true };
}

// 2. ACTION BARU: Logout (Hapus Cookie)
export async function deleteSession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

// 3. Sync User: identitas diambil dari session, bukan dari client
export async function syncUser() {
  const { uid, email, name } = await requireUser();

  try {
    await connectDB();

    // photoURL Google sengaja tidak disimpan agar tidak menimpa avatar Dicebear
    const user = await User.findOneAndUpdate(
      { uid },
      { uid, email, displayName: name },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    // Kita kembalikan objek user sederhana (tanpa method Mongoose) agar bisa dibaca Client Component
    return JSON.parse(JSON.stringify(user));
  } catch (error) {
    console.error("Gagal sync user ke MongoDB:", error);
    return null;
  }
}
