import type { Locale } from "./i18n";

type Parts = {
  Chest: string;
  Back: string;
  "Hip/Leg": string;
  Shoulder: string;
  Arm: string;
  Core: string;
  Cardio: string;
  Other: string;
};

type Copy = {
  log: {
    sheet: string;
    kicker: string;
    body: string;
    bodyHint: string;
    parts: string;
    pick: string;
    change: string;
    best: string;
    none: string;
    burn: string;
    burnNote: string;
    distance: string;
    weight: string;
    timeNote: string;
    set: string;
    time: string;
    reps: string;
    dist: string;
    addSet: string;
    save: string;
    feel: string;
    strong: string;
    steady: string;
    hard: string;
    history: string;
    empty: string;
    felt: string;
    part: Parts;
  };
  meal: {
    sheet: string;
    saved: string;
    analysis: string;
    intro: string;
    type: string;
    breakfast: string;
    lunch: string;
    dinner: string;
    snack: string;
    name: string;
    describe: string;
    optional: string;
    calories: string;
    protein: string;
    carbs: string;
    fat: string;
    attach: string;
    log: string;
    hold: string;
    holdBody: string;
    soon: string;
    what: string;
    nutrition: string;
    suggestion: string;
    home: string;
    edit: string;
    logResult: string;
    thisMeal: string;
    fromYou: string;
  };
  form: {
    kicker: string;
    which: string;
    whichHint: string;
    recent: string;
    parts: string;
    frame: string;
    check: string;
    clip: string;
    photoStays: string;
    retake: string;
    analyze: string;
    change: string;
    photo: string;
    video: string;
    upload: string;
    still: string;
    about: string;
    back: string;
    noPhoto: string;
    notLive: string;
    share: string;
    shared: string;
    sideStride: string;
    sideCardio: string;
    press: string;
    sideBody: string;
    arm: string;
    joints: string;
  };
  rest: {
    sheet: string;
    resting: string;
    paused: string;
    done: string;
    ready: string;
    resume: string;
    pause: string;
    restart: string;
    start: string;
    clear: string;
    running: string;
    pausedHome: string;
    open: string;
  };
  chrome: {
    eaten: string;
    used: string;
    addFriends: string;
    sessionsToday: (n: number) => string;
    bodyNumbers: (bmr: number, tdee: number) => string;
  };
};

