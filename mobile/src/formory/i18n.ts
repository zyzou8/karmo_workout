export const LOCALES = [
  { id: "en", label: "English", html: "en" },
  { id: "zh-Hant", label: "繁體中文", html: "zh-Hant" },
  { id: "zh-Hans", label: "简体中文", html: "zh-Hans" },
  { id: "es", label: "Español", html: "es" },
  { id: "ja", label: "日本語", html: "ja" },
  { id: "pt", label: "Português", html: "pt-BR" },
] as const;

export type Locale = (typeof LOCALES)[number]["id"];

export function isLocale(value: unknown): value is Locale {
  return LOCALES.some((item) => item.id === value);
}

type Section = { title: string; body: string[] };

type Copy = {
  nav: { social: string; form: string; home: string; insight: string; coach: string };
  settings: {
    title: string;
    language: string;
    languageHint: string;
    units: string;
    unitsHint: string;
    energy: string;
    theme: string;
    account: string;
    privacy: string;
    clear: string;
    light: string;
    dark: string;
    system: string;
  };
  home: {
    last: string;
    continue: string;
    form: string;
    none: string;
    log: string;
    nutrition: string;
    setTargets: string;
    today: string;
    food: string;
    quiet: string;
    workout: string;
    tools: string;
    rest: string;
    logTool: string;
    coach: string;
    meal: string;
    body: string;
    bodyHint: string;
  };
  social: {
    wall: string;
    rank: string;
    empty: string;
    week: string;
    calories: string;
    protein: string;
    workouts: string;
    record: string;
    you: string;
  };
  insight: {
    title: string;
    day: string;
    w4: string;
    w12: string;
    logWeight: string;
    weightNone: string;
    weightNoTarget: string;
    weightUnder: string;
    weightOver: string;
    weightOn: string;
    proteinNone: string;
    proteinHit: (n: number) => string;
    weight: string;
    bodyFat: string;
    sessions: string;
    volume: string;
    burn: string;
    calories: string;
    protein: string;
    carbs: string;
    fat: string;
  };
  disclaimer: { title: string; lines: string[]; link: string; medical: string; health: string; continue: string; back: string };
  privacy: { title: string; intro: string; back: string; sections: Section[] };
};

