import { Link } from 'react-router-dom';
import Logo from '../common/Logo.jsx';

export default function Footer() {
  return (
    <footer className="border-t border-slate-400/[0.1] bg-[#030812]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
        <div className="md:col-span-6 space-y-3.5 max-w-md">
          <Logo />
          <p className="text-sm text-slate-400 leading-relaxed">
            Karachi&apos;s Intelligent Water Response Network. Built for CodeStorm Karachi Hack Day 2026 to turn community reports into prioritized, trackable civic action.
          </p>
        </div>

        <div className="md:col-span-3 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Platform</p>
          <div className="flex flex-col gap-2.5 text-sm text-slate-400">
            <Link to="/map" className="hover:text-cyan-300 transition-colors w-fit">
              Live Incident Map
            </Link>
            <Link to="/report" className="hover:text-cyan-300 transition-colors w-fit">
              Report an Issue
            </Link>
            <Link to="/analytics" className="hover:text-cyan-300 transition-colors w-fit">
              Crisis Analytics
            </Link>
          </div>
        </div>

        <div className="md:col-span-3 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Access</p>
          <div className="flex flex-col gap-2.5 text-sm text-slate-400">
            <Link to="/login" className="hover:text-cyan-300 transition-colors w-fit">
              Sign In
            </Link>
            <Link to="/signup" className="hover:text-cyan-300 transition-colors w-fit">
              Create Citizen Account
            </Link>
            <a href="/#how-it-works" className="hover:text-cyan-300 transition-colors w-fit">
              How It Works
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-400/[0.08]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>© 2026 AABWATCH · Karachi Civic Water Response Initiative</span>
          <span>Informational platform only — not an emergency dispatch service.</span>
        </div>
      </div>
    </footer>
  );
}
