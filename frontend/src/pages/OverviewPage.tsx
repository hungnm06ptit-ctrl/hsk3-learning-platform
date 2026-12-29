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
} from 'lucide-react';
import { apiRequest } from '../api/client';
import type { OverviewData } from '../types';
import { useAuth } from '../context/AuthContext';

export function OverviewPage() {
  const { user, signInWithGoogle } = useAuth();
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest<OverviewData>('/overview')
      .then(setData)
      .finally(() => setLoading(false));
  }, [user]);

  if (loading || !data) {
    return (
      <div className="surface surface-pad" style={{ textAlign: 'center', padding: '56px 24px' }}>
        <p className="text-muted">Đang tải tổng quan chương trình HSK 3 (3.0)...</p>
      </div>
    );
  }

  const { totals, progress, heatmap, recommendedLesson, recentAttempts } = data;
  const goalPct = Math.min(100, Math.round((progress.todayActions / Math.max(1, progress.dailyGoal)) * 100));
  const vocabPct = Math.round((progress.vocabMasteredL3 / Math.max(1, totals.vocabLevel3)) * 100);
  const grammarPct = Math.round((progress.grammarMasteredL3 / Math.max(1, totals.grammarLevel3)) * 100);
  const charPct = Math.round((progress.charsMasteredL3 / Math.max(1, totals.writingCharsLevel3)) * 100);

  return (
    <div>
      <section className="hero-banner">
        <div>
          <div className="hero-eyebrow">Chương trình HSK 3 · Chuẩn HSK 3.0 (2025–2026)</div>
          <h1>
            {user ? `Chào ${user.displayName}, tiếp tục chinh phục HSK 3.0` : 'Chinh phục trọn bộ HSK 3 chuẩn 3.0 một cách hệ thống'}
          </h1>
          <p className="page-subtitle">
            Tổng hợp đầy đủ <strong>{totals.vocabTotal.toLocaleString()} từ vựng</strong> (500 từ trọng tâm cấp 3),{' '}
            <strong>{totals.grammarLevel3} điểm ngữ pháp cấp 3</strong> từ giáo trình chuẩn,{' '}
            <strong>{totals.writingCharsLevel3} chữ Hán luyện viết nét</strong> và hệ thống ôn tập SRS SM-2.
          </p>

          <div className="hero-actions">
            {recommendedLesson && (
              <Link
                id="hero-resume-lesson-btn"
                to={`/lessons/${recommendedLesson.slug}`}
                className="btn btn-primary"
              >
                <BookOpen size={17} />
                <span>Học Bài {recommendedLesson.order}: {recommendedLesson.title}</span>
                <ArrowRight size={16} />
              </Link>
            )}
            <Link id="hero-flashcards-btn" to="/flashcards" className="btn btn-secondary">
              <Layers size={17} />
              <span>
                Ôn Flashcard SRS {progress.dueFlashcards > 0 ? `(${progress.dueFlashcards} thẻ đến hạn)` : ''}
              </span>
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

      {/* 4 Core Syllabus Mastery Metrics */}
      <section className="stats-strip" aria-label="Tiến độ các kỹ năng HSK 3.0">
        <Link to="/vocabulary" className="stat-card">
          <span className="stat-label">Từ vựng HSK 3 trọng tâm</span>
          <div className="stat-value">
            <span>{progress.vocabMasteredL3}</span>
            <span className="stat-total">/ {totals.vocabLevel3} từ</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${vocabPct}%` }} />
          </div>
          <span className="text-subtle" style={{ fontSize: '0.78rem' }}>
            Gồm {totals.vocabNewIn30} từ mới theo chuẩn 3.0 · +500 từ HSK 1–2
          </span>
        </Link>

        <Link to="/grammar" className="stat-card">
          <span className="stat-label">Ngữ pháp HSK 3 (PDF chuẩn)</span>
          <div className="stat-value">
            <span>{progress.grammarMasteredL3}</span>
            <span className="stat-total">/ {totals.grammarLevel3} điểm</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill primary" style={{ width: `${grammarPct}%` }} />
          </div>
          <span className="text-subtle" style={{ fontSize: '0.78rem' }}>
            Kèm {totals.grammarTotal - totals.grammarLevel3} điểm nền tảng HSK 1–2
          </span>
        </Link>

        <Link to="/characters" className="stat-card">
          <span className="stat-label">Chữ Hán bắt buộc viết tay</span>
          <div className="stat-value">
            <span>{progress.charsMasteredL3}</span>
            <span className="stat-total">/ {totals.writingCharsLevel3} chữ</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${charPct}%` }} />
          </div>
          <span className="text-subtle" style={{ fontSize: '0.78rem' }}>
            Tổng {totals.charsTotal} chữ nhận đọc HSK 1–3 có thứ tự nét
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
            {progress.vocabLearningL3} từ đang ôn · {progress.bookmarksCount} mục đã lưu
          </span>
        </Link>
      </section>

      {/* Main 2-column content */}
      <section className="overview-grid">
        <div className="surface surface-pad">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h2>Các khu vực học tập chính</h2>
            <Link to="/lessons" className="btn btn-ghost btn-sm">
              Xem cả 20 bài <ArrowRight size={14} />
            </Link>
          </div>
          <p className="text-muted" style={{ fontSize: '0.88rem' }}>
            Mỗi bài học kết hợp 25 từ vựng theo chủ đề, 3–8 điểm ngữ pháp cốt lõi và 7–8 chữ Hán luyện viết tay.
          </p>

          <div className="quick-links-grid">
            <Link to="/lessons" className="quick-link">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                <BookOpen size={17} style={{ color: 'var(--accent-primary)' }} />
                <span>Lộ trình 20 Bài học</span>
              </div>
              <span className="text-muted" style={{ fontSize: '0.82rem' }}>
                Học tuần tự từ đời sống, ẩm thực đến môi trường & lập luận
              </span>
            </Link>

            <Link to="/characters" className="quick-link">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                <PenTool size={17} style={{ color: 'var(--accent-jade)' }} />
                <span>Phòng tập viết chữ Hán</span>
              </div>
              <span className="text-muted" style={{ fontSize: '0.82rem' }}>
                Mô phỏng nét chuẩn & tự viết kiểm tra 150 chữ HSK 3
              </span>
            </Link>

            <Link to="/practice" className="quick-link">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                <ClipboardCheck size={17} style={{ color: 'var(--accent-indigo)' }} />
                <span>Thi thử HSK 3.0 (30 câu)</span>
              </div>
              <span className="text-muted" style={{ fontSize: '0.82rem' }}>
                4 phần: Nghe hiểu, Điền từ, Ngữ pháp & Sắp xếp câu
              </span>
            </Link>

            <Link to="/grammar" className="quick-link">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                <CheckCircle2 size={17} style={{ color: 'var(--accent-ochre)' }} />
                <span>81 điểm Ngữ pháp HSK 3</span>
              </div>
              <span className="text-muted" style={{ fontSize: '0.82rem' }}>
                Công thức nổi bật, giải thích tiếng Việt & bài tập từng điểm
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
                Chưa có bài kiểm tra nào. Hãy thử làm một bài luyện nhanh hoặc đề thi thử HSK 3.0!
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
                    <div>
                      <span style={{ fontWeight: 600 }}>{formatModeName(a.mode)}</span>
                      <span className="text-subtle" style={{ marginLeft: 8, fontSize: '0.78rem' }}>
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
