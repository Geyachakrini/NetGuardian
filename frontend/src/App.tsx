import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { NetworkProvider } from "./context/NetworkContext";
import { AnalyticsPage } from "./pages/AnalyticsPage";
import { LaunchPage } from "./pages/LaunchPage";
import { LearningDashboardPage } from "./pages/LearningDashboardPage";
import { LoginPage } from "./pages/LoginPage";
import { NetworkMonitorPage } from "./pages/NetworkMonitorPage";
import { OfflineCenterPage } from "./pages/OfflineCenterPage";
import { OverviewPage } from "./pages/OverviewPage";
import { PredictionEnginePage } from "./pages/PredictionEnginePage";
import { ResourceManagerPage } from "./pages/ResourceManagerPage";
import { SettingsPage } from "./pages/SettingsPage";
import { SimulationLabPage } from "./pages/SimulationLabPage";
import { SyncManagerPage } from "./pages/SyncManagerPage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15000,
      refetchOnWindowFocus: false,
    },
  },
});

function RequireAuth({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

function HomeEntry() {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : <LaunchPage />;
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <NetworkProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<HomeEntry />} />
              <Route path="/welcome" element={<LaunchPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route
                element={
                  <RequireAuth>
                    <Layout />
                  </RequireAuth>
                }
              >
                <Route path="/dashboard" element={<OverviewPage />} />
                <Route path="/learning" element={<LearningDashboardPage />} />
                <Route path="/monitor" element={<NetworkMonitorPage />} />
                <Route path="/predictions" element={<PredictionEnginePage />} />
                <Route path="/resources" element={<ResourceManagerPage />} />
                <Route path="/offline" element={<OfflineCenterPage />} />
                <Route path="/sync" element={<SyncManagerPage />} />
                <Route path="/simulation" element={<SimulationLabPage />} />
                <Route path="/analytics" element={<AnalyticsPage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </NetworkProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
