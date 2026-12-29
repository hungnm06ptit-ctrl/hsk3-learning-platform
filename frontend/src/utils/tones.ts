const TONE_1 = /[āēīōūǖĀĒĪŌŪǕ]/;
const TONE_2 = /[áéíóúǘÁÉÍÓÚǗ]/;
const TONE_3 = /[ǎěǐǒǔǚǍĚǏǑǓǙ]/;
const TONE_4 = /[àèìòùǜÀÈÌÒÙǛ]/;

export function detectTone(syllable: string): 1 | 2 | 3 | 4 | 5 {
  if (TONE_1.test(syllable)) return 1;
  if (TONE_2.test(syllable)) return 2;
  if (TONE_3.test(syllable)) return 3;
  if (TONE_4.test(syllable)) return 4;
  return 5;
}

export function splitPinyinTokens(pinyin: string): Array<{ text: string; tone: 1 | 2 | 3 | 4 | 5 }> {
  if (!pinyin) return [];
  // Keep delimiters so compound pinyin renders identically with tone colors per syllable
  const parts = pinyin.split(/([\s'’\-/]+)/);
  return parts.map((part) => ({
    text: part,
    tone: /^[\s'’\-/]+$/.test(part) ? 5 : detectTone(part),
  }));
}

export const TOPIC_LABELS_VI: Record<string, string> = {
  grammar: 'Ngữ pháp & Hư từ',
  school: 'Học tập & Trường học',
  daily: 'Đời sống hằng ngày',
  place: 'Địa điểm & Không gian',
  time: 'Thời gian',
  family: 'Gia đình & Con người',
  food: 'Ẩm thực & Đồ uống',
  work: 'Công việc & Nghề nghiệp',
  shopping: 'Mua sắm',
  nature: 'Thiên nhiên & Môi trường',
  weather: 'Thời tiết & Bốn mùa',
  health: 'Sức khỏe & Y tế',
  travel: 'Du lịch & Giao thông',
  tech: 'Công nghệ',
  sports: 'Thể thao',
  culture: 'Văn hóa & Lễ hội',
  emotion: 'Cảm xúc & Tính cách',
  society: 'Xã hội',
  number: 'Số lượng & Đo lường',
  media: 'Truyền thông',
  business: 'Kinh doanh',
  science: 'Khoa học',
};

export const CHANGE_LABELS_VI: Record<string, { label: string; badgeClass: string }> = {
  new: { label: 'Mới ở HSK 3.0', badgeClass: 'badge-primary' },
  same: { label: 'Giữ nguyên HSK 3', badgeClass: 'badge-neutral' },
  level_down: { label: 'Hạ từ HSK 4–6', badgeClass: 'badge-indigo' },
  level_up: { label: 'Nâng từ HSK 1–2', badgeClass: 'badge-ochre' },
};
