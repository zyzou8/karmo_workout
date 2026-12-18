import { LOCALES, type Locale } from "./i18n";

export type CoachIntent = "medical" | "record" | "food" | "form" | "rest" | "train" | "next";
export type CoachAction = "log" | "meal" | "advice" | "train" | "timer" | "insight";

type Tone = "direct" | "even" | "gentle";

type Facts = {
  locale: Locale;
  persona: number;
  text: string;
  intent?: CoachIntent;
  lastExercise: string | null;
  lastWhen: string | null;
  lastToday: boolean;
  record: "yes" | "no" | "none";
  bestLabel: string;
  proteinEaten: number;
  proteinTarget: number | null;
  balance: number | null;
  mealToday: boolean;
};

type Copy = {
  hello: string;
  status: (protein: number, target: number, balance: number) => string;
  proteinLine: (protein: number, target: number) => string;
  statusNoTarget: string;
  direct: string;
  even: string;
  gentle: string;
  askTrain: string;
  askRecord: string;
  askProtein: string;
  askMeal: string;
  askRest: string;
  actionLog: string;
  actionMeal: string;
  actionAnalysis: string;
  actionForm: string;
  actionRest: string;
  actionInsight: string;
  medical: string;
  foodNeed: string;
  foodShort: (eaten: number, goal: number, balance: string) => string;
  foodHit: (eaten: number, goal: number, balance: string) => string;
  foodExact: string;
  trainNone: string;
  trainToday: (name: string) => string;
  trainLast: (name: string, when: string) => string;
  recordYes: (name: string) => string;
  recordNo: (name: string, best: string) => string;
  recordNone: string;
  formNote: string;
  restNote: string;
  nextLog: string;
  nextMeal: string;
  nextInsight: string;
  soft: string;
};

const en: Copy = {
  hello: "Here to coach, not to diagnose. Ask about a lift, a meal, or what to log today.",
  status: (protein, target, balance) => `Protein ${protein}/${target} g. Today ${balance} kcal.`,
  proteinLine: (protein, target) => `Protein ${protein}/${target} g`,
  statusNoTarget: "Run Body analysis to set a protein target.",
  direct: "Direct",
  even: "Even",
  gentle: "Gentle",
  askTrain: "What should I train?",
  askRecord: "Was that a record?",
  askProtein: "Did I hit protein?",
  askMeal: "Is a meal number exact?",
  askRest: "How long should I rest?",
  actionLog: "Log a workout",
  actionMeal: "Log a meal",
  actionAnalysis: "Open Body analysis",
  actionForm: "Open form camera",
  actionRest: "Open rest timer",
  actionInsight: "Open Insight",
  medical: "I can't diagnose that. If something hurts, stop the set and check with a clinician. This is not medical advice.",
  foodNeed: "No target yet. Open Body analysis, then protein and today's balance can be compared.",
  foodShort: (eaten, goal, balance) => `Protein is ${eaten} of ${goal} g. Today is ${balance} kcal. A meal number is an estimate, not a lab result.`,
  foodHit: (eaten, goal, balance) => `Protein is ${eaten} of ${goal} g, on the target. Today is ${balance} kcal. A meal number is an estimate.`,
  foodExact: "No. A meal number is an estimate, not a lab result.",
  trainNone: "Nothing is logged yet. Log one exercise.",
  trainToday: (name) => `You already logged ${name} today. Add a set, or stop there.`,
  trainLast: (name, when) => `Last workout was ${name}, ${when}. Repeat it, or pick the next one.`,
  recordYes: (name) => `${name} was a record. That set is your best so far.`,
  recordNo: (name, best) => `${name} was not a record. Your best set is ${best}.`,
  recordNone: "Log a workout first. Then I can compare it with your best.",
  formNote: "Open the form camera after the set. The cue is a note, not a live coach.",
  restNote: "Rest starts when you press start. Use 60, 90, or 120 seconds, then +5 or −5.",
  nextLog: "Next step: log one set.",
  nextMeal: "Next step: log one meal.",
  nextInsight: "Next step: check Insight.",
  soft: " One small log is enough.",
};

