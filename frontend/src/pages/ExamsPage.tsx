import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Headphones,
  Info,
  MessageSquare,
  PenTool,
  RotateCcw,
  Sparkles,
  Unlock,
  Volume2,
  XCircle,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import type {
  RealExamDetail,
  RealExamQuestion,
  RealExamResult,
  RealExamSummary,
} from '../types';
import { useAuth } from '../context/AuthContext';
import { HSK_LEVELS, useLevel, type HskLevel } from '../context/LevelContext';
import { AudioButton } from '../components/AudioButton';
import { ToneText } from '../components/ToneText';
import { speakChinese } from '../utils/speech';

interface ExamHistoryItem {
  id: string;
  mode: string;
  level: number;
  examId?: string;
  examTitle?: string;
  hskScore?: number;
  maxHskScore?: number;
  totalQuestions: number;
  correctCount: number;
  scorePercent: number;
  durationSeconds: number;
  createdAt: string;
}

const LEVEL_BRIEF: Record<HskLevel, { label: string; qs: string; time: string }> = {
  1: { label: 'HSK 1', qs: '40 câu', time: '35 phút' },
  2: { label: 'HSK 2', qs: '60 câu', time: '55 phút' },
  3: { label: 'HSK 3', qs: '70 câu', time: '78 phút' },
  4: { label: 'HSK 4', qs: '70 câu', time: '80 phút' },
};

