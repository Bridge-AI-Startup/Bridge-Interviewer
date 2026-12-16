import type { ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router";
import { AppShell, Spinner } from "@/components/AppShell";
import { AuthProvider, useAuth } from "@/lib/auth";
import { HomePage } from "@/pages/Home";
import { InterviewPage } from "@/pages/Interview";
import { SignInPage } from "@/pages/SignIn";

function RequireSignIn({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const location = useLocation();
  if (user === undefined) return <Spinner />;
  if (!user) return <Navigate to="/sign-in" replace state={{ from: location.pathname }} />;
  return children;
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
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/sign-in" element={<SignInPage />} />
          <Route path="/" element={<RequireSignIn><HomePage /></RequireSignIn>} />
          <Route path="/interviews/:id" element={<RequireSignIn><InterviewPage /></RequireSignIn>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
