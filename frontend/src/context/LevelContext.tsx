import React, { createContext, useContext, useEffect, useState } from 'react';

export type HskLevel = 1 | 2 | 3 | 4;

export interface HskLevelMeta {
  level: HskLevel;
  label: string;
  shortLabel: string;
  name: string;
  lessons: number;
  vocab: number;
  grammar: number;
  charsRead: number;
  charsWrite: number;
  mockMinutes: number;
  summary: string;
}

export const HSK_LEVELS: HskLevel[] = [1, 2, 3, 4];

export const HSK_LEVEL_META: Record<HskLevel, HskLevelMeta> = {
  1: {
    level: 1,
    label: 'HSK 1',
    shortLabel: 'HSK 1',
    name: 'Sơ cấp 1 · Nhập môn',
    lessons: 12,
    vocab: 300,
    grammar: 48,
    charsRead: 246,
    charsWrite: 0,
    mockMinutes: 20,
    summary: 'Giao tiếp cơ bản hằng ngày, cấu trúc câu nền tảng và 246 chữ Hán nhận đọc chuẩn 3.0.',
  },
  2: {
    level: 2,
    label: 'HSK 2',
    shortLabel: 'HSK 2',
    name: 'Sơ cấp 2 · Nền tảng',
    lessons: 10,
    vocab: 200,
    grammar: 81,
    charsRead: 125,
    charsWrite: 100,
    mockMinutes: 25,
    summary: 'Mở rộng diễn đạt sinh hoạt, bổ ngữ kết quả và 100 chữ Hán bắt buộc viết tay đầu tiên.',
  },
  3: {
    level: 3,
    label: 'HSK 3',
    shortLabel: 'HSK 3',
    name: 'Sơ-Trung cấp · Bản lề',
    lessons: 20,
    vocab: 500,
    grammar: 81,
    charsRead: 284,
    charsWrite: 150,
    mockMinutes: 25,
    summary: 'Câu chữ 把/被, bổ ngữ xu hướng, chủ đề hiện đại và 150 chữ Hán viết tay trọng tâm.',
  },
  4: {
    level: 4,
    label: 'HSK 4',
    shortLabel: 'HSK 4',
    name: 'Trung cấp · Thảo luận',
    lessons: 25,
    vocab: 1000,
    grammar: 76,
    charsRead: 441,
    charsWrite: 150,
    mockMinutes: 30,
    summary: '1.000 từ vựng trung cấp, 76 mẫu câu liên từ nâng cao và 150 chữ viết tay cho học thuật & công sở.',
  },
};

/**
 * Converts internal lesson ID (101..112 for L1, 201..210 for L2, 1..20 for L3, 401..425 for L4)
 * into its human-readable 1-based lesson number within its level.
 */
export function getLessonOrderFromId(lessonId: number | null | undefined): { level: HskLevel; order: number } | null {
  if (!lessonId || lessonId <= 0) return null;
  if (lessonId >= 1 && lessonId <= 20) return { level: 3, order: lessonId };
  if (lessonId >= 101 && lessonId <= 199) return { level: 1, order: lessonId - 100 };
  if (lessonId >= 201 && lessonId <= 299) return { level: 2, order: lessonId - 200 };
  if (lessonId >= 401 && lessonId <= 499) return { level: 4, order: lessonId - 400 };
  return null;
}

export function formatLessonBadge(lessonId: number | null | undefined, showLevel = false): string {
  const info = getLessonOrderFromId(lessonId);
  if (!info) return lessonId ? `Bài ${lessonId}` : '';
  return showLevel ? `HSK ${info.level} · Bài ${info.order}` : `Bài ${info.order}`;
}

interface LevelContextValue {
  activeLevel: HskLevel;
  setActiveLevel: (level: HskLevel) => void;
  meta: HskLevelMeta;
}

const LevelContext = createContext<LevelContextValue | null>(null);

export function LevelProvider({ children }: { children: React.ReactNode }) {
  const [activeLevel, setActiveLevelState] = useState<HskLevel>(() => {
    const saved = Number(localStorage.getItem('hsk_active_level'));
    return saved === 1 || saved === 2 || saved === 3 || saved === 4 ? saved : 3;
  });

  useEffect(() => {
    localStorage.setItem('hsk_active_level', String(activeLevel));
  }, [activeLevel]);

  const setActiveLevel = (lv: HskLevel) => {
    setActiveLevelState(lv);
  };

  return (
    <LevelContext.Provider value={{ activeLevel, setActiveLevel, meta: HSK_LEVEL_META[activeLevel] }}>
      {children}
    </LevelContext.Provider>
  );
}

export function useLevel() {
  const ctx = useContext(LevelContext);
  if (!ctx) throw new Error('useLevel must be used inside LevelProvider');
  return ctx;
}
