import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  ClipboardList,
  LayoutDashboard,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  ScanLine,
  ShieldAlert,
  ShieldCheck,
  UploadCloud,
  UserPlus,
  X,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate("/");
  };

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-all ${isActive
      ? "bg-cyan-500/15 text-cyan-300 border border-cyan-400/30"
      : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
    }`;

  return (
    <header className="sticky top-0 z-50 border-b border-cyan-500/15 bg-navy-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 shadow-glow transition-transform group-hover:scale-105">
            <ShieldAlert className="h-5 w-5 text-navy-950" />
          </div>
          <div>
            <span className="block text-base font-bold tracking-tight text-white">
              RoadGuard <span className="text-cyan-400">AI</span>
            </span>
            <span className="block text-[10px] font-medium uppercase tracking-widest text-slate-400">
              VVCE · Mysuru Smart City
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          <NavLink to="/" className={navLinkClass} end>
            Home
          </NavLink>
          <NavLink to="/map" className={navLinkClass}>
            <MapPin className="h-4 w-4 text-cyan-400" />
            Live Map
          </NavLink>
          {isAuthenticated && (
            <>
              <NavLink to="/dashboard" className={navLinkClass}>
                <LayoutDashboard className="h-4 w-4 text-cyan-400" />
                Dashboard
              </NavLink>
              <NavLink to="/upload" className={navLinkClass}>
                <UploadCloud className="h-4 w-4 text-cyan-400" />
                Upload Media
              </NavLink>
              <NavLink to="/results" className={navLinkClass}>
                <ScanLine className="h-4 w-4 text-cyan-400" />
                AI Results
              </NavLink>
            </>
          )}
          {isAdmin && (
            <>
              <NavLink to="/admin" className={navLinkClass}>
                <ShieldCheck className="h-4 w-4 text-cyan-400" />
                Admin
              </NavLink>
              <NavLink to="/admin/reports" className={navLinkClass}>
                <ClipboardList className="h-4 w-4 text-cyan-400" />
                Reports
              </NavLink>
            </>
          )}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          {isAuthenticated ? (
            <div className="flex items-center gap-3">
              <div className="rounded-lg border border-slate-700/80 bg-navy-850 px-3 py-1.5 text-right">
                <p className="text-xs font-semibold text-white leading-tight">{user.full_name}</p>
                <p className="text-[10px] font-mono uppercase tracking-wider text-cyan-400">
                  {user.role === "admin" ? "Municipal Admin" : "Citizen Reporter"}
                </p>
              </div>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-rose-500/50 hover:bg-rose-500/10 hover:text-rose-300"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-navy-850 px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:border-cyan-400/50 hover:text-white"
              >
                <LogIn className="h-4 w-4 text-cyan-400" />
                Login
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-2 text-sm font-semibold text-navy-950 transition hover:bg-cyan-400 shadow-glow"
              >
                <UserPlus className="h-4 w-4" />
                Register
              </Link>
            </div>
          )}
        </div>

        <button
          onClick={() => setMobileOpen((prev) => !prev)}
          className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:text-white lg:hidden"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-800 bg-navy-900 px-4 py-4 space-y-2 lg:hidden">
          <NavLink to="/" className={navLinkClass} onClick={() => setMobileOpen(false)} end>
            Home
          </NavLink>
          <NavLink to="/map" className={navLinkClass} onClick={() => setMobileOpen(false)}>
            <MapPin className="h-4 w-4 text-cyan-400" />
            Live Hazard Map
          </NavLink>
          {isAuthenticated && (
            <>
              <NavLink to="/dashboard" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                <LayoutDashboard className="h-4 w-4 text-cyan-400" />
                User Dashboard
              </NavLink>
              <NavLink to="/upload" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                <UploadCloud className="h-4 w-4 text-cyan-400" />
                Upload Road Media
              </NavLink>
              <NavLink to="/results" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                <ScanLine className="h-4 w-4 text-cyan-400" />
                AI Detection Results
              </NavLink>
            </>
          )}
          {isAdmin && (
            <>
              <NavLink to="/admin" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                <ShieldCheck className="h-4 w-4 text-cyan-400" />
                Admin Dashboard
              </NavLink>
              <NavLink
                to="/admin/reports"
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                <ClipboardList className="h-4 w-4 text-cyan-400" />
                Report Management
              </NavLink>
            </>
          )}
          <div className="pt-3 border-t border-slate-800 flex flex-col gap-2">
            {isAuthenticated ? (
              <button
                onClick={handleLogout}
                className="flex items-center justify-center gap-2 rounded-lg bg-rose-500/15 border border-rose-500/30 py-2.5 text-sm font-semibold text-rose-300"
              >
                <LogOut className="h-4 w-4" />
                Sign Out ({user.full_name})
              </button>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center gap-2 rounded-lg border border-slate-700 py-2.5 text-sm font-medium text-white"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center gap-2 rounded-lg bg-cyan-500 py-2.5 text-sm font-semibold text-navy-950"
                >
                  Create Account
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