const en: Copy = {
  nav: { social: "Social", form: "Form", home: "Home", insight: "Progress", coach: "Coach" },
  settings: {
    title: "Settings",
    language: "Language",
    languageHint: "The app text changes. Exercise names stay in English in this version.",
    units: "Units",
    unitsHint: "Energy stays in kcal. Height and weight units sit on those fields.",
    energy: "Energy · kcal",
    theme: "Theme",
    account: "Account",
    privacy: "Privacy policy",
    clear: "Clear this device",
    light: "light",
    dark: "dark",
    system: "system",
  },
  home: {
    last: "Last workout",
    continue: "Continue",
    form: "Check form",
    none: "No workout yet.",
    log: "Log a workout",
    nutrition: "Today's nutrition",
    setTargets: "Set targets in Body analysis",
    today: "Today",
    food: "Food",
    quiet: "Quiet",
    workout: "Workout",
    tools: "Quick tools",
    rest: "Rest",
    logTool: "Log",
    coach: "Coach",
    meal: "Meal",
    body: "Body analysis",
    bodyHint: "Sets BMR, TDEE, today's calories, and the coach",
  },
  social: {
    wall: "Wall",
    rank: "Rank",
    empty: "Workouts, meals, and new records from you and your friends show here.",
    week: "This week, you and your friends.",
    calories: "Calories",
    protein: "Protein",
    workouts: "Workouts",
    record: "New record",
    you: "You",
  },
  insight: {
    title: "Body & progress",
    day: "Each point is one day.",
    w4: "4 wk",
    w12: "12 wk",
    logWeight: "Log weight",
    weightNone: "No weigh-in in this span.",
    weightNoTarget: "Weight is logged. Set a target in Body analysis.",
    weightUnder: "Weight is under the target.",
    weightOver: "Weight is over the target.",
    weightOn: "Weight is on the target.",
    proteinNone: "No protein logged in the last 7 days.",
    proteinHit: (n) => `Protein hit the line on ${n} of the last 7 days.`,
    weight: "Weight",
    bodyFat: "Body fat",
    sessions: "Sessions",
    volume: "Volume",
    burn: "Workout kcal",
    calories: "Calories",
    protein: "Protein",
    carbs: "Carbs",
    fat: "Fat",
  },
  disclaimer: {
    title: "Disclaimer",
    lines: [
      "SolidRep is a training log. It is not a doctor, dietitian, or physical therapist. It does not diagnose, treat, or provide rehab. It is not for an emergency.",
      "If you have chest pain, dizziness, or an injury, stop and get local help.",
      "BMR, TDEE, surplus, form cues, meal reads, and InBody fills can be wrong. They are not a lab test or a diet prescription.",
      "Not for anyone under 13. In some countries a parent must agree if you are under 16. If you are pregnant, injured, or managing an illness, check with a clinician before a new program.",
      "You choose the load. Stop if pain rises.",
    ],
    link: "Privacy policy",
    medical: "I understand this is not medical care.",
    health: "I agree that SolidRep can use my health data as the privacy policy describes.",
    continue: "Continue",
    back: "Back",
  },
  privacy: {
    title: "Privacy policy",
    intro: "This page says what SolidRep collects and who can see it. It is not the medical disclaimer.",
    back: "Back",
    sections: [
      {
        title: "Who we are",
        body: [
          "SolidRep is made by the developer named on its App Store page. For questions about your data, use the support link on that page.",
        ],
      },
      {
        title: "On this phone",
        body: [
          "Birthday, sex, height, weight, workouts, meals, body-fat numbers, coach text, and form photos stay on this device until you clear it.",
        ],
      },
      {
        title: "What leaves the phone",
        body: [
          "Friends you accept can see your display name, your code, the workouts and meals that post to the wall, and this week's calories, protein, and workout count. Body photos are not posted.",
          "An InBody photo is sent to the model provider only to read the numbers. SolidRep does not keep that photo on its server after the read. The provider may keep it under their own rules.",
        ],
      },
      {
        title: "Why",
        body: [
          "To run the log, to estimate BMR and TDEE, to show friends what you logged, and to read an InBody sheet only when you upload one. Health data is used only with the separate consent on the disclaimer.",
        ],
      },
      {
        title: "Who else",
        body: [
          "Accepted friends, the model provider for an InBody photo, and the host of the friend database. SolidRep does not sell this data.",
          "Friend data sits on the app server. This page does not name a country, because the host can change. Do not treat it as stored in your country unless the store listing says so.",
        ],
      },
      {
        title: "How long, and how to delete",
        body: [
          "Clear this device in Settings deletes the copy on this phone. It does not delete logs already stored for friends. Remove a friend to stop them seeing new logs.",
          "Delete account in Settings permanently deletes your account, profile, logs and posts.",
        ],
      },
      {
        title: "Age",
        body: ["Not for anyone under 13. In some countries a parent must agree if you are under 16."],
      },
      {
        title: "What this is not",
        body: ["Not a hospital record. Not a HIPAA notice. SolidRep does not claim to be HIPAA compliant."],
      },
    ],
  },
};

