import { useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  PlusCircle,
  ScanLine,
  ShieldAlert,
  ShieldCheck,
  UploadCloud,
  X,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";

const ROUTE_TITLES = {
  "/dashboard": "Citizen Dashboard",
  "/upload": "Road Image & Video Upload",
  "/results": "AI Detection Results",
  "/map": "Interactive Mysuru Hazard Map",
  "/admin": "Admin Analytics Console",
  "/admin/reports": "Report Management",
};

export default function DashboardLayout({ children }) {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const currentTitle =
    Object.entries(ROUTE_TITLES).find(([path]) => location.pathname.startsWith(path))?.[1] ||
    "RoadGuard AI Workspace";

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const linkClass = ({ isActive }) =>
    `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
      isActive
        ? "bg-cyan-500/15 text-cyan-300 border border-cyan-400/35 shadow-glow-sm"
        : "text-slate-300 border border-transparent hover:bg-slate-800/70 hover:text-white"
    }`;

  const citizenLinks = [
    { to: "/dashboard", label: "User Dashboard", icon: LayoutDashboard },
    { to: "/upload", label: "Upload Image / Video", icon: UploadCloud },
    { to: "/results", label: "AI Detection Results", icon: ScanLine },
    { to: "/map", label: "Interactive Map", icon: MapPin },
  ];

  const adminLinks = [
    { to: "/admin", label: "Admin Dashboard", icon: ShieldCheck },
    { to: "/admin/reports", label: "Report Management", icon: ClipboardList },
  ];

  const SidebarContent = ({ isMobile = false }) => (
    <div className="flex h-full flex-col justify-between">
      <div className="space-y-6">
        {/* Brand */}
        <div className="flex items-center justify-between px-1">
          <Link
            to="/"
            onClick={() => isMobile && setMobileOpen(false)}
            className="flex items-center gap-2.5 group"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 shadow-glow transition-transform group-hover:scale-105">
              <ShieldAlert className="h-5 w-5 text-navy-950" />
            </div>
            {(!collapsed || isMobile) && (
              <div>
                <span className="block text-base font-bold tracking-tight text-white">
                  RoadGuard <span className="text-cyan-400">AI</span>
                </span>
                <span className="block text-[10px] font-medium uppercase tracking-widest text-slate-400">
                  VVCE · Mysuru
                </span>
              </div>
            )}
          </Link>

          {!isMobile && (
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              className="hidden lg:flex h-7 w-7 items-center justify-center rounded-lg border border-slate-800 bg-navy-950 text-slate-400 hover:border-cyan-500/40 hover:text-cyan-300"
              aria-label="Toggle Sidebar"
            >
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
          )}

          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Citizen Workspace Nav */}
        <div className="space-y-1.5">
          {(!collapsed || isMobile) && (
            <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">
              Smart Road Portal
            </p>
          )}
          <nav className="space-y-1">
            {citizenLinks.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/dashboard"}
                  onClick={() => isMobile && setMobileOpen(false)}
                  className={linkClass}
                  title={collapsed && !isMobile ? item.label : undefined}
                >
                  <Icon className="h-5 w-5 shrink-0 text-cyan-400" />
                  {(!collapsed || isMobile) && <span>{item.label}</span>}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Admin Console Nav */}
        {isAdmin && (
          <div className="space-y-1.5">
            {(!collapsed || isMobile) && (
              <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                Municipal Admin
              </p>
            )}
            <nav className="space-y-1">
              {adminLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === "/admin"}
                    onClick={() => isMobile && setMobileOpen(false)}
                    className={linkClass}
                    title={collapsed && !isMobile ? item.label : undefined}
                  >
                    <Icon className="h-5 w-5 shrink-0 text-cyan-400" />
                    {(!collapsed || isMobile) && <span>{item.label}</span>}
                  </NavLink>
                );
              })}
            </nav>
          </div>
        )}
      </div>

      {/* Bottom Links & Session */}
      <div className="space-y-3 border-t border-slate-800/80 pt-4">
        <Link
          to="/"
          onClick={() => isMobile && setMobileOpen(false)}
          className="flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-slate-400 hover:bg-slate-800/70 hover:text-white transition"
        >
          <Home className="h-4 w-4 shrink-0 text-slate-400" />
          {(!collapsed || isMobile) && <span>Back to Landing Page</span>}
        </Link>

        {isAuthenticated ? (
          <div className="space-y-2">
            {(!collapsed || isMobile) && (
              <div className="rounded-xl border border-slate-800 bg-navy-950/80 px-3 py-2.5">
                <p className="truncate text-xs font-semibold text-white">{user.full_name}</p>
                <p className="text-[10px] font-mono uppercase tracking-wider text-cyan-400">
                  {user.role === "admin" ? "Municipal Admin" : "Citizen Reporter"}
                </p>
              </div>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-xl border border-slate-800 bg-navy-950/70 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              {(!collapsed || isMobile) && <span>Sign Out</span>}
            </button>
          </div>
        ) : (
          <Link
            to="/login"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-3 py-2.5 text-xs font-bold text-navy-950 hover:bg-cyan-400"
          >
            <LogIn className="h-4 w-4" />
            {(!collapsed || isMobile) && <span>Sign In</span>}
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-navy-950 text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 border-r border-cyan-500/15 bg-navy-900/95 p-4 transition-all duration-200 sticky top-0 h-screen ${
          collapsed ? "w-20" : "w-64"
        }`}
      >
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col border-r border-cyan-500/20 bg-navy-900 p-5">
            <SidebarContent isMobile />
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-cyan-500/15 bg-navy-950/90 px-4 py-3 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-slate-800 bg-navy-900 p-2 text-slate-300 hover:text-white lg:hidden"
              aria-label="Open Navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h2 className="text-sm font-bold text-white sm:text-base">{currentTitle}</h2>
              <p className="hidden text-[11px] text-slate-400 sm:block">
                VVCE Campus & Mysuru Road Infrastructure Telemetry
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 font-mono text-[11px] font-medium text-cyan-300">
              <span className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
              Mysuru Corridor
            </span>
            <Link
              to="/upload"
              className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-3.5 py-2 text-xs font-bold text-navy-950 shadow-glow-sm transition hover:bg-cyan-400"
            >
              <PlusCircle className="h-4 w-4" />
              <span className="hidden sm:inline">New Road Scan</span>
              <span className="sm:hidden">Scan</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 smart-grid-bg">{children}</main>
      </div>
    </div>
  );
}

