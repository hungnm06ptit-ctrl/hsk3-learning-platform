import type { HskLevel } from '../context/LevelContext';

export interface FoundationTopic {
  title: string;
  duration: string;
  summary: string;
  points: string[];
  tip: string;
}

export interface LessonCycleStep {
  step: number;
  title: string;
  sharePercent: number; // share of daily study time
  toolLabel: string;
  to: string;
  summary: string;
  actions: string[];
}

export interface LevelPhase {
  code: string;
  title: string;
  lessonsRange: string;
  baseHours: number;
  focus: string[];
  practiceTasks: string[];
  ctaLabel: string;
  ctaTo: string;
}

export interface SkillStrategy {
  skill: string;
  examSpec: string;
  method: string[];
  examRoomTip: string;
}

export interface PitfallItem {
  mistake: string;
  example: string;
  fix: string;
}

export interface LevelGuide {
  level: HskLevel;
  badge: string;
  tagline: string;
  targetOutcome: string;
  totalStudyHours: number; // realistic hours needed at steady pace
  stats: {
    lessons: number;
    newVocab: number;
    cumulativeVocab: number;
    grammar: number;
    charsSpec: string;
    examFormat: string;
    passMark: string;
    pinyinRule: string;
    speakingRule: string;
  };
  dailyRatio: {
    vocabSrs: number; // %
    grammar: number;
    charsWriting: number;
    readingListening: number;
  };
  phases: LevelPhase[];
  skillStrategies: SkillStrategy[];
  pitfalls: PitfallItem[];
  readinessChecklist: Array<{ id: string; text: string }>;
}

export const FOUNDATION_STEPS: FoundationTopic[] = [
  {
    title: '1. Hệ thống Pinyin & 4 thanh điệu + thanh nhẹ (Ngày 1–5)',
    duration: '5 ngày đầu (45–60 phút/ngày)',
    summary:
      'Phát âm chuẩn ngay từ tuần đầu quyết định 70% khả năng nghe hiểu về sau. Đừng vội học chữ Hán khi chưa phân biệt rành 4 thanh điệu và các nhóm phụ âm bật hơi.',
    points: [
      'Nắm chắc 21 thanh mẫu, 36 vận mẫu và 4 thanh điệu (thanh 1 ngang cao ā, thanh 2 đi lên á, thanh 3 xuống rồi lên ǎ, thanh 4 dứt khoát đi xuống à) + thanh nhẹ đọc ngắn nhẹ.',
      'Nhóm âm người Việt hay phát âm sai nhất: âm bật hơi (p, t, k, q, ch, c — đặt tờ giấy trước miệng, phát âm phải thổi bay nhẹ giấy) vs không bật hơi (b, d, g, j, zh, z).',
      'Phân biệt nhóm uốn lưỡi (zh, ch, sh, r) với âm đầu lưỡi thẳng (z, c, s) và nhóm mặt lưỡi (j, q, x — luôn đi với i hoặc ü, khi đi với j/q/x thì ü bỏ hai chấm thành ju/qu/xu nhưng vẫn đọc tròn môi).',
      'Thuộc lòng 3 quy tắc biến điệu cốt lõi: ① Hai thanh 3 đi liền → thanh đầu đọc thành thanh 2 (nǐ hǎo → ní hǎo); ② 「不 (bù)」 đứng trước thanh 4 đọc thành 「bú」 (bú shì, bú qù); ③ 「一 (yī)」 đứng trước thanh 4 đọc 「yí」 (yí gè), đứng trước thanh 1/2/3 đọc 「yì」 (yì tiān, yì nián).',
    ],
    tip: 'Dùng tính năng nghe tốc độ 0.72x trên web, nhại theo từng âm và tự ghi âm điện thoại nghe lại để chỉnh thanh 2 (dễ lẫn thanh 3) và thanh 4 (hay đọc chưa đủ dứt khoát).',
  },
  {
    title: '2. 8 nét cơ bản, 7 quy tắc thứ tự nét & Top 14 bộ thủ vàng (Ngày 6–10)',
    duration: '5 ngày tiếp theo (30–45 phút/ngày)',
    summary:
      'HSK 3.0 yêu cầu viết chữ Hán ngay từ HSK 2 (thậm chí có câu ghép bộ thủ). Hiểu logic bộ thủ giúp bạn học 1 chữ biết 10 chữ thay vì vẽ hình rời rạc.',
    points: [
      '7 quy tắc thứ tự nét bất di bất dịch: ① Ngang trước sổ sau (十); ② Phẩy trước mác sau (人); ③ Trên trước dưới sau (三); ④ Trái trước phải sau (你); ⑤ Ngoài trước trong sau (月); ⑥ Vào nhà trước đóng cửa sau (国, 回); ⑦ Giữa trước hai bên sau (小, 水).',
      '14 bộ thủ xuất hiện trong >60% chữ HSK 1–4: 亻(nhân — người: 你/他/休), 氵(thủy — nước: 河/海/洗), 讠(ngôn — lời nói: 说/请/话), 扌(thủ — tay: 打/找/把), 口(khẩu — miệng: 吃/喝/问), 女(nữ — phụ nữ: 妈/姐/好), 木(mộc — cây gỗ: 树/桌/椅), 艹(thảo — cây cỏ: 花/草/茶), 辶(sước — đi lại: 过/远/进), 宀(miên — mái nhà: 家/安/客), 心/忄(tâm — cảm xúc: 想/忘/快), 日(nhật — mặt trời/thời gian: 明/早/晴), 钅(kim — kim loại: 钱/铁/银), 饣(thực — ăn uống: 饭/饿/饱).',
      'Mẹo nhớ chữ hình thanh (chiếm ~80% chữ Hán): 1 phần gợi NGHĨA (bộ thủ) + 1 phần gợi ÂM ĐỌC. Ví dụ gốc 「青 (qīng)」: thêm 日 → 晴 (nắng), thêm 氵→ 清 (trong), thêm 讠→ 请 (mời), thêm 忄→ 情 (tình cảm)!',
    ],
    tip: 'Mỗi ngày mở mục Chữ Hán & Tập viết vẽ thử 5–8 chữ trên ô 米字格 theo nét gợi ý để tay quen cảm giác đưa bút tự nhiên.',
  },
];

