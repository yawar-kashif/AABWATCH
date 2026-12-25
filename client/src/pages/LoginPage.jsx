import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowRight, Loader2, Shield, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import PublicNavbar from '../components/layout/PublicNavbar.jsx';
import DemoBanner from '../components/common/DemoBanner.jsx';
import AuroraBackground from '../components/reactbits/AuroraBackground.jsx';

export default function LoginPage() {
  const { signIn, isDemoMode, enterDemoMode } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await signIn({ email: email.trim(), password });
      toast.success('Signed in to AABWATCH');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoEnter = (role) => {
    enterDemoMode(role);
    toast.success(`Entered labeled Demo ${role === 'admin' ? 'Admin' : 'Citizen'} preview`);
    navigate(role === 'admin' ? '/admin' : '/dashboard', { replace: true });
  };

  return (
    <div className="min-h-screen text-slate-100 flex flex-col">
      <PublicNavbar />

      <main className="relative flex-1 flex items-center justify-center px-4 py-14 overflow-hidden">
        <AuroraBackground className="opacity-70" />
        <div
          className="pointer-events-none absolute inset-0 aab-grid-bg [mask-image:radial-gradient(ellipse_60%_50%_at_50%_30%,#000_25%,transparent_100%)]"
          aria-hidden="true"
        />
        <div className="relative w-full max-w-md space-y-6 aab-fade-up">
          <div className="space-y-2 text-center">
            <h1 className="font-display text-3xl font-semibold text-white tracking-tight">
              Sign in to AABWATCH
            </h1>
            <p className="text-sm text-slate-400 leading-relaxed">
              Track your submitted water reports, receive status updates, or manage verified incidents.
            </p>
          </div>

          <DemoBanner compact />

          <form
            onSubmit={handleSubmit}
            className="p-6 sm:p-7 rounded-2xl aab-surface space-y-5"
          >
            {error ? (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-200 leading-relaxed">
                {error}
              </div>
            ) : null}

            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-xs font-medium text-slate-300">
                Email address
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl aab-input text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="block text-xs font-medium text-slate-300">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs text-cyan-400 hover:text-cyan-300 transition-colors"
                >
                  Forgot password?
                </Link>
              </div>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full px-3.5 py-2.5 rounded-xl aab-input text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl aab-btn-primary text-sm disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </>
              )}
            </button>

            <p className="text-xs text-center text-slate-400 pt-1">
              New to AABWATCH?{' '}
              <Link
                to="/signup"
                className="text-cyan-300 hover:text-cyan-200 font-medium transition-colors"
              >
                Create a citizen account
              </Link>
            </p>
          </form>

          {isDemoMode ? (
            <div className="p-5 rounded-2xl aab-surface-subtle space-y-3.5">
              <div>
                <h2 className="text-sm font-semibold text-white">Local Demo Preview</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Available only while Supabase credentials are not configured.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleDemoEnter('citizen')}
                  className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl aab-btn-secondary text-xs font-medium"
                >
                  <User className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  Citizen Demo
                </button>
                <button
                  type="button"
                  onClick={() => handleDemoEnter('admin')}
                  className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-cyan-400/[0.08] border border-cyan-400/25 text-xs font-medium text-cyan-200 hover:bg-cyan-400/[0.14] hover:border-cyan-400/40 transition-colors"
                >
                  <Shield className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                  Admin Demo
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </main>
    </div>
  );
}
