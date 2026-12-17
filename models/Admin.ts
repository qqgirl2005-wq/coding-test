import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const AdminSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    // bcrypt 雜湊後的密碼，不存明碼
    passwordHash: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

export type Admin = InferSchemaType<typeof AdminSchema>;

// hot reload 時 model 已經註冊過，重複呼叫 model() 會報錯，所以先查 models
export const AdminModel: Model<Admin> =
  (models.Admin as Model<Admin>) ?? model<Admin>("Admin", AdminSchema);
