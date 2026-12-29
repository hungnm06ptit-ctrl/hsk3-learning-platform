import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  BookOpen,
  Compass,
  FileText,
  PenTool,
  Layers,
  ClipboardCheck,
  Award,
  Bookmark,
  Sun,
  Moon,
  Menu,
  LogOut,
  LogIn,
  Flame,
  GraduationCap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { HSK_LEVELS, useLevel } from '../context/LevelContext';
import { AuthModal } from './AuthModal';

const NAV_ITEMS = [
  { group: 'Học tập', to: '/', label: 'Tổng quan', icon: Compass, end: true },
  { group: 'Học tập', to: '/guide', label: 'Hướng dẫn học', icon: GraduationCap, badge: '1–4' },
  { group: 'Học tập', to: '/lessons', label: 'Lộ trình & Bài khóa', icon: BookOpen, badge: '67' },
  { group: 'Kho kiến thức', to: '/vocabulary', label: 'Từ vựng HSK 1–4', icon: FileText, badge: '2000' },
  { group: 'Kho kiến thức', to: '/grammar', label: 'Ngữ pháp HSK 1–4', icon: BookOpen, badge: '286' },
  { group: 'Kho kiến thức', to: '/characters', label: 'Chữ Hán & Tập viết', icon: PenTool, badge: '400' },
  { group: 'Ôn luyện & Thi', to: '/exams', label: 'Đề thi sát thật 3.0', icon: Award, badge: '8' },
  { group: 'Ôn luyện & Thi', to: '/flashcards', label: 'Flashcard SRS', icon: Layers },
  { group: 'Ôn luyện & Thi', to: '/practice', label: 'Luyện nhanh kỹ năng', icon: ClipboardCheck },
  { group: 'Cá nhân', to: '/notebook', label: 'Sổ tay của tôi', icon: Bookmark },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, openAuthModal, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { activeLevel, setActiveLevel } = useLevel();
  const location = useLocation();

  const routeTitles: Record<string, string> = {
    '/': `Tổng quan lộ trình HSK ${activeLevel} (3.0)`,
    '/guide': `Hướng dẫn cách học & Lộ trình HSK ${activeLevel}`,
    '/lessons': `Lộ trình & Bài khóa HSK ${activeLevel} (3.0)`,
    '/vocabulary': 'Kho 2.000 Từ vựng HSK 1–4 (3.0)',
    '/grammar': 'Hệ thống 286 Ngữ pháp HSK 1–4',
    '/characters': 'Chữ Hán & Luyện viết thứ tự nét',
    '/exams': `Đề thi sát thật HSK ${activeLevel} (Chuẩn 3.0)`,
    '/flashcards': 'Ôn tập Flashcard SRS (SM-2)',
    '/practice': `Luyện nhanh kỹ năng HSK ${activeLevel}`,
    '/notebook': 'Sổ tay & Ghi chú cá nhân',
  };

  const currentTitle =
    routeTitles[location.pathname] ||
    (location.pathname.startsWith('/lessons/') ? 'Chi tiết bài học HSK 3.0' : 'HánNgữ HSK 3.0');

  const groups = ['Học tập', 'Kho kiến thức', 'Ôn luyện & Thi', 'Cá nhân'];

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`} aria-label="Điều hướng chính">
        <div className="sidebar-brand">
          <div className="brand-seal" aria-hidden="true">
            汉
          </div>
          <div className="brand-meta">
            <span className="brand-name">HánNgữ HSK 3.0</span>
            <span className="brand-sub">Trọn bộ HSK 1–4 (2026)</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {groups.map((grp) => (
            <div key={grp}>
              <div className="nav-group-label">{grp}</div>
              {NAV_ITEMS.filter((item) => item.group === grp).map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                    onClick={() => setSidebarOpen(false)}
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                    {item.badge && <span className="nav-badge">{item.badge}</span>}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          {user ? (
            <div className="user-pill">
              <div className="user-avatar">{user.displayName.slice(0, 1).toUpperCase()}</div>
              <div className="user-pill-info">
                <div className="user-pill-name">{user.displayName}</div>
                <div className="user-pill-sub" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Flame size={12} style={{ color: 'var(--accent-primary)' }} />
                  <span>{user.streakDays} ngày liên tiếp</span>
                </div>
              </div>
              <button
                id="sidebar-logout-btn"
                type="button"
                className="btn-ghost"
                onClick={logout}
                title="Đăng xuất"
                aria-label="Đăng xuất"
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <button
              id="sidebar-login-btn"
              type="button"
              className="btn btn-primary"
              style={{ width: '100%' }}
              onClick={openAuthModal}
            >
              <LogIn size={16} />
              <span>Đăng nhập / Lưu tiến độ</span>
            </button>
          )}
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left" style={{ minWidth: 0 }}>
            <button
              id="mobile-menu-toggle"
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label="Mở menu điều hướng"
            >
              <Menu size={20} />
            </button>
            <span className="topbar-title-text">{currentTitle}</span>
          </div>

          <div className="topbar-right">
            <div className="level-switcher" role="group" aria-label="Chọn giáo trình HSK 3.0">
              {HSK_LEVELS.map((lv) => (
                <button
                  key={lv}
                  id={`global-hsk-level-${lv}`}
                  type="button"
                  className={`level-pill ${activeLevel === lv ? 'active' : ''}`}
                  onClick={() => setActiveLevel(lv)}
                  aria-pressed={activeLevel === lv}
                >
                  HSK {lv}
                </button>
              ))}
            </div>

            <button
              id="theme-toggle-btn"
              type="button"
              className="btn-icon"
              onClick={toggleTheme}
              title={theme === 'light' ? 'Chuyển sang giao diện tối dịu mắt' : 'Chuyển sang giao diện sáng giấy gạo'}
              aria-label="Chuyển đổi giao diện sáng tối"
            >
              {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
            </button>
            {!user && (
              <button
                id="topbar-login-btn"
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={openAuthModal}
              >
                <LogIn size={15} />
                <span>Đăng nhập</span>
              </button>
            )}
          </div>
        </header>

        <main className="page-container">{children}</main>
      </div>

      <AuthModal />
    </div>
  );
}
