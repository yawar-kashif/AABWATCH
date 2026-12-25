import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowRight, Loader2 } from 'lucide-react';
import { KARACHI_AREAS } from '../config/constants.js';
import { useAuth } from '../context/AuthContext.jsx';
import PublicNavbar from '../components/layout/PublicNavbar.jsx';
import DemoBanner from '../components/common/DemoBanner.jsx';
import AuroraBackground from '../components/reactbits/AuroraBackground.jsx';

export default function SignupPage() {
  const { signUp } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [area, setArea] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      await signUp({ fullName, email: email.trim(), password, area });
      toast.success('Account created! Please check your email if verification is enabled.');
      navigate('/login');
    } catch (err) {
      setError(err.message || 'Could not create account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen text-slate-100 flex flex-col">
      <PublicNavbar />

      <main className="relative flex-1 flex items-center justify-center px-4 py-14 overflow-hidden">
        <AuroraBackground className="opacity-65" />
        <div
          className="pointer-events-none absolute inset-0 aab-grid-bg [mask-image:radial-gradient(ellipse_60%_50%_at_50%_30%,#000_25%,transparent_100%)]"
          aria-hidden="true"
        />
        <div className="relative w-full max-w-md space-y-6 aab-fade-up">
          <div className="space-y-2 text-center">
            <h1 className="font-display text-3xl font-semibold text-white tracking-tight">
              Create a citizen account
            </h1>
            <p className="text-sm text-slate-400 leading-relaxed">
              All public sign-ups receive citizen permissions. Administrator roles are assigned strictly inside Supabase.
            </p>
          </div>

          <DemoBanner compact />

          <form
            onSubmit={handleSubmit}
            className="p-6 sm:p-7 rounded-2xl aab-surface space-y-4"
          >
            {error ? (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-200 leading-relaxed">
                {error}
              </div>
            ) : null}

            <div className="space-y-1.5">
              <label htmlFor="fullName" className="block text-xs font-medium text-slate-300">
                Full name
              </label>
              <input
                id="fullName"
                type="text"
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                className="w-full px-3.5 py-2.5 rounded-xl aab-input text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="signup-email" className="block text-xs font-medium text-slate-300">
                Email address
              </label>
              <input
                id="signup-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl aab-input text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="area" className="block text-xs font-medium text-slate-300">
                Karachi neighborhood (optional)
              </label>
              <select
                id="area"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl aab-input text-sm"
              >
                <option value="">Select neighborhood</option>
                {KARACHI_AREAS.map((a) => (
                  <option key={a.name} value={a.name}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="signup-password" className="block text-xs font-medium text-slate-300">
                Password
              </label>
              <input
                id="signup-password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full px-3.5 py-2.5 rounded-xl aab-input text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-3 mt-1 rounded-xl aab-btn-primary text-sm disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  Creating account...
                </>
              ) : (
                <>
                  Create Citizen Account
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </>
              )}
            </button>

            <p className="text-xs text-center text-slate-400 pt-1">
              Already registered?{' '}
              <Link
                to="/login"
                className="text-cyan-300 hover:text-cyan-200 font-medium transition-colors"
              >
                Sign in
              </Link>
            </p>
          </form>
        </div>
      </main>
    </div>
  );
}
