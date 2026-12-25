import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  FilePlus2,
  Home,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Radio,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useIncidents } from '../../context/IncidentContext.jsx';
import Logo from '../common/Logo.jsx';
import DemoBanner from '../common/DemoBanner.jsx';

export default function AppShell({ title, subtitle, actions, children }) {
  const { profile, isAuthenticated, isAdmin, isDemoMode, signOut, enterDemoMode } = useAuth();
  const { realtimeActive } = useIncidents();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = [
    { to: '/dashboard', label: 'Citizen Dashboard', icon: LayoutDashboard, show: isAuthenticated },
    { to: '/report', label: 'Report Incident', icon: FilePlus2, show: true },
    { to: '/map', label: 'Live Incident Map', icon: MapPin, show: true },
    { to: '/analytics', label: 'Intelligence Analytics', icon: BarChart3, show: true },
    { to: '/admin', label: 'Admin Console', icon: ShieldCheck, show: isAdmin },
    { to: '/', label: 'Public Overview', icon: Home, show: true },
  ].filter((item) => item.show);

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  const initials = (profile?.full_name || 'A')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-400/[0.08]">
        <Link to="/" onClick={() => setSidebarOpen(false)}>
          <Logo />
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Workspace navigation">
        <p className="px-3 pb-2 text-[11px] font-medium tracking-wider uppercase text-slate-500">
          Workspace
        </p>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `group flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 whitespace-nowrap ${
                  isActive
                    ? 'bg-cyan-400/[0.11] text-cyan-200 border border-cyan-400/20 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50 border border-transparent'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`w-4 h-4 shrink-0 transition-colors ${
                      isActive ? 'text-cyan-300' : 'text-slate-500 group-hover:text-slate-300'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-400/[0.08] space-y-3.5 bg-[#050c19]/70">
        {realtimeActive ? (
          <div className="flex items-center gap-2 text-xs text-emerald-400 px-1">
            <Radio className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Realtime updates active</span>
          </div>
        ) : null}

        {isDemoMode && isAuthenticated ? (
          <div className="space-y-1.5">
            <p className="text-[11px] font-medium text-slate-500 px-1">Preview Workspace</p>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#040a16] border border-slate-400/[0.1]">
              <button
                type="button"
                onClick={() => {
                  enterDemoMode('citizen');
                  navigate('/dashboard');
                }}
                className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  !isAdmin
                    ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/25'
                    : 'text-slate-400 hover:text-white border border-transparent'
                }`}
              >
                Citizen
              </button>
              <button
                type="button"
                onClick={() => {
                  enterDemoMode('admin');
                  navigate('/admin');
                }}
                className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  isAdmin
                    ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/25'
                    : 'text-slate-400 hover:text-white border border-transparent'
                }`}
              >
                Admin
              </button>
            </div>
          </div>
        ) : null}

        {isAuthenticated ? (
          <div className="flex items-center justify-between gap-2.5 pt-1">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500/25 to-sky-600/20 border border-cyan-400/25 flex items-center justify-center text-xs font-semibold text-cyan-200 shrink-0"
                aria-hidden="true"
              >
                {initials}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-100 truncate">{profile?.full_name}</p>
                <p className="text-xs text-slate-500 truncate capitalize">
                  {profile?.role}
                  {profile?.isDemoSession ? ' · Demo' : ''}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors shrink-0"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <Link
            to="/login"
            className="block w-full text-center px-3 py-2.5 rounded-lg aab-btn-secondary text-sm font-medium"
          >
            Sign In
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen text-slate-100 flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#050d1c]/95 backdrop-blur-xl border-r border-slate-400/[0.09] z-30">
        {renderSidebarContent()}
      </aside>

      {/* Mobile drawer */}
      {sidebarOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#060f1f] border-r border-slate-400/[0.12] z-10 shadow-2xl">
            {renderSidebarContent()}
          </aside>
        </div>
      ) : null}

      {/* Main viewport */}
      <div className="relative flex-1 lg:pl-64 flex flex-col min-w-0">
        <div
          className="pointer-events-none fixed top-0 right-0 w-[55vw] h-[40vh] rounded-full bg-cyan-500/[0.05] blur-[130px] -z-10"
          aria-hidden="true"
        />
        <header className="sticky top-0 z-30 min-h-16 px-4 sm:px-6 lg:px-8 py-3 border-b border-slate-400/[0.09] bg-[#040914]/82 backdrop-blur-xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/70 shrink-0 transition-colors"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-xl font-semibold text-white truncate tracking-tight">
                {title}
              </h1>
              {subtitle ? (
                <p className="text-xs text-slate-400 truncate hidden sm:block mt-0.5">{subtitle}</p>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">{actions}</div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto space-y-6 aab-fade-up">
          <DemoBanner compact />
          {children}
        </main>
      </div>
    </div>
  );
}
