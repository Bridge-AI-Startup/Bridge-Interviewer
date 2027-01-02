import { lazy, Suspense, type ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router";
import { AppShell, PageHeader, Spinner } from "@/components/AppShell";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AuthProvider, useAuth } from "@/lib/auth";
import { useLetIn } from "@/lib/soon";
import { ComingSoonPage } from "@/pages/ComingSoon";
import { HistoryPage } from "@/pages/History";
import { HomePage } from "@/pages/Home";
import { LandingPage } from "@/pages/landing/Landing";
import { AboutPage } from "@/pages/landing/About";
import { PlanPage } from "@/pages/Plan";
import { ProblemsPage } from "@/pages/Problems";
import { PrivacyPage } from "@/pages/Privacy";
import { TermsPage } from "@/pages/Terms";
import { SetupPage } from "@/pages/Setup";
import { AuthCallbackPage, SignUpPage } from "@/pages/SignUp";

// The interview page brings the editor and the voice SDK: load it only when needed.
// A rough cut of the launch video, shown in development only.
const AnimaticPage = lazy(() => import("@/pages/landing/Animatic").then((m) => ({ default: m.AnimaticPage })));
const AnimaticFirstPage = lazy(() => import("@/pages/landing/AnimaticFirst").then((m) => ({ default: m.AnimaticFirstPage })));
const AnimaticThreePage = lazy(() => import("@/pages/landing/AnimaticThree").then((m) => ({ default: m.AnimaticThreePage })));
const InterviewPage = lazy(() => import("@/pages/Interview").then((m) => ({ default: m.InterviewPage })));

/** The app's pages need an account with setup finished: anyone else is sent to sign up, then to setup, then back here. */
function WhenReady({ children }: { children: ReactNode }) {
  const { user, profile, failed } = useAuth();
  const letIn = useLetIn(user?.id);
  const here = useLocation();
  const next = encodeURIComponent(here.pathname + here.search);
  if (failed) {
    return (
      <div role="alert" className="flex justify-center py-16 text-sm text-ink/60">
        Couldn't load your account. Check your connection and reload the page.
      </div>
    );
  }
  if (user === null) return <Navigate to={`/signup?next=${next}`} replace />;
  // Before the site opens, the published app is only for accounts with Unlimited. See `lib/soon.ts`.
  if (user && letIn === undefined) return <Spinner />;
  if (user && !letIn) return <ComingSoonPage />;
  if (user === undefined || profile === undefined) return <Spinner />;
  if (profile === null) return <Navigate to={`/setup?next=${next}`} replace />;
  return children;
}

function NotFound() {
  return (
    <AppShell>
      <PageHeader title="Page not found" sub="That address doesn't lead anywhere." />
    </AppShell>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        {/* The Problems page keeps its search box and filters in the address: a delayed update drops typed letters. */}
        <BrowserRouter useTransitions={false}>
          <Suspense fallback={<Spinner />}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/signup" element={<SignUpPage />} />
              <Route path="/login" element={<SignUpPage returning />} />
              <Route path="/auth/callback" element={<AuthCallbackPage />} />
              <Route path="/setup" element={<SetupPage />} />
              <Route path="/home" element={<WhenReady><HomePage /></WhenReady>} />
              {/* Home was at /practice until 2027-01-02: old links and bookmarks still land. */}
              <Route path="/practice" element={<Navigate to="/home" replace />} />
              <Route path="/problems" element={<WhenReady><ProblemsPage /></WhenReady>} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/notes" element={<Navigate to="/about" replace />} />
              {import.meta.env.DEV && <Route path="/soon" element={<ComingSoonPage />} />}
              {import.meta.env.DEV && <Route path="/animatic" element={<AnimaticPage />} />}
            {import.meta.env.DEV && <Route path="/animatic-first" element={<AnimaticFirstPage />} />}
            {import.meta.env.DEV && <Route path="/animatic-3" element={<AnimaticThreePage />} />}
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/problems" element={<WhenReady><ProblemsPage /></WhenReady>} />
              <Route path="/history" element={<WhenReady><HistoryPage /></WhenReady>} />
              <Route path="/plan" element={<WhenReady><PlanPage /></WhenReady>} />
              <Route path="/interviews/:id" element={<WhenReady><InterviewPage /></WhenReady>} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