const en: Copy = {
  log: {
    sheet: "Workout log",
    kicker: "Log",
    body: "Body part",
    bodyHint: "Choose where you are training. Then pick the exercise.",
    parts: "Body parts",
    pick: "Pick the exercise.",
    change: "Change",
    best: "Personal best",
    none: "None yet",
    burn: "Burn",
    burnNote: "kcal. Counts in Today on Home. Not added to TDEE.",
    distance: "Distance",
    weight: "Weight",
    timeNote: "Time is in minutes. Distance can stay blank.",
    set: "Set",
    time: "Time",
    reps: "Reps",
    dist: "Distance",
    addSet: "+ set",
    save: "Save session",
    feel: "How did that feel? Not a posted record.",
    strong: "Strong",
    steady: "Steady",
    hard: "Hard",
    history: "History on this exercise",
    empty: "No sets yet. Log one to start the history.",
    felt: "Felt",
    part: { Chest: "Chest", Back: "Back", "Hip/Leg": "Hip/Leg", Shoulder: "Shoulder", Arm: "Arm", Core: "Core", Cardio: "Cardio", Other: "Other" },
  },
  meal: {
    sheet: "Meal log",
    saved: "Saved.",
    analysis: "AI analysis",
    intro: "Pick a type, then name the meal. Type the nutrition if you have it. Then log it, or open AI analysis.",
    type: "Meal type",
    breakfast: "Breakfast",
    lunch: "Lunch",
    dinner: "Dinner",
    snack: "Snack",
    name: "Meal name",
    describe: "Describe your meal",
    optional: "Optional. Leave any of these blank.",
    calories: "Calories (kcal)",
    protein: "Protein (g)",
    carbs: "Carbs (g)",
    fat: "Fat (g)",
    attach: "Attach picture",
    log: "Log",
    hold: "Hold on",
    holdBody: "From your description or photo. This output is still in development.",
    soon: "Hold on. We will update soon.",
    what: "What food",
    nutrition: "Nutrition",
    suggestion: "Suggestion",
    home: "Back to home",
    edit: "Edit nutrition",
    logResult: "Log this result",
    thisMeal: "This meal",
    fromYou: "From your description or photo.",
  },
  form: {
    kicker: "Form",
    which: "Which exercise?",
    whichHint: "Same list as the workout log. Then capture a photo or a short clip.",
    recent: "Recent",
    parts: "Body parts",
    frame: "Pick the exercise, then frame it.",
    check: "Check",
    clip: "One short clip, about 10 seconds.",
    photoStays: "Photo stays on this phone until you analyze.",
    retake: "Retake",
    analyze: "Analyze",
    change: "Change",
    photo: "Photo",
    video: "Video",
    upload: "Upload",
    still: "Still",
    about: "About 10s",
    back: "Back",
    noPhoto: "No photo",
    notLive: "Not a live reading.",
    share: "Share",
    shared: "Shared",
    sideStride: "Side view. One stride is enough.",
    sideCardio: "Side view. One pedal, stroke, or step is enough.",
    press: "45° from the feet. Keep the bar and both feet in frame.",
    sideBody: "Side view. Keep the whole body in frame.",
    arm: "Side view of the working arm. Keep the elbow in frame.",
    joints: "3/4 view. Keep the working joints in frame.",
  },
  rest: {
    sheet: "Rest timer",
    resting: "Resting",
    paused: "Paused",
    done: "Rest done",
    ready: "Ready",
    resume: "Resume",
    pause: "Pause",
    restart: "Restart",
    start: "Start",
    clear: "Clear",
    running: "Rest running",
    pausedHome: "Rest paused",
    open: "Open",
  },
  chrome: {
    eaten: "eaten",
    used: "used",
    addFriends: "Add friends",
    sessionsToday: (n) => (n === 1 ? "1 session today" : `${n} sessions today`),
    bodyNumbers: (bmr, tdee) => `BMR ${bmr.toLocaleString()} · TDEE ${tdee.toLocaleString()}`,
  },
};

