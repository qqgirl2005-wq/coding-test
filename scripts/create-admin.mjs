// 一次性建立管理員帳號。用法：npm run create-admin
// 會問 email 和密碼（輸入密碼時畫面不顯示），密碼用 bcrypt 雜湊後存進 MongoDB 的 admins collection。
// 資料庫裡已經有管理員時會直接拒絕，所以只能建立一個。
import readline from "node:readline";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MIN_PASSWORD = 8;

// 全部問題共用同一個 readline，不然一次貼上多行時，後面幾行會被前一個 readline 吃掉
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
let muted = false;
// 輸入密碼時，把使用者打的字吃掉不顯示
rl._writeToOutput = (s) => {
  if (!muted) rl.output.write(s);
};
const lines = rl[Symbol.asyncIterator]();

async function ask(question, { hidden = false } = {}) {
  process.stdout.write(question);
  muted = hidden;
  const { value = "" } = await lines.next();
  muted = false;
  if (hidden) process.stdout.write("\n");
  return value;
}

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("缺少環境變數 MONGODB_URI，請在 .env.local 設定");

  await mongoose.connect(uri);
  const admins = mongoose.connection.collection("admins");

  if ((await admins.countDocuments()) > 0) {
    console.log("✗ 資料庫裡已經有管理員帳號，不再建立新的。");
    process.exitCode = 1;
    return;
  }

  const email = (await ask("管理員 email：")).trim().toLowerCase();
  if (!EMAIL_RE.test(email)) throw new Error("email 格式不正確");

  const password = await ask(`密碼（至少 ${MIN_PASSWORD} 字，輸入時不會顯示）：`, { hidden: true });
  if (password.length < MIN_PASSWORD) throw new Error(`密碼至少要 ${MIN_PASSWORD} 個字元`);
  const confirm = await ask("再輸入一次密碼：", { hidden: true });
  if (password !== confirm) throw new Error("兩次密碼不一樣");

  const passwordHash = await bcrypt.hash(password, 12);
  const now = new Date();
  await admins.createIndex({ email: 1 }, { unique: true });
  await admins.insertOne({ email, passwordHash, createdAt: now, updatedAt: now });

  console.log(`✓ 已建立管理員：${email}`);
}

main()
  .catch((err) => {
    console.error("✗ 建立失敗：", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => {
    rl.close();
    return mongoose.disconnect();
  });
