import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RotateCcw, Volume2, CheckCircle2, Sparkles } from 'lucide-react';
import { apiRequest } from '../api/client';
import type { FlashcardItem, LessonSummary } from '../types';
import { useAuth } from '../context/AuthContext';
import { formatLessonBadge, useLevel, type HskLevel } from '../context/LevelContext';
import { AudioButton } from '../components/AudioButton';
import { ToneText } from '../components/ToneText';
import { speakChinese } from '../utils/speech';

interface DueResponse {
  cards: FlashcardItem[];
  counts: { due: number; newAvailable: number; totalSession: number; reviewAhead?: boolean };
}

interface FlashcardStats {
  level?: string;
  due: number;
  learning: number;
  mastered: number;
  unseen?: number;
  unseenL3: number;
}

type FlashcardLevelFilter = '1' | '2' | '3' | '4' | 'all';

export function FlashcardsPage() {
  const { user, openAuthModal } = useAuth();
  const userUid = user?.uid ?? null;
  const { activeLevel, setActiveLevel } = useLevel();
  const [searchParams] = useSearchParams();

  const initialLesson = searchParams.get('lesson') || '';
  const initialLevelParam = searchParams.get('level');
  const [level, setLevel] = useState<FlashcardLevelFilter>(() => {
    if (initialLevelParam && ['1', '2', '3', '4', 'all'].includes(initialLevelParam)) {
      return initialLevelParam as FlashcardLevelFilter;
    }
    return String(activeLevel) as FlashcardLevelFilter;
  });
  const [lessonId, setLessonId] = useState(initialLesson);
  const [lessonsList, setLessonsList] = useState<LessonSummary[]>([]);
  const [deckMode, setDeckMode] = useState<'mixed' | 'due' | 'new' | 'bookmarked'>('mixed');

  const [showPinyinFront, setShowPinyinFront] = useState(false);
  const [clozeFront, setClozeFront] = useState(false);
  const [autoAudio, setAutoAudio] = useState(false);

  const [cards, setCards] = useState<FlashcardItem[]>([]);
  const [stats, setStats] = useState<FlashcardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [sessionDone, setSessionDone] = useState(false);
  const [sessionLog, setSessionLog] = useState<{ total: number; good: number; again: number }>({
    total: 0,
    good: 0,
    again: 0,
  });

  useEffect(() => {
    if (!searchParams.get('lesson')) {
      setLevel(String(activeLevel) as FlashcardLevelFilter);
      setLessonId('');
    }
  }, [activeLevel, searchParams]);

  useEffect(() => {
    const query = level === 'all' ? '/lessons' : `/lessons?level=${level}`;
    apiRequest<{ lessons: LessonSummary[] }>(query)
      .then((res) => setLessonsList(res.lessons))
      .catch(() => setLessonsList([]));
  }, [level]);

  const loadDeck = useCallback(async () => {
    setLoading(true);
    setIndex(0);
    setFlipped(false);
    setSessionDone(false);
    setSessionLog({ total: 0, good: 0, again: 0 });
    try {
      const params = new URLSearchParams({ level, deck: deckMode, limit: '20' });
      if (lessonId) params.set('lessonId', lessonId);
      const [deckRes, statsRes] = await Promise.all([
        apiRequest<DueResponse>(`/flashcards/due?${params.toString()}`),
        apiRequest<FlashcardStats>(`/flashcards/stats?level=${level}`),
      ]);
      setCards(deckRes.cards);
      setStats(statsRes);
    } finally {
      setLoading(false);
    }
  }, [level, lessonId, deckMode, userUid]);

  useEffect(() => {
    loadDeck();
  }, [loadDeck]);

  const currentCard = cards[index] || null;

  useEffect(() => {
    if (autoAudio && currentCard && !sessionDone) {
      speakChinese(currentCard.hanzi, 0.9);
    }
  }, [index, autoAudio, currentCard, sessionDone]);

  const handleRate = useCallback(
    async (rating: 0 | 1 | 2 | 3) => {
      if (!currentCard) return;

      if (userUid) {
        apiRequest('/flashcards/review', {
          method: 'POST',
          body: { vocabId: currentCard.id, rating },
        }).catch(() => {});
      }

      setSessionLog((prev) => ({
        total: prev.total + 1,
        good: prev.good + (rating >= 2 ? 1 : 0),
        again: prev.again + (rating === 0 ? 1 : 0),
      }));

      // If "Again", push card back near the end of current session for reinforcement
      if (rating === 0) {
        setCards((prev) => [...prev, currentCard]);
      }

      if (index + 1 >= cards.length && rating !== 0) {
        setSessionDone(true);
        setFlipped(false);
      } else {
        setIndex((i) => i + 1);
        setFlipped(false);
      }
    },
    [currentCard, index, cards.length, userUid]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (!currentCard || sessionDone) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((v) => !v);
      } else if (e.key.toLowerCase() === 'r') {
        speakChinese(currentCard.hanzi, 0.9);
      } else if (flipped && ['1', '2', '3', '4'].includes(e.key)) {
        const rating = (Number(e.key) - 1) as 0 | 1 | 2 | 3;
        handleRate(rating);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentCard, flipped, sessionDone, handleRate]);

  const progressPct = cards.length > 0 ? Math.round((Math.min(index, cards.length) / cards.length) * 100) : 0;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Flashcard SRS (Thuật toán SM-2)</h1>
          <p className="page-subtitle">
            Ôn tập ngắt quãng thông minh cho trọn bộ 2.000 từ HSK 1–4. Phím tắt: <span className="mono">Space</span> lật thẻ,{' '}
            <span className="mono">1–4</span> đánh giá, <span className="mono">R</span> nghe phát âm.
          </p>
        </div>
        {stats && (
          <div className="chip-row">
            <span className="badge badge-primary">Đến hạn: {stats.due}</span>
            <span className="badge badge-ochre">Đang ôn: {stats.learning}</span>
            <span className="badge badge-jade">Đã thuộc: {stats.mastered}</span>
          </div>
        )}
      </div>

      {/* Deck & Options Toolbar */}
      <div className="surface surface-pad" style={{ marginBottom: 22, padding: '16px 20px' }}>
        <div className="filter-bar" style={{ marginBottom: 10 }}>
          <select
            id="fc-level-select"
            className="select"
            style={{ width: 'auto', minWidth: 185 }}
            value={level}
            onChange={(e) => {
              const nextLv = e.target.value as FlashcardLevelFilter;
              setLessonId('');
              setLevel(nextLv);
              if (nextLv !== 'all') setActiveLevel(Number(nextLv) as HskLevel);
            }}
          >
            <option value="1">HSK 1 (300 từ)</option>
            <option value="2">HSK 2 (200 từ)</option>
            <option value="3">HSK 3 (500 từ)</option>
            <option value="4">HSK 4 (1.000 từ)</option>
            <option value="all">Tất cả HSK 1–4 (2.000 từ)</option>
          </select>

          <select
            id="fc-lesson-select"
            className="select"
            style={{ width: 'auto', minWidth: 210, maxWidth: 320 }}
            value={lessonId}
            onChange={(e) => setLessonId(e.target.value)}
          >
            <option value="">
              {level === 'all' ? 'Tất cả 67 bài HSK 1–4' : `Tất cả ${lessonsList.length} bài HSK ${level}`}
            </option>
            {lessonsList.map((l) => (
              <option key={l.id} value={String(l.id)}>
                {level === 'all' ? `HSK ${l.level} · ` : ''}Bài {l.order}: {l.title}
              </option>
            ))}
          </select>

          <select
            id="fc-deck-select"
            className="select"
            style={{ width: 'auto', minWidth: 165 }}
            value={deckMode}
            onChange={(e) => setDeckMode(e.target.value as 'mixed' | 'due' | 'new' | 'bookmarked')}
          >
            <option value="mixed">Đến hạn + Từ mới</option>
            <option value="due">Chỉ thẻ đến hạn</option>
            <option value="new">Chỉ từ chưa học</option>
            <option value="bookmarked">Từ đã lưu sổ tay</option>
          </select>

          <button type="button" className="btn btn-secondary btn-sm" onClick={loadDeck}>
            <RotateCcw size={14} />
            <span>Tải lại bộ thẻ</span>
          </button>
        </div>

        <div className="chip-row">
          <button
            type="button"
            className={`chip ${showPinyinFront ? 'active' : ''}`}
            onClick={() => setShowPinyinFront((v) => !v)}
          >
            Hiện Pinyin mặt trước
          </button>
          <button
            type="button"
            className={`chip ${clozeFront ? 'active' : ''}`}
            onClick={() => setClozeFront((v) => !v)}
          >
            Chế độ câu đục lỗ (Cloze)
          </button>
          <button
            type="button"
            className={`chip ${autoAudio ? 'active' : ''}`}
            onClick={() => setAutoAudio((v) => !v)}
          >
            <Volume2 size={14} /> Tự đọc phát âm
          </button>
        </div>
      </div>

      {!user && (
        <div
          className="surface"
          style={{
            padding: '12px 18px',
            marginBottom: 18,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            background: 'var(--bg-subtle)',
          }}
        >
          <span style={{ fontSize: '0.88rem' }}>
            Bạn đang ôn ở chế độ khách. Đăng nhập bằng Google để lưu lịch nhắc ôn SM-2 và chuỗi ngày học trên mọi thiết bị.
          </span>
          <button type="button" className="btn btn-primary btn-sm" onClick={openAuthModal}>
            Đăng nhập bằng Google
          </button>
        </div>
      )}

      {/* Main Flashcard Stage */}
      <div className="flashcard-stage">
        {loading ? (
          <div className="surface surface-pad" style={{ textAlign: 'center', padding: 60 }}>
            <p className="text-muted">Đang chuẩn bị bộ thẻ ôn tập...</p>
          </div>
        ) : sessionDone ? (
          <div className="surface surface-pad" style={{ textAlign: 'center', padding: '44px 28px' }}>
            <CheckCircle2 size={46} style={{ color: 'var(--accent-jade)', marginBottom: 12 }} />
            <h2>Hoàn thành phiên ôn Flashcard!</h2>
            <p className="text-muted" style={{ marginTop: 8 }}>
              Bạn đã hoàn tất <strong>{sessionLog.total}</strong> lượt thẻ ({sessionLog.good} lượt nhớ tốt,{' '}
              {sessionLog.again} lượt cần ôn lại).
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 22 }}>
              <button id="fc-restart-btn" type="button" className="btn btn-primary" onClick={loadDeck}>
                <Sparkles size={16} />
                <span>Học tiếp 20 thẻ mới</span>
              </button>
            </div>
          </div>
        ) : !currentCard ? (
          <div className="surface surface-pad" style={{ textAlign: 'center', padding: 48 }}>
            <p className="text-muted">Không có thẻ nào trong bộ lọc này (ví dụ: bạn chưa lưu từ nào vào sổ tay).</p>
            <button type="button" className="btn btn-secondary btn-sm" style={{ marginTop: 12 }} onClick={() => setDeckMode('mixed')}>
              Chuyển về bộ Đến hạn + Từ mới
            </button>
          </div>
        ) : (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, fontSize: '0.84rem' }}>
              <span className="text-muted">
                Thẻ <strong className="mono">{index + 1}</strong> / <strong className="mono">{cards.length}</strong>
              </span>
              <span className="badge badge-neutral">
                {currentCard.srs.repetitions > 0
                  ? `Đã ôn ${currentCard.srs.repetitions} lần · Chu kỳ ${currentCard.srs.intervalDays} ngày`
                  : 'Thẻ mới'}
              </span>
            </div>
            <div className="progress-track" style={{ marginBottom: 18 }}>
              <div className="progress-fill primary" style={{ width: `${progressPct}%` }} />
            </div>

            <div
              id="flashcard-active-card"
              className="flashcard-panel"
              onClick={() => setFlipped((v) => !v)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter') setFlipped((v) => !v);
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', gap: 6 }}>
                  <span className="badge badge-indigo">HSK {currentCard.level}</span>
                  {currentCard.pos && <span className="badge badge-neutral">{currentCard.pos}</span>}
                  {currentCard.lessonId && <span className="badge badge-neutral">{formatLessonBadge(currentCard.lessonId)}</span>}
                </div>
                <AudioButton text={currentCard.hanzi} />
              </div>

              <div style={{ margin: '18px 0' }}>
                {clozeFront && !flipped && currentCard.exampleCloze ? (
                  <>
                    <div className="text-muted" style={{ fontSize: '0.84rem', marginBottom: 10 }}>
                      Điền từ thích hợp vào câu sau:
                    </div>
                    <div className="hanzi-display" style={{ fontSize: '1.8rem', lineHeight: 1.45 }}>
                      {currentCard.exampleCloze}
                    </div>
                    <div className="text-subtle" style={{ fontSize: '0.9rem', marginTop: 10 }}>
                      {currentCard.exampleVi || currentCard.exampleEn}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flashcard-word">{currentCard.hanzi}</div>
                    {(showPinyinFront || flipped) && (
                      <ToneText pinyin={currentCard.pinyin} className="vocab-pinyin" />
                    )}
                  </>
                )}

                {flipped && (
                  <div style={{ marginTop: 22, paddingTop: 20, borderTop: '1px solid var(--border-subtle)', textAlign: 'left' }}>
                    <div style={{ fontSize: '1.15rem', fontWeight: 700, textAlign: 'center' }}>{currentCard.vi}</div>
                    {currentCard.en && (
                      <div className="text-muted" style={{ fontSize: '0.88rem', textAlign: 'center', marginTop: 4 }}>
                        {currentCard.en}
                      </div>
                    )}
                    {currentCard.exampleZh && (
                      <div
                        className="example-box"
                        style={{ marginTop: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div>
                          <div className="hanzi" style={{ fontSize: '1.02rem', fontWeight: 500 }}>
                            {currentCard.exampleZh}
                          </div>
                          {currentCard.examplePinyin && (
                            <ToneText pinyin={currentCard.examplePinyin} className="vocab-example-py" />
                          )}
                          {(currentCard.exampleVi || currentCard.exampleEn) && (
                            <div style={{ fontSize: '0.86rem', color: 'var(--ink-primary)', marginTop: 2 }}>
                              {currentCard.exampleVi || currentCard.exampleEn}
                            </div>
                          )}
                          {currentCard.exampleVi && currentCard.exampleEn && (
                            <div className="text-subtle" style={{ fontSize: '0.78rem', marginTop: 1 }}>
                              {currentCard.exampleEn}
                            </div>
                          )}
                        </div>
                        <AudioButton text={currentCard.exampleZh} />
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="text-subtle" style={{ fontSize: '0.82rem' }}>
                {flipped ? 'Chọn mức độ ghi nhớ bên dưới để lên lịch ôn SM-2' : 'Nhấn vào thẻ hoặc phím Space để xem nghĩa & ví dụ'}
              </div>
            </div>

            {flipped ? (
              <div className="srs-rating-grid">
                <button id="srs-rate-0" type="button" className="srs-btn again" onClick={() => handleRate(0)}>
                  <strong>1 · Quên</strong>
                  <span className="srs-btn-sub">Ôn lại ngay</span>
                </button>
                <button id="srs-rate-1" type="button" className="srs-btn hard" onClick={() => handleRate(1)}>
                  <strong>2 · Khó</strong>
                  <span className="srs-btn-sub">1–3 ngày</span>
                </button>
                <button id="srs-rate-2" type="button" className="srs-btn good" onClick={() => handleRate(2)}>
                  <strong>3 · Nhớ</strong>
                  <span className="srs-btn-sub">1–6+ ngày</span>
                </button>
                <button id="srs-rate-3" type="button" className="srs-btn easy" onClick={() => handleRate(3)}>
                  <strong>4 · Dễ</strong>
                  <span className="srs-btn-sub">4–10+ ngày</span>
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', justifyContent: 'center', marginTop: 18 }}>
                <button
                  id="fc-reveal-btn"
                  type="button"
                  className="btn btn-primary"
                  style={{ minWidth: 220 }}
                  onClick={() => setFlipped(true)}
                >
                  Lật thẻ xem đáp án
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