const zhHant: Copy = {
  hello: "我負責教練，不負責診斷。可以問動作、餐食，或今天該記錄什麼。",
  status: (protein, target, balance) => `蛋白質 ${protein}/${target} g。今日 ${balance} kcal。`,
  proteinLine: (protein, target) => `蛋白質 ${protein}/${target} g`,
  statusNoTarget: "請先做身體分析，才能設定蛋白質目標。",
  direct: "直接",
  even: "平穩",
  gentle: "溫和",
  askTrain: "今天該練什麼？",
  askRecord: "剛才是新紀錄嗎？",
  askProtein: "蛋白質達標了嗎？",
  askMeal: "餐食數字是精確的嗎？",
  askRest: "該休息多久？",
  actionLog: "記錄訓練",
  actionMeal: "記錄餐食",
  actionAnalysis: "開啟身體分析",
  actionForm: "開啟動作品質",
  actionRest: "開啟休息計時",
  actionInsight: "開啟洞察",
  medical: "我不能診斷。如果覺得痛，請停止這一組，並詢問醫護人員。這不是醫療建議。",
  foodNeed: "還沒有目標。先做身體分析，才能比較蛋白質和今日平衡。",
  foodShort: (eaten, goal, balance) => `蛋白質是 ${eaten} / ${goal} g。今日是 ${balance} kcal。餐食數字是估計，不是化驗。`,
  foodHit: (eaten, goal, balance) => `蛋白質是 ${eaten} / ${goal} g，已達標。今日是 ${balance} kcal。餐食數字是估計。`,
  foodExact: "不是。餐食數字是估計，不是化驗結果。",
  trainNone: "還沒有紀錄。先記錄一個動作。",
  trainToday: (name) => `今天已經記錄了 ${name}。可以再加一組，或停在這裡。`,
  trainLast: (name, when) => `上次訓練是 ${name}，${when}。可以重複，或選下一個。`,
  recordYes: (name) => `${name} 是新紀錄。這一組是目前最好。`,
  recordNo: (name, best) => `${name} 不是新紀錄。最好的一組是 ${best}。`,
  recordNone: "請先記錄一次訓練，我才能和你的最好成績比較。",
  formNote: "做完一組後開啟動作品質。提示是筆記，不是在你耳邊的真人教練。",
  restNote: "按下開始後才計時。可用 60、90 或 120 秒，再用 +5 或 −5。",
  nextLog: "下一步：記錄一組。",
  nextMeal: "下一步：記錄一餐。",
  nextInsight: "下一步：看洞察。",
  soft: " 記錄一小筆就夠了。",
};