const zhHant: Copy = {
  nav: { social: "社交", form: "動作", home: "主頁", insight: "進度", coach: "教練" },
  settings: {
    title: "設定",
    language: "語言",
    languageHint: "介面文字會切換。這一版的動作名稱仍是英文。",
    units: "單位",
    unitsHint: "熱量維持用 kcal。身高和體重的單位在各自欄位旁邊。",
    energy: "熱量 · kcal",
    theme: "外觀",
    account: "帳戶",
    privacy: "私隱政策",
    clear: "清除這部裝置",
    light: "淺色",
    dark: "深色",
    system: "跟隨系統",
  },
  home: {
    last: "上次訓練",
    continue: "繼續",
    form: "檢查動作",
    none: "還沒有訓練紀錄。",
    log: "記錄訓練",
    nutrition: "今日營養",
    setTargets: "請先做身體分析以設定目標",
    today: "今日",
    food: "飲食",
    quiet: "日常",
    workout: "運動",
    tools: "快捷工具",
    rest: "休息",
    logTool: "紀錄",
    coach: "教練",
    meal: "餐食",
    body: "身體分析",
    bodyHint: "設定基礎代謝、每日消耗、今日熱量和教練內容",
  },
  social: {
    wall: "動態牆",
    rank: "排名",
    empty: "你和朋友的訓練、餐食和新紀錄會顯示在這裡。",
    week: "本週，你和朋友。",
    calories: "熱量",
    protein: "蛋白質",
    workouts: "訓練次數",
    record: "新紀錄",
    you: "你",
  },
  insight: {
    title: "身體與進度",
    day: "每一點代表一天。",
    w4: "4 週",
    w12: "12 週",
    logWeight: "記錄體重",
    weightNone: "這段時間沒有體重紀錄。",
    weightNoTarget: "已有體重。請在身體分析設定目標。",
    weightUnder: "體重低於目標。",
    weightOver: "體重高於目標。",
    weightOn: "體重正在目標上。",
    proteinNone: "過去 7 日沒有蛋白質紀錄。",
    proteinHit: (n) => `過去 7 日有 ${n} 日達到蛋白質目標。`,
    weight: "體重",
    bodyFat: "體脂",
    sessions: "次數",
    volume: "訓練量",
    burn: "運動消耗",
    calories: "熱量",
    protein: "蛋白質",
    carbs: "碳水",
    fat: "脂肪",
  },
  disclaimer: {
    title: "免責聲明",
    lines: [
      "SolidRep 是訓練紀錄，不是醫生、營養師或物理治療師。它不作診斷、治療或復健，也不是緊急服務。",
      "如果你有胸痛、暈眩或受傷，請停止並尋求當地協助。",
      "基礎代謝、每日消耗、盈餘、動作提示、餐食判讀和 InBody 填寫都可能有誤。它們不是化驗，也不是飲食處方。",
      "不適合 13 歲以下使用。在部分國家，未滿 16 歲需要家長同意。如果你懷孕、受傷或正在處理疾病，開始新計劃前請先問醫護人員。",
      "重量由你決定。疼痛加劇時請停止。",
    ],
    link: "私隱政策",
    medical: "我明白這不是醫療服務。",
    health: "我同意 SolidRep 按私隱政策使用我的健康資料。",
    continue: "繼續",
    back: "返回",
  },
  privacy: {
    title: "私隱政策",
    intro: "這一頁說明 SolidRep 收集什麼，以及誰可以看見。它不是醫療免責聲明。",
    back: "返回",
    sections: [
      { title: "我們是誰", body: ["SolidRep 由 App Store 頁面上列出的開發者製作。有關你的資料的問題，請使用該頁面的支援連結。"] },
      { title: "留在這部電話", body: ["生日、生理性別、身高、體重、訓練、餐食、體脂數字、教練文字和動作照片，在你清除前都留在這部裝置。"] },
      {
        title: "會離開電話的資料",
        body: [
          "你接受的朋友可以看到你的顯示名稱、好友碼、發到動態牆的訓練和餐食，以及本週熱量、蛋白質和訓練次數。身體照片不會發布。",
          "InBody 照片只會送給模型服務來讀取數字。讀完後 SolidRep 不會把照片留在自己的伺服器。提供方仍可能按自己的規則保存。",
        ],
      },
      { title: "原因", body: ["用來運作紀錄、估算基礎代謝和每日消耗、向朋友顯示你記錄的內容，以及只在你上傳時讀取 InBody。健康資料只在免責聲明的另一個同意下使用。"] },
      {
        title: "還有誰",
        body: [
          "已接受的朋友、讀取 InBody 照片的模型服務，以及好友資料庫的主機。SolidRep 不出售這些資料。",
          "好友資料放在應用伺服器。這一頁不寫國家，因為主機可以改變。除非商店頁面寫明，否則不要把它當成存在你的國家。",
        ],
      },
      { title: "保存多久，以及如何刪除", body: ["在設定裡清除這部裝置，會刪除電話上的副本，不會刪除已經存給朋友的紀錄。移除朋友後，對方不會再看到新紀錄。", "在設定裡刪除帳戶，會永久刪除你的帳戶、個人資料、紀錄和貼文。"] },
      { title: "年齡", body: ["不適合 13 歲以下。在部分國家，未滿 16 歲需要家長同意。"] },
      { title: "這不是什麼", body: ["不是醫院病歷，也不是 HIPAA 通知。SolidRep 不聲稱符合 HIPAA。"] },
    ],
  },
};

