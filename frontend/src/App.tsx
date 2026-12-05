import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { NetworkProvider } from "./context/NetworkContext";
import { AnalyticsPage } from "./pages/AnalyticsPage";
import { LearningDashboardPage } from "./pages/LearningDashboardPage";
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

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <NetworkProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<OverviewPage />} />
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
    </QueryClientProvider>
  );
}

export default App;