const zhHant: Copy = {
  log: {
    sheet: "訓練紀錄",
    kicker: "紀錄",
    body: "部位",
    bodyHint: "先選訓練部位，再選動作。",
    parts: "部位",
    pick: "選擇動作。",
    change: "更改",
    best: "個人最佳",
    none: "還沒有",
    burn: "消耗",
    burnNote: "kcal。會計入主頁的今日。不會加進 TDEE。",
    distance: "距離",
    weight: "重量",
    timeNote: "時間以分鐘計。距離可以留空。",
    set: "組",
    time: "時間",
    reps: "次數",
    dist: "距離",
    addSet: "+ 組",
    save: "儲存訓練",
    feel: "這一組感覺如何？這不是發布的紀錄。",
    strong: "有力",
    steady: "穩定",
    hard: "吃力",
    history: "這個動作的紀錄",
    empty: "還沒有組數。記錄一組才會開始。",
    felt: "感覺",
    part: { Chest: "胸", Back: "背", "Hip/Leg": "臀腿", Shoulder: "肩", Arm: "手臂", Core: "核心", Cardio: "有氧", Other: "其他" },
  },
  meal: {
    sheet: "餐食紀錄",
    saved: "已儲存。",
    analysis: "AI 分析",
    intro: "先選類型，再填名稱。有營養數字可以填。然後記錄，或開啟 AI 分析。",
    type: "餐食類型",
    breakfast: "早餐",
    lunch: "午餐",
    dinner: "晚餐",
    snack: "點心",
    name: "餐食名稱",
    describe: "描述這餐",
    optional: "可選。沒有可以留空。",
    calories: "熱量 (kcal)",
    protein: "蛋白質 (g)",
    carbs: "碳水 (g)",
    fat: "脂肪 (g)",
    attach: "附加照片",
    log: "記錄",
    hold: "稍等",
    holdBody: "根據你的描述或照片。這個結果仍在開發。",
    soon: "稍等。我們很快會更新。",
    what: "是什麼食物",
    nutrition: "營養",
    suggestion: "建議",
    home: "回到主頁",
    edit: "修改營養",
    logResult: "記錄這個結果",
    thisMeal: "這一餐",
    fromYou: "根據你的描述或照片。",
  },
  form: {
    kicker: "動作",
    which: "哪個動作？",
    whichHint: "和訓練紀錄同一份清單。然後拍一張照片或一段短片。",
    recent: "最近",
    parts: "部位",
    frame: "選好動作，再對準畫面。",
    check: "檢查",
    clip: "一段短片，大約 10 秒。",
    photoStays: "分析前，照片只留在這部電話。",
    retake: "重拍",
    analyze: "分析",
    change: "更改",
    photo: "照片",
    video: "影片",
    upload: "上載",
    still: "靜態",
    about: "約 10 秒",
    back: "返回",
    noPhoto: "沒有照片",
    notLive: "不是即時判讀。",
    share: "分享",
    shared: "已分享",
    sideStride: "側面。一個步幅就夠。",
    sideCardio: "側面。一次踩踏、划動或踏步就夠。",
    press: "從腳的方向 45 度。槓鈴和雙腳都要在畫面裡。",
    sideBody: "側面。整個身體都要在畫面裡。",
    arm: "活動手臂的側面。手肘要在畫面裡。",
    joints: "四分之三側面。活動的關節要在畫面裡。",
  },
  rest: {
    sheet: "休息計時",
    resting: "休息中",
    paused: "已暫停",
    done: "休息結束",
    ready: "準備",
    resume: "繼續",
    pause: "暫停",
    restart: "重新開始",
    start: "開始",
    clear: "清除",
    running: "休息計時中",
    pausedHome: "休息已暫停",
    open: "開啟",
  },
  chrome: {
    eaten: "已吃",
    used: "已用",
    addFriends: "加朋友",
    sessionsToday: (n) => (n === 1 ? "今天 1 次訓練" : `今天 ${n} 次訓練`),
    bodyNumbers: (bmr, tdee) => `BMR ${bmr.toLocaleString()} · TDEE ${tdee.toLocaleString()}`,
  },
};

