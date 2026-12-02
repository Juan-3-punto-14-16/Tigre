import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/AppLayout';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/useAuth';
import { CurriculumPage } from './pages/CurriculumPage';
import { DebtsPage } from './pages/DebtsPage';
import { GradesPage } from './pages/GradesPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { OrientationPage } from './pages/OrientationPage';
import { ProfessorsPage } from './pages/ProfessorsPage';
import { RegistrationPage } from './pages/RegistrationPage';
import { ScheduledSubjectsPage } from './pages/ScheduledSubjectsPage';
import { WorkshopsPage } from './pages/WorkshopsPage';

function RequireAuth({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route
            element={
              <RequireAuth>
                <AppLayout />
              </RequireAuth>
            }
          >
            <Route path="/" element={<HomePage />} />
            <Route path="/subjects/scheduled" element={<ScheduledSubjectsPage />} />
            <Route path="/subjects/curriculum" element={<CurriculumPage />} />
            <Route path="/registration" element={<RegistrationPage />} />
            <Route path="/grades" element={<GradesPage />} />
            <Route path="/professors" element={<ProfessorsPage />} />
            <Route path="/debts" element={<DebtsPage />} />
            <Route path="/workshops" element={<WorkshopsPage />} />
            <Route path="/orientation" element={<OrientationPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