export const FIVE_STEP_LESSON_CYCLE: LessonCycleStep[] = [
  {
    step: 1,
    title: 'Học Từ vựng theo cụm & thanh điệu màu',
    sharePercent: 25,
    toolLabel: 'Tab Từ vựng trong bài',
    to: '/lessons',
    summary: 'Không học từng chữ đứng một mình — luôn học kèm âm thanh, màu thanh điệu và câu ví dụ có sẵn.',
    actions: [
      'Mở bài học mới → lướt danh sách Từ vựng, bấm loa nghe từng từ và đọc to 2–3 lần (nhìn màu thanh điệu để khỏi nhớ nhầm dấu).',
      'Bấm vào từ khó để mở ngăn chi tiết: đọc câu ví dụ, xem chữ Hán cấu thành và lưu dấu Bookmark cho những từ hay nhầm.',
      'Chú ý nhãn “Mới 3.0” — đây là nhóm từ mới bổ sung hoặc đổi cấp trong đề thi 12/2026 rất hay được ra đề.',
    ],
  },
  {
    step: 2,
    title: 'Nắm công thức Ngữ pháp & làm bài tập nhanh',
    sharePercent: 20,
    toolLabel: 'Tab Ngữ pháp trong bài',
    to: '/grammar',
    summary: 'Hiểu bản chất trật tự câu tiếng Trung thay vì dịch từng từ từ tiếng Việt sang.',
    actions: [
      'Đọc khung công thức đỏ và mục “Mẹo tránh lỗi thi” (nhiều điểm ngữ pháp tiếng Trung đặt ngược so với tiếng Việt như Định ngữ + 的 + Danh từ, Thời gian/Địa điểm đứng TRƯỚC động từ).',
      'Bấm “Học chi tiết & Bài tập” để làm ngay câu trắc nghiệm vận dụng và tự đặt thêm 1 câu ví dụ ngắn ghi vào ô Ghi chú cá nhân.',
    ],
  },
  {
    step: 3,
    title: 'Luyện Chữ Hán & viết nét trên ô 米字格',
    sharePercent: 15,
    toolLabel: 'Tab Chữ Hán trong bài',
    to: '/characters',
    summary: 'HSK 1 tập nhận mặt chữ nhanh; HSK 2–4 bắt buộc nhớ mặt chữ và luyện viết đúng thứ tự nét.',
    actions: [
      'Xem hoạt ảnh nét viết 1 lượt rồi bật chế độ Tự viết kiểm tra trực tiếp ngay trên ô 米字格.',
      'Đọc luôn 3–4 từ ghép chứa chữ đó ở khung bên dưới để gắn chữ vào ngữ cảnh thực tế.',
      'Mỗi ngày chỉ cần luyện chắc 5–8 chữ mới + viết nháp ra giấy 1 dòng những chữ dễ nhầm nét.',
    ],
  },
  {
    step: 4,
    title: 'Đọc Bài khóa theo phương pháp “3 lượt đọc vàng”',
    sharePercent: 20,
    toolLabel: 'Tab Bài khóa trong bài',
    to: '/lessons',
    summary: 'Biến từ vựng và ngữ pháp rời rạc thành phản xạ nghe – đọc tự nhiên ngay sau mỗi bài học.',
    actions: [
      'Lượt 1 (Thử sức): Tắt nút “Đang kẹp Pinyin & Dịch” để chuyển sang chế độ tự đọc chữ Hán, bấm “Nghe cả bài khóa” 1 lần để nắm ý chính.',
      'Lượt 2 (Đọc sâu cụm 3–4 đoạn): Bật lại khối Pinyin & Dịch sau mỗi 3–4 đoạn, bấm vào các từ gạch chân đỏ để ôn lại nghĩa, rồi bật “Nghe chậm 0.74x” đọc đuổi (Shadowing) từng đoạn.',
      'Lượt 3 (Chốt hiểu): Trả lời 2 câu hỏi đọc hiểu cuối bài khóa và đọc Ghi chú văn hóa bản xứ.',
    ],
  },
  {
    step: 5,
    title: 'Ôn Flashcard SRS (SM-2) & Kiểm tra cuối bài',
    sharePercent: 20,
    toolLabel: 'Flashcard SRS & Kiểm tra',
    to: '/flashcards',
    summary: 'Não người quên 70% kiến thức sau 24 giờ nếu không ôn lại đúng điểm rơi — thuật toán SM-2 lo giúp bạn việc này.',
    actions: [
      'Đầu mỗi buổi học mới, dành 10–15 phút xử lý hết thẻ đến hạn trên Flashcard SRS trước khi học bài mới.',
      'Đánh giá trung thực (Quên / Khó / Nhớ / Dễ) và bật chế độ câu đục lỗ (Cloze) để nhớ cách dùng từ trong câu.',
      'Học xong mỗi bài, bấm “Kiểm tra cuối bài (12 câu)” đạt ≥ 80% rồi mới sang bài tiếp theo.',
    ],
  },
];