const zhHans: Copy = {
  log: {
    sheet: "训练记录",
    kicker: "记录",
    body: "部位",
    bodyHint: "先选训练部位，再选动作。",
    parts: "部位",
    pick: "选择动作。",
    change: "更改",
    best: "个人最佳",
    none: "还没有",
    burn: "消耗",
    burnNote: "kcal。会计入主页的今日。不会加进 TDEE。",
    distance: "距离",
    weight: "重量",
    timeNote: "时间以分钟计。距离可以留空。",
    set: "组",
    time: "时间",
    reps: "次数",
    dist: "距离",
    addSet: "+ 组",
    save: "保存训练",
    feel: "这一组感觉如何？这不是发布的纪录。",
    strong: "有力",
    steady: "稳定",
    hard: "吃力",
    history: "这个动作的记录",
    empty: "还没有组数。记录一组才会开始。",
    felt: "感觉",
    part: { Chest: "胸", Back: "背", "Hip/Leg": "臀腿", Shoulder: "肩", Arm: "手臂", Core: "核心", Cardio: "有氧", Other: "其他" },
  },
  meal: {
    sheet: "餐食记录",
    saved: "已保存。",
    analysis: "AI 分析",
    intro: "先选类型，再填名称。有营养数字可以填。然后记录，或打开 AI 分析。",
    type: "餐食类型",
    breakfast: "早餐",
    lunch: "午餐",
    dinner: "晚餐",
    snack: "点心",
    name: "餐食名称",
    describe: "描述这餐",
    optional: "可选。没有可以留空。",
    calories: "热量 (kcal)",
    protein: "蛋白质 (g)",
    carbs: "碳水 (g)",
    fat: "脂肪 (g)",
    attach: "添加照片",
    log: "记录",
    hold: "稍等",
    holdBody: "根据你的描述或照片。这个结果仍在开发。",
    soon: "稍等。我们很快会更新。",
    what: "是什么食物",
    nutrition: "营养",
    suggestion: "建议",
    home: "回到主页",
    edit: "修改营养",
    logResult: "记录这个结果",
    thisMeal: "这一餐",
    fromYou: "根据你的描述或照片。",
  },
  form: {
    kicker: "动作",
    which: "哪个动作？",
    whichHint: "和训练记录同一份清单。然后拍一张照片或一段短片。",
    recent: "最近",
    parts: "部位",
    frame: "选好动作，再对准画面。",
    check: "检查",
    clip: "一段短片，大约 10 秒。",
    photoStays: "分析前，照片只留在这台手机。",
    retake: "重拍",
    analyze: "分析",
    change: "更改",
    photo: "照片",
    video: "视频",
    upload: "上传",
    still: "静态",
    about: "约 10 秒",
    back: "返回",
    noPhoto: "没有照片",
    notLive: "不是实时判读。",
    share: "分享",
    shared: "已分享",
    sideStride: "侧面。一个步幅就够。",
    sideCardio: "侧面。一次踩踏、划动或踏步就够。",
    press: "从脚的方向 45 度。杠铃和双脚都要在画面里。",
    sideBody: "侧面。整个身体都要在画面里。",
    arm: "活动手臂的侧面。手肘要在画面里。",
    joints: "四分之三侧面。活动的关节要在画面里。",
  },
  rest: {
    sheet: "休息计时",
    resting: "休息中",
    paused: "已暂停",
    done: "休息结束",
    ready: "准备",
    resume: "继续",
    pause: "暂停",
    restart: "重新开始",
    start: "开始",
    clear: "清除",
    running: "休息计时中",
    pausedHome: "休息已暂停",
    open: "打开",
  },
  chrome: {
    eaten: "已吃",
    used: "已用",
    addFriends: "加朋友",
    sessionsToday: (n) => (n === 1 ? "今天 1 次训练" : `今天 ${n} 次训练`),
    bodyNumbers: (bmr, tdee) => `BMR ${bmr.toLocaleString()} · TDEE ${tdee.toLocaleString()}`,
  },
};

