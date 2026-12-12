import { FormEvent, useState } from 'react';
import { CheckCircle2, KeyRound, X } from 'lucide-react';
import { AuthHeader } from '../components/AuthHeader';
import { PageId } from '../types/routes';

interface LoginPageProps {
  defaultEmail: string;
  isSupabaseMode?: boolean;
  isDark: boolean;
  onToggleTheme: () => void;
  onNavigate: (page: PageId) => void;
  onLoginSuccess: (email: string, password: string) => Promise<string | null> | void;
  onResetPassword?: (email: string) => Promise<string | null>;
}

export function LoginPage({
  defaultEmail,
  isSupabaseMode = false,
  isDark,
  onToggleTheme,
  onNavigate,
  onLoginSuccess,
  onResetPassword,
}: LoginPageProps) {
  const [email, setEmail] = useState(isSupabaseMode ? '' : defaultEmail || '');
  const [password, setPassword] = useState(isSupabaseMode ? '' : 'Valtier2026!');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [resetEmail, setResetEmail] = useState(defaultEmail || '');
  const [resetSent, setResetSent] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('Please enter your email address and password.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const result = await onLoginSuccess(email.trim(), password);
      if (typeof result === 'string' && result) {
        setError(result);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim()) return;
    setResetError(null);
    if (onResetPassword) {
      const err = await onResetPassword(resetEmail.trim());
      if (err) {
        setResetError(err);
        return;
      }
    }
    setResetSent(true);
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <AuthHeader
        isDark={isDark}
        onToggleTheme={onToggleTheme}
        onNavigate={onNavigate}
      />

      <main className="container mx-auto px-4 py-6">
        <div className="w-full max-w-md mx-auto mt-12 p-8 bg-card text-card-foreground rounded-xl shadow-sm border border-border">
          <div className="mb-6 flex justify-center">
            <div className="relative flex shrink-0 items-center h-16">
              <img
                alt="Valtier Financial Group"
                width={240}
                height={64}
                decoding="async"
                className="object-contain"
                src="/images/valtier/valtier-dd7340bf.png"
              />
            </div>
          </div>

          <h2 className="text-2xl font-bold mb-2 text-center">Login to Your Account</h2>
          <p className="mb-6 text-center text-sm text-muted-foreground">
            Access your Valtier Financial Group banking dashboard securely.
          </p>

          <form className="space-y-4" aria-label="Login form" onSubmit={handleSubmit}>
            <div>
              <label
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                htmlFor="email"
              >
                Email
              </label>
              <input
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:text-sm mt-1"
                id="email"
                required
                placeholder="Enter your email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  htmlFor="password"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setResetEmail(email);
                    setResetSent(false);
                    setShowForgotModal(true);
                  }}
                  className="text-xs text-emerald-600 hover:text-emerald-700 hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <input
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:text-sm mt-1"
                id="password"
                required
                placeholder="Enter your password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {error && (
              <div className="rounded-md border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                {error}
              </div>
            )}

            <button
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2 w-full disabled:opacity-50"
              type="submit"
              disabled={submitting}
              aria-label="Login"
            >
              {submitting ? 'Signing in...' : 'Login'}
            </button>
          </form>

          <p className="mt-4 text-sm text-center text-muted-foreground">
            Don&apos;t have an account?{' '}
            <a
              className="text-emerald-600 hover:text-emerald-700 font-medium"
              href="/signup"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('signup');
              }}
            >
              Sign up
            </a>
          </p>
        </div>
      </main>

      {showForgotModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={() => setShowForgotModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-card text-card-foreground border border-border p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="h-9 w-9 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                  <KeyRound className="h-4 w-4" />
                </div>
                <h3 className="text-lg font-bold">Reset Password</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="p-2 rounded-lg hover:bg-accent"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {resetSent ? (
              <div className="space-y-4">
                <div className="flex items-start gap-3 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 p-4 text-sm text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5 text-emerald-600" />
                  <div>
                    <p className="font-semibold">Reset link dispatched</p>
                    <p className="mt-1 text-xs opacity-90">
                      Password recovery instructions have been sent to {resetEmail}.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowForgotModal(false)}
                  className="w-full h-10 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90"
                >
                  Back to Login
                </button>
              </div>
            ) : (
              <form onSubmit={handleResetSubmit} className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Enter the verified email address associated with your Valtier account and we will send a secure reset link.
                </p>
                <div>
                  <label className="text-sm font-medium" htmlFor="reset-email">
                    Email Address
                  </label>
                  <input
                    id="reset-email"
                    type="email"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm mt-1"
                  />
                </div>
                {resetError && (
                  <p className="text-xs text-red-600">{resetError}</p>
                )}
                <div className="flex gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(false)}
                    className="h-10 px-4 rounded-md border border-input bg-background text-sm font-medium hover:bg-accent"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-10 px-4 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90"
                  >
                    Send Reset Link
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