const zhHans: Copy = {
  nav: { social: "社交", form: "动作", home: "主页", insight: "进度", coach: "教练" },
  settings: {
    title: "设置",
    language: "语言",
    languageHint: "界面文字会切换。这一版的动作名称仍是英文。",
    units: "单位",
    unitsHint: "热量仍用 kcal。身高和体重的单位在各自栏位旁边。",
    energy: "热量 · kcal",
    theme: "外观",
    account: "账户",
    privacy: "隐私政策",
    clear: "清除这台设备",
    light: "浅色",
    dark: "深色",
    system: "跟随系统",
  },
  home: {
    last: "上次训练",
    continue: "继续",
    form: "检查动作",
    none: "还没有训练记录。",
    log: "记录训练",
    nutrition: "今日营养",
    setTargets: "请先做身体分析以设定目标",
    today: "今日",
    food: "饮食",
    quiet: "日常",
    workout: "运动",
    tools: "快捷工具",
    rest: "休息",
    logTool: "记录",
    coach: "教练",
    meal: "餐食",
    body: "身体分析",
    bodyHint: "设定基础代谢、每日消耗、今日热量和教练内容",
  },
  social: {
    wall: "动态",
    rank: "排名",
    empty: "你和朋友的训练、餐食和新纪录会显示在这里。",
    week: "本周，你和朋友。",
    calories: "热量",
    protein: "蛋白质",
    workouts: "训练次数",
    record: "新纪录",
    you: "你",
  },
  insight: {
    title: "身体与进度",
    day: "每一个点代表一天。",
    w4: "4 周",
    w12: "12 周",
    logWeight: "记录体重",
    weightNone: "这段时间没有体重记录。",
    weightNoTarget: "已有体重。请在身体分析设定目标。",
    weightUnder: "体重低于目标。",
    weightOver: "体重高于目标。",
    weightOn: "体重正在目标上。",
    proteinNone: "过去 7 天没有蛋白质记录。",
    proteinHit: (n) => `过去 7 天有 ${n} 天达到蛋白质目标。`,
    weight: "体重",
    bodyFat: "体脂",
    sessions: "次数",
    volume: "训练量",
    burn: "运动消耗",
    calories: "热量",
    protein: "蛋白质",
    carbs: "碳水",
    fat: "脂肪",
  },
  disclaimer: {
    title: "免责声明",
    lines: [
      "SolidRep 是训练记录，不是医生、营养师或物理治疗师。它不做诊断、治疗或康复，也不是紧急服务。",
      "如果有胸痛、头晕或受伤，请停止并寻求当地帮助。",
      "基础代谢、每日消耗、盈余、动作提示、餐食识别和 InBody 填写都可能有误。它们不是化验，也不是饮食处方。",
      "不适合 13 岁以下使用。在部分国家，未满 16 岁需要家长同意。如果你怀孕、受伤或正在处理疾病，开始新计划前请先问医护人员。",
      "重量由你决定。疼痛加重时请停止。",
    ],
    link: "隐私政策",
    medical: "我明白这不是医疗服务。",
    health: "我同意 SolidRep 按隐私政策使用我的健康数据。",
    continue: "继续",
    back: "返回",
  },
  privacy: {
    title: "隐私政策",
    intro: "这一页说明 SolidRep 收集什么，以及谁可以看见。它不是医疗免责声明。",
    back: "返回",
    sections: [
      { title: "我们是谁", body: ["SolidRep 由 App Store 页面上列出的开发者制作。有关你的数据的问题，请使用该页面的支持链接。"] },
      { title: "留在这台手机", body: ["生日、生理性别、身高、体重、训练、餐食、体脂数字、教练文字和动作照片，在你清除前都留在这台设备。"] },
      {
        title: "会离开手机的数据",
        body: [
          "你接受的朋友可以看到你的显示名称、好友码、发到动态的训练和餐食，以及本周热量、蛋白质和训练次数。身体照片不会发布。",
          "InBody 照片只会发给模型服务来读取数字。读完后 SolidRep 不会把照片留在自己的服务器。提供方仍可能按自己的规则保存。",
        ],
      },
      { title: "原因", body: ["用来运行记录、估算基础代谢和每日消耗、向朋友显示你记录的内容，以及只在你上传时读取 InBody。健康数据只在免责声明的另一项同意下使用。"] },
      {
        title: "还有谁",
        body: [
          "已接受的朋友、读取 InBody 照片的模型服务，以及好友数据库的主机。SolidRep 不出售这些数据。",
          "好友数据放在应用服务器。这一页不写国家，因为主机可以改变。除非商店页面写明，否则不要把它当成存在你的国家。",
        ],
      },
      { title: "保存多久，以及如何删除", body: ["在设置里清除这台设备，会删除手机上的副本，不会删除已经存给朋友的记录。移除朋友后，对方不会再看到新记录。", "在设置里删除账户，会永久删除你的账户、个人资料、记录和帖子。"] },
      { title: "年龄", body: ["不适合 13 岁以下。在部分国家，未满 16 岁需要家长同意。"] },
      { title: "这不是什么", body: ["不是医院病历，也不是 HIPAA 通知。SolidRep 不声称符合 HIPAA。"] },
    ],
  },
};