const es: Copy = {
  log: {
    sheet: "Registro de entreno",
    kicker: "Registro",
    body: "Zona",
    bodyHint: "Elige dónde entrenas. Luego el ejercicio.",
    parts: "Zonas",
    pick: "Elige el ejercicio.",
    change: "Cambiar",
    best: "Mejor marca",
    none: "Aún no",
    burn: "Gasto",
    burnNote: "kcal. Cuenta en Hoy, en Inicio. No se suma al TDEE.",
    distance: "Distancia",
    weight: "Peso",
    timeNote: "El tiempo va en minutos. La distancia puede quedar vacía.",
    set: "Serie",
    time: "Tiempo",
    reps: "Reps",
    dist: "Distancia",
    addSet: "+ serie",
    save: "Guardar sesión",
    feel: "¿Cómo se sintió? No es un récord publicado.",
    strong: "Fuerte",
    steady: "Estable",
    hard: "Duro",
    history: "Historial de este ejercicio",
    empty: "Aún no hay series. Registra una para empezar.",
    felt: "Sensación",
    part: { Chest: "Pecho", Back: "Espalda", "Hip/Leg": "Cadera/Pierna", Shoulder: "Hombro", Arm: "Brazo", Core: "Core", Cardio: "Cardio", Other: "Otro" },
  },
  meal: {
    sheet: "Registro de comida",
    saved: "Guardado.",
    analysis: "Análisis IA",
    intro: "Elige el tipo y ponle nombre. Escribe la nutrición si la tienes. Luego regístrala o abre el análisis IA.",
    type: "Tipo de comida",
    breakfast: "Desayuno",
    lunch: "Almuerzo",
    dinner: "Cena",
    snack: "Snack",
    name: "Nombre",
    describe: "Describe la comida",
    optional: "Opcional. Puedes dejarlos en blanco.",
    calories: "Calorías (kcal)",
    protein: "Proteína (g)",
    carbs: "Carbos (g)",
    fat: "Grasa (g)",
    attach: "Adjuntar foto",
    log: "Registrar",
    hold: "Espera",
    holdBody: "A partir de tu descripción o foto. Este resultado aún se está desarrollando.",
    soon: "Espera. Lo actualizaremos pronto.",
    what: "Qué comida",
    nutrition: "Nutrición",
    suggestion: "Sugerencia",
    home: "Volver al inicio",
    edit: "Editar nutrición",
    logResult: "Registrar este resultado",
    thisMeal: "Esta comida",
    fromYou: "A partir de tu descripción o foto.",
  },
  form: {
    kicker: "Técnica",
    which: "¿Qué ejercicio?",
    whichHint: "La misma lista que el registro. Luego haz una foto o un clip corto.",
    recent: "Reciente",
    parts: "Zonas",
    frame: "Elige el ejercicio y encuádralo.",
    check: "Revisar",
    clip: "Un clip corto, unos 10 segundos.",
    photoStays: "La foto se queda en este teléfono hasta que analices.",
    retake: "Repetir",
    analyze: "Analizar",
    change: "Cambiar",
    photo: "Foto",
    video: "Vídeo",
    upload: "Subir",
    still: "Fija",
    about: "Unos 10 s",
    back: "Atrás",
    noPhoto: "Sin foto",
    notLive: "No es una lectura en vivo.",
    share: "Compartir",
    shared: "Compartido",
    sideStride: "Vista lateral. Basta un paso.",
    sideCardio: "Vista lateral. Basta un pedaleo, brazada o paso.",
    press: "45° desde los pies. La barra y ambos pies en el encuadre.",
    sideBody: "Vista lateral. Todo el cuerpo en el encuadre.",
    arm: "Vista lateral del brazo que trabaja. El codo en el encuadre.",
    joints: "Vista de 3/4. Las articulaciones que trabajan, en el encuadre.",
  },
  rest: {
    sheet: "Descanso",
    resting: "Descansando",
    paused: "En pausa",
    done: "Descanso listo",
    ready: "Listo",
    resume: "Seguir",
    pause: "Pausa",
    restart: "Reiniciar",
    start: "Iniciar",
    clear: "Borrar",
    running: "Descanso en curso",
    pausedHome: "Descanso en pausa",
    open: "Abrir",
  },
  chrome: {
    eaten: "comido",
    used: "usado",
    addFriends: "Añadir amigos",
    sessionsToday: (n) => (n === 1 ? "1 sesión hoy" : `${n} sesiones hoy`),
    bodyNumbers: (bmr, tdee) => `BMR ${bmr.toLocaleString()} · TDEE ${tdee.toLocaleString()}`,
  },
};

