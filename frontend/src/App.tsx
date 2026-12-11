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
import { LeanCanvasPage } from "@/pages/LeanCanvasPage";
import { DocsPage } from "@/pages/DocsPage";
import { PublicWorkspacePage } from "@/pages/PublicWorkspacePage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 1000 * 60 * 60,
      networkMode: "offlineFirst",
      refetchOnWindowFocus: false,
      retry: (failureCount) => (typeof navigator !== "undefined" && !navigator.onLine ? false : failureCount < 1),
    },
    mutations: {
      networkMode: "offlineFirst",
    },
  },
});

let initialRefreshPromise: Promise<AuthResponse> | null = null;

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { accessToken, isInitialized } = useAuthStore();

  if (!isInitialized) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Завантаження...
      </div>
    );
  }

  if (!accessToken) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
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
          <Route path="/share/:token" element={<PublicWorkspacePage />} />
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
            <Route path="w/:workspaceId/canvas" element={<LeanCanvasPage />} />
            <Route path="w/:workspaceId/docs" element={<DocsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      <Toaster richColors position="bottom-right" />
    </QueryClientProvider>
  );
}