const es: Copy = {
  nav: { social: "Social", form: "Técnica", home: "Inicio", insight: "Progreso", coach: "Coach" },
  settings: {
    title: "Ajustes",
    language: "Idioma",
    languageHint: "Cambia el texto de la app. Los nombres de los ejercicios siguen en inglés en esta versión.",
    units: "Unidades",
    unitsHint: "La energía sigue en kcal. Las unidades de altura y peso están junto a esos campos.",
    energy: "Energía · kcal",
    theme: "Tema",
    account: "Cuenta",
    privacy: "Política de privacidad",
    clear: "Borrar este dispositivo",
    light: "claro",
    dark: "oscuro",
    system: "sistema",
  },
  home: {
    last: "Último entreno",
    continue: "Continuar",
    form: "Revisar técnica",
    none: "Aún no hay entreno.",
    log: "Registrar entreno",
    nutrition: "Nutrición de hoy",
    setTargets: "Define los objetivos en Análisis corporal",
    today: "Hoy",
    food: "Comida",
    quiet: "Reposo",
    workout: "Entreno",
    tools: "Atajos",
    rest: "Descanso",
    logTool: "Registro",
    coach: "Coach",
    meal: "Comida",
    body: "Análisis corporal",
    bodyHint: "Define el metabolismo basal, el gasto diario, las calorías de hoy y al coach",
  },
  social: {
    wall: "Muro",
    rank: "Ranking",
    empty: "Aquí aparecen entrenos, comidas y récords, tuyos y de tus amigos.",
    week: "Esta semana, tú y tus amigos.",
    calories: "Calorías",
    protein: "Proteína",
    workouts: "Entrenos",
    record: "Nuevo récord",
    you: "Tú",
  },
  insight: {
    title: "Cuerpo y progreso",
    day: "Cada punto es un día.",
    w4: "4 sem",
    w12: "12 sem",
    logWeight: "Registrar peso",
    weightNone: "No hay peso en este periodo.",
    weightNoTarget: "Hay peso. Define un objetivo en Análisis corporal.",
    weightUnder: "El peso está por debajo del objetivo.",
    weightOver: "El peso está por encima del objetivo.",
    weightOn: "El peso está en el objetivo.",
    proteinNone: "No hay proteína registrada en los últimos 7 días.",
    proteinHit: (n) => `La proteína llegó al objetivo en ${n} de los últimos 7 días.`,
    weight: "Peso",
    bodyFat: "Grasa corporal",
    sessions: "Sesiones",
    volume: "Volumen",
    burn: "kcal de entreno",
    calories: "Calorías",
    protein: "Proteína",
    carbs: "Carbos",
    fat: "Grasa",
  },
  disclaimer: {
    title: "Aviso",
    lines: [
      "SolidRep es un registro de entrenamiento. No es un médico, un dietista ni un fisioterapeuta. No diagnostica, no trata y no hace rehabilitación. No es para emergencias.",
      "Si tienes dolor en el pecho, mareo o una lesión, para y busca ayuda local.",
      "El metabolismo basal, el gasto diario, el superávit, las indicaciones de técnica, la lectura de comidas y el InBody pueden fallar. No son un análisis de laboratorio ni una dieta prescrita.",
      "No es para menores de 13 años. En algunos países, un padre debe aceptar si tienes menos de 16. Si estás embarazada, lesionada o sigues un tratamiento, consulta antes de un plan nuevo.",
      "Tú eliges la carga. Para si el dolor aumenta.",
    ],
    link: "Política de privacidad",
    medical: "Entiendo que esto no es atención médica.",
    health: "Acepto que SolidRep use mis datos de salud como describe la política de privacidad.",
    continue: "Continuar",
    back: "Atrás",
  },
  privacy: {
    title: "Política de privacidad",
    intro: "Esta página dice qué recoge SolidRep y quién puede verlo. No es el aviso médico.",
    back: "Atrás",
    sections: [
      { title: "Quiénes somos", body: ["SolidRep lo hace el desarrollador indicado en su página de la App Store. Para preguntas sobre tus datos, usa el enlace de soporte de esa página."] },
      { title: "En este teléfono", body: ["La fecha de nacimiento, el sexo, la altura, el peso, los entrenos, las comidas, la grasa, el texto del coach y las fotos de técnica se quedan en este dispositivo hasta que lo borres."] },
      {
        title: "Qué sale del teléfono",
        body: [
          "Los amigos que aceptas ven tu nombre, tu código, los entrenos y comidas del muro, y las calorías, la proteína y los entrenos de esta semana. Las fotos del cuerpo no se publican.",
          "Una foto de InBody se envía al proveedor del modelo solo para leer los números. SolidRep no guarda esa foto en su servidor después. El proveedor puede conservarla según sus propias reglas.",
        ],
      },
      { title: "Para qué", body: ["Para el registro, para estimar el metabolismo basal y el gasto diario, para mostrar a tus amigos lo que registras y para leer un InBody solo si lo subes. Los datos de salud se usan solo con el consentimiento aparte del aviso."] },
      {
        title: "Quién más",
        body: [
          "Amigos aceptados, el proveedor del modelo para una foto de InBody y el servidor de la base de amigos. SolidRep no vende estos datos.",
          "Los datos de amigos están en el servidor de la app. Esta página no nombra un país, porque el servidor puede cambiar. No lo trates como guardado en tu país salvo que la ficha de la tienda lo diga.",
        ],
      },
      { title: "Cuánto tiempo, y cómo borrar", body: ["Borrar este dispositivo en Ajustes elimina la copia del teléfono. No borra registros ya guardados para amigos. Quita a un amigo para que no vea registros nuevos.", "Eliminar cuenta en Ajustes borra para siempre tu cuenta, perfil, registros y publicaciones."] },
      { title: "Edad", body: ["No es para menores de 13 años. En algunos países, un padre debe aceptar si tienes menos de 16."] },
      { title: "Qué no es", body: ["No es una historia clínica ni un aviso HIPAA. SolidRep no dice que cumpla HIPAA."] },
    ],
  },
};

