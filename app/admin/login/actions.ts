"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { connectDB } from "@/lib/mongodb";
import { createSession } from "@/lib/session";
import { AdminModel } from "@/models/Admin";

export type LoginState = { ok: boolean; message: string } | undefined;

// 帳號不存在時也跑一次 bcrypt 比對，讓「帳號錯」和「密碼錯」花的時間差不多，
// 避免有人用回應時間猜出哪個 email 是管理員。
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing", 10);

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { ok: false, message: "請輸入 email 和密碼" };
  }

  try {
    await connectDB();
    const admin = await AdminModel.findOne({ email }).lean();
    const valid = await bcrypt.compare(password, admin?.passwordHash ?? DUMMY_HASH);

    // 不告訴對方是 email 錯還是密碼錯
    if (!admin || !valid) {
      return { ok: false, message: "email 或密碼錯誤" };
    }

    await createSession({ adminId: String(admin._id), email: admin.email });
  } catch (err) {
    console.error("[admin/login] 登入失敗：", err);
    return { ok: false, message: "伺服器發生錯誤，請稍後再試" };
  }

  // redirect 會丟出特殊錯誤來中斷流程，所以要放在 try/catch 外面
  redirect("/admin");
}
