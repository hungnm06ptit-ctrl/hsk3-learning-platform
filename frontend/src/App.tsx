import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { LevelProvider } from './context/LevelContext';
import { Layout } from './components/Layout';
import { OverviewPage } from './pages/OverviewPage';
import { LessonsPage } from './pages/LessonsPage';
import { LessonDetailPage } from './pages/LessonDetailPage';
import { VocabularyPage } from './pages/VocabularyPage';
import { GrammarPage } from './pages/GrammarPage';
import { CharactersPage } from './pages/CharactersPage';
import { FlashcardsPage } from './pages/FlashcardsPage';
import { PracticePage } from './pages/PracticePage';
import { ExamsPage } from './pages/ExamsPage';
import { NotebookPage } from './pages/NotebookPage';
import { GuidePage } from './pages/GuidePage';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <LevelProvider>
          <BrowserRouter>
            <Layout>
              <Routes>
                <Route path="/" element={<OverviewPage />} />
                <Route path="/guide" element={<GuidePage />} />
                <Route path="/lessons" element={<LessonsPage />} />
                <Route path="/lessons/:slug" element={<LessonDetailPage />} />
                <Route path="/vocabulary" element={<VocabularyPage />} />
                <Route path="/grammar" element={<GrammarPage />} />
                <Route path="/characters" element={<CharactersPage />} />
                <Route path="/flashcards" element={<FlashcardsPage />} />
                <Route path="/exams" element={<ExamsPage />} />
                <Route path="/practice" element={<PracticePage />} />
                <Route path="/notebook" element={<NotebookPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Layout>
          </BrowserRouter>
        </LevelProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