const ja: Copy = {
  log: {
    sheet: "トレーニング記録",
    kicker: "記録",
    body: "部位",
    bodyHint: "鍛える部位を選んでから、種目を選びます。",
    parts: "部位",
    pick: "種目を選ぶ。",
    change: "変更",
    best: "自己ベスト",
    none: "まだなし",
    burn: "消費",
    burnNote: "kcal。ホームの今日に入ります。TDEE には足しません。",
    distance: "距離",
    weight: "重量",
    timeNote: "時間は分です。距離は空欄で構いません。",
    set: "セット",
    time: "時間",
    reps: "回数",
    dist: "距離",
    addSet: "+ セット",
    save: "セッションを保存",
    feel: "どんな感じでしたか。公開する記録ではありません。",
    strong: "強い",
    steady: "安定",
    hard: "きつい",
    history: "この種目の履歴",
    empty: "まだセットがありません。1セット記録すると始まります。",
    felt: "感覚",
    part: { Chest: "胸", Back: "背中", "Hip/Leg": "股関節・脚", Shoulder: "肩", Arm: "腕", Core: "体幹", Cardio: "有酸素", Other: "その他" },
  },
  meal: {
    sheet: "食事記録",
    saved: "保存しました。",
    analysis: "AI 分析",
    intro: "種類を選んで名前を入れます。栄養が分かれば入力します。そのあと記録するか、AI 分析を開きます。",
    type: "食事の種類",
    breakfast: "朝食",
    lunch: "昼食",
    dinner: "夕食",
    snack: "間食",
    name: "食事の名前",
    describe: "食事の説明",
    optional: "任意です。空欄で構いません。",
    calories: "カロリー (kcal)",
    protein: "たんぱく質 (g)",
    carbs: "炭水化物 (g)",
    fat: "脂質 (g)",
    attach: "写真を添付",
    log: "記録",
    hold: "準備中",
    holdBody: "説明か写真から読みます。この結果はまだ開発中です。",
    soon: "準備中です。まもなく更新します。",
    what: "何の食事",
    nutrition: "栄養",
    suggestion: "提案",
    home: "ホームに戻る",
    edit: "栄養を編集",
    logResult: "この結果を記録",
    thisMeal: "この食事",
    fromYou: "説明か写真から。",
  },
  form: {
    kicker: "フォーム",
    which: "どの種目？",
    whichHint: "トレーニング記録と同じ一覧です。そのあと写真か短い動画を撮ります。",
    recent: "最近",
    parts: "部位",
    frame: "種目を選んで、画面に収めます。",
    check: "確認",
    clip: "短い動画、およそ 10 秒。",
    photoStays: "分析するまで、写真はこの端末に残ります。",
    retake: "撮り直す",
    analyze: "分析",
    change: "変更",
    photo: "写真",
    video: "動画",
    upload: "アップロード",
    still: "静止",
    about: "約 10 秒",
    back: "戻る",
    noPhoto: "写真なし",
    notLive: "リアルタイムの判定ではありません。",
    share: "共有",
    shared: "共有しました",
    sideStride: "横から。一歩分で十分です。",
    sideCardio: "横から。ペダル、ストローク、一歩で十分です。",
    press: "足側から 45 度。バーと両足を画面に入れます。",
    sideBody: "横から。全身を画面に入れます。",
    arm: "動かす腕の横から。ひじを画面に入れます。",
    joints: "斜め 45 度。動かす関節を画面に入れます。",
  },
  rest: {
    sheet: "休憩タイマー",
    resting: "休憩中",
    paused: "一時停止",
    done: "休憩終了",
    ready: "準備",
    resume: "再開",
    pause: "一時停止",
    restart: "やり直す",
    start: "開始",
    clear: "クリア",
    running: "休憩中",
    pausedHome: "休憩を停止中",
    open: "開く",
  },
  chrome: {
    eaten: "摂取",
    used: "消費",
    addFriends: "友達を追加",
    sessionsToday: (n) => (n === 1 ? "今日 1 回" : `今日 ${n} 回`),
    bodyNumbers: (bmr, tdee) => `BMR ${bmr.toLocaleString()} · TDEE ${tdee.toLocaleString()}`,
  },
};

