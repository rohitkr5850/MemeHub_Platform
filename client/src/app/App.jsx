import { useEffect, lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

import { useAuth } from '@/features/auth/hooks/useAuth';
import Layout from '@/shared/components/layout/Layout';
import LoadingSpinner from '@/shared/components/ui/LoadingSpinner';

// Lazy loadingg
const Home = lazy(() => import('@/features/memes/pages/Home'));
const Login = lazy(() => import('@/features/auth/pages/Login'));
const ForgotPassword = lazy(() => import('@/features/auth/pages/ForgotPassword'));
const ResetPassword = lazy(() => import('@/features/auth/pages/ResetPassword'));
const Register = lazy(() => import('@/features/auth/pages/Register'));
const MemeStudio = lazy(() => import('@/features/memes/pages/MemeStudio'));
const MemeDetail = lazy(() => import('@/features/memes/pages/MemeDetail'));
const Dashboard = lazy(() => import('@/features/dashboard/pages/Dashboard'));
const Profile = lazy(() => import('@/features/profile/pages/Profile'));
const Leaderboard = lazy(() => import('@/features/leaderboard/pages/Leaderboard'));
const NotFound = lazy(() => import('@/app/pages/NotFound'));

// Protected route component 
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingSpinner />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

function App() {
  const { checkAuth } = useAuth();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  return (
    <Suspense
      fallback={
        <div className="h-screen w-full flex items-center justify-center">
          <LoadingSpinner size="lg" />
        </div>
      }
    >
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="meme/:id" element={<MemeDetail />} />
          <Route
            path="leaderboard"
            element={
              <ProtectedRoute>
                <Leaderboard />
              </ProtectedRoute>
            }
          />

          {/* Protected routes */}
          <Route
            path="create"
            element={
              <ProtectedRoute>
                <MemeStudio />
              </ProtectedRoute>
            }
          />
          <Route
            path="dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />

          {/* Auth routes */}
          <Route path="login" element={<Login />} />
          <Route path="forgot-password" element={<ForgotPassword />} />
          <Route path="reset-password" element={<ResetPassword />} />
          <Route path="register" element={<Register />} />

          {/* 404 route */}
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}

export default App;
