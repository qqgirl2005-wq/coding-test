import mongoose from "mongoose";

type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

// 存在 globalThis 上，開發模式 hot reload 時模組會重新執行，但 global 不會被清掉，
// 這樣就不會每次重新載入都多開一條連線。
const globalForMongoose = globalThis as typeof globalThis & {
  mongooseCache?: MongooseCache;
};

const cache: MongooseCache =
  globalForMongoose.mongooseCache ??
  (globalForMongoose.mongooseCache = { conn: null, promise: null });

export async function connectDB(): Promise<typeof mongoose> {
  if (cache.conn) return cache.conn;

  if (!cache.promise) {
    const uri = process.env.MONGODB_URI;
    if (!uri) {
      throw new Error("缺少環境變數 MONGODB_URI，請在 .env.local 設定");
    }
    // 同時有多個請求進來時，共用同一個連線中的 promise，不會重複連線
    cache.promise = mongoose.connect(uri, { bufferCommands: false });
  }

  try {
    cache.conn = await cache.promise;
  } catch (err) {
    // 連線失敗就清掉，讓下一次呼叫可以重試
    cache.promise = null;
    throw err;
  }

  return cache.conn;
}
