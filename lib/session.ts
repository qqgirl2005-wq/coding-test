import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "admin_session";
const SESSION_DAYS = 7;

export type AdminSession = { adminId: string; email: string };

function getSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("缺少環境變數 JWT_SECRET（至少 32 個字元），請在 .env.local 設定");
  }
  return new TextEncoder().encode(secret);
}

/** 簽一張 JWT，放進 HttpOnly cookie */
export async function createSession(session: AdminSession) {
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  const token = await new SignJWT({ email: session.email })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(session.adminId)
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(getSecret());

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true, // 前端 JS 讀不到，降低 XSS 偷 token 的風險
    secure: process.env.NODE_ENV === "production", // 本機 http 也能用，上線只走 https
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

/** 讀 cookie 並驗證 JWT；沒登入或 token 無效就回傳 null。之後做後台頁面時用這個檢查。 */
export async function getSession(): Promise<AdminSession | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecret(), { algorithms: ["HS256"] });
    if (typeof payload.sub !== "string" || typeof payload.email !== "string") return null;
    return { adminId: payload.sub, email: payload.email };
  } catch {
    return null; // 過期、被竄改、密鑰換過都會到這裡
  }
}

export async function deleteSession() {
  (await cookies()).delete(SESSION_COOKIE);
}
