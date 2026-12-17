import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const LeadSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true, // 在 MongoDB 建立唯一索引
      trim: true,
      lowercase: true, // 統一小寫，避免 A@x.com 和 a@x.com 被當成兩筆
    },
    answers: {
      type: [String],
      default: [],
    },
    result: {
      type: String, // 分析全文
      required: true,
    },
    resultType: {
      type: String, // 風格代號
      required: true,
    },
  },
  {
    // 只自動產生 createdAt，不需要 updatedAt
    timestamps: { createdAt: true, updatedAt: false },
  }
);

export type Lead = InferSchemaType<typeof LeadSchema> & { createdAt: Date };

// hot reload 時 model 已經註冊過，重複呼叫 model() 會報錯，所以先查 models
export const LeadModel: Model<Lead> =
  (models.Lead as Model<Lead>) ?? model<Lead>("Lead", LeadSchema);
