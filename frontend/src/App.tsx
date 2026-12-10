import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import axios from "axios";
import { Toaster } from "sonner";
import { useAuthStore } from "@/stores/authStore";
import type { AuthResponse } from "@/types/models";
import { AppShell } from "@/components/layout/AppShell";
import { LoginPage } from "@/pages/LoginPage";
import { RegisterPage } from "@/pages/RegisterPage";
import { OverviewPage } from "@/pages/OverviewPage";
import { TasksPage } from "@/pages/TasksPage";
import { RoadmapPage } from "@/pages/RoadmapPage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

let initialRefreshPromise: Promise<AuthResponse> | null = null;

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { accessToken, isInitialized } = useAuthStore();

  if (!isInitialized) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">Завантаження...</div>;
  }

  if (!accessToken) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

function StagePlaceholder({ title }: { title: string }) {
  return (
    <div className="rounded-xl border bg-card p-6">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">Модуль буде підключено на наступному етапі розробки.</p>
    </div>
  );
}

export default function App() {
  const { setAuth, logout } = useAuthStore();

  useEffect(() => {
    if (!initialRefreshPromise) {
      initialRefreshPromise = axios
        .post<AuthResponse>("/api/auth/refresh", {}, { withCredentials: true })
        .then((res) => res.data)
        .finally(() => {
          initialRefreshPromise = null;
        });
    }

    initialRefreshPromise
      .then((data) => setAuth(data.accessToken, data.user))
      .catch(() => logout());
  }, [setAuth, logout]);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <AppShell />
              </ProtectedRoute>
            }
          >
            <Route path="w/:workspaceId/overview" element={<OverviewPage />} />
            <Route path="w/:workspaceId/tasks" element={<TasksPage />} />
            <Route path="w/:workspaceId/roadmap" element={<RoadmapPage />} />
            <Route path="w/:workspaceId/canvas" element={<StagePlaceholder title="Lean Canvas" />} />
            <Route path="w/:workspaceId/docs" element={<StagePlaceholder title="Docs" />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      <Toaster richColors position="bottom-right" />
    </QueryClientProvider>
  );
}