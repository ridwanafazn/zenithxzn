import "server-only";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { verifySessionCookie } from "./auth-admin";

export const SESSION_COOKIE = "__session";

async function getSession() {
  const cookie = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!cookie) return null;
  try {
    return await verifySessionCookie(cookie);
  } catch (error) {
    console.error("Session tidak valid:", error);
    return null;
  }
}

/**
 * Identitas user dari cookie yang terverifikasi. Jangan pernah percaya uid dari client.
 * Panggil DI LUAR try/catch: redirect() bekerja dengan melempar error.
 * Halaman login akan membuat ulang session jika user masih login di Firebase.
 */
export async function requireUser() {
  const session = await getSession();
  if (!session) redirect("/auth/login");
  return session;
}

/** Hanya email terverifikasi yang terdaftar di ADMIN_EMAILS (pisahkan dengan koma). */
export async function requireAdmin() {
  const user = await requireUser();
  const admins = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  if (!user.email || !user.email_verified || !admins.includes(user.email.toLowerCase())) {
    notFound();
  }
  return user;
}
