import { QUESTIONS, STYLES, type StyleId } from "@/data/questions";

export type ValidationResult =
  | { ok: true; answers: string[] }
  | { ok: false; reason: string };

/** 檢查答案格式：數量要等於題數，每個值都要是該題存在的選項 id */
export function validateAnswers(input: unknown): ValidationResult {
  if (!Array.isArray(input)) {
    return { ok: false, reason: "answers 必須是陣列，例如 [\"A\", \"B\", ...]" };
  }
  if (input.length !== QUESTIONS.length) {
    return {
      ok: false,
      reason: `需要 ${QUESTIONS.length} 題的答案，但收到 ${input.length} 個`,
    };
  }
  for (let i = 0; i < QUESTIONS.length; i++) {
    const q = QUESTIONS[i];
    const a = input[i];
    if (typeof a !== "string" || !q.options.some((o) => o.id === a)) {
      const valid = q.options.map((o) => o.id).join("/");
      return {
        ok: false,
        reason: `第 ${i + 1} 題的答案「${String(a)}」不是有效選項（可用：${valid}）`,
      };
    }
  }
  return { ok: true, answers: input as string[] };
}

/** 依選項權重加總分數，最高分的風格就是結果；同分時取 STYLES 裡排前面的 */
export function scoreAnswers(answers: string[]) {
  const styleIds = Object.keys(STYLES) as StyleId[];
  const scores = Object.fromEntries(styleIds.map((id) => [id, 0])) as Record<StyleId, number>;

  answers.forEach((answerId, i) => {
    const option = QUESTIONS[i].options.find((o) => o.id === answerId);
    if (!option) return;
    for (const [style, w] of Object.entries(option.weights) as [StyleId, number][]) {
      scores[style] += w;
    }
  });

  const resultType = styleIds.reduce((best, id) => (scores[id] > scores[best] ? id : best));
  return { scores, resultType };
}
