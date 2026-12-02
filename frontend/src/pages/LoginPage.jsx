import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, CheckCircle2, KeyRound, LogIn, ShieldAlert, ShieldCheck, User } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { extractApiError } from "../services/api";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;
  const successMessage = location.state?.successMessage || "";

  const [email, setEmail] = useState(location.state?.registeredEmail || "");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submitCredentials = async (targetEmail, targetPassword) => {
    setError("");
    setLoading(true);
    try {
      const user = await login(targetEmail, targetPassword);
      if (from) {
        navigate(from, { replace: true });
      } else {
        navigate(user.role === "admin" ? "/admin" : "/dashboard", { replace: true });
      }
    } catch (err) {
      setError(extractApiError(err, "Invalid email or password."));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    submitCredentials(email, password);
  };

  return (
    <div className="flex min-h-[82vh] items-center justify-center px-4 py-12 smart-grid-bg">
      <div className="w-full max-w-md rounded-2xl border border-cyan-500/25 bg-navy-900/95 p-8 shadow-2xl backdrop-blur animate-fade-in-up">
        <div className="mb-6 grid grid-cols-2 rounded-xl border border-slate-800 bg-navy-950 p-1 text-xs font-semibold">
          <span className="rounded-lg bg-cyan-500 py-2 text-center text-navy-950">Sign In</span>
          <Link to="/register" className="rounded-lg py-2 text-center text-slate-300 hover:text-white">
            Create Account
          </Link>
        </div>

        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 shadow-glow">
            <ShieldAlert className="h-6 w-6 text-navy-950" />
          </div>
          <h1 className="text-2xl font-bold text-white">Sign in to RoadGuard AI</h1>
          <p className="mt-1 text-sm text-slate-400">
            Access Citizen Reporting or Mysuru Municipal Admin Console
          </p>
        </div>

        {successMessage && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>{successMessage}</span>
          </div>
        )}

        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@vvce.ac.in"
              className="w-full rounded-xl border border-slate-700 bg-navy-950 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-slate-700 bg-navy-950 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-bold text-navy-950 shadow-glow transition hover:bg-cyan-400 disabled:opacity-50"
          >
            <LogIn className="h-4 w-4" />
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        {/* Quick Demo Credentials for College Evaluation */}
        <div className="mt-6 rounded-xl border border-slate-800 bg-navy-950/80 p-4 space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-cyan-400">
            <KeyRound className="h-3.5 w-3.5" />
            Quick Demo Accounts
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                setEmail("citizen@vvce.ac.in");
                setPassword("User@123");
                submitCredentials("citizen@vvce.ac.in", "User@123");
              }}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-navy-850 px-3 py-2 text-xs font-medium text-slate-200 hover:border-cyan-400/50 hover:text-cyan-300"
            >
              <User className="h-3.5 w-3.5 text-cyan-400" />
              Citizen Demo
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                setEmail("admin@roadguard.ai");
                setPassword("Admin@123");
                submitCredentials("admin@roadguard.ai", "Admin@123");
              }}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-navy-850 px-3 py-2 text-xs font-medium text-slate-200 hover:border-cyan-400/50 hover:text-cyan-300"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-cyan-400" />
              Admin Demo
            </button>
          </div>
          <p className="text-[11px] text-slate-500 font-mono">
            Citizen: citizen@vvce.ac.in / User@123 · Admin: admin@roadguard.ai / Admin@123
          </p>
        </div>

        <p className="mt-6 text-center text-sm text-slate-400">
          New to RoadGuard AI?{" "}
          <Link to="/register" className="font-semibold text-cyan-400 hover:text-cyan-300">
            Create Citizen Account
          </Link>
        </p>
      </div>
    </div>
  );
}