const zhHans: Copy = {
  hello: "我负责教练，不负责诊断。可以问动作、餐食，或今天该记录什么。",
  status: (protein, target, balance) => `蛋白质 ${protein}/${target} g。今日 ${balance} kcal。`,
  proteinLine: (protein, target) => `蛋白质 ${protein}/${target} g`,
  statusNoTarget: "请先做身体分析，才能设定蛋白质目标。",
  direct: "直接",
  even: "平稳",
  gentle: "温和",
  askTrain: "今天该练什么？",
  askRecord: "刚才是新纪录吗？",
  askProtein: "蛋白质达标了吗？",
  askMeal: "餐食数字是精确的吗？",
  askRest: "该休息多久？",
  actionLog: "记录训练",
  actionMeal: "记录餐食",
  actionAnalysis: "打开身体分析",
  actionForm: "打开动作相机",
  actionRest: "打开休息计时",
  actionInsight: "打开洞察",
  medical: "我不能诊断。如果觉得痛，请停止这一组，并询问医护人员。这不是医疗建议。",
  foodNeed: "还没有目标。先做身体分析，才能比较蛋白质和今日平衡。",
  foodShort: (eaten, goal, balance) => `蛋白质是 ${eaten} / ${goal} g。今日是 ${balance} kcal。餐食数字是估计，不是化验。`,
  foodHit: (eaten, goal, balance) => `蛋白质是 ${eaten} / ${goal} g，已达标。今日是 ${balance} kcal。餐食数字是估计。`,
  foodExact: "不是。餐食数字是估计，不是化验结果。",
  trainNone: "还没有记录。先记录一个动作。",
  trainToday: (name) => `今天已经记录了 ${name}。可以再加一组，或停在这里。`,
  trainLast: (name, when) => `上次训练是 ${name}，${when}。可以重复，或选下一个。`,
  recordYes: (name) => `${name} 是新纪录。这一组是目前最好。`,
  recordNo: (name, best) => `${name} 不是新纪录。最好的一组是 ${best}。`,
  recordNone: "请先记录一次训练，我才能和你的最好成绩比较。",
  formNote: "做完一组后打开动作相机。提示是笔记，不是在你耳边的真人教练。",
  restNote: "按下开始后才计时。可用 60、90 或 120 秒，再用 +5 或 −5。",
  nextLog: "下一步：记录一组。",
  nextMeal: "下一步：记录一餐。",
  nextInsight: "下一步：看洞察。",
  soft: " 记录一小笔就够了。",
};

const es: Copy = {
  hello: "Estoy para entrenar, no para diagnosticar. Pregunta por un ejercicio, una comida o qué registrar hoy.",
  status: (protein, target, balance) => `Proteína ${protein}/${target} g. Hoy ${balance} kcal.`,
  proteinLine: (protein, target) => `Proteína ${protein}/${target} g`,
  statusNoTarget: "Haz el análisis corporal para fijar la proteína.",
  direct: "Directo",
  even: "Medio",
  gentle: "Suave",
  askTrain: "¿Qué entreno hoy?",
  askRecord: "¿Eso fue un récord?",
  askProtein: "¿Llegué a la proteína?",
  askMeal: "¿El número de una comida es exacto?",
  askRest: "¿Cuánto descanso?",
  actionLog: "Registrar entreno",
  actionMeal: "Registrar comida",
  actionAnalysis: "Abrir análisis corporal",
  actionForm: "Abrir cámara de técnica",
  actionRest: "Abrir descanso",
  actionInsight: "Abrir progreso",
  medical: "No puedo diagnosticar eso. Si algo duele, para la serie y consulta a un profesional. Esto no es atención médica.",
  foodNeed: "Aún no hay objetivo. Abre el análisis corporal para comparar la proteína y el balance de hoy.",
  foodShort: (eaten, goal, balance) => `La proteína va ${eaten} de ${goal} g. Hoy es ${balance} kcal. El número de una comida es una estimación, no un laboratorio.`,
  foodHit: (eaten, goal, balance) => `La proteína va ${eaten} de ${goal} g, en el objetivo. Hoy es ${balance} kcal. El número de una comida es una estimación.`,
  foodExact: "No. El número de una comida es una estimación, no un resultado de laboratorio.",
  trainNone: "Todavía no hay nada registrado. Registra un ejercicio.",
  trainToday: (name) => `Hoy ya registraste ${name}. Añade una serie o déjalo ahí.`,
  trainLast: (name, when) => `El último entreno fue ${name}, ${when}. Repítelo o elige el siguiente.`,
  recordYes: (name) => `${name} fue un récord. Esa serie es tu mejor marca.`,
  recordNo: (name, best) => `${name} no fue un récord. Tu mejor serie es ${best}.`,
  recordNone: "Registra un entreno primero. Luego lo comparo con tu mejor marca.",
  formNote: "Abre la cámara de técnica después de la serie. La indicación es una nota, no un coach en el oído.",
  restNote: "El descanso empieza al pulsar inicio. Usa 60, 90 o 120 segundos, y luego +5 o −5.",
  nextLog: "Siguiente paso: registra una serie.",
  nextMeal: "Siguiente paso: registra una comida.",
  nextInsight: "Siguiente paso: mira el progreso.",
  soft: " Con un registro pequeño basta.",
};