export const LEVEL_GUIDES: Record<HskLevel, LevelGuide> = {
  1: {
    level: 1,
    badge: 'Sơ cấp 1 · Nền tảng giao tiếp',
    tagline: 'Xây nền phát âm chuẩn, nắm 300 từ vựng và giao tiếp trọn vẹn các tình huống sinh hoạt hằng ngày.',
    targetOutcome:
      'Nghe hiểu và trả lời trôi chảy về chào hỏi, gia đình, giờ giấc, ăn uống, mua sắm, hỏi đường, thời tiết và công việc cơ bản; nhận đọc được 246 chữ Hán nền tảng.',
    totalStudyHours: 65,
    stats: {
      lessons: 12,
      newVocab: 300,
      cumulativeVocab: 300,
      grammar: 48,
      charsSpec: '246 chữ nhận đọc (chưa thi viết tay)',
      examFormat: '40 câu · 35 phút (Nghe 20 + Đọc 20)',
      passMark: '≥ 120 / 200 điểm',
      pinyinRule: 'Có in Pinyin trên toàn bộ đề',
      speakingRule: 'Không bắt buộc thi Nói',
    },
    dailyRatio: { vocabSrs: 35, grammar: 20, charsWriting: 15, readingListening: 30 },
    phases: [
      {
        code: 'Chặng 1',
        title: 'Nền tảng phát âm & giao tiếp cốt lõi',
        lessonsRange: 'Tuần 1–2 (Pinyin) + Bài 1–4',
        baseHours: 22,
        focus: [
          'Chuẩn hóa 4 thanh điệu + quy tắc biến điệu 一 / 不 / hai thanh 3.',
          'Thuộc số đếm 0–100, phân biệt 二 vs 两, cách nói giờ giấc – ngày tháng (năm → tháng → ngày → buổi → giờ).',
          'Nắm khung câu cơ bản: câu chữ 是, câu chữ 有, đại từ nghi vấn (谁 / 什么 / 哪儿 / 几 / 多少).',
        ],
        practiceTasks: [
          'Hoàn thành Bài 1–4 (từ vựng + bài khóa 101–104), tập đọc to mỗi bài khóa 3 lượt.',
          'Ôn Flashcard SRS hằng ngày cho 100 từ đầu tiên đến khi thuộc mặt chữ lẫn Pinyin.',
        ],
        ctaLabel: 'Mở Bài 1 HSK 1',
        ctaTo: '/lessons',
      },
      {
        code: 'Chặng 2',
        title: 'Đời sống thực tế: Ăn uống, Mua sắm, Đi lại & Học tập',
        lessonsRange: 'Bài 5–8',
        baseHours: 20,
        focus: [
          'Làm chủ lượng từ nền tảng hay ra thi: 个, 本, 件, 杯, 口, 块/元.',
          'Phân biệt động từ năng nguyện 会 (kỹ năng học được) vs 能 / 可以 (khả năng/cho phép).',
          'Thành thạo cụm chỉ vị trí (在……上/下/里/前边/那边) và phương tiện (坐飞机/火车/出租车 vs 开车).',
        ],
        practiceTasks: [
          'Học kỹ Bài 5–8, thử tắt Pinyin khi đọc lại bài khóa lượt 2 để luyện nhận mặt chữ sớm.',
          'Làm 2 bài luyện nhanh Nghe hiểu và Điền từ Cloze cấp HSK 1 (15 câu/lần).',
        ],
        ctaLabel: 'Luyện nhanh HSK 1',
        ctaTo: '/practice',
      },
      {
        code: 'Chặng 3',
        title: 'Thời tiết, Sức khỏe, Công việc & Tổng ôn hư từ',
        lessonsRange: 'Bài 9–12',
        baseHours: 15,
        focus: [
          'Phân biệt 有点儿 + Tính từ (tiêu cực) vs Tính từ + 一点儿, và 一些 vs 一点儿.',
          'Nắm trạng thái đang diễn ra (正在……呢), trợ từ ngữ khí 了 / 吗 / 呢 / 吧 và 4 mẫu câu hỏi.',
          'Củng cố toàn bộ 246 chữ nhận đọc để tạo bàn đạp không bị sốc khi lên HSK 2.',
        ],
        practiceTasks: [
          'Hoàn thành Bài 9–12 và làm Kiểm tra cuối bài đạt ≥ 85%.',
          'Lọc mục Từ vựng HSK 1 theo trạng thái “Chưa thuộc / Đang học” để vét sạch lỗ hổng.',
        ],
        ctaLabel: 'Vét lỗ hổng Từ vựng',
        ctaTo: '/vocabulary',
      },
      {
        code: 'Chặng 4',
        title: 'Bấm giờ giải đề chuẩn HSK 1 (3.0)',
        lessonsRange: 'Tuần cuối trước thi',
        baseHours: 8,
        focus: [
          'Làm quen định dạng HSK 1 bản 3.0 (bỏ dạng Đúng/Sai cũ, toàn bộ là chọn 1 trong 3 và ghép hỏi–đáp).',
          'Rèn tốc độ đọc 3 đáp án trước khi bấm audio để bắt từ khóa trong lần nghe đầu tiên.',
        ],
        practiceTasks: [
          'Làm trọn vẹn Mã đề 01 và Mã đề 02 trong Kho Đề sát thật HSK 1 (40 câu / 35 phút).',
          'Chữa kỹ từng câu sai từ bản Transcript và ghi chú những cặp dễ nhầm (vd: 对不起→没关系 vs 谢谢→不客气).',
        ],
        ctaLabel: 'Làm đề sát thật HSK 1',
        ctaTo: '/exams',
      },
    ],
    skillStrategies: [
      {
        skill: '听力 · Nghe hiểu (20 câu · 12 phút)',
        examSpec: '4 phần × 5 câu · Mỗi câu nghe 2 lần · Thang 100 điểm',
        method: [
          'Trước khi audio chạy, lướt nhanh 3 đáp án A/B/C để đoán câu hỏi sắp hỏi về NGƯỜI, GIỜ, GIÁ TIỀN hay ĐỊA ĐIỂM.',
          'Lần nghe 1 bắt từ khóa chính và khoanh tạm; lần nghe 2 kiểm chứng lại con số (đặc biệt 14 十四 vs 40 四十, 12 十二 vs 20 二十) và phủ định 不/没.',
        ],
        examRoomTip: 'Đề HSK 1 (3.0) hay gài bẫy cộng số đơn giản (Tôi mua 2 quyển + bạn mua 3 quyển = 5 quyển) hoặc hỏi tuổi người em thay vì người anh!',
      },
      {
        skill: '阅读 · Đọc hiểu (20 câu · 20 phút)',
        examSpec: '4 phần × 5 câu · Có Pinyin · Thang 100 điểm',
        method: [
          'Dạng ghép câu hỏi – câu đáp: chỉ cần nhìn từ để hỏi (谁→người, 哪儿→nơi chốn, 几点→giờ, 几月几号→ngày, 多少钱→tiền) là loại ngay 2 đáp án sai trong 3 giây!',
          'Dạng Cloze điền từ: xác định từ loại cần điền (lượng từ 本/件/个, tính từ 好吃/好听/好玩儿, hay phó từ 都/有点儿).',
        ],
        examRoomTip: 'Dù đề HSK 1 có in Pinyin, hãy tập nhìn chữ Hán trước rồi mới liếc Pinyin để kiểm tra — bạn sẽ tiết kiệm hàng tháng trời khi lên HSK 2–3.',
      },
    ],
    pitfalls: [
      {
        mistake: 'Nhầm lời đáp giữa 「没关系」 và 「不客气」',
        example: 'Nghe “对不起！” nhưng lại chọn “不客气” (Sai!)',
        fix: 'Nhớ cặp cố định: 对不起 / 不好意思 → 没关系 (Không sao đâu); 谢谢 → 不客气 / 不用谢 (Đừng khách sáo).',
      },
      {
        mistake: 'Dùng 「二」 trước lượng từ thay vì 「两」',
        example: 'Nói “二个人 / 二本书” (Sai!)',
        fix: 'Trước lượng từ luôn dùng 「两 (liǎng)」: 两个人, 两本书, 两点. Chỉ dùng 「二」 khi đếm số, số thứ tự (第二), ngày/tháng (二月二号) hoặc số ghép (十二, 二十).',
      },
      {
        mistake: 'Dịch xuôi câu tiếng Việt đặt thời gian/địa điểm ra cuối câu',
        example: '“我去学校明天” hoặc “我吃饭在饭店” (Sai!)',
        fix: 'Công thức vàng tiếng Trung: Chủ ngữ + THỜI GIAN + ĐỊA ĐIỂM + Hành động → 「我明天去学校」, 「我在饭店吃饭」.',
      },
    ],
    readinessChecklist: [
      { id: 'h1-1', text: 'Phát âm rõ 4 thanh điệu và tự động đổi thanh khi gặp 一, 不, 你好' },
      { id: 'h1-2', text: 'Thuộc ≥ 260/300 từ vựng HSK 1 trên Flashcard SRS (nhận được mặt chữ không cần Pinyin)' },
      { id: 'h1-3', text: 'Đọc hiểu và nghe kịp tốc độ chuẩn 12 bài khóa HSK 1' },
      { id: 'h1-4', text: 'Nắm chắc 48 điểm ngữ pháp cơ bản (đặc biệt lượng từ, giờ giấc, 有点儿, 会/能)' },
      { id: 'h1-5', text: 'Làm 2 bộ đề sát thật HSK 1 đạt ổn định ≥ 160/200 điểm (dư an toàn trên ngưỡng 120)' },
    ],
  },

  2: {
    level: 2,
    badge: 'Sơ cấp 2 · Bắt đầu viết chữ Hán',
    tagline: 'Mở rộng lên 500 từ tích lũy, làm chủ bổ ngữ – câu so sánh và chinh phục phần Viết mới của HSK 3.0.',
    targetOutcome:
      'Diễn đạt trôi chảy về trải nghiệm quá khứ, so sánh, chỉ đường, thể thao, kế hoạch; viết tay thành thạo 100 chữ Hán cốt lõi và nhận diện cấu tạo bộ thủ.',
    totalStudyHours: 80,
    stats: {
      lessons: 10,
      newVocab: 200,
      cumulativeVocab: 500,
      grammar: 81,
      charsSpec: '100 chữ BẮT BUỘC viết tay đầu tiên',
      examFormat: '60 câu · 55 phút (Nghe 25 + Đọc 25 + Viết 10)',
      passMark: '≥ 180 / 300 điểm',
      pinyinRule: 'Vẫn in Pinyin trên đề Nghe & Đọc',
      speakingRule: 'Không bắt buộc thi Nói',
    },
    dailyRatio: { vocabSrs: 25, grammar: 25, charsWriting: 25, readingListening: 25 },
    phases: [
      {
        code: 'Chặng 1',
        title: 'Nắm bổ ngữ xu hướng, số lớn & chỉ đường',
        lessonsRange: 'Bài 1–3 (HSK 2)',
        baseHours: 22,
        focus: [
          'Bổ ngữ xu hướng đơn (上来/上去/回来/回去/出来/进去) và trợ từ động thái 着 (trạng thái duy trì: 穿着/拿着).',
          'Số lớn 千 (nghìn) / 万 (vạn = 10.000 — cực hay nhầm với tiếng Việt!), thời lượng hành động và khoảng cách A 离 B.',
          'Khởi động viết tay 30 chữ Hán đầu tiên trong nhóm 100 chữ bắt buộc HSK 2.',
        ],
        practiceTasks: [
          'Học Bài 1–3, tập viết 100% chữ Hán của từng bài trên ô 米字格 và chép tay 1 lượt ra vở.',
          'Ghi nhớ mẹo đổi đơn vị: 1 万 = 10.000 (vậy 两万 = 20.000, không phải 2.000!).',
        ],
        ctaLabel: 'Mở lộ trình HSK 2',
        ctaTo: '/lessons',
      },
      {
        code: 'Chặng 2',
        title: 'Câu so sánh 比, trải nghiệm 过 & 4 loại bổ ngữ căn bản',
        lessonsRange: 'Bài 4–7 (HSK 2)',
        baseHours: 28,
        focus: [
          'Câu so sánh hơn A 比 B + Tính từ + (多了 / 一点儿 / số cụ thể) — tuyệt đối không dùng 很!',
          'Trợ từ trải nghiệm V + 过, câu kiêm ngữ (请 / 让 / 叫), phân biệt 3 chữ “de”: 的 / 地 / 得.',
          '4 nhóm bổ ngữ trụ cột: Kết quả (听懂/写完/做错), Trạng thái (跑得很快), Thời lượng (跑了半小时), Xu hướng.',
        ],
        practiceTasks: [
          'Học Bài 4–7 (phần ngữ pháp nặng nhất HSK 2 — 81 điểm ngữ pháp nên đọc kỹ ví dụ & làm hết bài tập nhỏ!).',
          'Đọc 4 bài khóa 204–207 theo quy trình 3 lượt, chú ý cách dùng câu so sánh và bổ ngữ trong truyện.',
        ],
        ctaLabel: 'Ôn 81 Ngữ pháp HSK 2',
        ctaTo: '/grammar',
      },
      {
        code: 'Chặng 3',
        title: 'Câu phức liên kết, ước lượng 多 & luyện viết 100 chữ',
        lessonsRange: 'Bài 8–10 (HSK 2)',
        baseHours: 18,
        focus: [
          'Cặp câu phức nền tảng: 因为…所以…, 虽然…但是…, 快要…了 vs 就要…了.',
          'Vị trí chữ 多 ước lượng: sau số tròn chục đứng TRƯỚC lượng từ (三十多岁), sau số lẻ đứng SAU lượng từ (三个多月).',
          'Hoàn thiện đủ 100 chữ viết tay HSK 2 và ôn cấu tạo bộ thủ (日/氵/扌/⻊/讠/艹/辶).',
        ],
        practiceTasks: [
          'Mở mục Chữ Hán → lọc “HSK 2 · Bắt buộc viết (100 chữ)” và tập viết kiểm tra cho tới khi đạt ≥ 85% xanh.',
          'Luyện nghe chép chính tả 5 câu ngắn mỗi ngày để phản xạ gõ/viết chữ Hán từ Pinyin.',
        ],
        ctaLabel: 'Tập 100 chữ viết HSK 2',
        ctaTo: '/characters',
      },
      {
        code: 'Chặng 4',
        title: 'Giải Full đề HSK 2 (3.0) — Chinh phục phần Viết mới',
        lessonsRange: '1–2 tuần trước thi',
        baseHours: 12,
        focus: [
          'Làm quen áp lực 60 câu trong 55 phút và chiến thuật chia 10 phút phần Viết (100/300 điểm).',
          'Luyện kỹ dạng mới: 5 câu chọn bộ kiện ghép chữ Hán + 5 câu điền chữ Hán vào chỗ trống theo Pinyin.',
        ],
        practiceTasks: [
          'Làm Mã đề 01 và Mã đề 02 HSK 2 (60 câu / 55 phút) trong Kho Đề sát thật.',
          'Đạt ≥ 220/300 điểm và không dưới 70 điểm ở phần Viết trước khi đăng ký thi hoặc lên HSK 3.',
        ],
        ctaLabel: 'Làm đề sát thật HSK 2',
        ctaTo: '/exams',
      },
    ],
    skillStrategies: [
      {
        skill: '听力 · Nghe hiểu (25 câu · 17 phút)',
        examSpec: '3 phần (5 + 10 + 10) · Nghe 2 lần · Thang 100 điểm',
        method: [
          'Phần 3 (Câu 16–25) rất hay gài bẫy ĐÃ ĐI vs DỰ ĐỊNH ĐI (“去年去过一次，今年打算再去” → mới đi qua 1 lần!) và bẫy PHƯƠNG TIỆN của 2 nhân vật khác nhau.',
          'Nghe thấy 「虽然……但是……」 hay 「本来……但是……」 thì đáp án luôn nằm ở vế SAU chữ 「但是」.',
        ],
        examRoomTip: 'Đừng dịch sang tiếng Việt trong đầu khi nghe — hãy bắt trực tiếp từ khóa động từ + con số + địa điểm.',
      },
      {
        skill: '阅读 · Đọc hiểu (25 câu · 25 phút)',
        examSpec: '4 phần (5 + 5 + 10 + 5) · Có Pinyin · Thang 100 điểm',
        method: [
          'Dành 1 phút/câu, làm siêu nhanh phần 3 (Ghép hỏi – đáp 10 câu) để dồn thời gian cho phần 4 (Đọc đoạn ngắn có bẫy tính giờ/dự định).',
          'Nhớ kỹ 3 công thức ăn điểm chắc: A 离 B (khoảng cách), A 比 B (so sánh), V + 得 + bổ ngữ trình độ.',
        ],
        examRoomTip: 'Gặp câu hỏi giờ (vd: 8:30 thi, phải vào trước 10 phút → 8:20) hãy viết nhẩm phép trừ ngay để tránh khoanh nhầm giờ gốc 8:30!',
      },
      {
        skill: '书写 · Viết (10 câu · 10 phút — MỚI Ở HSK 3.0!)',
        examSpec: '5 câu ghép bộ kiện + 5 câu viết chữ theo Pinyin · Thang 100 điểm',
        method: [
          'Câu 51–55 (Ghép bộ kiện): Dịch nghĩa từ trong ngoặc rồi chọn bộ thủ mang nghĩa tương ứng (trời nắng → 日 + 青 = 晴; chạy bằng chân → ⻊ + 包 = 跑; rửa bằng nước → 氵 + 先 = 洗).',
          'Câu 56–60 (Viết chữ từ Pinyin): Đọc cả cụm từ trước và sau chỗ trống (vd: 还(shì)→还是, 听(dǒng)→听懂, 地(tiě)→地铁) để chọn ĐÚNG chữ đồng âm!',
        ],
        examRoomTip: 'Thi giấy cần viết tay sạch rõ đúng nét; thi máy tính chọn gõ Pinyin cực nhanh nhưng phải nhìn thật kỹ chữ đồng âm tránh chọn nhầm (vd: 是 vs 事, 快 vs 块)!',
      },
    ],
    pitfalls: [
      {
        mistake: 'Dùng 「很」 trong câu so sánh 「比」',
        example: '“他比我很高” (Sai nặng!)',
        fix: 'Sau tính từ trong câu 比 chỉ dùng 「多了 / 一点儿 / 得多」 hoặc con số cụ thể: 「他比我高多了 / 高五厘米」.',
      },
      {
        mistake: 'Nhầm lẫn 3 trợ từ đồng âm 「的 / 地 / 得」',
        example: '“他跑的很快” hoặc “认真的写” (Sai!)',
        fix: 'Quy tắc 3 giây: trước Danh từ dùng 「的」(好听的歌); trước Động từ dùng 「地」(认真地写); sau Động từ đánh giá mức độ dùng 「得」(跑得很快).',
      },
      {
        mistake: 'Dùng 「从」 thay cho 「离」 khi nói khoảng cách',
        example: '“我家从学校很近” (Sai!)',
        fix: 'Khoảng cách tĩnh luôn dùng 「离」: 「我家离学校很近」. Chỉ dùng 「从……到……」 khi có điểm đi và điểm đến.',
      },
    ],
    readinessChecklist: [
      { id: 'h2-1', text: 'Thuộc chắc ≥ 450/500 từ tích lũy HSK 1–2 (phản xạ nghĩa trong < 2 giây)' },
      { id: 'h2-2', text: 'Viết tay đúng nét và không nhầm chữ đồng âm cho ≥ 85/100 chữ viết bắt buộc HSK 2' },
      { id: 'h2-3', text: 'Phân biệt rành mạch 的/地/得, 比, 过, 着, 离 và 4 loại bổ ngữ cơ bản' },
      { id: 'h2-4', text: 'Đọc trôi chảy 10 bài khóa HSK 2 khi đã ẩn khối Pinyin & Dịch' },
      { id: 'h2-5', text: 'Đạt ≥ 225/300 điểm ở cả 2 bộ đề sát thật HSK 2 (phần Viết đạt ≥ 70/100)' },
    ],
  },

  3: {
    level: 3,
    badge: 'Sơ cấp 3 · Bước ngoặt bỏ Pinyin & Thi Nói',
    tagline: 'Chinh phục 1.000 từ vựng (thêm 186 từ mới 3.0), bỏ hoàn toàn Pinyin, làm chủ câu chữ 把/被 và thi kèm HSK Nói cấp 3.',
    targetOutcome:
      'Đọc hiểu văn bản thuần chữ Hán không cần Pinyin, giao tiếp tự tin trong đời sống – học đường – công sở cơ bản, tự viết câu đúng ngữ pháp và phản xạ nói 1–1,5 phút theo chủ đề.',
    totalStudyHours: 140,
    stats: {
      lessons: 20,
      newVocab: 500,
      cumulativeVocab: 1000,
      grammar: 81,
      charsSpec: '+150 chữ viết tay mới (tích lũy 250 viết)',
      examFormat: '70 câu · 78 phút (Nghe 30 + Đọc 30 + Viết 10)',
      passMark: '≥ 180 / 300 điểm (Nói ≥ 60/100)',
      pinyinRule: 'KHÔNG in Pinyin (chỉ gợi ý ở 5 câu Viết 61–65)',
      speakingRule: 'BẮT BUỘC thi kèm Nói cấp 3 (15 câu · 15 phút)',
    },
    dailyRatio: { vocabSrs: 25, grammar: 20, charsWriting: 20, readingListening: 35 },
    phases: [
      {
        code: 'Chặng 1',
        title: 'Cai Pinyin & Làm chủ đời sống đô thị',
        lessonsRange: 'Bài 1–5 (HSK 3)',
        baseHours: 32,
        focus: [
          'Bắt đầu tập đọc 100% thuần chữ Hán (chỉ bật Pinyin khi tra từ mới).',
          'Nắm vững nhóm từ mới HSK 3.0 về đời sống hiện đại (外卖, 搬家, 电梯, 空调, 网站, 刷卡) và đơn vị 斤 vs 公斤 (1 kg = 2 斤!).',
          'Luyện câu bị động 被 và từ hay nhầm 以为 (cứ tưởng rằng — thực tế sai).',
        ],
        practiceTasks: [
          'Học Bài 1–5 (125 từ), đọc 5 bài khóa 1–5 ở chế độ ẩn Pinyin lượt đầu.',
          'Bắt đầu luyện nói 5 phút/ngày: nghe 1 câu bài khóa rồi nhắc lại y nguyên (mô phỏng Phần 1 thi Nói HSK 3).',
        ],
        ctaLabel: 'Học Bài 1–5 HSK 3',
        ctaTo: '/lessons',
      },
      {
        code: 'Chặng 2',
        title: 'Trường học, Công sở, Giao thông & Du lịch',
        lessonsRange: 'Bài 6–10 (HSK 3)',
        baseHours: 34,
        focus: [
          'Nắm trục thời gian 前年/去年/今年/明年/后年, giờ 刻 (15 phút), và từ vựng công sở/sân bay (会议, 经理, 信用卡, 护照, 检票, 晚点).',
          'Thành thạo phương hướng kép đảo ngược so với tiếng Việt: 东南, 东北, 西南, 西北.',
          'Hoàn thành nửa đầu (75 chữ) trong bộ 150 chữ viết tay HSK 3.',
        ],
        practiceTasks: [
          'Học Bài 6–10, luyện viết mỗi ngày 5 chữ trên 米字格 và tự đặt 2 câu ngắn bằng tay/phím.',
          'Làm 2 bài luyện tập Ngữ pháp + Nghe hiểu HSK 3 trên mục Luyện nhanh.',
        ],
        ctaLabel: 'Luyện nhanh HSK 3',
        ctaTo: '/practice',
      },
      {
        code: 'Chặng 3',
        title: 'Khí hậu, Sức khỏe, Thể thao, Văn hóa & Công nghệ',
        lessonsRange: 'Bài 11–16 (HSK 3)',
        baseHours: 34,
        focus: [
          'Cấu trúc giả thiết & so sánh nâng cao: 如果……的话, 像……一样, 越来越 / 越…越…',
          'Từ vựng mới đặc trưng 3.0 cực hay thi: 高铁, 电子书, 耳机, 开机/关机, 关注, 体检/住院/出院.',
          'Phân biệt động lượng từ 遍 (trọn lượt từ đầu đến cuối) vs 次 (số lần nói chung).',
        ],
        practiceTasks: [
          'Học Bài 11–16, đặc biệt luyện đặt câu tự do cho từng từ khóa trọng tâm.',
          'Tập nhìn ảnh bất kỳ rồi miêu tả thành 1–2 câu tiếng Trung trong 15 giây (luyện Phần 2 thi Nói HSK 3!).',
        ],
        ctaLabel: 'Xem 186 từ mới 3.0',
        ctaTo: '/vocabulary',
      },
      {
        code: 'Chặng 4',
        title: 'Câu phức lập luận, Câu chữ 把 & Nước rút 70 câu + Nói',
        lessonsRange: 'Bài 17–20 + 2–3 tuần luyện đề',
        baseHours: 40,
        focus: [
          'Nắm chắc 5 cặp liên từ xương sống: 不但…而且…, 除了…以外还…, 只要…就… vs 只有…才…, 为了…, và câu chữ 把.',
          'Rèn tốc độ đọc 30 câu thuần chữ Hán trong 30 phút + viết 5 câu điền chữ & 5 câu đặt câu trong 20 phút.',
          'Chuẩn bị 10 dàn ý nói ngắn (gia đình, công việc, sở thích, du lịch, học tiếng Trung) cho Phần 3 HSK Nói cấp 3.',
        ],
        practiceTasks: [
          'Làm trọn vẹn Mã đề 01 & Mã đề 02 HSK 3 (70 câu / 78 phút) không dùng từ điển.',
          'Luyện 2 đề nói mẫu ở khung Lưu ý bài Nói, tự bấm giờ 1,5 phút/câu và ghi âm nghe lại.',
        ],
        ctaLabel: 'Vào phòng thi HSK 3',
        ctaTo: '/exams',
      },
    ],
    skillStrategies: [
      {
        skill: '听力 · Nghe hiểu (30 câu · 23 phút)',
        examSpec: '3 phần × 10 câu · Nghe 2 lần · Thang 100 điểm',
        method: [
          'Tranh thủ 5–8 giây giữa các câu để đọc nhanh 3 đáp án thuần chữ Hán — nhận diện nhanh động từ & danh từ chính.',
          'Cảnh giác cao độ với bẫy “đổi ý” (本来想去，可是… / 原本打算去海南，后来改去哈尔滨) và bẫy “phủ định khéo” (哪儿啊 — Đâu có!).',
        ],
        examRoomTip: 'Khi nghe thấy câu hỏi thời gian/giá cả có 2 con số trở lên (vd: 8:30 cất cánh nhưng trễ 2 tiếng → 10:30), hãy ghi nhanh phép tính ra giấy nháp.',
      },
      {
        skill: '阅读 · Đọc hiểu (30 câu · 30 phút)',
        examSpec: '3 phần × 10 câu · Thuần chữ Hán (KHÔNG Pinyin) · Thang 100 điểm',
        method: [
          'Phần 1 (Ghép câu đáp 10 câu): làm tối đa 7 phút — tìm từ khóa cùng trường nghĩa (vd: 邮件 ↔ 邮箱/收到, 感冒 ↔ 医院/休息).',
          'Phần 2 (Điền từ 10 câu): soi cặp liên từ trước (có 才 chọn 只有, có 就 chọn 只要, có 而且 chọn 不但) và từ loại đứng trước/sau chỗ trống.',
          'Phần 3 (Đọc đoạn ngắn 10 câu): đọc CÂU HỎI trước rồi mới quay lên đoạn văn tìm đúng câu chứa đáp án — tiết kiệm tới 40% thời gian!',
        ],
        examRoomTip: 'Tuyệt đối đừng dừng lại quá 45 giây cho 1 chữ Hán lạ; đoán nghĩa qua bộ thủ và ngữ cảnh cả câu rồi đi tiếp.',
      },
      {
        skill: '书写 · Viết (10 câu · 20 phút — BỎ SẮP XẾP TỪ, THÊM ĐẶT CÂU!)',
        examSpec: '5 câu điền chữ từ Pinyin + 5 câu tự đặt câu với từ cho sẵn · Thang 100 điểm',
        method: [
          'Câu 61–65: đọc cả cụm từ cố định xung quanh Pinyin gợi ý (vd: dǎ车→打, dǎ sǎo→扫, tí gāo→高).',
          'Câu 66–70 (Đặt câu): áp dụng nguyên tắc “An toàn – Đúng cấu trúc – Không ham câu dài”. Câu dài 8–14 chữ Hán, đủ Chủ ngữ + Trạng ngữ + Động từ + Tân ngữ là đạt điểm tối đa!',
          'Nếu cho từ ngữ pháp (把, 被, 除了, 只要, 越…越…), viết đúng khung mẫu chuẩn để không bị trừ điểm kết cấu.',
        ],
        examRoomTip: 'Thà dùng từ vựng HSK 1–2 chắc chắn 100% đúng chữ Hán để ghép cùng từ khóa, còn hơn viết từ khó rồi sai nét/sai từ loại!',
      },
      {
        skill: '口语 · Bài thi Nói HSK cấp 3 (Bắt buộc · 15 câu · 15 phút)',
        examSpec: '8 nghe nhắc lại (10s) + 5 nhìn tranh nói (15s) + 2 trả lời câu hỏi (nói 1,5p/câu) · Đạt ≥ 60/100',
        method: [
          'Phần 1 (Nghe nhắc lại): tập trung nắm khung Chủ ngữ + Động từ + Tân ngữ, đừng cố dịch sang tiếng Việt, nhắc lại liền mạch rõ thanh điệu.',
          'Phần 2 (Nhìn tranh): dùng công thức 1 câu chuẩn “Ai + đang ở đâu + làm gì + cảm xúc thế nào” (vd: 两个小朋友正在公园的草地上开心地踢足球。).',
          'Phần 3 (Trả lời câu hỏi): tận dụng 3 phút chuẩn bị ghi 3 gạch đầu dòng: Mở ý → 2 lý do/ví dụ (首先…其次…) → Kết câu; nói đủ ~1 phút 20 giây.',
        ],
        examRoomTip: 'Lúc nói không im lặng quá lâu — nếu bí ý hãy dùng cụm câu chuyển như 「另外，我觉得……」「比如说……」 để giữ mạch trôi chảy!',
      },
    ],
    pitfalls: [
      {
        mistake: 'Nhầm 「只要……就……」 với 「只有……才……」',
        example: 'Viết “只要努力，才成功” (Sai cặp liên từ!)',
        fix: 'Ghi chết 2 cặp: 「只要……，就……」(Chỉ cần... là — điều kiện đủ) và 「只有……，才……」(Chỉ có... mới — điều kiện duy nhất).',
      },
      {
        mistake: 'Thiếu thành phần sau động từ trong câu chữ 「把」',
        example: 'Viết “我把书放” hoặc “我把房间打扫” (Sai cụt câu!)',
        fix: 'Động từ trong câu 把 KHÔNG được đứng trơ trọi một mình — luôn phải có bổ ngữ kết quả/xu hướng hoặc 了 đi kèm: 「把书放进书包里」, 「把房间打扫干净了」.',
      },
      {
        mistake: 'Nhầm đơn vị 1 斤 = 1 kg như tiếng Việt',
        example: 'Nghe “二十块一公斤，买两斤十八块” rồi nhân đôi thành 36 tệ (Bị dính bẫy!)',
        fix: 'Ở Trung Quốc: 1 斤 (jīn) = 500g = 0,5 kg; 2 斤 = 1 公斤 (gōngjīn) = 1 kg!',
      },
    ],
    readinessChecklist: [
      { id: 'h3-1', text: 'Nhận đọc thành thạo ≥ 900/1.000 từ tích lũy HSK 1–3 hoàn toàn KHÔNG cần Pinyin' },
      { id: 'h3-2', text: 'Viết tay/gõ chuẩn không nhầm chữ cho 250 chữ viết bắt buộc HSK 2–3' },
      { id: 'h3-3', text: 'Đặt câu tự nhiên không lỗi với 把, 被, 除了, 只要…就, 只有…才, 越…越…' },
      { id: 'h3-4', text: 'Đọc 20 bài khóa HSK 3 ở tốc độ tự nhiên và trả lời đúng ≥ 90% câu hỏi' },
      { id: 'h3-5', text: 'Đạt ≥ 225/300 điểm ở cả 2 bộ đề sát thật HSK 3 (dư thời gian kiểm tra lại ≥ 5 phút)' },
      { id: 'h3-6', text: 'Tự nói trôi chảy ít nhất 1 phút cho 5 chủ đề quen thuộc (gia đình, công việc, sở thích, du lịch, học tập)' },
    ],
  },

  4: {
    level: 4,
    badge: 'Trung cấp 1 · Nghe 1 lần & Viết đoạn ≥ 80 chữ',
    tagline: 'Bứt phá lên mốc 2.000 từ vựng (thêm 1.000 từ mới), đọc báo/tản văn trung cấp, nghe 1 lần và viết đoạn văn mạch lạc.',
    targetOutcome:
      'Đọc hiểu trôi chảy bài báo, câu chuyện xã hội – công sở – văn hóa; nghe kịp tốc độ thực tế chỉ 1 lần phát; viết được đoạn văn ≥ 80–120 chữ Hán giàu lập luận và đáp ứng tiêu chuẩn du học/làm việc doanh nghiệp Trung Quốc.',
    totalStudyHours: 210,
    stats: {
      lessons: 25,
      newVocab: 1000,
      cumulativeVocab: 2000,
      grammar: 76,
      charsSpec: '+150 chữ viết tay mới (tích lũy 400 viết / 1.096 đọc)',
      examFormat: '70 câu · 80 phút (Nghe 32 + Đọc 32 + Viết 6)',
      passMark: '≥ 180 / 300 điểm (Nói ≥ 60/100)',
      pinyinRule: '100% THUẦN CHỮ HÁN (không có Pinyin ở bất kỳ phần nào)',
      speakingRule: 'BẮT BUỘC thi kèm Nói cấp 4 (5 câu · 20 phút)',
    },
    dailyRatio: { vocabSrs: 25, grammar: 15, charsWriting: 25, readingListening: 35 },
    phases: [
      {
        code: 'Chặng 1',
        title: 'Giao tiếp, Tâm lý, Thời gian & Giáo dục đại học',
        lessonsRange: 'Bài 1–6 (HSK 4 · 240 từ mới)',
        baseHours: 45,
        focus: [
          'Làm chủ phó từ ngữ khí trung cấp cực hay gặp trong đề Nghe/Đọc: 难道, 竟然, 反而, 究竟, 未必, 却, 几乎.',
          'Phân biệt sắc bén cặp giới từ văn viết: 对于 vs 关于, 根据, 作为, 替, 自……以来.',
          'Tăng tốc Flashcard lên 20–25 từ mới/ngày kết hợp ôn thẻ cũ đều đặn (tuyệt đối không để nợ SRS quá 100 thẻ).',
        ],
        practiceTasks: [
          'Học Bài 1–6, mỗi bài làm trọn bộ 4 tab (Từ vựng, Ngữ pháp, Chữ Hán, Bài khóa 401–406).',
          'Bắt đầu tập nghe “1 lần duy nhất” với bài khóa (tắt Pinyin, nghe 1 lần rồi tóm tắt 3 ý chính bằng lời mình).',
        ],
        ctaLabel: 'Bắt đầu HSK 4 · Bài 1',
        ctaTo: '/lessons',
      },
      {
        code: 'Chặng 2',
        title: 'Công sở, Kinh doanh, Tiêu dùng, Ẩm thực & Du lịch',
        lessonsRange: 'Bài 7–12 (HSK 4 · 240 từ mới)',
        baseHours: 45,
        focus: [
          'Liên từ văn viết nâng cấp bài luận: 并, 以及, 此外, 从而, 而是, 看来, 说不定, 一般来说.',
          'Nắm nghĩa mở rộng bổ ngữ khả năng (来得及/来不及), cấu trúc 在……方面, 由……组成, và câu bị động không dấu hiệu.',
          'Thuộc lòng mẹo tính giảm giá kiểu Trung Quốc: 打六折 = trả 60% (giảm 40%), 打八五折 = trả 85%!',
        ],
        practiceTasks: [
          'Học Bài 7–12; mỗi tuần tự viết 1 đoạn văn ngắn 80–100 chữ về chủ đề bài học (mua sắm, chuyến đi, ẩm thực).',
          'Luyện 2 bài Cloze + Ngữ pháp HSK 4 trên mục Luyện nhanh.',
        ],
        ctaLabel: 'Luyện nhanh HSK 4',
        ctaTo: '/practice',
      },
      {
        code: 'Chặng 3',
        title: 'Sức khỏe, Môi trường, Công nghệ, Truyền thông & Xã hội',
        lessonsRange: 'Bài 13–19 (HSK 4 · 280 từ mới)',
        baseHours: 50,
        focus: [
          'Làm chủ trọn bộ câu phức lập luận (vũ khí ăn điểm Đọc Phần 4 & Viết Câu 70): 不是…而是…, 既…又…, 首先…其次…, 于是, 甚至, 然而, 否则, 假如, 万一, 不管/无论…都…, 既然…就…, 可见, 哪怕…也…',
          'Nghĩa mở rộng của bổ ngữ xu hướng (停不下来, 想起来, 听起来, 坚持下去).',
          'Nâng tốc độ đọc hiểu đoạn dài 150–250 chữ trong 1–1,5 phút.',
        ],
        practiceTasks: [
          'Học Bài 13–19 (chặng có nhiều bài đọc xã hội giống đề thi thật nhất!).',
          'Hoàn thiện đủ 150 chữ viết tay mới của HSK 4 trên mục Chữ Hán.',
        ],
        ctaLabel: 'Ôn 76 Ngữ pháp HSK 4',
        ctaTo: '/grammar',
      },
      {
        code: 'Chặng 4',
        title: 'Số liệu, Khẩu ngữ bản xứ & Nước rút Đề 70 câu (Nghe 1 lần + Luận 80 chữ)',
        lessonsRange: 'Bài 20–25 + 3–4 tuần luyện đề',
        baseHours: 70,
        focus: [
          'Số thập phân, phân số (三分之一), phần trăm (百分之六十), bội số (两倍), ước lượng (一百来家).',
          'Nhấn mạnh cực điểm (连…都…, Phủ định kép, 一 + Lượng + 也/都 + 不/没) và khẩu ngữ tự nhiên (不X白不X, X是X Y是Y, X就是了).',
          'Luyện thuần thục bộ khung viết đoạn văn 80–120 chữ cho 5 nhóm chủ đề kinh điển: Du lịch, Thói quen tốt, Công việc lý tưởng, Người ảnh hưởng nhất, Công nghệ & Đời sống.',
        ],
        practiceTasks: [
          'Làm Mã đề 01 và Mã đề 02 HSK 4 (70 câu / 80 phút) ở chế độ CHUẨN PHÒNG THI (nghe đúng 1 lần!).',
          'Rèn bài Nói cấp 4: tập nghe 1 đoạn ngắn 50–70 chữ rồi kể lại bằng lời của mình trong 40 giây (Phần 1 Nói HSK 4).',
        ],
        ctaLabel: 'Vào phòng thi HSK 4',
        ctaTo: '/exams',
      },
    ],
    skillStrategies: [
      {
        skill: '听力 · Nghe hiểu (32 câu · 20 phút — CHỈ NGHE 1 LẦN!)',
        examSpec: 'Phần 1 (14 câu hội thoại ngắn) + Phần 2 (18 câu hội thoại dài/đoạn văn) · 4 đáp án A/B/C/D',
        method: [
          'SỐNG CÒN: Không chờ nghe xong mới đọc đáp án! Phải đọc lướt 4 đáp án TRƯỚC khi audio bắt đầu; chú ý các cụm khác nhau giữa A/B/C/D.',
          'Nghe xong câu nào chốt khoanh câu đó ngay — lỡ bỏ sót 1 câu lập tức bỏ qua để không mất luôn 2–3 câu kế tiếp.',
          'Với nhóm 2 câu hỏi chung 1 đoạn văn dài (Phần 2), ghi nhớ trình tự thông tin: câu đầu thường hỏi định nghĩa/vị trí (đoạn đầu bài nghe), câu sau hỏi mục đích/kết quả (đoạn cuối bài nghe).',
        ],
        examRoomTip: 'Khi luyện trên web, hãy giữ nguyên khóa 1 lần nghe cho lần làm đầu; chỉ sau khi nộp bài mới đọc Transcript và nghe lại những đoạn bị vấp.',
      },
      {
        skill: '阅读 · Đọc hiểu (32 câu · 30 phút — Cực sát giờ!)',
        examSpec: 'P1 Điền câu (5) + P2 Điền hội thoại (5) + P3 Đọc đoạn (15) + P4 Điền câu vào đoạn (7)',
        method: [
          'Phân bổ thời gian chuẩn: Phần 1+2 (10 câu bảng 6 từ) tối đa 7 phút; Phần 3 (15 câu đọc đoạn) 15 phút; Phần 4 (7 câu điền câu vào đoạn) 8 phút.',
          'Phần 1 & 2 (Bảng 6 từ cho 5 câu): phân loại từ loại của 6 từ trong bảng (Động từ / Tính từ / Phó từ / Liên từ) → điền câu chắc chắn trước để loại trừ dần (nhớ luôn dư 1 từ gây nhiễu!).',
          'Phần 4 (MỚI Ở HSK 3.0 — Điền câu vào đoạn văn): đọc cực kỹ 1 câu NGAY TRƯỚC và 1 câu NGAY SAU chỗ trống! Chú ý từ nối (然而/于是/因此/相反) và đại từ thay thế (这种做法 / 这些习惯).',
        ],
        examRoomTip: 'Trong Phần 3, đọc câu hỏi trước để biết có chữ 「没有提到 / 不符合」(KHÔNG nhắc tới / KHÔNG đúng) hay không — cực dễ mất điểm oan vì đọc vội!',
      },
      {
        skill: '书写 · Viết (6 câu · 25 phút — Đoạn văn ≥ 80 chữ chiếm 50% điểm Viết!)',
        examSpec: '5 câu đặt câu theo tranh/tình huống (10 phút) + 1 đoạn văn ≥ 80 chữ Hán (15 phút)',
        method: [
          '5 câu đặt câu (Câu 65–69): làm gọn trong 8–10 phút, đảm bảo dùng đúng từ khóa + đúng ngữ pháp, dài 10–18 chữ Hán là tối ưu.',
          'Câu 70 (Viết đoạn ≥ 80 chữ — nên viết khoảng 100–130 chữ để an toàn tuyệt đối): áp dụng công thức 3 bước:',
          '① Mở bài (1–2 câu): Nêu thẳng chủ đề/bối cảnh (去年夏天，我和…… / 在日常生活中，……).',
          '② Thân bài (3–4 câu): Kể chi tiết/lập luận bằng ít nhất 2 cặp liên từ HSK 4 (虽然…但是… / 不仅…而且… / 首先…其次… / 于是…).',
          '③ Kết bài (1–2 câu): Rút ra cảm nhận, bài học hoặc lời khuyên (这次经历让我深深感受到…… / 因此，我认为……).',
        ],
        examRoomTip: 'Viết dưới 80 chữ sẽ bị trừ điểm rất nặng; bộ đếm chữ Hán trực tiếp trên web giúp bạn căn chuẩn độ dài trước khi nộp bài!',
      },
      {
        skill: '口语 · Bài thi Nói HSK cấp 4 (Bắt buộc · 5 câu · 20 phút)',
        examSpec: '2 nghe kể lại (40s/câu) + 1 nhìn tranh nói (2 phút) + 2 trả lời câu hỏi (2 phút/câu) · Đạt ≥ 60/100',
        method: [
          'Phần 1 (Nghe kể lại): khác HSK 3, KHÔNG cần học thuộc từng chữ! Ghi nhanh 5–6 từ khóa (Ai – Ở đâu – Chuyện gì – Kết quả) rồi kể lại bằng câu của riêng mình.',
          'Phần 2 & 3 (Nói 2 phút): tận dụng 3–3,5 phút chuẩn bị lập dàn ý 4 ý (Mở đầu + Ý 1 + Ý 2 + Ví dụ bản thân + Kết luận) để nói đủ và mạch lạc.',
        ],
        examRoomTip: 'Tập tóm tắt lại mỗi bài khóa HSK 4 trên web thành 4–5 câu nói sau khi đọc xong — đó chính là bài luyện hoàn hảo nhất cho HSK Nói cấp 4!',
      },
    ],
    pitfalls: [
      {
        mistake: 'Tính ngược phần trăm giảm giá 「打折 (dǎzhé)」',
        example: 'Nghe “原价 1200，打六折” rồi tính giảm 60% còn 480 tệ (Sai kinh điển!)',
        fix: 'Ở Trung Quốc con số sau 「打」 là phần TIỀN PHẢI TRẢ: 打六折 = trả 60% (= 720 tệ); 打八折 = trả 80% (giảm 20%); 打七五折 = trả 75%!',
      },
      {
        mistake: 'Dùng lẫn 「对于」 và 「关于」',
        example: 'Viết “关于这个问题，我不同意” khi đặt sau chủ ngữ “我关于这个问题…” (Sai!)',
        fix: '「关于」 chỉ đứng ĐẦU CÂU (trước chủ ngữ) hoặc làm định ngữ (关于历史的书); 「对于」 đứng được cả trước và sau chủ ngữ để nêu thái độ/quan điểm.',
      },
      {
        mistake: 'Đặt phó từ 「却 (què)」 trước chủ ngữ',
        example: 'Viết “虽然很累，却他坚持跑完了” (Sai vị trí!)',
        fix: '「却」 là PHÓ TỪ nên luôn phải đứng SAU chủ ngữ, TRƯỚC động từ: 「虽然很累，他却坚持跑完了」. (Muốn đứng trước chủ ngữ phải dùng liên từ 「但是 / 然而」).',
      },
    ],
    readinessChecklist: [
      { id: 'h4-1', text: 'Nhận đọc thành thạo ≥ 1.800/2.000 từ tích lũy HSK 1–4 hoàn toàn không Pinyin' },
      { id: 'h4-2', text: 'Sử dụng trôi chảy bộ liên từ HSK 4 (然而, 否则, 既然…就, 不仅…而且, 无论…都, 首先…其次, 于是)' },
      { id: 'h4-3', text: 'Nghe hiểu được ≥ 75% câu hỏi trong chế độ NGHE ĐÚNG 1 LẦN' },
      { id: 'h4-4', text: 'Hoàn thành phần Đọc 32 câu trong ≤ 28 phút (đặc biệt dạng điền câu vào đoạn văn)' },
      { id: 'h4-5', text: 'Tự viết được đoạn văn 100–130 chữ Hán trong 15 phút cho các chủ đề quen thuộc' },
      { id: 'h4-6', text: 'Đạt ≥ 220/300 điểm ở cả 2 bộ đề sát thật HSK 4 và luyện thành thạo kể lại nội dung nghe (Nói cấp 4)' },
    ],
  },
};

