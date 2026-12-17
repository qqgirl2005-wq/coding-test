/**
 * 測驗資料：換測驗主題時只需要改這個檔案。
 *
 * 1. 在 STYLES 定義有哪些結果風格（key 就是存進資料庫的 resultType 代號）
 * 2. 在 QUESTIONS 寫題目，每個選項的 weights 填各風格加幾分
 *    （沒寫到的風格等於 0 分；寫了不存在的風格代號，TypeScript 會報錯）
 */

export const QUIZ_TITLE = "你是哪一種 Coding 風格的人？";

export const QUIZ_INTRO =
  "8 道情境題，看看你寫程式時是規劃派、直覺派、實驗派，還是協作派。答完後 AI 會為你寫一份專屬的風格分析。";

export const STYLES = {
  planner: {
    name: "規劃派",
    description: "動手前先想清楚，喜歡架構、文件和可預期的流程。",
  },
  intuitive: {
    name: "直覺派",
    description: "先寫再說，靠手感和快速迭代找到答案。",
  },
  explorer: {
    name: "實驗派",
    description: "對新工具、新做法充滿好奇，享受拆解和嘗試的過程。",
  },
  collaborator: {
    name: "協作派",
    description: "重視溝通與團隊，相信好程式是一起討論出來的。",
  },
} as const;

export type StyleId = keyof typeof STYLES;

export type Option = {
  id: string; // 存進 Lead.answers 的值
  text: string;
  weights: Partial<Record<StyleId, number>>;
};

export type Question = {
  id: string;
  text: string;
  options: Option[];
};

export const QUESTIONS: Question[] = [
  {
    id: "q1",
    text: "接到一個全新的功能需求，你的第一步是？",
    options: [
      { id: "A", text: "先畫流程圖、列出資料結構", weights: { planner: 2 } },
      { id: "B", text: "直接開檔案，邊寫邊想", weights: { intuitive: 2 } },
      { id: "C", text: "先查查有沒有新套件可以用", weights: { explorer: 2 } },
      { id: "D", text: "找相關的人開個會對齊需求", weights: { collaborator: 2 } },
    ],
  },
  {
    id: "q2",
    text: "遇到一個怎麼查都查不出來的 bug，你會？",
    options: [
      { id: "A", text: "回頭整理邏輯，一步步縮小範圍", weights: { planner: 2, explorer: 1 } },
      { id: "B", text: "到處加 console.log，憑感覺猜", weights: { intuitive: 2 } },
      { id: "C", text: "寫個最小重現案例來實驗", weights: { explorer: 2, planner: 1 } },
      { id: "D", text: "找同事一起看，講著講著就懂了", weights: { collaborator: 2 } },
    ],
  },
  {
    id: "q3",
    text: "你的 commit 訊息通常長什麼樣子？",
    options: [
      { id: "A", text: "有固定格式，類型、範圍、說明都寫清楚", weights: { planner: 2 } },
      { id: "B", text: "「fix」「update」「改一下」", weights: { intuitive: 2 } },
      { id: "C", text: "「試試看這樣行不行」", weights: { explorer: 2, intuitive: 1 } },
      { id: "D", text: "寫給同事看得懂的完整脈絡", weights: { collaborator: 2, planner: 1 } },
    ],
  },
  {
    id: "q4",
    text: "看到一個爆紅的新框架，你的反應是？",
    options: [
      { id: "A", text: "先觀望，等它穩定、文件齊全再說", weights: { planner: 2 } },
      { id: "B", text: "有需要的時候再學就好", weights: { intuitive: 2 } },
      { id: "C", text: "當天晚上就開個 side project 玩", weights: { explorer: 2 } },
      { id: "D", text: "丟到群組問大家有沒有人用過", weights: { collaborator: 2, explorer: 1 } },
    ],
  },
  {
    id: "q5",
    text: "你最喜歡的工作節奏是？",
    options: [
      { id: "A", text: "排好時程，照計畫穩定推進", weights: { planner: 2 } },
      { id: "B", text: "靈感來了一口氣寫完", weights: { intuitive: 2 } },
      { id: "C", text: "每天都能碰點新東西", weights: { explorer: 2 } },
      { id: "D", text: "常常和隊友同步、互相 review", weights: { collaborator: 2 } },
    ],
  },
  {
    id: "q6",
    text: "要你接手一份別人寫的舊程式碼，你會？",
    options: [
      { id: "A", text: "先把架構讀懂、畫出模組關係", weights: { planner: 2 } },
      { id: "B", text: "找到要改的地方直接改", weights: { intuitive: 2 } },
      { id: "C", text: "動手改改看，觀察會壞在哪", weights: { explorer: 2, intuitive: 1 } },
      { id: "D", text: "約原作者聊聊當初的設計", weights: { collaborator: 2 } },
    ],
  },
  {
    id: "q7",
    text: "對你來說，寫測試是？",
    options: [
      { id: "A", text: "必備，甚至想先寫測試再寫程式", weights: { planner: 2 } },
      { id: "B", text: "有空再補，能跑就好", weights: { intuitive: 2 } },
      { id: "C", text: "拿來驗證各種奇怪想法的好工具", weights: { explorer: 2, planner: 1 } },
      { id: "D", text: "讓團隊改程式時安心的保險", weights: { collaborator: 2, planner: 1 } },
    ],
  },
  {
    id: "q8",
    text: "專案完成後，你最有成就感的是？",
    options: [
      { id: "A", text: "一切照計畫準時交付", weights: { planner: 2 } },
      { id: "B", text: "從零到上線只花了超短時間", weights: { intuitive: 2 } },
      { id: "C", text: "學到了一個全新的技術", weights: { explorer: 2 } },
      { id: "D", text: "團隊合作愉快，大家都有成長", weights: { collaborator: 2 } },
    ],
  },
];