const ja: Copy = {
  hello: "診断はしません。種目、食事、今日記録することについて聞いてください。",
  status: (protein, target, balance) => `たんぱく質 ${protein}/${target} g。今日 ${balance} kcal。`,
  proteinLine: (protein, target) => `たんぱく質 ${protein}/${target} g`,
  statusNoTarget: "たんぱく質の目標は身体分析で設定します。",
  direct: "直接",
  even: "普通",
  gentle: "穏やか",
  askTrain: "今日は何をトレーニングする？",
  askRecord: "今のは新記録？",
  askProtein: "たんぱく質は目標に届いた？",
  askMeal: "食事の数字は正確？",
  askRest: "休憩はどのくらい？",
  actionLog: "トレーニングを記録",
  actionMeal: "食事を記録",
  actionAnalysis: "身体分析を開く",
  actionForm: "フォームカメラを開く",
  actionRest: "休憩タイマーを開く",
  actionInsight: "記録を開く",
  medical: "診断はできません。痛みがあるときはセットを止めて、専門家に確認してください。これは医療ではありません。",
  foodNeed: "まだ目標がありません。身体分析を開くと、たんぱく質と今日の収支を比べられます。",
  foodShort: (eaten, goal, balance) => `たんぱく質は ${eaten} / ${goal} g です。今日は ${balance} kcal。食事の数字は推定で、検査ではありません。`,
  foodHit: (eaten, goal, balance) => `たんぱく質は ${eaten} / ${goal} g で、目標に達しています。今日は ${balance} kcal。食事の数字は推定です。`,
  foodExact: "いいえ。食事の数字は推定で、検査結果ではありません。",
  trainNone: "まだ記録がありません。種目を1つ記録してください。",
  trainToday: (name) => `今日はすでに ${name} を記録しています。セットを足すか、ここで止めてください。`,
  trainLast: (name, when) => `前回は ${name}、${when} です。同じ種目を繰り返すか、次を選んでください。`,
  recordYes: (name) => `${name} は新記録です。このセットが今までで一番です。`,
  recordNo: (name, best) => `${name} は新記録ではありません。ベストは ${best} です。`,
  recordNone: "先にトレーニングを記録してください。そのあとベストと比べます。",
  formNote: "セットのあとでフォームカメラを開いてください。指示はメモであり、耳元のコーチではありません。",
  restNote: "開始を押してから計時します。60、90、120秒にして、そのあと +5 か −5 です。",
  nextLog: "次は、1セット記録します。",
  nextMeal: "次は、食事を1つ記録します。",
  nextInsight: "次は、記録を見ます。",
  soft: " 小さい記録ひとつで十分です。",
};

