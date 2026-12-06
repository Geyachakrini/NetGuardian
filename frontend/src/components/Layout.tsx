import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  BarChart3,
  BookOpen,
  BrainCircuit,
  FlaskConical,
  HardDriveDownload,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  Settings,
  Shield,
  User,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useNetwork } from "../context/NetworkContext";
import { apiClient } from "../services/api";

const NAV_ITEMS = [
  { to: "/", label: "Overview", icon: LayoutDashboard },
  { to: "/learning", label: "Learning Dashboard", icon: BookOpen },
  { to: "/monitor", label: "Network Monitor", icon: Activity },
  { to: "/predictions", label: "Prediction Engine", icon: BrainCircuit },
  { to: "/resources", label: "Resource Manager", icon: Layers },
  { to: "/offline", label: "Offline Center", icon: HardDriveDownload },
  { to: "/sync", label: "Sync Manager", icon: RefreshCw },
  { to: "/simulation", label: "Network Simulation Lab", icon: FlaskConical },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/settings", label: "Settings", icon: Settings },
];

export function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const { latestSample, networkState, isOnline, pendingSyncCount, simulationActive } = useNetwork();

  const healthQuery = useQuery({
    queryKey: ["health"],
    queryFn: apiClient.getHealth,
    refetchInterval: 10000,
    retry: 1,
  });

  const isBackendReachable = healthQuery.isSuccess && healthQuery.data.status === "ok";
  const effectiveOnline = isOnline && isBackendReachable;

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#0b1120] border-r border-slate-800/80 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-sm shadow-cyan-500/20">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="text-sm font-semibold tracking-tight text-white">NetGuardian</div>
              <div className="text-[10px] uppercase tracking-wider text-cyan-400/90 font-medium">
                SNH-WD-04
              </div>
            </div>
          </div>
          <button
            type="button"
            className="lg:hidden text-slate-400 hover:text-white"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-cyan-500/10 text-cyan-300 border border-cyan-500/25"
                    : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/50 border border-transparent"
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800/80 text-xs text-slate-400">
          <div className="flex items-center justify-between">
            <span>Architecture</span>
            <span className="text-slate-200 font-medium">Phase 7 (Complete)</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Telemetry: {latestSample ? `${latestSample.latency_ms} ms` : "Probing..."}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation Bar */}
        <header className="h-16 bg-[#0b1120]/90 backdrop-blur-md border-b border-slate-800/80 px-4 lg:px-6 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/60"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400">
              <span className="text-slate-500">State:</span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-medium border ${
                  effectiveOnline
                    ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/25"
                    : "bg-rose-500/10 text-rose-300 border-rose-500/25"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    effectiveOnline ? "bg-emerald-400" : "bg-rose-400"
                  }`}
                />
                {effectiveOnline ? `${networkState} (${latestSample ? `${latestSample.latency_ms} ms` : "Connected"})` : "DISCONNECTED"}
              </span>
              {simulationActive && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  SIMULATED
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            {/* Online/Offline Indicator */}
            <div className="flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800">
              {effectiveOnline ? (
                <>
                  <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-slate-300 hidden sm:inline">Online</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-rose-400" />
                  <span className="text-rose-300 hidden sm:inline">Offline</span>
                </>
              )}
            </div>

            {/* Pending Sync Count */}
            <NavLink
              to="/sync"
              className={`flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg border transition-colors ${
                pendingSyncCount > 0
                  ? "bg-amber-500/10 border-amber-500/30 text-amber-300"
                  : "bg-slate-900 border-slate-800 text-slate-300"
              }`}
              title="Pending synchronization operations"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${pendingSyncCount > 0 ? "text-amber-400" : "text-cyan-400"}`} />
              <span>{pendingSyncCount} pending</span>
            </NavLink>

            {/* User Profile */}
            <div className="flex items-center gap-2.5 pl-2 border-l border-slate-800">
              <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-cyan-300">
                <User className="w-4 h-4" />
              </div>
              <div className="hidden md:block text-left">
                <div className="text-xs font-medium text-slate-200">
                  {user?.full_name ?? "Student"}
                </div>
                <div className="text-[11px] text-slate-500 capitalize">
                  {user?.role ?? "student"}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void logout()}
                title="Sign out"
                aria-label="Sign out"
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-slate-800/70 transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
