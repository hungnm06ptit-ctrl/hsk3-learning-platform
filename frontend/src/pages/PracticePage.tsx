import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ClipboardCheck,
  Headphones,
  BookOpen,
  FileText,
  Shuffle,
  Clock,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Award,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import type { QuizQuestion } from '../types';
import { useAuth } from '../context/AuthContext';
import { AudioButton } from '../components/AudioButton';
import { ToneText } from '../components/ToneText';

interface QuizSession {
  mode: string;
  level: number;
  lessonId: number | null;
  timeLimitSeconds: number;
  totalQuestions: number;
  questions: QuizQuestion[];
}

interface GradedResult {
  attemptId: number | null;
  mode: string;
  totalQuestions: number;
  correctCount: number;
  scorePercent: number;
  passed: boolean;
  durationSeconds: number;
  sectionBreakdown: Array<{ section: string; total: number; correct: number; percent: number }>;
  graded: Array<{
    qid: string;
    type: string;
    section?: string;
    prompt: string;
    userAnswer: string;
    correctAnswer: string;
    explanation?: string;
    isCorrect: boolean;
  }>;
  saved: boolean;
}

interface AttemptHistory {
  id: number;
  mode: string;
  level: number;
  lessonId: number | null;
  totalQuestions: number;
  correctCount: number;
  scorePercent: number;
  durationSeconds: number;
  createdAt: string;
}

const PRACTICE_MODES = [
  {
    id: 'mock_exam',
    title: 'Đề thi thử chuẩn HSK 3.0',
    desc: '30 câu mô phỏng đầy đủ 4 kỹ năng: Nghe hiểu (8), Điền từ Cloze (8), Ngữ pháp (8) và Sắp xếp câu (6). Giới hạn 25 phút.',
    badge: 'Đề tổng hợp · 30 câu',
    icon: Award,
    primary: true,
  },
  {
    id: 'vocab',
    title: 'Trắc nghiệm Từ vựng',
    desc: 'Kiểm tra hai chiều Chữ Hán ↔ Nghĩa tiếng Việt kèm phát âm chuẩn Bắc Kinh.',
    badge: '10 câu',
    icon: FileText,
  },
  {
    id: 'cloze',
    title: 'Đọc hiểu · Điền từ Cloze',
    desc: 'Đọc câu ngữ cảnh chuẩn giáo trình 2025/2026 và chọn từ chính xác điền vào chỗ trống.',
    badge: '10 câu',
    icon: BookOpen,
  },
  {
    id: 'listening',
    title: 'Luyện Nghe hiểu HSK 3',
    desc: 'Nghe từ đơn hoặc câu thoại tiếng Trung (có chế độ đọc chậm 0.72x) và chọn đáp án đúng.',
    badge: '10 câu',
    icon: Headphones,
  },
  {
    id: 'grammar',
    title: 'Trắc nghiệm Ngữ pháp 3.0',
    desc: 'Ôn tập trọng tâm 81 điểm ngữ pháp HSK 3: câu chữ 把/被, bổ ngữ xu hướng, câu phức liên từ.',
    badge: '10 câu',
    icon: ClipboardCheck,
  },
  {
    id: 'reorder',
    title: 'Viết · Sắp xếp câu',
    desc: 'Ghép các cụm từ bị xáo trộn thành câu tiếng Trung hoàn chỉnh đúng trật tự ngữ pháp.',
    badge: '10 câu',
    icon: Shuffle,
  },
];

