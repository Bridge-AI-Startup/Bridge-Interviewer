import { lazy, Suspense, type ReactNode } from "react";
import { BrowserRouter, Route, Routes } from "react-router";
import { AppShell, PageHeader, Spinner } from "@/components/AppShell";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AuthProvider, useAuth } from "@/lib/auth";
import { HistoryPage } from "@/pages/History";
import { HomePage } from "@/pages/Home";
import { LandingPage } from "@/pages/landing/Landing";
import { NotesPage } from "@/pages/landing/Notes";
import { PrivacyPage } from "@/pages/Privacy";

// The interview page brings the editor and the voice SDK: load it only when needed.
// A rough cut of the launch video, shown in development only.
const AnimaticPage = lazy(() => import("@/pages/landing/Animatic").then((m) => ({ default: m.AnimaticPage })));
const AnimaticFirstPage = lazy(() => import("@/pages/landing/AnimaticFirst").then((m) => ({ default: m.AnimaticFirstPage })));
const AnimaticThreePage = lazy(() => import("@/pages/landing/AnimaticThree").then((m) => ({ default: m.AnimaticThreePage })));
const InterviewPage = lazy(() => import("@/pages/Interview").then((m) => ({ default: m.InterviewPage })));

/** Waits for this browser's guest identity before showing pages that call the API. */
function WhenReady({ children }: { children: ReactNode }) {
  const { user, failed } = useAuth();
  if (failed) {
    return (
      <div role="alert" className="flex justify-center py-16 text-sm text-ink/60">
        Couldn't start a session. Check your connection and reload the page.
      </div>
    );
  }
  if (!user) return <Spinner />;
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
        <BrowserRouter>
          <Suspense fallback={<Spinner />}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/practice" element={<WhenReady><HomePage /></WhenReady>} />
              <Route path="/notes" element={<NotesPage />} />
              {import.meta.env.DEV && <Route path="/animatic" element={<AnimaticPage />} />}
            {import.meta.env.DEV && <Route path="/animatic-first" element={<AnimaticFirstPage />} />}
            {import.meta.env.DEV && <Route path="/animatic-3" element={<AnimaticThreePage />} />}
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/history" element={<WhenReady><HistoryPage /></WhenReady>} />
              <Route path="/interviews/:id" element={<WhenReady><InterviewPage /></WhenReady>} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