const pt: Copy = {
  log: {
    sheet: "Registro de treino",
    kicker: "Registro",
    body: "Região",
    bodyHint: "Escolha onde você treina. Depois o exercício.",
    parts: "Regiões",
    pick: "Escolha o exercício.",
    change: "Trocar",
    best: "Melhor marca",
    none: "Ainda não",
    burn: "Gasto",
    burnNote: "kcal. Entra no Hoje, na Início. Não soma ao TDEE.",
    distance: "Distância",
    weight: "Peso",
    timeNote: "O tempo é em minutos. A distância pode ficar em branco.",
    set: "Série",
    time: "Tempo",
    reps: "Reps",
    dist: "Distância",
    addSet: "+ série",
    save: "Salvar sessão",
    feel: "Como foi? Não é um recorde publicado.",
    strong: "Forte",
    steady: "Estável",
    hard: "Difícil",
    history: "Histórico deste exercício",
    empty: "Ainda não há séries. Registre uma para começar.",
    felt: "Sensação",
    part: { Chest: "Peito", Back: "Costas", "Hip/Leg": "Quadril/Perna", Shoulder: "Ombro", Arm: "Braço", Core: "Core", Cardio: "Cardio", Other: "Outro" },
  },
  meal: {
    sheet: "Registro de refeição",
    saved: "Salvo.",
    analysis: "Análise de IA",
    intro: "Escolha o tipo e dê um nome. Digite a nutrição se tiver. Depois registre, ou abra a análise de IA.",
    type: "Tipo de refeição",
    breakfast: "Café da manhã",
    lunch: "Almoço",
    dinner: "Jantar",
    snack: "Lanche",
    name: "Nome",
    describe: "Descreva a refeição",
    optional: "Opcional. Pode deixar em branco.",
    calories: "Calorias (kcal)",
    protein: "Proteína (g)",
    carbs: "Carbos (g)",
    fat: "Gordura (g)",
    attach: "Anexar foto",
    log: "Registrar",
    hold: "Aguarde",
    holdBody: "A partir da sua descrição ou foto. Este resultado ainda está em desenvolvimento.",
    soon: "Aguarde. Vamos atualizar em breve.",
    what: "Qual comida",
    nutrition: "Nutrição",
    suggestion: "Sugestão",
    home: "Voltar ao início",
    edit: "Editar nutrição",
    logResult: "Registrar este resultado",
    thisMeal: "Esta refeição",
    fromYou: "A partir da sua descrição ou foto.",
  },
  form: {
    kicker: "Técnica",
    which: "Qual exercício?",
    whichHint: "A mesma lista do registro. Depois faça uma foto ou um clipe curto.",
    recent: "Recente",
    parts: "Regiões",
    frame: "Escolha o exercício e enquadre.",
    check: "Conferir",
    clip: "Um clipe curto, cerca de 10 segundos.",
    photoStays: "A foto fica neste telefone até você analisar.",
    retake: "Refazer",
    analyze: "Analisar",
    change: "Trocar",
    photo: "Foto",
    video: "Vídeo",
    upload: "Enviar",
    still: "Parada",
    about: "Cerca de 10 s",
    back: "Voltar",
    noPhoto: "Sem foto",
    notLive: "Não é uma leitura ao vivo.",
    share: "Compartilhar",
    shared: "Compartilhado",
    sideStride: "Vista lateral. Um passo basta.",
    sideCardio: "Vista lateral. Uma pedalada, braçada ou passo basta.",
    press: "45° a partir dos pés. A barra e os dois pés no quadro.",
    sideBody: "Vista lateral. O corpo inteiro no quadro.",
    arm: "Vista lateral do braço que trabalha. O cotovelo no quadro.",
    joints: "Vista de 3/4. As articulações que trabalham, no quadro.",
  },
  rest: {
    sheet: "Descanso",
    resting: "Descansando",
    paused: "Pausado",
    done: "Descanso feito",
    ready: "Pronto",
    resume: "Continuar",
    pause: "Pausar",
    restart: "Reiniciar",
    start: "Iniciar",
    clear: "Limpar",
    running: "Descanso em curso",
    pausedHome: "Descanso pausado",
    open: "Abrir",
  },
  chrome: {
    eaten: "comido",
    used: "usado",
    addFriends: "Adicionar amigos",
    sessionsToday: (n) => (n === 1 ? "1 sessão hoje" : `${n} sessões hoje`),
    bodyNumbers: (bmr, tdee) => `BMR ${bmr.toLocaleString()} · TDEE ${tdee.toLocaleString()}`,
  },
};

const ALL: Record<Locale, Copy> = { en, "zh-Hant": zhHant, "zh-Hans": zhHans, es, ja, pt };

export function uiCopy(locale: Locale): Copy {
  return ALL[locale] ?? ALL.en;
}
