import { deleteSession } from "@/lib/session";

// 登出：刪掉存 JWT 的 cookie
export async function POST() {
  await deleteSession();
  return Response.json({ status: "success" });
}