const ja: Copy = {
  nav: { social: "ソーシャル", form: "フォーム", home: "ホーム", insight: "進捗", coach: "コーチ" },
  settings: {
    title: "設定",
    language: "言語",
    languageHint: "画面の言葉が切り替わります。種目名はこの版では英語のままです。",
    units: "単位",
    unitsHint: "エネルギーは kcal のままです。身長と体重の単位は各入力の横にあります。",
    energy: "エネルギー · kcal",
    theme: "表示",
    account: "アカウント",
    privacy: "プライバシーポリシー",
    clear: "この端末のデータを消す",
    light: "ライト",
    dark: "ダーク",
    system: "システム",
  },
  home: {
    last: "前回のトレーニング",
    continue: "続ける",
    form: "フォームを確認",
    none: "まだ記録がありません。",
    log: "記録する",
    nutrition: "今日の栄養",
    setTargets: "目標は身体分析で設定します",
    today: "今日",
    food: "食事",
    quiet: "生活活動",
    workout: "運動",
    tools: "ショートカット",
    rest: "休憩",
    logTool: "記録",
    coach: "コーチ",
    meal: "食事",
    body: "身体分析",
    bodyHint: "基礎代謝、1日の消費、今日のカロリー、コーチの内容を決めます",
  },
  social: {
    wall: "ウォール",
    rank: "順位",
    empty: "自分と友だちのトレーニング、食事、新記録がここに出ます。",
    week: "今週の、あなたと友だち。",
    calories: "カロリー",
    protein: "たんぱく質",
    workouts: "回数",
    record: "新記録",
    you: "あなた",
  },
  insight: {
    title: "体と進捗",
    day: "1つの点は1日です。",
    w4: "4週",
    w12: "12週",
    logWeight: "体重を記録",
    weightNone: "この期間の体重はありません。",
    weightNoTarget: "体重はあります。目標は身体分析で設定してください。",
    weightUnder: "体重は目標を下回っています。",
    weightOver: "体重は目標を上回っています。",
    weightOn: "体重は目標どおりです。",
    proteinNone: "直近7日にたんぱく質の記録はありません。",
    proteinHit: (n) => `直近7日のうち${n}日、たんぱく質が目標に達しました。`,
    weight: "体重",
    bodyFat: "体脂肪",
    sessions: "回数",
    volume: "ボリューム",
    burn: "消費 kcal",
    calories: "カロリー",
    protein: "たんぱく質",
    carbs: "炭水化物",
    fat: "脂質",
  },
  disclaimer: {
    title: "免責事項",
    lines: [
      "SolidRep はトレーニング記録です。医師、栄養士、理学療法士ではありません。診断、治療、リハビリはせず、緊急時の連絡先でもありません。",
      "胸の痛み、めまい、けががあるときは中止し、現地の助けを求めてください。",
      "基礎代謝、1日の消費、余剰、フォームの指示、食事の読み取り、InBody の入力は誤ることがあります。検査でも食事の処方でもありません。",
      "13歳未満は使えません。国によっては16歳未満に保護者の同意が必要です。妊娠中、けが、治療中の人は、新しい計画の前に専門家へ確認してください。",
      "重量は自分で選びます。痛みが強まったら止めてください。",
    ],
    link: "プライバシーポリシー",
    medical: "これが医療ではないことを理解しました。",
    health: "プライバシーポリシーのとおり、SolidRep が健康データを使うことに同意します。",
    continue: "続ける",
    back: "戻る",
  },
  privacy: {
    title: "プライバシーポリシー",
    intro: "SolidRep が何を集め、誰が見られるかを書きます。医療の免責事項ではありません。",
    back: "戻る",
    sections: [
      { title: "運営者", body: ["SolidRep は App Store のページに記載された開発者が提供しています。データについての質問は、そのページのサポートリンクからどうぞ。"] },
      { title: "この端末に残るもの", body: ["生年月日、性別、身長、体重、トレーニング、食事、体脂肪、コーチの文章、フォーム写真は、消すまでこの端末に残ります。"] },
      {
        title: "端末の外に出るもの",
        body: [
          "承認した友だちは、表示名、コード、ウォールのトレーニングと食事、今週のカロリー、たんぱく質、回数を見られます。身体の写真は投稿しません。",
          "InBody の写真は数字を読むためだけにモデル提供者へ送ります。読み取り後、SolidRep はその写真を自社サーバーに残しません。提供者は自社の規則で保管することがあります。",
        ],
      },
      { title: "目的", body: ["記録のため、基礎代謝と1日の消費の見積もりのため、記録を友だちに見せるため、アップロードしたときだけ InBody を読むためです。健康データは免責事項の別の同意があるときだけ使います。"] },
      {
        title: "ほかの受け手",
        body: [
          "承認した友だち、InBody 写真のモデル提供者、友だちデータのサーバーです。SolidRep はこのデータを売りません。",
          "友だちデータはアプリのサーバーにあります。ホストは変わり得るので、このページは国を書きません。ストアの掲載で明示されない限り、自分の国にあるとは扱わないでください。",
        ],
      },
      { title: "期間と削除", body: ["設定でこの端末のデータを消すと、端末上のコピーは消えます。友だちに既に保存された記録は消えません。友だちを外すと、新しい記録は見えなくなります。", "設定でアカウントを削除すると、アカウント、プロフィール、記録、投稿が完全に消えます。"] },
      { title: "年齢", body: ["13歳未満は使えません。国によっては16歳未満に保護者の同意が必要です。"] },
      { title: "これではないもの", body: ["病院の記録ではなく、HIPAA の通知でもありません。SolidRep は HIPAA に準拠しているとは言いません。"] },
    ],
  },
};

