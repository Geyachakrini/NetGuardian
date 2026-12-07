import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Shield, Sparkles } from "lucide-react";
import { PulseTopologyBackground } from "../components/PulseTopologyBackground";
import { useAuth } from "../context/AuthContext";

export function LoginPage() {
  const navigate = useNavigate();
  const { login, register, demoLogin } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [emailOrUsername, setEmailOrUsername] = useState("");
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === "login") {
        await login(emailOrUsername, password);
      } else {
        await register({
          username,
          full_name: fullName,
          email,
          password,
        });
      }
      navigate("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await demoLogin();
      navigate("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo login failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#0A0E06] text-slate-100 flex items-center justify-center p-4 overflow-hidden">
      <PulseTopologyBackground />
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
        className="relative z-10 w-full max-w-md rounded-2xl bg-[#121A0B]/85 backdrop-blur-md border border-[#2E3D1B]/90 p-7 space-y-6 shadow-2xl"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#6B8A3A] to-[#3A4A22] flex items-center justify-center">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-white">NetGuardian</h1>
            <p className="text-xs text-slate-400">
              Predictive Network Intelligence &amp; Adaptive Learning
            </p>
          </div>
        </div>

        <div className="flex rounded-lg bg-[#0A0E06] p-1 border border-[#2E3D1B] text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`flex-1 py-2 rounded-md transition-colors ${
              mode === "login" ? "bg-[#6B8A3A] text-slate-950 font-semibold" : "text-slate-400"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
            }}
            className={`flex-1 py-2 rounded-md transition-colors ${
              mode === "register" ? "bg-[#6B8A3A] text-slate-950 font-semibold" : "text-slate-400"
            }`}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 text-xs">
          {mode === "login" ? (
            <div>
              <label className="block text-slate-300 mb-1.5">Username or Email</label>
              <input
                type="text"
                required
                value={emailOrUsername}
                onChange={(e) => setEmailOrUsername(e.target.value)}
                placeholder="alex.rivera"
                className="w-full rounded-lg bg-[#0A0E06] border border-[#2E3D1B] px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-[#6B8A3A]/60"
              />
            </div>
          ) : (
            <>
              <div>
                <label className="block text-slate-300 mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Priya Nair"
                  className="w-full rounded-lg bg-[#0A0E06] border border-[#2E3D1B] px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-[#6B8A3A]/60"
                />
              </div>
              <div>
                <label className="block text-slate-300 mb-1.5">Username</label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="priya.nair"
                  className="w-full rounded-lg bg-[#0A0E06] border border-[#2E3D1B] px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-[#6B8A3A]/60"
                />
              </div>
              <div>
                <label className="block text-slate-300 mb-1.5">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="priya@netguardian.edu"
                  className="w-full rounded-lg bg-[#0A0E06] border border-[#2E3D1B] px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-[#6B8A3A]/60"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-slate-300 mb-1.5">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg bg-[#0A0E06] border border-[#2E3D1B] px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-[#6B8A3A]/60"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-lg bg-[#6B8A3A] hover:bg-[#7CA044] text-slate-950 font-semibold text-sm transition-colors disabled:opacity-50"
          >
            {submitting
              ? "Please wait..."
              : mode === "login"
              ? "Sign In"
              : "Create Student Account"}
          </button>
        </form>

        <div className="pt-4 border-t border-[#2E3D1B]/80 space-y-3">
          <button
            type="button"
            onClick={() => void handleDemoLogin()}
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#1B2610] hover:bg-[#2E3D1B] border border-[#3A4A22] text-xs font-medium text-[#D4E3AE] transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Demo Student Login (Alex Rivera)
          </button>
          <div className="text-center">
            <Link
              to="/welcome"
              className="text-[11px] text-slate-400 hover:text-[#D4E3AE] transition-colors"
            >
              ← Back to Launch Page
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