export const WEEKLY_TEMPLATE = [
  {
    day: 'Thứ 2',
    tag: 'Bài mới (Phần 1)',
    tasks: '10p ôn Flashcard SRS → 20p học Từ vựng bài mới → 15p học Ngữ pháp + làm bài tập nhanh → 15p tập Chữ Hán trên ô 米字格.',
  },
  {
    day: 'Thứ 3',
    tag: 'Bài khóa & Nói',
    tasks: '10p ôn Flashcard SRS → 20p đọc Bài khóa theo 3 lượt (ẩn Pinyin → bật cụm 3–4 đoạn → Shadowing 0.74x/0.9x) → 15p Kiểm tra cuối bài (12 câu) → 10p tự tóm tắt lại bài khóa bằng miệng.',
  },
  {
    day: 'Thứ 4',
    tag: 'Bài mới (Phần 1)',
    tasks: '10p ôn Flashcard SRS → 20p Từ vựng bài kế tiếp → 15p Ngữ pháp + ghi chú cá nhân → 15p Chữ Hán.',
  },
  {
    day: 'Thứ 5',
    tag: 'Bài khóa & Nói',
    tasks: '10p ôn Flashcard SRS → 20p đọc & nghe Bài khóa → 15p Kiểm tra cuối bài → 15p Luyện nhanh Nghe hiểu hoặc Điền từ Cloze.',
  },
  {
    day: 'Thứ 6',
    tag: 'Củng cố kỹ năng yếu',
    tasks: '15p vét sạch thẻ Flashcard “Quên/Khó” → 20p tập viết tay/gõ chữ Hán (HSK 2–4) hoặc viết 1 đoạn ngắn 80–100 chữ (HSK 4) → 20p luyện Ngữ pháp & Sổ tay từ đánh dấu.',
  },
  {
    day: 'Thứ 7',
    tag: 'Tổng ôn & Làm đề',
    tasks: 'Làm 1 đề thi thử nhanh (30 câu) hoặc 1 phần của Đề thi sát thật HSK 3.0 → Chữa kỹ toàn bộ câu sai + nghe lại Transcript.',
  },
  {
    day: 'Chủ nhật',
    tag: 'Học nhẹ & Giải trí tiếng Trung',
    tasks: 'Chỉ ôn Flashcard đến hạn (10p) + xem 1 tập phim/vlog/podcast tiếng Trung yêu thích để giữ hứng thú lâu dài, tránh quá tải!',
  },
];