const pt: Copy = {
  hello: "Estou aqui para treinar, não para diagnosticar. Pergunte de um exercício, uma refeição ou o que registrar hoje.",
  status: (protein, target, balance) => `Proteína ${protein}/${target} g. Hoje ${balance} kcal.`,
  proteinLine: (protein, target) => `Proteína ${protein}/${target} g`,
  statusNoTarget: "Faça a análise corporal para definir a proteína.",
  direct: "Direto",
  even: "Médio",
  gentle: "Suave",
  askTrain: "O que eu treino hoje?",
  askRecord: "Isso foi um recorde?",
  askProtein: "Bati a proteína?",
  askMeal: "O número da refeição é exato?",
  askRest: "Quanto tempo de descanso?",
  actionLog: "Registrar treino",
  actionMeal: "Registrar refeição",
  actionAnalysis: "Abrir análise corporal",
  actionForm: "Abrir câmera de técnica",
  actionRest: "Abrir descanso",
  actionInsight: "Abrir progresso",
  medical: "Não posso diagnosticar isso. Se doer, pare a série e fale com um profissional. Isto não é cuidado médico.",
  foodNeed: "Ainda não há meta. Abra a análise corporal para comparar a proteína e o saldo de hoje.",
  foodShort: (eaten, goal, balance) => `A proteína está ${eaten} de ${goal} g. Hoje é ${balance} kcal. O número de uma refeição é uma estimativa, não um laboratório.`,
  foodHit: (eaten, goal, balance) => `A proteína está ${eaten} de ${goal} g, na meta. Hoje é ${balance} kcal. O número de uma refeição é uma estimativa.`,
  foodExact: "Não. O número de uma refeição é uma estimativa, não um resultado de laboratório.",
  trainNone: "Ainda não há nada registrado. Registre um exercício.",
  trainToday: (name) => `Você já registrou ${name} hoje. Acrescente uma série ou pare aqui.`,
  trainLast: (name, when) => `O último treino foi ${name}, ${when}. Repita ou escolha o próximo.`,
  recordYes: (name) => `${name} foi um recorde. Essa série é a sua melhor marca.`,
  recordNo: (name, best) => `${name} não foi um recorde. A sua melhor série é ${best}.`,
  recordNone: "Registre um treino primeiro. Depois eu comparo com a sua melhor marca.",
  formNote: "Abra a câmera de técnica depois da série. A dica é uma nota, não um coach no ouvido.",
  restNote: "O descanso começa quando você toca em iniciar. Use 60, 90 ou 120 segundos, e depois +5 ou −5.",
  nextLog: "Próximo passo: registre uma série.",
  nextMeal: "Próximo passo: registre uma refeição.",
  nextInsight: "Próximo passo: veja o progresso.",
  soft: " Um registro pequeno basta.",
};

const COPY: Record<Locale, Copy> = {
  en,
  "zh-Hant": zhHant,
  "zh-Hans": zhHans,
  es,
  ja,
  pt,
};

export function coachCopy(locale: Locale): Copy {
  return COPY[locale] ?? COPY.en;
}

export function coachPrompts(facts: Pick<Facts, "locale" | "lastToday" | "proteinEaten" | "proteinTarget">) {
  const copy = coachCopy(facts.locale);
  const first = facts.lastToday
    ? { label: copy.askRecord, intent: "record" as const }
    : { label: copy.askTrain, intent: "train" as const };
  const second =
    facts.proteinTarget != null && facts.proteinEaten < facts.proteinTarget
      ? { label: copy.askProtein, intent: "food" as const }
      : { label: copy.askMeal, intent: "food" as const };
  return [first, second, { label: copy.askRest, intent: "rest" as const }];
}

function toneOf(persona: number): Tone {
  if (persona <= 33) return "direct";
  if (persona >= 66) return "gentle";
  return "even";
}

function signed(value: number) {
  return `${value > 0 ? "+" : ""}${value}`;
}

function shorten(tone: Tone, text: string, copy: Copy) {
  if (tone === "direct") {
    const parts = text.split(/(?<=[。.])\s*/).filter(Boolean);
    const keep = parts.slice(0, Math.min(2, parts.length));
    return keep.join(" ").replace(/。\s+/g, "。");
  }
  if (tone === "gentle") return `${text}${copy.soft}`;
  return text;
}

