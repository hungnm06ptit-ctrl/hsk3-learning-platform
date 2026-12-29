import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Layers,
  PenTool,
  ClipboardCheck,
  Flame,
  Sparkles,
  CheckCircle2,
  GraduationCap,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import type { OverviewData } from '../types';
import { useAuth } from '../context/AuthContext';
import { HSK_LEVEL_META, useLevel, type HskLevel } from '../context/LevelContext';

export function OverviewPage() {
  const { user, signInWithGoogle } = useAuth();
  const userUid = user?.uid ?? null;
  const userDailyGoal = user?.dailyGoal ?? null;
  const { activeLevel, setActiveLevel, meta } = useLevel();
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest<OverviewData>(`/overview?level=${activeLevel}`)
      .then(setData)
      .finally(() => setLoading(false));
  }, [userUid, userDailyGoal, activeLevel]);

  if (loading || !data) {
    return (
      <div className="surface surface-pad" style={{ textAlign: 'center', padding: '56px 24px' }}>
        <p className="text-muted">Đang tải tổng quan chương trình HSK {activeLevel} (chuẩn 3.0)...</p>
      </div>
    );
  }

  const { totals, progress, heatmap, recommendedLesson, recentAttempts, byLevel } = data;
  const goalPct = Math.min(100, Math.round((progress.todayActions / Math.max(1, progress.dailyGoal)) * 100));
  const vocabPct = Math.round((progress.vocabMastered / Math.max(1, totals.vocabLevel)) * 100);
  const grammarPct = Math.round((progress.grammarMastered / Math.max(1, totals.grammarLevel)) * 100);
  const charPct = Math.round((progress.charsMastered / Math.max(1, totals.charsTargetLevel)) * 100);

  return (
    <div>
      <section className="hero-banner">
        <div>
          <div className="hero-eyebrow">
            Giáo trình {meta.label} · {meta.name} · Chuẩn HSK 3.0 (2025–2026)
          </div>
          <h1>
            {user
              ? `Chào ${user.displayName}, tiếp tục lộ trình ${meta.label}`
              : `Chinh phục trọn bộ HSK 1–4 chuẩn 3.0 một cách hệ thống`}
          </h1>
          <p className="page-subtitle">
            Cấp <strong>{meta.label}</strong> gồm <strong>{totals.lessonsLevel} bài học</strong>,{' '}
            <strong>{totals.vocabLevel.toLocaleString()} từ vựng</strong>,{' '}
            <strong>{totals.grammarLevel} điểm ngữ pháp</strong> và{' '}
            {activeLevel === 1 ? (
              <strong>{totals.charsReadLevel} chữ Hán nhận đọc</strong>
            ) : (
              <strong>{totals.writingCharsLevel} chữ Hán luyện viết nét</strong>
            )}
            . Toàn hệ thống tích hợp trọn bộ <strong>{totals.vocabTotal.toLocaleString()} từ HSK 1–4</strong>.
          </p>

          <div className="hero-actions">
            {recommendedLesson && (
              <Link
                id="hero-resume-lesson-btn"
                to={`/lessons/${recommendedLesson.slug}`}
                className="btn btn-primary"
              >
                <BookOpen size={17} />
                <span>
                  Học {meta.label} · Bài {recommendedLesson.order}: {recommendedLesson.title}
                </span>
                <ArrowRight size={16} />
              </Link>
            )}
            <Link id="hero-flashcards-btn" to="/flashcards" className="btn btn-secondary">
              <Layers size={17} />
              <span>
                Ôn Flashcard SRS {progress.dueFlashcards > 0 ? `(${progress.dueFlashcards} thẻ đến hạn)` : ''}
              </span>
            </Link>
            <Link id="hero-guide-btn" to="/guide" className="btn btn-ghost">
              <GraduationCap size={16} />
              <span>Hướng dẫn cách học</span>
            </Link>
            {!user && (
              <button
                id="hero-google-signin-btn"
                type="button"
                className="btn btn-ghost"
                onClick={() => signInWithGoogle()}
              >
                <Sparkles size={16} />
                <span>Đăng nhập bằng Google</span>
              </button>
            )}
          </div>
        </div>

        <div className="hero-goal-box">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ fontWeight: 600, fontSize: '0.92rem' }}>Mục tiêu hôm nay</span>
            <span className="badge badge-primary" style={{ gap: 4 }}>
              <Flame size={13} />
              {progress.streakDays} ngày liên tiếp
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ fontSize: '1.65rem', fontWeight: 700 }} className="mono">
              {progress.todayActions}
              <span className="stat-total"> / {progress.dailyGoal} lượt học</span>
            </span>
            <span className="mono" style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--accent-jade)' }}>
              {goalPct}%
            </span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${goalPct}%` }} />
          </div>
          <p className="text-muted" style={{ fontSize: '0.82rem', marginTop: 12 }}>
            {user
              ? 'Mỗi lượt ôn Flashcard, hoàn thành nét chữ Hán hay làm đề luyện tập đều được lưu tự động.'
              : 'Bạn đang học ở chế độ khách. Đăng nhập để lưu tiến độ, chuỗi ngày học và lịch ôn SRS.'}
          </p>
          {!user && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ marginTop: 10 }}
              onClick={() => signInWithGoogle()}
            >
              Đăng nhập bằng Google để lưu tiến độ
            </button>
          )}
        </div>
      </section>

      {/* Interactive 4-Level Curriculum Selector Strip */}
      <section aria-label="Chọn giáo trình HSK 1 đến HSK 4">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12 }}>
          <h2>Chọn cấp độ giáo trình HSK 3.0</h2>
          <span className="text-subtle" style={{ fontSize: '0.82rem' }}>
            Tổng {totals.lessonsTotal} bài · {totals.vocabTotal.toLocaleString()} từ · {totals.grammarTotal} ngữ pháp · {totals.charsTotal.toLocaleString()} chữ Hán
          </span>
        </div>

        <div className="level-cards-grid">
          {byLevel.map((lvItem) => {
            const lv = lvItem.level as HskLevel;
            const lvMeta = HSK_LEVEL_META[lv];
            const isSelected = activeLevel === lv;
            return (
              <button
                key={lv}
                id={`overview-level-card-${lv}`}
                type="button"
                className={`level-card ${isSelected ? 'active' : ''}`}
                onClick={() => setActiveLevel(lv)}
              >
                <div className="level-card-top">
                  <div>
                    <div className="level-card-title">{lvMeta.label}</div>
                    <div className="level-card-sub">{lvMeta.name}</div>
                  </div>
                  <span className={`badge ${isSelected ? 'badge-primary' : 'badge-neutral'}`}>
                    {lvItem.lessonsTotal} bài
                  </span>
                </div>

                <div className="level-card-metrics">
                  <span><strong>{lvItem.vocabTotal.toLocaleString()}</strong> từ</span>
                  <span>·</span>
                  <span><strong>{lvItem.grammarTotal}</strong> ngữ pháp</span>
                  <span>·</span>
                  <span>
                    <strong>{lv === 1 ? lvItem.charsReadTotal : lvItem.writingCharsTotal}</strong>{' '}
                    {lv === 1 ? 'chữ đọc' : 'chữ viết'}
                  </span>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: 4 }}>
                    <span className="text-subtle">Hoàn thành</span>
                    <span className="mono" style={{ fontWeight: 600, color: isSelected ? 'var(--accent-primary)' : 'var(--ink-secondary)' }}>
                      {lvItem.completionPercent}%
                    </span>
                  </div>
                  <div className="progress-track">
                    <div className={`progress-fill ${isSelected ? 'primary' : ''}`} style={{ width: `${lvItem.completionPercent}%` }} />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4 Core Syllabus Mastery Metrics for Selected Level */}
      <section className="stats-strip" aria-label={`Tiến độ các kỹ năng ${meta.label}`}>
        <Link to="/vocabulary" className="stat-card">
          <span className="stat-label">Từ vựng {meta.label} trọng tâm</span>
          <div className="stat-value">
            <span>{progress.vocabMastered}</span>
            <span className="stat-total">/ {totals.vocabLevel.toLocaleString()} từ</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${vocabPct}%` }} />
          </div>
          <span className="text-subtle" style={{ fontSize: '0.78rem' }}>
            Gồm {totals.vocabLevelNewIn30} từ mới theo chuẩn 3.0 · Tổng kho {totals.vocabTotal.toLocaleString()} từ
          </span>
        </Link>

        <Link to="/grammar" className="stat-card">
          <span className="stat-label">Ngữ pháp {meta.label} (Chuẩn 3.0)</span>
          <div className="stat-value">
            <span>{progress.grammarMastered}</span>
            <span className="stat-total">/ {totals.grammarLevel} điểm</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill primary" style={{ width: `${grammarPct}%` }} />
          </div>
          <span className="text-subtle" style={{ fontSize: '0.78rem' }}>
            100% có công thức, giải thích tiếng Việt & bài tập nhanh
          </span>
        </Link>

        <Link to="/characters" className="stat-card">
          <span className="stat-label">
            {activeLevel === 1 ? 'Chữ Hán nhận đọc HSK 1' : `Chữ Hán bắt buộc viết ${meta.label}`}
          </span>
          <div className="stat-value">
            <span>{progress.charsMastered}</span>
            <span className="stat-total">/ {totals.charsTargetLevel} chữ</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${charPct}%` }} />
          </div>
          <span className="text-subtle" style={{ fontSize: '0.78rem' }}>
            Tổng {totals.charsTotal.toLocaleString()} chữ HSK 1–4 có hướng dẫn nét viết
          </span>
        </Link>

        <Link to="/flashcards" className="stat-card">
          <span className="stat-label">Lịch ôn SRS đến hạn</span>
          <div className="stat-value">
            <span style={{ color: progress.dueFlashcards > 0 ? 'var(--accent-primary)' : 'var(--accent-jade)' }}>
              {progress.dueFlashcards}
            </span>
            <span className="stat-total">thẻ</span>
          </div>
          <span className="text-subtle" style={{ fontSize: '0.8rem', marginTop: 4 }}>
            {progress.vocabLearning} từ {meta.label} đang ôn · {progress.bookmarksCount} mục đã lưu
          </span>
        </Link>
      </section>

      {/* Main 2-column content */}
      <section className="overview-grid">
        <div className="surface surface-pad">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h2>Khu vực học tập {meta.label}</h2>
            <Link to="/lessons" className="btn btn-ghost btn-sm">
              Xem {totals.lessonsLevel} bài {meta.label} <ArrowRight size={14} />
            </Link>
          </div>
          <p className="text-muted" style={{ fontSize: '0.88rem' }}>
            {meta.summary}
          </p>

          <div className="quick-links-grid">
            <Link to="/lessons" className="quick-link">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                <BookOpen size={17} style={{ color: 'var(--accent-primary)' }} />
                <span>Lộ trình {totals.lessonsLevel} Bài {meta.label}</span>
              </div>
              <span className="text-muted" style={{ fontSize: '0.82rem' }}>
                Từ vựng theo chủ đề, ngữ pháp cốt lõi và chữ Hán tích hợp trong từng bài
              </span>
            </Link>

            <Link to="/characters" className="quick-link">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                <PenTool size={17} style={{ color: 'var(--accent-jade)' }} />
                <span>Phòng tập viết chữ Hán</span>
              </div>
              <span className="text-muted" style={{ fontSize: '0.82rem' }}>
                Mô phỏng nét chuẩn & tự viết kiểm tra 400 chữ viết HSK 2–4 và 1.096 chữ đọc
              </span>
            </Link>

            <Link to="/practice" className="quick-link">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                <ClipboardCheck size={17} style={{ color: 'var(--accent-indigo)' }} />
                <span>Thi thử {meta.label} (30 câu)</span>
              </div>
              <span className="text-muted" style={{ fontSize: '0.82rem' }}>
                4 phần: Nghe hiểu, Điền từ, Ngữ pháp & Sắp xếp câu ({meta.mockMinutes} phút)
              </span>
            </Link>

            <Link to="/grammar" className="quick-link">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                <CheckCircle2 size={17} style={{ color: 'var(--accent-ochre)' }} />
                <span>{totals.grammarLevel} điểm Ngữ pháp {meta.label}</span>
              </div>
              <span className="text-muted" style={{ fontSize: '0.82rem' }}>
                Công thức nổi bật, giải thích tiếng Việt & bài tập vận dụng từng chủ điểm
              </span>
            </Link>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="surface surface-pad">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3>Nhịp độ học 14 ngày qua</h3>
              <span className="text-subtle mono" style={{ fontSize: '0.78rem' }}>
                14 ngày gần nhất
              </span>
            </div>
            <div className="heatmap-grid" aria-label="Biểu đồ chuyên cần 14 ngày">
              {heatmap.map((day) => {
                const lvl = day.actions === 0 ? '' : day.actions < 10 ? 'lvl-1' : day.actions < 22 ? 'lvl-2' : 'lvl-3';
                return (
                  <div
                    key={day.date}
                    className={`heatmap-cell ${lvl}`}
                    title={`${day.date}: ${day.actions} lượt học`}
                  />
                );
              })}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, fontSize: '0.76rem' }} className="text-subtle">
              <span>{heatmap[0]?.date}</span>
              <span>Hôm nay ({heatmap[heatmap.length - 1]?.date})</span>
            </div>
          </div>

          <div className="surface surface-pad">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3>Lịch sử luyện tập gần đây</h3>
              <Link to="/practice" className="btn btn-ghost btn-sm">
                Làm đề mới
              </Link>
            </div>
            {recentAttempts.length === 0 ? (
              <p className="text-muted" style={{ fontSize: '0.86rem' }}>
                Chưa có bài kiểm tra nào. Hãy thử làm một bài luyện nhanh hoặc đề thi thử {meta.label}!
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {recentAttempts.slice(0, 4).map((a) => (
                  <div
                    key={a.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '9px 12px',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--bg-canvas)',
                      fontSize: '0.86rem',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span className="badge badge-neutral">HSK {a.level}</span>
                      <span style={{ fontWeight: 600 }}>{formatModeName(a.mode)}</span>
                      <span className="text-subtle" style={{ fontSize: '0.78rem' }}>
                        {a.correct_count}/{a.total_questions} câu
                      </span>
                    </div>
                    <span className={`badge ${a.score_percent >= 60 ? 'badge-jade' : 'badge-primary'}`}>
                      {a.score_percent}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function formatModeName(mode: string) {
  const map: Record<string, string> = {
    vocab: 'Trắc nghiệm Từ vựng',
    cloze: 'Điền từ Cloze',
    listening: 'Luyện Nghe hiểu',
    grammar: 'Trắc nghiệm Ngữ pháp',
    reorder: 'Sắp xếp câu',
    lesson_test: 'Kiểm tra cuối bài',
    mock_exam: 'Thi thử HSK 3.0',
  };
  return map[mode] || mode;
}
