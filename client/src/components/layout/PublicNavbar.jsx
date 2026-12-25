import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import Logo from '../common/Logo.jsx';

export default function PublicNavbar() {
  const { isAuthenticated, isAdmin } = useAuth();
  const location = useLocation();
  const isHome = location.pathname === '/';
  const [mobileOpen, setMobileOpen] = useState(false);

  const linkClass = (path) =>
    `text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
      location.pathname === path
        ? 'text-cyan-300'
        : 'text-slate-300 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-400/[0.1] bg-[#040914]/82 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Single-line brand wordmark */}
        <Link to="/" className="whitespace-nowrap shrink-0" onClick={() => setMobileOpen(false)}>
          <Logo />
        </Link>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-8" aria-label="Primary navigation">
          <Link to="/map" className={linkClass('/map')}>
            Live Map
          </Link>
          <Link to="/analytics" className={linkClass('/analytics')}>
            Analytics
          </Link>
          <a
            href={isHome ? '#how-it-works' : '/#how-it-works'}
            className="text-sm font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            How It Works
          </a>
          <Link
            to={isAuthenticated ? (isAdmin ? '/admin' : '/dashboard') : '/login'}
            className={linkClass(isAuthenticated ? (isAdmin ? '/admin' : '/dashboard') : '/login')}
          >
            {isAuthenticated ? 'Dashboard' : 'Sign In'}
          </Link>
        </nav>

        {/* Zone 3: 1 primary action + mobile menu trigger */}
        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            to="/report"
            className="inline-flex items-center justify-center px-4 py-2 rounded-lg aab-btn-primary text-sm whitespace-nowrap shrink-0"
          >
            Report Issue
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/70 transition-colors"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation panel */}
      {mobileOpen ? (
        <nav
          className="md:hidden border-t border-slate-400/[0.08] bg-[#060f1f]/98 backdrop-blur-xl px-4 py-3 space-y-1 aab-fade-up"
          aria-label="Mobile navigation"
        >
          <Link
            to="/map"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-200 hover:bg-slate-800/70"
          >
            Live Map
          </Link>
          <Link
            to="/analytics"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-200 hover:bg-slate-800/70"
          >
            Analytics
          </Link>
          <a
            href={isHome ? '#how-it-works' : '/#how-it-works'}
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-200 hover:bg-slate-800/70"
          >
            How It Works
          </a>
          <Link
            to={isAuthenticated ? (isAdmin ? '/admin' : '/dashboard') : '/login'}
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-200 hover:bg-slate-800/70"
          >
            {isAuthenticated ? 'Dashboard' : 'Sign In'}
          </Link>
        </nav>
      ) : null}
    </header>
  );
}
