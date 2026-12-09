import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { AuthProvider } from './context/AuthContext';
import { AmbientProvider } from './context/AmbientContext';
import { AuthModal } from './components/common/AuthModal';
import { HomePage } from './pages/HomePage';
import { TemplatesPage } from './pages/TemplatesPage';
import { EditorPage } from './pages/EditorPage';
import { DashboardPage } from './pages/DashboardPage';
import { PublicInvitePage } from './pages/PublicInvitePage';

export default function App() {
  return (
    <ErrorBoundary>
      <AmbientProvider>
        <AuthProvider>
          <BrowserRouter>
            <AuthModal />
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/templates" element={<TemplatesPage />} />
              <Route path="/editor" element={<EditorPage />} />
              <Route path="/editor/:invitationId" element={<EditorPage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/invite/:slug" element={<PublicInvitePage mode="published" />} />
              <Route path="/preview/demo/:templateId" element={<PublicInvitePage mode="demo" />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </AmbientProvider>
    </ErrorBoundary>
  );
}
