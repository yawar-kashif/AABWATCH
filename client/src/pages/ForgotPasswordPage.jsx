import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Loader2, MailCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import PublicNavbar from '../components/layout/PublicNavbar.jsx';
import AuroraBackground from '../components/reactbits/AuroraBackground.jsx';

export default function ForgotPasswordPage() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await resetPassword(email.trim());
      setSent(true);
    } catch (err) {
      setError(err.message || 'Unable to send reset email.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen text-slate-100 flex flex-col">
      <PublicNavbar />

      <main className="relative flex-1 flex items-center justify-center px-4 py-14 overflow-hidden">
        <AuroraBackground className="opacity-60" />
        <div
          className="pointer-events-none absolute inset-0 aab-grid-bg [mask-image:radial-gradient(ellipse_60%_50%_at_50%_30%,#000_25%,transparent_100%)]"
          aria-hidden="true"
        />
        <div className="relative w-full max-w-md space-y-6 aab-fade-up">
          <div className="space-y-2 text-center">
            <h1 className="font-display text-3xl font-semibold text-white tracking-tight">
              Reset password
            </h1>
            <p className="text-sm text-slate-400 leading-relaxed">
              Enter your registered email address to receive a password recovery link.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="p-6 sm:p-7 rounded-2xl aab-surface space-y-5"
          >
            {error ? (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-200 leading-relaxed">
                {error}
              </div>
            ) : null}

            {sent ? (
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-200 flex items-start gap-2.5 leading-relaxed">
                <MailCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>If an account exists for {email}, a reset link has been sent.</span>
              </div>
            ) : null}

            <div className="space-y-1.5">
              <label htmlFor="reset-email" className="block text-xs font-medium text-slate-300">
                Email address
              </label>
              <input
                id="reset-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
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
                  Sending...
                </>
              ) : (
                'Send reset link'
              )}
            </button>

            <p className="text-xs text-center text-slate-400 pt-1">
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-cyan-300 hover:text-cyan-200 font-medium transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Return to sign in
              </Link>
            </p>
          </form>
        </div>
      </main>
    </div>
  );
}
