import React, { Suspense, lazy, useEffect, useMemo } from 'react';
import { CacheProvider } from '@emotion/react';
import { Box, CircularProgress, CssBaseline, ThemeProvider } from '@mui/material';
import AOS from 'aos';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { SettingsProvider, useSettings } from './context/SettingsContext';
import { ltrCache, rtlCache } from './theme/rtlCache';
import { createKararyTheme } from './theme/theme';
import { getHomeRouteForRole } from './utils/routes';

const SplashPage = lazy(() => import('./pages/SplashPage').then((m) => ({ default: m.SplashPage })));
const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const StudentHomePage = lazy(() => import('./pages/student/StudentHomePage').then((m) => ({ default: m.StudentHomePage })));
const CourseDetailPage = lazy(() => import('./pages/student/CourseDetailPage').then((m) => ({ default: m.CourseDetailPage })));
const AssignmentDetailPage = lazy(() => import('./pages/student/AssignmentDetailPage').then((m) => ({ default: m.AssignmentDetailPage })));
const LibraryPage = lazy(() => import('./pages/student/LibraryPage').then((m) => ({ default: m.LibraryPage })));
const AnnouncementsPage = lazy(() => import('./pages/student/AnnouncementsPage').then((m) => ({ default: m.AnnouncementsPage })));
const ProfessorHomePage = lazy(() => import('./pages/professor/ProfessorHomePage').then((m) => ({ default: m.ProfessorHomePage })));
const ProfessorMaterialsPage = lazy(() => import('./pages/professor/ProfessorMaterialsPage').then((m) => ({ default: m.ProfessorMaterialsPage })));
const ProfessorAssignmentsPage = lazy(() => import('./pages/professor/ProfessorAssignmentsPage').then((m) => ({ default: m.ProfessorAssignmentsPage })));
const AssignmentReviewPage = lazy(() => import('./pages/professor/AssignmentReviewPage').then((m) => ({ default: m.AssignmentReviewPage })));
const ProfessorProfilePage = lazy(() => import('./pages/professor/ProfessorProfilePage').then((m) => ({ default: m.ProfessorProfilePage })));
const AdminAnnouncementsPage = lazy(() => import('./pages/admin/AdminPages').then((m) => ({ default: m.AdminAnnouncementsPage })));
const AdminStudentsPage = lazy(() => import('./pages/admin/AdminPages').then((m) => ({ default: m.AdminStudentsPage })));
const AdminProfessorsPage = lazy(() => import('./pages/admin/AdminPages').then((m) => ({ default: m.AdminProfessorsPage })));
const AdminLibraryPage = lazy(() => import('./pages/admin/AdminPages').then((m) => ({ default: m.AdminLibraryPage })));

const FullScreenLoader = () => (
  <Box
    sx={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    }}
  >
    <CircularProgress />
  </Box>
);

const ProtectedRoute = ({ children, allowedRole }) => {
  const { hydrated, isAuthenticated, role } = useAuth();
  if (!hydrated) {
    return <FullScreenLoader />;
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  if (allowedRole && role !== allowedRole) {
    return <Navigate to={getHomeRouteForRole(role)} replace />;
  }
  return <>{children}</>;
};

const LocationBoundary = ({ children }) => {
  const { pathname } = useLocation();
  return <ErrorBoundary resetKey={pathname}>{children}</ErrorBoundary>;
};

const AosRouteObserver = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    AOS.refresh();
  }, [pathname]);
  return null;
};

const AppThemedContent = () => {
  const { direction, themeMode } = useSettings();
  const theme = useMemo(() => createKararyTheme(direction, themeMode), [direction, themeMode]);
  const cache = direction === 'rtl' ? rtlCache : ltrCache;
  return (
    <CacheProvider value={cache}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <AuthProvider>
          <BrowserRouter>
            <AosRouteObserver />
            <LocationBoundary>
              <Suspense fallback={<FullScreenLoader />}>
                <Routes>
                  <Route path="/" element={<Navigate to="/splash" replace />} />
                  <Route path="/splash" element={<SplashPage />} />
                  <Route path="/login" element={<LoginPage />} />

                  {/* Student Routes */}
                  <Route path="/home" element={<Navigate to="/courses" replace />} />
                  <Route
                    path="/courses"
                    element={
                      <ProtectedRoute allowedRole="student">
                        <StudentHomePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/course/:id"
                    element={
                      <ProtectedRoute allowedRole="student">
                        <CourseDetailPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/assignment/:id"
                    element={
                      <ProtectedRoute allowedRole="student">
                        <AssignmentDetailPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/task/:id"
                    element={
                      <ProtectedRoute allowedRole="student">
                        <AssignmentDetailPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/library"
                    element={
                      <ProtectedRoute allowedRole="student">
                        <LibraryPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/announcements"
                    element={
                      <ProtectedRoute allowedRole="student">
                        <AnnouncementsPage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Admin Routes */}
                  <Route
                    path="/admin/announcements"
                    element={
                      <ProtectedRoute allowedRole="admin">
                        <AdminAnnouncementsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/students"
                    element={
                      <ProtectedRoute allowedRole="admin">
                        <AdminStudentsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/professors"
                    element={
                      <ProtectedRoute allowedRole="admin">
                        <AdminProfessorsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/library"
                    element={
                      <ProtectedRoute allowedRole="admin">
                        <AdminLibraryPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="/admin" element={<Navigate to="/admin/announcements" replace />} />

                  {/* Shared Settings Route */}
                  <Route
                    path="/settings"
                    element={
                      <ProtectedRoute>
                        <SettingsPage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Professor Routes */}
                  <Route path="/prof/courses" element={<Navigate to="/prof/home" replace />} />
                  <Route path="/prof/classes" element={<Navigate to="/prof/home" replace />} />
                  <Route
                    path="/prof/home"
                    element={
                      <ProtectedRoute allowedRole="professor">
                        <ProfessorHomePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/prof/class/:id/materials"
                    element={
                      <ProtectedRoute allowedRole="professor">
                        <ProfessorMaterialsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/prof/assignments"
                    element={
                      <ProtectedRoute allowedRole="professor">
                        <ProfessorAssignmentsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/prof/assignment-review/:id"
                    element={
                      <ProtectedRoute allowedRole="professor">
                        <AssignmentReviewPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/prof/profile"
                    element={
                      <ProtectedRoute allowedRole="professor">
                        <ProfessorProfilePage />
                      </ProtectedRoute>
                    }
                  />

                  <Route path="*" element={<Navigate to="/splash" replace />} />
                </Routes>
              </Suspense>
            </LocationBoundary>
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </CacheProvider>
  );
};

export const App = () => {
  useEffect(() => {
    AOS.init({
      duration: 500,
      easing: 'ease-out-cubic',
      once: true,
      offset: 20,
      disable: () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    });
  }, []);
  return (
    <SettingsProvider>
      <AppThemedContent />
    </SettingsProvider>
  );
};

export default App;
