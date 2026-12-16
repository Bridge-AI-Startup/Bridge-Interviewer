import { lazy, Suspense, type ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router";
import { AppShell, Spinner } from "@/components/AppShell";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AuthProvider, useAuth } from "@/lib/auth";
import { HistoryPage } from "@/pages/History";
import { HomePage } from "@/pages/Home";
import { LandingPage } from "@/pages/Landing";
import { PrivacyPage } from "@/pages/Privacy";
import { SignInPage } from "@/pages/SignIn";

// The interview page brings the editor and the voice SDK: load it only when needed.
const InterviewPage = lazy(() => import("@/pages/Interview").then((m) => ({ default: m.InterviewPage })));

function RequireSignIn({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const location = useLocation();
  if (user === undefined) return <Spinner />;
  if (!user) return <Navigate to="/sign-in" replace state={{ from: location.pathname }} />;
  return children;
}

function HomeOrLanding() {
  const { user } = useAuth();
  if (user === undefined) return <Spinner />;
  return user ? <HomePage /> : <LandingPage />;
}

function NotFound() {
  return (
    <AppShell>
      <h1 className="text-xl font-semibold">Page not found</h1>
    </AppShell>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<Spinner />}>
            <Routes>
              <Route path="/" element={<HomeOrLanding />} />
              <Route path="/sign-in" element={<SignInPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/history" element={<RequireSignIn><HistoryPage /></RequireSignIn>} />
              <Route path="/interviews/:id" element={<RequireSignIn><InterviewPage /></RequireSignIn>} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
