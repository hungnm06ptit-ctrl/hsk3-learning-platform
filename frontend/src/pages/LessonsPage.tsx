import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, FileText, PenTool, ArrowRight } from 'lucide-react';
import { apiRequest } from '../api/client';
import type { LessonSummary } from '../types';
import { useAuth } from '../context/AuthContext';

export function LessonsPage() {
  const { user } = useAuth();
  const [lessons, setLessons] = useState<LessonSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest<{ lessons: LessonSummary[] }>('/lessons')
      .then((res) => setLessons(res.lessons))
      .finally(() => setLoading(false));
  }, [user]);

  const units = Array.from(new Set(lessons.map((l) => l.unit)));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Lộ trình 20 Bài học HSK 3 (3.0)</h1>
          <p className="page-subtitle">
            Toàn bộ 500 từ vựng mới cấp 3, 81 điểm ngữ pháp và 150 chữ viết tay bắt buộc được chia thành 20 bài học mạch lạc theo chủ đề thực tế.
          </p>
        </div>
        <Link to="/practice" className="btn btn-secondary">
          Thi thử tổng hợp HSK 3.0
        </Link>
      </div>

      {loading ? (
        <div className="surface surface-pad text-muted">Đang tải danh sách 20 bài học...</div>
      ) : (
        units.map((unitName) => (
          <section key={unitName} className="unit-section">
            <h2 className="unit-heading">{unitName}</h2>
            <div className="lessons-grid">
              {lessons
                .filter((l) => l.unit === unitName)
                .map((lesson) => {
                  const pct = lesson.progress?.completionPercent ?? 0;
                  return (
                    <Link key={lesson.id} to={`/lessons/${lesson.slug}`} className="lesson-card" id={`lesson-card-${lesson.id}`}>
                      <div className="lesson-card-top">
                        <span className="lesson-num">BÀI {String(lesson.order).padStart(2, '0')}</span>
                        <span className="lesson-zh">{lesson.titleZh}</span>
                      </div>

                      <div>
                        <h3 style={{ marginBottom: 4 }}>{lesson.title}</h3>
                        <p className="text-muted" style={{ fontSize: '0.85rem', lineHeight: 1.5 }}>
                          {lesson.description}
                        </p>
                      </div>

                      <div className="lesson-meta-row">
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <FileText size={13} /> {lesson.vocabCount} từ
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <BookOpen size={13} /> {lesson.grammarCount} ngữ pháp
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <PenTool size={13} /> {lesson.writingCharCount} chữ viết
                        </span>
                      </div>

                      <div style={{ marginTop: 'auto', paddingTop: 6 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: 5 }}>
                          <span className="text-subtle">Tiến độ bài học</span>
                          <span className="mono" style={{ fontWeight: 600, color: pct >= 80 ? 'var(--accent-jade)' : 'var(--ink-secondary)' }}>
                            {pct}%
                          </span>
                        </div>
                        <div className="progress-track">
                          <div className="progress-fill" style={{ width: `${pct}%` }} />
                        </div>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'flex-end',
                            gap: 4,
                            marginTop: 10,
                            fontSize: '0.84rem',
                            fontWeight: 600,
                            color: 'var(--accent-primary)',
                          }}
                        >
                          <span>Vào học ngay</span>
                          <ArrowRight size={14} />
                        </div>
                      </div>
                    </Link>
                  );
                })}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