export function PracticePage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [level, setLevel] = useState<number>(3);
  const [lessonId, setLessonId] = useState<string>(searchParams.get('lesson') || '');
  const [questionCount, setQuestionCount] = useState<number>(10);

  const [session, setSession] = useState<QuizSession | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [reorderState, setReorderState] = useState<Record<string, number[]>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const [result, setResult] = useState<GradedResult | null>(null);
  const [history, setHistory] = useState<AttemptHistory[]>([]);
  const [loading, setLoading] = useState(false);

  const loadHistory = useCallback(() => {
    if (!user) {
      setHistory([]);
      return;
    }
    apiRequest<{ attempts: AttemptHistory[] }>('/quiz/history')
      .then((res) => setHistory(res.attempts))
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const startQuiz = useCallback(
    async (mode: string, customLesson?: string) => {
      setLoading(true);
      setResult(null);
      setAnswers({});
      setReorderState({});
      setCurrentIdx(0);
      setElapsedSeconds(0);
      try {
        const lid = customLesson !== undefined ? customLesson : lessonId;
        const data = await apiRequest<QuizSession>('/quiz/generate', {
          method: 'POST',
          body: {
            mode,
            level,
            lessonId: lid ? Number(lid) : null,
            count: mode === 'mock_exam' ? 30 : questionCount,
          },
        });
        setSession(data);
        setSecondsLeft(data.timeLimitSeconds);
      } finally {
        setLoading(false);
      }
    },
    [level, lessonId, questionCount]
  );

  // Auto-launch if navigated from LessonDetailPage with ?mode=lesson_test&lesson=X
  useEffect(() => {
    const qMode = searchParams.get('mode');
    const qLesson = searchParams.get('lesson') || '';
    if (qMode && !session && !result) {
      setLessonId(qLesson);
      startQuiz(qMode, qLesson);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, session, result, startQuiz, setSearchParams]);

  const handleSubmit = useCallback(async () => {
    if (!session) return;
    setLoading(true);
    try {
      const items = session.questions.map((q) => ({
        qid: q.qid,
        type: q.type,
        section: q.section,
        prompt: q.prompt,
        userAnswer: answers[q.qid] || '',
        correctAnswer: q.answer,
        explanation: q.explanation,
        vocabId: q.vocabId,
        grammarId: q.grammarId,
      }));
      const res = await apiRequest<GradedResult>('/quiz/submit', {
        method: 'POST',
        body: {
          mode: session.mode,
          level: session.level,
          lessonId: session.lessonId,
          durationSeconds: elapsedSeconds,
          items,
        },
      });
      setResult(res);
      setSession(null);
      loadHistory();
    } finally {
      setLoading(false);
    }
  }, [session, answers, elapsedSeconds, loadHistory]);

  // Countdown timer during active exam
  useEffect(() => {
    if (!session || result) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((e) => e + 1);
      setSecondsLeft((s) => {
        if (s <= 1) {
          window.clearInterval(timer);
          handleSubmit();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [session, result, handleSubmit]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // =========================================================
  // View 1: Graded Results Sheet
  // =========================================================
  if (result) {
    return (
      <div>
        <div className="surface surface-pad" style={{ marginBottom: 22 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
            <div>
              <span className={`badge ${result.passed ? 'badge-jade' : 'badge-primary'}`} style={{ marginBottom: 8 }}>
                {result.passed ? 'ĐẠT CHUẨN (≥ 60%)' : 'CẦN ÔN THÊM (< 60%)'}
              </span>
              <h1>
                Kết quả: {result.correctCount}/{result.totalQuestions} câu đúng ({result.scorePercent}%)
              </h1>
              <p className="text-muted" style={{ marginTop: 4 }}>
                Thời gian làm bài: {formatTimer(result.durationSeconds)} ·{' '}
                {result.saved ? 'Đã lưu kết quả & cập nhật tiến độ SRS.' : 'Đăng nhập để lưu lịch sử thi của bạn.'}
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                id="quiz-retry-btn"
                type="button"
                className="btn btn-primary"
                onClick={() => startQuiz(result.mode)}
              >
                <RotateCcw size={15} />
                <span>Làm đề khác</span>
              </button>
              <button
                id="quiz-back-hub-btn"
                type="button"
                className="btn btn-secondary"
                onClick={() => setResult(null)}
              >
                Về trung tâm luyện thi
              </button>
            </div>
          </div>

          {result.sectionBreakdown.length > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12, marginTop: 20 }}>
              {result.sectionBreakdown.map((sec) => (
                <div key={sec.section} className="example-box">
                  <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>{sec.section}</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 4 }}>
                    <span className="mono" style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                      {sec.correct}/{sec.total}
                    </span>
                    <span className="mono" style={{ fontSize: '0.84rem', color: sec.percent >= 60 ? 'var(--accent-jade)' : 'var(--danger)' }}>
                      {sec.percent}%
                    </span>
                  </div>
                  <div className="progress-track" style={{ marginTop: 6 }}>
                    <div className="progress-fill" style={{ width: `${sec.percent}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <h2 style={{ marginBottom: 14 }}>Chữa bài chi tiết ({result.graded.length} câu)</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {result.graded.map((item, idx) => (
            <article key={item.qid} className="surface surface-pad" style={{ padding: '16px 20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="mono" style={{ fontWeight: 700 }}>Câu {idx + 1}</span>
                  {item.section && <span className="badge badge-neutral">{item.section}</span>}
                </div>
                {item.isCorrect ? (
                  <span className="badge badge-jade"><CheckCircle2 size={13} /> Chính xác</span>
                ) : (
                  <span className="badge badge-primary"><XCircle size={13} /> Sai</span>
                )}
              </div>
              <div className="hanzi" style={{ fontWeight: 600, fontSize: '1.02rem' }}>{item.prompt}</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginTop: 8, fontSize: '0.88rem' }}>
                <span>
                  Bạn chọn:{' '}
                  <strong className="hanzi" style={{ color: item.isCorrect ? 'var(--accent-jade)' : 'var(--danger)' }}>
                    {item.userAnswer || '(Bỏ trống)'}
                  </strong>
                </span>
                {!item.isCorrect && (
                  <span>
                    Đáp án đúng:{' '}
                    <strong className="hanzi" style={{ color: 'var(--accent-jade)' }}>
                      {item.correctAnswer}
                    </strong>
                  </span>
                )}
              </div>
              {item.explanation && (
                <p className="text-muted" style={{ fontSize: '0.85rem', marginTop: 8 }}>
                  {item.explanation}
                </p>
              )}
            </article>
          ))}
        </div>
      </div>
    );
  }

  // =========================================================
  // View 2: Active Quiz / Mock Exam Runner
  // =========================================================
  if (session) {
    const q = session.questions[currentIdx];
    const answeredCount = session.questions.filter((item) => Boolean(answers[item.qid])).length;
    const pickedIndices = reorderState[q.qid] || [];

    const handlePickToken = (tokIdx: number) => {
      if (!q.tokens) return;
      const next = [...pickedIndices, tokIdx];
      setReorderState((prev) => ({ ...prev, [q.qid]: next }));
      setAnswers((prev) => ({ ...prev, [q.qid]: next.map((i) => q.tokens![i]).join('') }));
    };

    const handleRemoveToken = (posInPicked: number) => {
      if (!q.tokens) return;
      const next = pickedIndices.filter((_, i) => i !== posInPicked);
      setReorderState((prev) => ({ ...prev, [q.qid]: next }));
      setAnswers((prev) => ({ ...prev, [q.qid]: next.map((i) => q.tokens![i]).join('') }));
    };

    return (
      <div style={{ maxWidth: 820, margin: '0 auto' }}>
        <div
          className="surface"
          style={{
            padding: '14px 20px',
            marginBottom: 18,
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="badge badge-indigo">{q.section}</span>
            <span className="mono" style={{ fontWeight: 600, fontSize: '0.9rem' }}>
              Câu {currentIdx + 1} / {session.totalQuestions}
            </span>
            <span className="text-subtle" style={{ fontSize: '0.84rem' }}>
              (Đã trả lời {answeredCount}/{session.totalQuestions})
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span
              className="mono"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                fontWeight: 700,
                color: secondsLeft < 120 ? 'var(--danger)' : 'var(--ink-primary)',
              }}
            >
              <Clock size={15} />
              {formatTimer(secondsLeft)}
            </span>
            <button
              id="quiz-submit-top-btn"
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleSubmit}
              disabled={loading}
            >
              Nộp bài
            </button>
          </div>
        </div>

        {/* Question Card */}
        <div className="surface surface-pad" style={{ marginBottom: 18 }}>
          {q.type === 'listening' && q.audioText ? (
            <div style={{ textAlign: 'center', padding: '14px 0 22px' }}>
              <p style={{ fontWeight: 600, marginBottom: 14 }}>{q.prompt}</p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
                <AudioButton id="listening-play-normal" text={q.audioText} label="Nghe tốc độ chuẩn" size="md" />
                <AudioButton id="listening-play-slow" text={q.audioText} rate={0.72} label="Nghe chậm 0.72x" size="md" />
              </div>
              {q.promptSub && (
                <p className="text-subtle" style={{ fontSize: '0.82rem', marginTop: 10 }}>
                  {q.promptSub}
                </p>
              )}
            </div>
          ) : (
            <div style={{ marginBottom: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                <div>
                  <div
                    className={q.type === 'vocab' && !q.prompt.includes('Chọn từ') ? 'hanzi-display' : 'hanzi'}
                    style={{
                      fontSize: q.type === 'vocab' && !q.prompt.includes('Chọn từ') ? '2.4rem' : '1.22rem',
                      fontWeight: 600,
                      lineHeight: 1.45,
                    }}
                  >
                    {q.prompt}
                  </div>
                  {q.promptPinyin && (
                    <div style={{ marginTop: 4 }}>
                      <ToneText pinyin={q.promptPinyin} className="vocab-pinyin" />
                    </div>
                  )}
                  {q.promptSub && (
                    <p className="text-muted" style={{ fontSize: '0.88rem', marginTop: 6 }}>
                      {q.promptSub}
                    </p>
                  )}
                </div>
                {q.audioText && q.type !== 'cloze' && q.type !== 'reorder' && <AudioButton text={q.audioText} />}
              </div>
            </div>
          )}

          {/* Answer Input: Multiple Choice OR Token Reorder */}
          {q.type === 'reorder' && q.tokens ? (
            <div>
              <div className="form-label" style={{ marginBottom: 8 }}>
                Câu bạn ghép (nhấn vào mảnh từ để gỡ ra):
              </div>
              <div className="reorder-zone" style={{ marginBottom: 16 }}>
                {pickedIndices.length === 0 ? (
                  <span className="text-subtle" style={{ fontSize: '0.86rem' }}>
                    Nhấn lần lượt các mảnh từ bên dưới để xếp thành câu...
                  </span>
                ) : (
                  pickedIndices.map((tokIdx, pos) => (
                    <button
                      key={`${tokIdx}-${pos}`}
                      type="button"
                      className="token-pill"
                      style={{ borderColor: 'var(--accent-primary)', background: 'var(--accent-primary-soft)' }}
                      onClick={() => handleRemoveToken(pos)}
                    >
                      {q.tokens![tokIdx]}
                    </button>
                  ))
                )}
              </div>

              <div className="form-label" style={{ marginBottom: 8 }}>
                Các mảnh từ gợi ý:
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {q.tokens.map((tok, tokIdx) => {
                  const used = pickedIndices.includes(tokIdx);
                  return (
                    <button
                      key={tokIdx}
                      type="button"
                      className="token-pill"
                      disabled={used}
                      style={{ opacity: used ? 0.35 : 1 }}
                      onClick={() => handlePickToken(tokIdx)}
                    >
                      {tok}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {q.options?.map((opt, idx) => {
                const isSelected = answers[q.qid] === opt.value;
                return (
                  <button
                    key={opt.value + idx}
                    id={`quiz-opt-${idx}`}
                    type="button"
                    className={`quiz-option ${isSelected ? 'selected' : ''}`}
                    onClick={() => setAnswers((prev) => ({ ...prev, [q.qid]: opt.value }))}
                  >
                    <div>
                      <span className="mono text-subtle" style={{ marginRight: 10 }}>
                        {String.fromCharCode(65 + idx)}.
                      </span>
                      <span className="hanzi" style={{ fontWeight: 500, fontSize: '1rem' }}>
                        {opt.label}
                      </span>
                      {opt.sublabel && (
                        <span className="text-muted" style={{ marginLeft: 8, fontSize: '0.84rem' }}>
                          {opt.sublabel}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Navigation Strip */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={currentIdx === 0}
            onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
          >
            Câu trước
          </button>

          {currentIdx < session.totalQuestions - 1 ? (
            <button
              id="quiz-next-btn"
              type="button"
              className="btn btn-primary"
              onClick={() => setCurrentIdx((i) => i + 1)}
            >
              Câu tiếp theo
            </button>
          ) : (
            <button
              id="quiz-finish-btn"
              type="button"
              className="btn btn-jade"
              onClick={handleSubmit}
              disabled={loading}
            >
              Hoàn thành & Chấm điểm
            </button>
          )}
        </div>

        {/* Question Jump Grid */}
        <div className="surface" style={{ padding: '14px 16px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {session.questions.map((item, idx) => {
              const hasAns = Boolean(answers[item.qid]);
              const isCurr = idx === currentIdx;
              return (
                <button
                  key={item.qid}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  className="mono"
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    border: isCurr ? '2px solid var(--accent-primary)' : '1px solid var(--border-subtle)',
                    background: hasAns ? 'var(--accent-jade-soft)' : 'var(--bg-canvas)',
                    color: hasAns ? 'var(--accent-jade)' : 'var(--ink-secondary)',
                  }}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================
  // View 3: Practice & Mock Exam Hub
  // =========================================================
  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Luyện tập & Thi thử HSK 3 (Chuẩn 3.0)</h1>
          <p className="page-subtitle">
            Chọn kỹ năng muốn rèn luyện hoặc làm đề thi thử tổng hợp 30 câu tính giờ gồm Nghe hiểu, Điền từ, Ngữ pháp và Viết sắp xếp câu.
          </p>
        </div>
      </div>

      {/* Scope Config */}
      <div className="surface surface-pad" style={{ marginBottom: 22, padding: '16px 20px' }}>
        <div className="filter-bar" style={{ marginBottom: 0 }}>
          <span className="form-label" style={{ marginRight: 4 }}>Phạm vi đề:</span>
          <select
            id="practice-level-select"
            className="select"
            style={{ width: 'auto', minWidth: 150 }}
            value={level}
            onChange={(e) => {
              setLevel(Number(e.target.value));
              setLessonId('');
            }}
          >
            <option value={3}>HSK 3 (3.0)</option>
            <option value={2}>Ôn nền HSK 2</option>
            <option value={1}>Ôn nền HSK 1</option>
          </select>

          <select
            id="practice-lesson-select"
            className="select"
            style={{ width: 'auto', minWidth: 165 }}
            value={lessonId}
            onChange={(e) => setLessonId(e.target.value)}
          >
            <option value="">Toàn bộ 20 bài HSK 3</option>
            {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={String(n)}>
                Chỉ phạm vi Bài {n}
              </option>
            ))}
          </select>

          <select
            id="practice-count-select"
            className="select"
            style={{ width: 'auto', minWidth: 135 }}
            value={questionCount}
            onChange={(e) => setQuestionCount(Number(e.target.value))}
          >
            <option value={10}>10 câu / bài</option>
            <option value={15}>15 câu / bài</option>
            <option value={20}>20 câu / bài</option>
          </select>
        </div>
      </div>

      <div className="practice-modes-grid">
        {PRACTICE_MODES.map((m) => {
          const Icon = m.icon;
          return (
            <article key={m.id} className="mode-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Icon size={22} style={{ color: m.primary ? 'var(--accent-primary)' : 'var(--accent-jade)' }} />
                <span className={`badge ${m.primary ? 'badge-primary' : 'badge-neutral'}`}>{m.badge}</span>
              </div>
              <h3>{m.title}</h3>
              <p className="text-muted" style={{ fontSize: '0.86rem', flex: 1 }}>
                {m.desc}
              </p>
              <button
                id={`start-practice-${m.id}`}
                type="button"
                className={`btn ${m.primary ? 'btn-primary' : 'btn-secondary'}`}
                style={{ width: '100%', marginTop: 6 }}
                disabled={loading}
                onClick={() => startQuiz(m.id)}
              >
                {loading ? 'Đang tạo đề...' : 'Bắt đầu làm bài'}
              </button>
            </article>
          );
        })}
      </div>

      {/* History */}
      {history.length > 0 && (
        <section className="surface surface-pad">
          <h2 style={{ marginBottom: 14 }}>Lịch sử làm đề của bạn</h2>
          <div className="vocab-table-wrap" style={{ border: 'none' }}>
            <table className="vocab-table">
              <thead>
                <tr>
                  <th>Dạng đề</th>
                  <th>Kết quả</th>
                  <th>Điểm số</th>
                  <th>Thời gian</th>
                  <th>Ngày làm</th>
                </tr>
              </thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h.id} style={{ cursor: 'default' }}>
                    <td style={{ fontWeight: 600 }}>
                      {PRACTICE_MODES.find((m) => m.id === h.mode)?.title ||
                        (h.mode === 'lesson_test' ? `Kiểm tra Bài ${h.lessonId}` : h.mode)}
                    </td>
                    <td className="mono">{h.correctCount}/{h.totalQuestions} câu</td>
                    <td>
                      <span className={`badge ${h.scorePercent >= 60 ? 'badge-jade' : 'badge-primary'}`}>
                        {h.scorePercent}%
                      </span>
                    </td>
                    <td className="mono text-muted">{formatTimer(h.durationSeconds)}</td>
                    <td className="text-subtle">{h.createdAt.slice(0, 16).replace('T', ' ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