export const FOUR_WEEK_EXAM_SPRINT = [
  {
    week: 'Tuần 1 · Rà soát & Lấp lỗ hổng',
    goal: 'Quét sạch từ vựng “Chưa thuộc”, hệ thống lại toàn bộ điểm ngữ pháp trọng tâm của cấp đang thi.',
    steps: [
      'Vào mục Từ vựng → lọc cấp độ mục tiêu và trạng thái “Đang học / Chưa học” để ôn tập trung.',
      'Ôn kỹ danh sách lỗi sai người Việt hay gặp (đặc biệt 的/地/得, 比, 把, 只要/只有, 打折, 斤/公斤).',
      'Với HSK 2–4: rà soát toàn bộ chữ bắt buộc viết tay ở mục Chữ Hán.',
    ],
  },
  {
    week: 'Tuần 2 · Luyện từng kỹ năng có bấm giờ',
    goal: 'Tăng tốc độ đọc thuần chữ Hán và rèn phản xạ nghe bắt từ khóa đúng nhịp thi thật.',
    steps: [
      'Mỗi ngày làm 1 phiên Luyện Nghe hiểu + 1 phiên Đọc hiểu / Điền từ Cloze ở mục Luyện nhanh.',
      'Với HSK 3–4: tập viết 5 câu ngắn + 1 đoạn văn 80–120 chữ cách ngày, đối chiếu với bài mẫu.',
      'Luyện đọc lại các bài khóa ở chế độ ẩn Pinyin để không bị chững nhịp khi nhìn văn bản dài.',
    ],
  },
  {
    week: 'Tuần 3 · Thực chiến Full Đề sát thật',
    goal: 'Làm quen thể lực ngồi tập trung liên tục 35–80 phút và kiểm soát đồng hồ từng phần.',
    steps: [
      'Làm trọn vẹn Mã đề 01 (đầu tuần) và Mã đề 02 (cuối tuần) ở mục Đề thi sát thật 3.0 — tuân thủ tuyệt đối thời gian và số lần nghe chuẩn.',
      'Lập “Nhật ký lỗi sai”: ghi rõ mỗi câu sai là do không biết từ, nghe nhầm bẫy hay thiếu thời gian.',
      'Với HSK 3–4: luyện ghi âm bài thi Nói theo đúng thời gian chuẩn bị và thời gian nói chuẩn CTI.',
    ],
  },
  {
    week: 'Tuần 4 · Chốt phong độ & Giữ sức khỏe',
    goal: 'Không nhồi kiến thức mới — chỉ ôn sổ lỗi sai, bài mẫu Viết/Nói và giữ đầu óc minh mẫn.',
    steps: [
      'Làm lại các câu đã từng sai và ôn 20–30 thẻ Flashcard khó nhất mỗi ngày.',
      'Học thuộc 3–4 khung câu nối đa năng cho phần Viết và Nói (首先…其次…, 不仅…而且…, 虽然…但是…, 因此…).',
      'Trước ngày thi 1 ngày: kiểm tra giấy tờ/tài khoản thi, ngủ đủ 7–8 tiếng — tuyệt đối không thức đêm nhồi từ!',
    ],
  },
];
