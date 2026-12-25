import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext.jsx';
import { IncidentProvider } from './context/IncidentContext.jsx';
import ErrorBoundary from './components/common/ErrorBoundary.jsx';
import ProtectedRoute from './components/auth/ProtectedRoute.jsx';
import AiAssistantWidget from './components/ai/AiAssistantWidget.jsx';
import ClickSpark from './components/reactbits/ClickSpark.jsx';

import LandingPage from './pages/LandingPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import SignupPage from './pages/SignupPage.jsx';
import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx';
import CitizenDashboard from './pages/CitizenDashboard.jsx';
import ReportIncidentPage from './pages/ReportIncidentPage.jsx';
import LiveMapPage from './pages/LiveMapPage.jsx';
import IncidentDetailPage from './pages/IncidentDetailPage.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import AnalyticsPage from './pages/AnalyticsPage.jsx';

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <IncidentProvider>
          <ClickSpark sparkColor="#22d3ee">
            <BrowserRouter>
              <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/map" element={<LiveMapPage />} />
              <Route path="/analytics" element={<AnalyticsPage />} />
              <Route path="/report" element={<ReportIncidentPage />} />
              <Route path="/incidents/:id" element={<IncidentDetailPage />} />

              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <CitizenDashboard />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/admin"
                element={
                  <ProtectedRoute requireAdmin>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>

            <AiAssistantWidget />

            <Toaster
              position="top-right"
              toastOptions={{
                duration: 3600,
                style: {
                  background: 'rgba(9, 19, 38, 0.96)',
                  color: '#f1f5f9',
                  border: '1px solid rgba(56, 189, 248, 0.22)',
                  backdropFilter: 'blur(12px)',
                  boxShadow: '0 20px 44px -16px rgba(0, 0, 0, 0.85)',
                  borderRadius: '10px',
                  fontSize: '13px',
                  padding: '10px 14px',
                },
                success: {
                  iconTheme: { primary: '#22d3ee', secondary: '#030b16' },
                },
                error: {
                  iconTheme: { primary: '#fb7185', secondary: '#030b16' },
                },
              }}
            />
            </BrowserRouter>
          </ClickSpark>
        </IncidentProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