function countHanzi(text: string): number {
  const m = (text || '').match(/[\u4e00-\u9fff]/g);
  return m ? m.length : 0;
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function ExamsPage() {
  const { user } = useAuth();
  const userUid = user?.uid ?? null;
  const { activeLevel, setActiveLevel } = useLevel();

  const [exams, setExams] = useState<RealExamSummary[]>([]);
  const [history, setHistory] = useState<ExamHistoryItem[]>([]);
  const [loadingList, setLoadingList] = useState(true);

  const [activeExam, setActiveExam] = useState<RealExamDetail | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [playCounts, setPlayCounts] = useState<Record<string, number>>({});
  const [practiceReplay, setPracticeReplay] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const [result, setResult] = useState<RealExamResult | null>(null);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'wrong' | 'listening' | 'reading' | 'writing'>('all');

  useEffect(() => {
    setLoadingList(true);
    apiRequest<{ exams: RealExamSummary[] }>(`/exams?level=${activeLevel}`)
      .then((res) => setExams(res.exams))
      .catch(() => setExams([]))
      .finally(() => setLoadingList(false));
  }, [activeLevel]);

  const loadHistory = useCallback(() => {
    if (!userUid) {
      setHistory([]);
      return;
    }
    apiRequest<{ attempts: ExamHistoryItem[] }>('/quiz/history')
      .then((res) => setHistory(res.attempts.filter((a) => a.mode === 'real_exam')))
      .catch(() => {});
  }, [userUid]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const startExam = useCallback(async (examId: string) => {
    setSubmitting(true);
    setResult(null);
    setAnswers({});
    setPlayCounts({});
    setPracticeReplay(false);
    setCurrentIdx(0);
    setElapsedSeconds(0);
    setReviewFilter('all');
    try {
      const res = await apiRequest<{ exam: RealExamDetail }>(`/exams/${examId}`);
      setActiveExam(res.exam);
      setSecondsLeft(res.exam.timeLimitSeconds);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSubmitting(false);
    }
  }, []);

  const handleSubmitExam = useCallback(async () => {
    if (!activeExam || submitting) return;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSubmitting(true);
    try {
      const res = await apiRequest<RealExamResult>(`/exams/${activeExam.id}/submit`, {
        method: 'POST',
        body: {
          durationSeconds: elapsedSeconds,
          answers,
        },
      });
      setResult(res);
      setActiveExam(null);
      loadHistory();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSubmitting(false);
    }
  }, [activeExam, submitting, elapsedSeconds, answers, loadHistory]);

  // Exam countdown timer
  useEffect(() => {
    if (!activeExam || result) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((e) => e + 1);
      setSecondsLeft((s) => {
        if (s <= 1) {
          window.clearInterval(timer);
          handleSubmitExam();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeExam, result, handleSubmitExam]);

  const handlePlayListening = (q: RealExamQuestion, rate = 0.94) => {
    if (!activeExam || !q.audioText) return;
    const used = playCounts[q.qid] || 0;
    if (!practiceReplay && used >= activeExam.listeningPlaysAllowed) return;
    speakChinese(q.audioText, rate);
    setPlayCounts((prev) => ({ ...prev, [q.qid]: used + 1 }));
  };

  const filteredGraded = useMemo(() => {
    if (!result) return [];
    return result.graded.filter((item) => {
      if (reviewFilter === 'wrong') return !item.isCorrect;
      if (reviewFilter === 'listening' || reviewFilter === 'reading' || reviewFilter === 'writing') {
        return item.skill === reviewFilter;
      }
      return true;
    });
  }, [result, reviewFilter]);

  // ===========================================================================
  // VIEW 1: Official CTI-style Score Report & Detailed Review
  // ===========================================================================
  if (result) {
    return (
      <div>
        <div className="surface surface-pad exam-score-hero" style={{ marginBottom: 22 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 18 }}>
            <div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                <span className={`badge ${result.passed ? 'badge-jade' : 'badge-primary'}`}>
                  {result.passed
                    ? `ĐẠT CHUẨN HSK ${result.level} (≥ ${result.passScore}/${result.maxScore})`
                    : `CHƯA ĐẠT (< ${result.passScore}/${result.maxScore})`}
                </span>
                <span className="badge badge-indigo">{result.examCode}</span>
              </div>
              <h1 style={{ marginBottom: 6 }}>
                Phiếu điểm: <span className="mono" style={{ color: result.passed ? 'var(--accent-jade)' : 'var(--accent-primary)' }}>{result.hskScore}</span> / {result.maxScore} điểm
              </h1>
              <p className="text-muted">
                {result.examTitle} · Đúng {result.correctCount}/{result.totalQuestions} câu ({result.scorePercent}%) · Thời gian: {formatTimer(result.durationSeconds)}
                {' · '}
                {result.saved ? 'Đã lưu vào lịch sử thi của bạn.' : 'Đăng nhập để lưu lịch sử thi.'}
              </p>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <button
                id="exam-retry-btn"
                type="button"
                className="btn btn-primary"
                onClick={() => startExam(result.examId)}
              >
                <RotateCcw size={15} />
                <span>Làm lại đề này</span>
              </button>
              <button
                id="exam-back-hub-btn"
                type="button"
                className="btn btn-secondary"
                onClick={() => setResult(null)}
              >
                Chọn đề thi khác
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginTop: 20 }}>
            {result.sectionBreakdown.map((sec) => (
              <div key={sec.skill} className="example-box">
                <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>{sec.section}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 6 }}>
                  <span className="mono" style={{ fontSize: '1.25rem', fontWeight: 700, color: sec.score >= 60 ? 'var(--accent-jade)' : 'var(--danger)' }}>
                    {sec.score}/{sec.maxScore}
                  </span>
                  <span className="text-subtle mono" style={{ fontSize: '0.82rem' }}>
                    {sec.correct}/{sec.total} câu
                  </span>
                </div>
                <div className="progress-track" style={{ marginTop: 6 }}>
                  <div className="progress-fill" style={{ width: `${sec.percent}%` }} />
                </div>
              </div>
            ))}
          </div>

          {result.speakingNoteVi && (
            <div className="grammar-tip" style={{ marginTop: 16, display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <MessageSquare size={17} style={{ flexShrink: 0, marginTop: 2, color: 'var(--accent-ochre)' }} />
              <div>
                <strong>Lưu ý bài thi Nói (HSK 口语):</strong> {result.speakingNoteVi}
              </div>
            </div>
          )}
        </div>

        {/* Review Filter Bar */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 14 }}>
          <h2>Chữa bài chi tiết ({filteredGraded.length} câu)</h2>
          <div className="chip-row">
            {(
              [
                ['all', `Tất cả (${result.graded.length})`],
                ['wrong', `Câu sai (${result.graded.filter((g) => !g.isCorrect).length})`],
                ['listening', 'Nghe hiểu'],
                ['reading', 'Đọc hiểu'],
                ...(result.level >= 2 ? [['writing', 'Viết']] : []),
              ] as Array<[typeof reviewFilter, string]>
            ).map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                className={`chip ${reviewFilter === val ? 'active' : ''}`}
                onClick={() => setReviewFilter(val)}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filteredGraded.map((item) => (
            <article key={item.qid} className="surface surface-pad" style={{ padding: '16px 20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 8, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span className="mono" style={{ fontWeight: 700 }}>Câu {item.number}</span>
                  <span className="badge badge-neutral">{item.partTitle}</span>
                </div>
                {item.isCorrect ? (
                  <span className="badge badge-jade"><CheckCircle2 size={13} /> Đạt</span>
                ) : (
                  <span className="badge badge-primary"><XCircle size={13} /> Chưa đạt</span>
                )}
              </div>

              {item.audioTranscript && (
                <div className="example-box" style={{ marginBottom: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span className="form-label" style={{ marginBottom: 0 }}>Bản ghi âm (Transcript):</span>
                    {item.audioText && <AudioButton text={item.audioText} label="Nghe lại" />}
                  </div>
                  <div className="hanzi" style={{ whiteSpace: 'pre-line', marginTop: 4, fontWeight: 500 }}>
                    {item.audioTranscript}
                  </div>
                  {item.audioPinyin && (
                    <div className="text-muted" style={{ fontSize: '0.84rem', marginTop: 4 }}>
                      <ToneText pinyin={item.audioPinyin} />
                    </div>
                  )}
                </div>
              )}

              {item.passage && (
                <div className="example-box" style={{ marginBottom: 10 }}>
                  <div className="hanzi" style={{ fontSize: '0.95rem', lineHeight: 1.7 }}>{item.passage}</div>
                </div>
              )}

              <div className="hanzi" style={{ fontWeight: 600, fontSize: '1.02rem', whiteSpace: 'pre-line' }}>
                {item.prompt}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginTop: 8, fontSize: '0.88rem' }}>
                <span>
                  Bài làm của bạn:{' '}
                  <strong className="hanzi" style={{ color: item.isCorrect ? 'var(--accent-jade)' : 'var(--danger)' }}>
                    {item.userAnswer || '(Bỏ trống)'}
                  </strong>
                </span>
                {item.type !== 'sentence_write' && item.type !== 'essay_write' && !item.isCorrect && (
                  <span>
                    Đáp án đúng:{' '}
                    <strong className="hanzi" style={{ color: 'var(--accent-jade)' }}>
                      {item.correctAnswer}
                    </strong>
                  </span>
                )}
              </div>

              {item.feedbackVi && (
                <div style={{ marginTop: 8, fontSize: '0.86rem', color: item.isCorrect ? 'var(--accent-jade)' : 'var(--accent-primary)', fontWeight: 500 }}>
                  {item.feedbackVi}
                </div>
              )}

              {item.modelAnswer && (
                <div className="exam-model-box">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span className="badge badge-jade">Bài mẫu / Câu mẫu chuẩn HSK {result.level}</span>
                    <AudioButton text={item.modelAnswer} label="Nghe mẫu" />
                  </div>
                  <div className="hanzi" style={{ fontSize: '1.02rem', lineHeight: 1.8, fontWeight: 500, marginTop: 4 }}>
                    {item.modelAnswer}
                  </div>
                  {item.modelPinyin && (
                    <div style={{ fontSize: '0.84rem', marginTop: 6 }}>
                      <ToneText pinyin={item.modelPinyin} />
                    </div>
                  )}
                  {item.modelVi && (
                    <div className="text-muted" style={{ fontSize: '0.86rem', marginTop: 4 }}>
                      <strong>Dịch:</strong> {item.modelVi}
                    </div>
                  )}
                </div>
              )}

              {item.explanationVi && (
                <p className="text-muted" style={{ fontSize: '0.85rem', marginTop: 8 }}>
                  <strong>Giải thích:</strong> {item.explanationVi}
                </p>
              )}
            </article>
          ))}
        </div>
      </div>
    );
  }

  // ===========================================================================
  // VIEW 2: Active Realistic HSK 3.0 Exam Runner
  // ===========================================================================
  if (activeExam) {
    const q = activeExam.questions[currentIdx];
    const totalQ = activeExam.questions.length;
    const answeredCount = activeExam.questions.filter((item) => Boolean((answers[item.qid] || '').trim())).length;
    const playsUsed = playCounts[q.qid] || 0;
    const listeningLocked =
      q.skill === 'listening' && !practiceReplay && playsUsed >= activeExam.listeningPlaysAllowed;

    const jumpToSkill = (skill: 'listening' | 'reading' | 'writing') => {
      const idx = activeExam.questions.findIndex((item) => item.skill === skill);
      if (idx >= 0) setCurrentIdx(idx);
    };

    const currentAnswer = answers[q.qid] || '';
    const hanziNow = countHanzi(currentAnswer);
    const reqParts = (q.targetWord || '')
      .split('……')
      .map((s) => s.trim())
      .filter(Boolean);
    const hasAllTargets = reqParts.length > 0 && reqParts.every((p) => currentAnswer.includes(p));

    return (
      <div style={{ maxWidth: 880, margin: '0 auto' }}>
        {/* Sticky Top Exam Header */}
        <div className="surface exam-runner-bar">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className="badge badge-primary">{activeExam.code}</span>
              <span className="mono" style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                Câu {q.number} / {totalQ}
              </span>
              <span className="text-subtle" style={{ fontSize: '0.84rem' }}>
                (Đã làm {answeredCount}/{totalQ})
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              className="mono"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                fontWeight: 700,
                color: secondsLeft < 300 ? 'var(--danger)' : 'var(--ink-primary)',
              }}
            >
              <Clock size={15} />
              {formatTimer(secondsLeft)}
            </span>
            <button
              id="real-exam-submit-top-btn"
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleSubmitExam}
              disabled={submitting}
            >
              {submitting ? 'Đang chấm...' : 'Nộp bài & Chấm điểm'}
            </button>
          </div>
        </div>

        {/* Section Switcher Bar */}
        <div className="exam-skill-tabs">
          {activeExam.sections.map((sec) => {
            const secQs = activeExam.questions.filter((item) => item.skill === sec.skill);
            const secDone = secQs.filter((item) => Boolean((answers[item.qid] || '').trim())).length;
            const isCurrSkill = q.skill === sec.skill;
            return (
              <button
                key={sec.skill}
                id={`exam-skill-tab-${sec.skill}`}
                type="button"
                className={`exam-skill-tab ${isCurrSkill ? 'active' : ''}`}
                onClick={() => jumpToSkill(sec.skill)}
              >
                <span style={{ fontWeight: 600 }}>{sec.label}</span>
                <span className="mono" style={{ fontSize: '0.78rem', opacity: 0.85 }}>
                  {secDone}/{sec.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Question Card */}
        <div className="surface surface-pad" style={{ marginBottom: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
            <span className="badge badge-indigo">{q.partTitle}</span>
            {activeExam.showPinyin ? (
              <span className="badge badge-neutral">HSK {activeExam.level} · Có Pinyin</span>
            ) : (
              <span className="badge badge-neutral">HSK {activeExam.level} · Không Pinyin chuẩn thi thật</span>
            )}
          </div>

          {/* Listening Audio Deck */}
          {q.skill === 'listening' && q.audioText && (
            <div className="exam-audio-box">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: '0.88rem' }}>
                  <Headphones size={16} style={{ color: 'var(--accent-primary)' }} />
                  {activeExam.listeningPlaysAllowed === 1
                    ? 'Chuẩn phòng thi HSK 4: Mỗi câu nghe 1 lần'
                    : `Chuẩn phòng thi HSK ${activeExam.level}: Mỗi câu nghe tối đa 2 lần`}
                </span>
                <span className="mono badge badge-neutral">
                  Đã nghe: {playsUsed}/{practiceReplay ? '∞' : activeExam.listeningPlaysAllowed}
                </span>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
                <button
                  id="exam-listen-play-btn"
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={listeningLocked}
                  onClick={() => handlePlayListening(q, activeExam.level === 4 ? 0.98 : 0.9)}
                >
                  <Volume2 size={15} />
                  <span>{listeningLocked ? 'Đã hết lượt nghe chuẩn' : 'Nghe đoạn ghi âm'}</span>
                </button>
                <button
                  id="exam-listen-slow-btn"
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={listeningLocked}
                  onClick={() => handlePlayListening(q, 0.74)}
                >
                  <Volume2 size={15} />
                  <span>Nghe chậm 0.74x</span>
                </button>
                {listeningLocked && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setPracticeReplay(true)}
                  >
                    <Unlock size={14} />
                    <span>Mở khóa nghe lại (chế độ ôn tập)</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Shared Word Bank Box for HSK 4 Reading Part 1 & 2 */}
          {q.wordBank && q.wordBank.length > 0 && (
            <div className="exam-wordbank">
              <div className="form-label" style={{ marginBottom: 6 }}>
                Bảng 6 từ chọn điền (có 1 từ gây nhiễu chuẩn đề CTI):
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {q.wordBank.map((w) => (
                  <span key={w} className="badge badge-neutral hanzi" style={{ fontSize: '0.94rem', padding: '5px 10px' }}>
                    {w}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Reading Passage Box */}
          {q.passage && (
            <div className="exam-passage-box">
              <p className="hanzi" style={{ fontSize: '1.08rem', lineHeight: 1.85, fontWeight: 500 }}>
                {q.passage}
              </p>
              {q.passagePinyin && activeExam.showPinyin && (
                <div style={{ marginTop: 8, fontSize: '0.88rem' }}>
                  <ToneText pinyin={q.passagePinyin} />
                </div>
              )}
            </div>
          )}

          {/* Question Prompt */}
          <div style={{ marginBottom: 18 }}>
            <div className="hanzi" style={{ fontSize: '1.16rem', fontWeight: 600, lineHeight: 1.6, whiteSpace: 'pre-line' }}>
              {q.prompt}
            </div>
            {q.promptPinyin && activeExam.showPinyin && (
              <div style={{ marginTop: 5, fontSize: '0.9rem' }}>
                <ToneText pinyin={q.promptPinyin} />
              </div>
            )}
          </div>

          {/* Input Mode A: MCQ */}
          {q.type === 'mcq' && q.options && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {q.options.map((opt, oIdx) => {
                const isSelected = currentAnswer === opt.key;
                return (
                  <button
                    key={opt.key}
                    id={`exam-opt-${opt.key}`}
                    type="button"
                    className={`quiz-option ${isSelected ? 'selected' : ''}`}
                    onClick={() => setAnswers((prev) => ({ ...prev, [q.qid]: opt.key }))}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}>
                      <div>
                        <span className="mono text-subtle" style={{ marginRight: 10, fontWeight: 700 }}>
                          {opt.key}.
                        </span>
                        <span className="hanzi" style={{ fontSize: '1.02rem', fontWeight: 500 }}>
                          {opt.label}
                        </span>
                      </div>
                      {opt.pinyin && activeExam.showPinyin && (
                        <span style={{ marginLeft: 26, fontSize: '0.82rem' }}>
                          <ToneText pinyin={opt.pinyin} />
                        </span>
                      )}
                    </div>
                    <span className="mono text-subtle" style={{ fontSize: '0.78rem' }}>
                      {isSelected ? 'Đã chọn' : `#${oIdx + 1}`}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Input Mode B: Character Fill from Pinyin (HSK 2 & 3 Writing) */}
          {q.type === 'char_fill' && (
            <div className="exam-writing-panel">
              <div style={{ marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span className="badge badge-primary">Gợi ý Pinyin: {q.hintPinyin}</span>
                <span className="text-muted" style={{ fontSize: '0.84rem' }}>
                  Nhập đúng 1 chữ Hán tương ứng với âm trong ngoặc:
                </span>
              </div>
              <input
                id="exam-char-fill-input"
                type="text"
                className="input hanzi"
                style={{ maxWidth: 260, fontSize: '1.6rem', textAlign: 'center', padding: '12px 16px' }}
                placeholder="Gõ 1 chữ Hán..."
                value={currentAnswer}
                onChange={(e) => setAnswers((prev) => ({ ...prev, [q.qid]: e.target.value }))}
              />
            </div>
          )}

          {/* Input Mode C: Sentence Composition (HSK 3 & 4 Writing) */}
          {q.type === 'sentence_write' && (
            <div className="exam-writing-panel">
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginBottom: 10 }}>
                <span className="badge badge-primary hanzi" style={{ fontSize: '0.92rem' }}>
                  Từ khóa bắt buộc: {q.targetWord}
                </span>
                <span className={`badge ${hasAllTargets ? 'badge-jade' : 'badge-neutral'}`}>
                  {hasAllTargets ? '✓ Đã chứa từ khóa' : 'Chưa có từ khóa'}
                </span>
                <span className={`badge ${hanziNow >= (q.minChars || 6) ? 'badge-jade' : 'badge-neutral'}`}>
                  {hanziNow} / {q.minChars || 6}+ chữ Hán
                </span>
              </div>
              <textarea
                id="exam-sentence-textarea"
                className="input hanzi"
                rows={3}
                style={{ width: '100%', fontSize: '1.08rem', lineHeight: 1.7 }}
                placeholder={`Gõ câu tiếng Trung hoàn chỉnh có dùng「${q.targetWord}」...`}
                value={currentAnswer}
                onChange={(e) => setAnswers((prev) => ({ ...prev, [q.qid]: e.target.value }))}
              />
            </div>
          )}

          {/* Input Mode D: 80-Character Essay (HSK 4 Q70) */}
          {q.type === 'essay_write' && (
            <div className="exam-writing-panel">
              {q.recommendedConnectors && q.recommendedConnectors.length > 0 && (
                <div style={{ marginBottom: 12 }}>
                  <div className="form-label" style={{ marginBottom: 6 }}>
                    Từ nối gợi ý giúp bài viết mạch lạc (tự động sáng xanh khi bạn dùng):
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {q.recommendedConnectors.map((conn) => {
                      const used = currentAnswer.includes(conn);
                      return (
                        <span key={conn} className={`badge hanzi ${used ? 'badge-jade' : 'badge-neutral'}`}>
                          {used ? '✓ ' : ''}
                          {conn}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              <textarea
                id="exam-essay-textarea"
                className="input hanzi"
                rows={7}
                style={{ width: '100%', fontSize: '1.08rem', lineHeight: 1.85 }}
                placeholder="Viết đoạn văn tiếng Trung tối thiểu 80 chữ Hán (bật bộ gõ Pinyin trên máy/điện thoại)..."
                value={currentAnswer}
                onChange={(e) => setAnswers((prev) => ({ ...prev, [q.qid]: e.target.value }))}
              />

              <div style={{ marginTop: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: 4 }}>
                  <span className="text-muted">Bộ đếm chữ Hán trực tiếp:</span>
                  <span className="mono" style={{ fontWeight: 700, color: hanziNow >= (q.minChars || 80) ? 'var(--accent-jade)' : 'var(--accent-primary)' }}>
                    {hanziNow} / {q.minChars || 80} chữ Hán tối thiểu
                  </span>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{ width: `${Math.min(100, Math.round((hanziNow / (q.minChars || 80)) * 100))}%` }}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Prev / Next Controls */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={currentIdx === 0}
            onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
          >
            Câu trước
          </button>

          {currentIdx < totalQ - 1 ? (
            <button
              id="real-exam-next-btn"
              type="button"
              className="btn btn-primary"
              onClick={() => setCurrentIdx((i) => i + 1)}
            >
              Câu tiếp theo
            </button>
          ) : (
            <button
              id="real-exam-finish-btn"
              type="button"
              className="btn btn-jade"
              onClick={handleSubmitExam}
              disabled={submitting}
            >
              Hoàn thành & Chấm điểm HSK {activeExam.level}
            </button>
          )}
        </div>

        {/* Full Question Jump Sheet */}
        <div className="surface" style={{ padding: '16px 18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span className="form-label" style={{ marginBottom: 0 }}>Phiếu câu hỏi ({answeredCount}/{totalQ} đã trả lời)</span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                  window.speechSynthesis.cancel();
                }
                setActiveExam(null);
              }}
            >
              Thoát phòng thi
            </button>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
            {activeExam.questions.map((item, idx) => {
              const hasAns = Boolean((answers[item.qid] || '').trim());
              const isCurr = idx === currentIdx;
              return (
                <button
                  key={item.qid}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  className="mono"
                  title={`Câu ${item.number} (${item.skill})`}
                  style={{
                    width: 34,
                    height: 32,
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    border: isCurr ? '2px solid var(--accent-primary)' : '1px solid var(--border-subtle)',
                    background: hasAns ? 'var(--accent-jade-soft)' : 'var(--bg-canvas)',
                    color: hasAns ? 'var(--accent-jade)' : 'var(--ink-secondary)',
                  }}
                >
                  {item.number}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // ===========================================================================
  // VIEW 3: Realistic HSK 3.0 Exams Hub
  // ===========================================================================
  const sampleExam = exams[0] || null;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Kho Đề thi sát thật HSK {activeLevel} (Chuẩn 3.0 · 12/2026)</h1>
          <p className="page-subtitle">
            Bộ đề mô phỏng chuẩn cấu trúc CTI mới nhất và các bẫy thực tế từ review thí sinh — chấm điểm thang 200/300 chuẩn xác, có giải thích chi tiết từng câu.
          </p>
        </div>
        <Link to="/practice" className="btn btn-secondary">
          Luyện nhanh từng kỹ năng
        </Link>
      </div>

      {/* Level Filter Bar */}
      <div className="chip-row" style={{ marginBottom: 20 }}>
        {HSK_LEVELS.map((lv) => {
          const b = LEVEL_BRIEF[lv];
          return (
            <button
              key={lv}
              id={`exams-level-${lv}`}
              type="button"
              className={`chip ${activeLevel === lv ? 'active' : ''}`}
              onClick={() => setActiveLevel(lv)}
            >
              {b.label} ({b.qs} · {b.time})
            </button>
          );
        })}
      </div>

      {/* Candidate Review & Real Format Intel Banner */}
      {sampleExam && (
        <section className="surface surface-pad exam-review-banner" style={{ marginBottom: 22 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14, flexWrap: 'wrap', marginBottom: 12 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <Sparkles size={16} style={{ color: 'var(--accent-primary)' }} />
                <h2 style={{ fontSize: '1.08rem' }}>Review phòng thi & Cấu trúc chuẩn HSK {sampleExam.level} (3.0)</h2>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <span className="badge badge-primary">
                  {sampleExam.totalQuestions} câu · {sampleExam.timeLimitMinutes} phút
                </span>
                <span className="badge badge-jade">
                  Đạt chuẩn: {sampleExam.passScore}/{sampleExam.maxScore} điểm
                </span>
                <span className="badge badge-indigo">
                  {sampleExam.showPinyin ? 'In kèm Pinyin' : 'KHÔNG in Pinyin'}
                </span>
                <span className="badge badge-neutral">
                  Nghe: {sampleExam.listeningPlaysAllowed === 1 ? 'CHỈ 1 LẦN (tốc độ thật)' : '2 lần mỗi câu'}
                </span>
              </div>
            </div>
          </div>

          <ul className="exam-tips-list">
            {sampleExam.reviewTipsVi.map((tip, i) => (
              <li key={i}>{tip}</li>
            ))}
          </ul>

          {sampleExam.speakingNoteVi && (
            <div className="exam-speaking-callout">
              <Info size={16} style={{ flexShrink: 0, marginTop: 2, color: 'var(--accent-indigo)' }} />
              <span>{sampleExam.speakingNoteVi}</span>
            </div>
          )}
        </section>
      )}

      {/* Exam Set Cards */}
      {loadingList ? (
        <div className="surface surface-pad text-muted">Đang tải kho đề thi chuẩn HSK {activeLevel}...</div>
      ) : (
        <div className="exam-cards-grid" style={{ marginBottom: 28 }}>
          {exams.map((exam) => (
            <article key={exam.id} className="surface surface-pad exam-paper-card" id={`exam-card-${exam.id}`}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span className="badge badge-primary">
                  <Award size={12} /> {exam.code}
                </span>
                <span className="badge badge-neutral">{exam.formatBadge}</span>
              </div>

              <h3 style={{ marginTop: 10, marginBottom: 4 }}>{exam.title}</h3>
              <p className="text-muted" style={{ fontSize: '0.88rem', lineHeight: 1.55 }}>
                {exam.subtitle}
              </p>

              <div className="exam-section-pills">
                {exam.sections.map((sec) => {
                  const Icon = sec.skill === 'listening' ? Headphones : sec.skill === 'reading' ? BookOpen : PenTool;
                  return (
                    <div key={sec.skill} className="exam-section-pill">
                      <Icon size={14} style={{ color: 'var(--accent-primary)' }} />
                      <span>
                        <strong>{sec.label}</strong>: {sec.count} câu · ~{sec.minutes}p ({sec.maxScore}đ)
                      </span>
                    </div>
                  );
                })}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginTop: 'auto', paddingTop: 12, borderTop: '1px solid var(--border-subtle)' }}>
                <div className="mono text-subtle" style={{ fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Clock size={14} /> {exam.timeLimitMinutes} phút · Đạt ≥ {exam.passScore}/{exam.maxScore}
                </div>
                <button
                  id={`start-real-exam-${exam.id}`}
                  type="button"
                  className="btn btn-primary"
                  disabled={submitting}
                  onClick={() => startExam(exam.id)}
                >
                  {submitting ? 'Đang mở đề...' : 'Vào phòng thi'}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Real Exam History */}
      {history.length > 0 && (
        <section className="surface surface-pad">
          <h2 style={{ marginBottom: 14 }}>Lịch sử thi thử đề chuẩn HSK 3.0</h2>
          <div className="vocab-table-wrap" style={{ border: 'none' }}>
            <table className="vocab-table">
              <thead>
                <tr>
                  <th>Cấp độ</th>
                  <th>Mã đề</th>
                  <th>Điểm HSK</th>
                  <th>Câu đúng</th>
                  <th>Thời gian</th>
                  <th>Ngày thi</th>
                </tr>
              </thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h.id} style={{ cursor: 'default' }}>
                    <td><span className="badge badge-indigo">HSK {h.level}</span></td>
                    <td style={{ fontWeight: 600 }}>{h.examTitle || `Đề chuẩn HSK ${h.level}`}</td>
                    <td>
                      <span className={`badge ${h.scorePercent >= 60 ? 'badge-jade' : 'badge-primary'} mono`}>
                        {h.hskScore !== undefined && h.maxHskScore
                          ? `${h.hskScore}/${h.maxHskScore}`
                          : `${h.scorePercent}%`}
                      </span>
                    </td>
                    <td className="mono">{h.correctCount}/{h.totalQuestions}</td>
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