const pt: Copy = {
  nav: { social: "Social", form: "Técnica", home: "Início", insight: "Progresso", coach: "Coach" },
  settings: {
    title: "Ajustes",
    language: "Idioma",
    languageHint: "O texto do app muda. Os nomes dos exercícios continuam em inglês nesta versão.",
    units: "Unidades",
    unitsHint: "A energia continua em kcal. As unidades de altura e peso ficam ao lado desses campos.",
    energy: "Energia · kcal",
    theme: "Tema",
    account: "Conta",
    privacy: "Política de privacidade",
    clear: "Apagar neste aparelho",
    light: "claro",
    dark: "escuro",
    system: "sistema",
  },
  home: {
    last: "Último treino",
    continue: "Continuar",
    form: "Ver técnica",
    none: "Ainda não há treino.",
    log: "Registrar treino",
    nutrition: "Nutrição de hoje",
    setTargets: "Defina as metas na Análise corporal",
    today: "Hoje",
    food: "Comida",
    quiet: "Repouso",
    workout: "Treino",
    tools: "Atalhos",
    rest: "Descanso",
    logTool: "Registro",
    coach: "Coach",
    meal: "Refeição",
    body: "Análise corporal",
    bodyHint: "Define a taxa basal, o gasto diário, as calorias de hoje e o coach",
  },
  social: {
    wall: "Mural",
    rank: "Ranking",
    empty: "Treinos, refeições e recordes seus e dos seus amigos aparecem aqui.",
    week: "Esta semana, você e seus amigos.",
    calories: "Calorias",
    protein: "Proteína",
    workouts: "Treinos",
    record: "Novo recorde",
    you: "Você",
  },
  insight: {
    title: "Corpo e progresso",
    day: "Cada ponto é um dia.",
    w4: "4 sem",
    w12: "12 sem",
    logWeight: "Registrar peso",
    weightNone: "Não há peso neste período.",
    weightNoTarget: "Há peso. Defina uma meta na Análise corporal.",
    weightUnder: "O peso está abaixo da meta.",
    weightOver: "O peso está acima da meta.",
    weightOn: "O peso está na meta.",
    proteinNone: "Não há proteína registrada nos últimos 7 dias.",
    proteinHit: (n) => `A proteína bateu a meta em ${n} dos últimos 7 dias.`,
    weight: "Peso",
    bodyFat: "Gordura corporal",
    sessions: "Sessões",
    volume: "Volume",
    burn: "kcal do treino",
    calories: "Calorias",
    protein: "Proteína",
    carbs: "Carbos",
    fat: "Gordura",
  },
  disclaimer: {
    title: "Aviso",
    lines: [
      "O SolidRep é um registro de treino. Não é médico, nutricionista nem fisioterapeuta. Não diagnostica, não trata e não faz reabilitação. Não é para emergências.",
      "Se houver dor no peito, tontura ou uma lesão, pare e procure ajuda local.",
      "A taxa basal, o gasto diário, o superávit, as dicas de técnica, a leitura da refeição e o InBody podem errar. Não são exame de laboratório nem dieta prescrita.",
      "Não é para menores de 13 anos. Em alguns países, um responsável precisa aceitar se você tem menos de 16. Se estiver grávida, lesionada ou em tratamento, fale com um profissional antes de um plano novo.",
      "Você escolhe a carga. Pare se a dor aumentar.",
    ],
    link: "Política de privacidade",
    medical: "Entendo que isto não é cuidado médico.",
    health: "Aceito que o SolidRep use meus dados de saúde como a política de privacidade descreve.",
    continue: "Continuar",
    back: "Voltar",
  },
  privacy: {
    title: "Política de privacidade",
    intro: "Esta página diz o que o SolidRep coleta e quem pode ver. Não é o aviso médico.",
    back: "Voltar",
    sections: [
      { title: "Quem somos", body: ["O SolidRep é feito pelo desenvolvedor indicado na página da App Store. Para dúvidas sobre seus dados, use o link de suporte dessa página."] },
      { title: "Neste telefone", body: ["Data de nascimento, sexo, altura, peso, treinos, refeições, gordura, texto do coach e fotos de técnica ficam neste aparelho até você apagar."] },
      {
        title: "O que sai do telefone",
        body: [
          "Amigos que você aceita veem seu nome, seu código, os treinos e refeições do mural, e as calorias, a proteína e os treinos desta semana. Fotos do corpo não são publicadas.",
          "Uma foto de InBody é enviada ao provedor do modelo só para ler os números. O SolidRep não guarda essa foto no servidor depois da leitura. O provedor pode mantê-la pelas regras dele.",
        ],
      },
      { title: "Para quê", body: ["Para o registro, para estimar a taxa basal e o gasto diário, para mostrar aos amigos o que você registrou e para ler um InBody só quando você envia. Dados de saúde só são usados com o consentimento separado do aviso."] },
      {
        title: "Quem mais",
        body: [
          "Amigos aceitos, o provedor do modelo para uma foto de InBody e o servidor dos dados de amigos. O SolidRep não vende esses dados.",
          "Os dados de amigos ficam no servidor do app. Esta página não nomeia um país, porque o servidor pode mudar. Não trate como armazenado no seu país, a menos que a ficha da loja diga isso.",
        ],
      },
      { title: "Por quanto tempo, e como apagar", body: ["Apagar neste aparelho, em Ajustes, remove a cópia do telefone. Não apaga registros já guardados para amigos. Remova um amigo para ele deixar de ver registros novos.", "Excluir conta, em Ajustes, apaga para sempre sua conta, perfil, registros e posts."] },
      { title: "Idade", body: ["Não é para menores de 13 anos. Em alguns países, um responsável precisa aceitar se você tem menos de 16."] },
      { title: "O que isto não é", body: ["Não é um prontuário nem um aviso HIPAA. O SolidRep não afirma estar em conformidade com a HIPAA."] },
    ],
  },
};

export const COPY: Record<Locale, Copy> = {
  en,
  "zh-Hant": zhHant,
  "zh-Hans": zhHans,
  es,
  ja,
  pt,
};
