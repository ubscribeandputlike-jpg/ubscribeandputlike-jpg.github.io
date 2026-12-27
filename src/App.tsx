import { useEffect, type ReactNode } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AlertTriangle, LogOut, RefreshCw } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AuroraBackground } from './components/AuroraBackground';
import { AppLayout } from './components/AppLayout';
import { Button } from './components/ui/Button';
import { SplashScreen } from './components/ui/SplashScreen';
import { AuthPage } from './pages/AuthPage';
import { AuthCallbackPage } from './pages/AuthCallbackPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { JoinPage } from './pages/JoinPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { HomePage } from './pages/HomePage';
import { WishesPage } from './pages/WishesPage';
import { MyWishesPage } from './pages/MyWishesPage';
import { CategoryPage } from './pages/CategoryPage';
import { CompletedPage } from './pages/CompletedPage';
import { WishDetailPage } from './pages/WishDetailPage';
import { SettingsPage } from './pages/SettingsPage';
import { NotFoundPage } from './pages/NotFoundPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      refetchOnWindowFocus: true,
      retry: 1,
    },
  },
});

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

function RootRedirect() {
  const { session, loading } = useAuth();
  if (loading) return <SplashScreen label="Открываем US TWO…" />;
  return <Navigate to={session ? '/app' : '/auth'} replace />;
}

function ProfileProblem({
  message,
  onRetry,
  onSignOut,
}: {
  message: string;
  onRetry: () => void;
  onSignOut: () => void;
}) {
  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="glass ring-gradient w-full max-w-md rounded-[2rem] p-6 text-center">
        <span className="mx-auto mb-4 flex size-14 items-center justify-center rounded-[1.25rem] border border-amber-300/20 bg-amber-500/12 text-amber-200">
          <AlertTriangle className="size-6" aria-hidden />
        </span>
        <h1 className="font-display text-[1.5rem] font-semibold text-white">Не удалось загрузить профиль</h1>
        <p className="mt-2 text-sm leading-relaxed text-white/55">{message}</p>
        <div className="mt-5 flex flex-col gap-2.5">
          <Button leftIcon={<RefreshCw className="size-4" aria-hidden />} onClick={onRetry}>
            Попробовать снова
          </Button>
          <Button
            variant="ghost"
            leftIcon={<LogOut className="size-4" aria-hidden />}
            onClick={onSignOut}
          >
            Выйти из аккаунта
          </Button>
        </div>
      </div>
    </div>
  );
}

function RequireAuth({ children }: { children: ReactNode }) {
  const { session, profile, loading, profileError, refreshProfile, signOut } = useAuth();
  const location = useLocation();

  if (loading) return <SplashScreen label="Проверяем вход…" />;
  if (!session) return <Navigate to="/auth" replace state={{ from: location }} />;

  if (!profile) {
    return (
      <ProfileProblem
        message={profileError ?? 'Проверьте соединение с интернетом и попробуйте ещё раз.'}
        onRetry={() => void refreshProfile()}
        onSignOut={() => {
          void signOut().catch(() => undefined);
        }}
      />
    );
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <AuroraBackground />
            <ScrollToTop />
            <Routes>
              <Route path="/" element={<RootRedirect />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/auth/callback" element={<AuthCallbackPage />} />
              <Route path="/auth/reset-password" element={<ResetPasswordPage />} />
              <Route path="/join/:code" element={<JoinPage />} />
              <Route
                path="/onboarding"
                element={
                  <RequireAuth>
                    <OnboardingPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/app"
                element={
                  <RequireAuth>
                    <AppLayout />
                  </RequireAuth>
                }
              >
                <Route index element={<HomePage />} />
                <Route path="wishes" element={<WishesPage />} />
                <Route path="mine" element={<MyWishesPage />} />
                <Route path="category/:categoryId" element={<CategoryPage />} />
                <Route path="done" element={<CompletedPage />} />
                <Route path="wish/:wishId" element={<WishDetailPage />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}