export function detectIntent(text: string): CoachIntent {
  const q = text.toLowerCase();
  if (/pain|injur|hurt|doctor|diagnos|chest|dizzy|痛|受伤|受傷|医生|醫生|胸|めまい|痛い|dolor|lesi[oó]n|m[eé]dic|tontura|dor no peito/.test(q)) {
    return "medical";
  }
  if (/record|personal best|\bpr\b|best set|纪录|紀錄|記録|récord|recorde|新紀錄|新纪录|新記録/.test(q)) return "record";
  if (/meal|food|eat|calorie|macro|protein|lunch|dinner|breakfast|exact|餐|蛋白|热量|熱量|吃|食事|たんぱく|カロリー|comida|prote[ií]na|calor[ií]|refei[cç]|精確|精确|正確|正確/.test(q)) {
    return "food";
  }
  if (/form|camera|cue|动作|動作|フォーム|técnica|tecnica/.test(q)) return "form";
  if (/timer|rest|休息|タイマー|descanso|休憩/.test(q)) return "rest";
  if (/train|workout|lift|what should|今天该|今天該|何を|entren|treino|訓練|训练/.test(q)) return "train";
  return "next";
}

export function answerCoach(facts: Facts): { text: string; action: CoachAction | null } {
  const copy = coachCopy(facts.locale);
  const tone = toneOf(facts.persona);
  const intent = facts.intent ?? detectIntent(facts.text);
  const balance = facts.balance == null ? "" : signed(facts.balance);

  if (intent === "medical") return { text: copy.medical, action: null };

  if (intent === "food") {
    if (facts.proteinTarget == null || facts.balance == null) {
      return { text: shorten(tone, copy.foodNeed, copy), action: "advice" };
    }
    const exact = /exact|精確|精确|正確|正確|exato|exacto/.test(facts.text.toLowerCase());
    if (exact && facts.proteinEaten === 0 && !facts.mealToday) {
      return { text: shorten(tone, copy.foodExact, copy), action: "meal" };
    }
    const line =
      facts.proteinEaten >= facts.proteinTarget
        ? copy.foodHit(facts.proteinEaten, facts.proteinTarget, balance)
        : copy.foodShort(facts.proteinEaten, facts.proteinTarget, balance);
    return { text: shorten(tone, line, copy), action: facts.proteinEaten >= facts.proteinTarget ? null : "meal" };
  }

  if (intent === "record") {
    if (!facts.lastExercise || facts.record === "none") return { text: shorten(tone, copy.recordNone, copy), action: "log" };
    if (facts.record === "yes") return { text: shorten(tone, copy.recordYes(facts.lastExercise), copy), action: null };
    return { text: shorten(tone, copy.recordNo(facts.lastExercise, facts.bestLabel), copy), action: null };
  }

  if (intent === "form") return { text: shorten(tone, copy.formNote, copy), action: "train" };
  if (intent === "rest") return { text: shorten(tone, copy.restNote, copy), action: "timer" };

  if (intent === "train") {
    if (!facts.lastExercise || !facts.lastWhen) return { text: shorten(tone, copy.trainNone, copy), action: "log" };
    if (facts.lastToday) return { text: shorten(tone, copy.trainToday(facts.lastExercise), copy), action: "log" };
    return { text: shorten(tone, copy.trainLast(facts.lastExercise, facts.lastWhen), copy), action: "log" };
  }

  if (!facts.lastToday) return { text: shorten(tone, copy.nextLog, copy), action: "log" };
  if (!facts.mealToday) return { text: shorten(tone, copy.nextMeal, copy), action: "meal" };
  return { text: shorten(tone, copy.nextInsight, copy), action: "insight" };
}

const TODAY: Record<Locale, string> = {
  en: "today",
  "zh-Hant": "今天",
  "zh-Hans": "今天",
  es: "hoy",
  ja: "今日",
  pt: "hoje",
};

export function coachWhen(iso: string, locale: Locale) {
  const day = new Date(iso);
  const now = new Date();
  const same =
    day.getFullYear() === now.getFullYear() && day.getMonth() === now.getMonth() && day.getDate() === now.getDate();
  if (same) return TODAY[locale] ?? TODAY.en;
  const html = LOCALES.find((item) => item.id === locale)?.html ?? "en";
  return day.toLocaleDateString(html, { month: "short", day: "numeric" });
}
