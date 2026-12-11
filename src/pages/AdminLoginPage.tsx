import { FormEvent, useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Lock, ShieldCheck, UserPlus } from 'lucide-react';
import { AuthHeader } from '../components/AuthHeader';
import { PageId } from '../types/routes';

export interface AdminBootstrapPayload {
  fullName: string;
  email: string;
  password: string;
}

interface AdminLoginPageProps {
  isDark: boolean;
  isSupabaseMode: boolean;
  hasAdminAccount: boolean | null;
  onToggleTheme: () => void;
  onNavigate: (page: PageId) => void;
  onAdminLogin: (email: string, password: string) => Promise<string | null>;
  onAdminBootstrap: (
    payload: AdminBootstrapPayload
  ) => Promise<{ error: string | null; requiresEmailConfirmation?: boolean }>;
}

export function AdminLoginPage({
  isDark,
  isSupabaseMode,
  hasAdminAccount,
  onToggleTheme,
  onNavigate,
  onAdminLogin,
  onAdminBootstrap,
}: AdminLoginPageProps) {
  const [mode, setMode] = useState<'login' | 'setup'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  useEffect(() => {
    if (hasAdminAccount === false) {
      setMode('setup');
    } else if (hasAdminAccount === true) {
      setMode('login');
    }
  }, [hasAdminAccount]);

  const handleSignInSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Please enter your administrator email and password.');
      return;
    }
    setError(null);
    setInfoMessage(null);
    setSubmitting(true);
    try {
      const err = await onAdminLogin(email.trim(), password);
      if (err) {
        setError(err);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleBootstrapSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    if (!trimmedName || !trimmedEmail || !password) {
      setError('Please complete all required administrator fields.');
      return;
    }
    if (password.length < 8 || !/\d/.test(password)) {
      setError('Password must be at least 8 characters and include a number.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setError(null);
    setInfoMessage(null);
    setSubmitting(true);
    try {
      const res = await onAdminBootstrap({
        fullName: trimmedName,
        email: trimmedEmail,
        password,
      });
      if (res.error) {
        setError(res.error);
      } else if (res.requiresEmailConfirmation) {
        setMode('login');
        setPassword('');
        setConfirmPassword('');
        setInfoMessage(
          `Administrator account created for ${trimmedEmail}. Please verify your email, then sign in below.`
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls =
    'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:text-sm mt-1';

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

          <div className="mb-4 flex justify-center">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-900/20 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Valtier Operations · Admin Portal
            </div>
          </div>

          <h2 className="text-2xl font-bold mb-2 text-center">
            {mode === 'setup' ? 'Create Administrator Account' : 'Administrator Sign In'}
          </h2>
          <p className="mb-6 text-center text-sm text-muted-foreground">
            {mode === 'setup'
              ? isSupabaseMode
                ? 'No administrator exists yet in Supabase. Register the primary operations admin account below.'
                : 'Initialize a local administrator session to open the Valtier Admin Control Center.'
              : 'Restricted access for authorized Valtier operations administrators only.'}
          </p>

          {infoMessage && (
            <div className="mb-4 flex items-start gap-2 rounded-md border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-900/20 px-3 py-2.5 text-xs text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
              <span>{infoMessage}</span>
            </div>
          )}

          {mode === 'setup' ? (
            <form
              className="space-y-4"
              aria-label="Administrator setup form"
              onSubmit={handleBootstrapSubmit}
            >
              <div>
                <label className="text-sm font-medium leading-none" htmlFor="admin-full-name">
                  Full Name
                </label>
                <input
                  id="admin-full-name"
                  className={inputCls}
                  required
                  placeholder="Operations Administrator"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>

              <div>
                <label className="text-sm font-medium leading-none" htmlFor="admin-setup-email">
                  Administrator Email
                </label>
                <input
                  id="admin-setup-email"
                  className={inputCls}
                  required
                  type="email"
                  placeholder="admin@valtierfingroup.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div>
                <label className="text-sm font-medium leading-none" htmlFor="admin-setup-password">
                  Password
                </label>
                <input
                  id="admin-setup-password"
                  className={inputCls}
                  required
                  type="password"
                  placeholder="Minimum 8 characters with a number"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <div>
                <label className="text-sm font-medium leading-none" htmlFor="admin-confirm-password">
                  Confirm Password
                </label>
                <input
                  id="admin-confirm-password"
                  className={inputCls}
                  required
                  type="password"
                  placeholder="Re-enter administrator password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>

              {error && (
                <div className="rounded-md border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2 w-full disabled:opacity-50"
              >
                <UserPlus className="h-4 w-4" />
                {submitting ? 'Creating Administrator...' : 'Create Admin & Enter Console'}
              </button>

              <p className="text-center text-xs text-muted-foreground">
                Already have an admin account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setMode('login');
                  }}
                  className="text-emerald-600 hover:text-emerald-700 font-medium hover:underline"
                >
                  Sign in instead
                </button>
              </p>
            </form>
          ) : (
            <form
              className="space-y-4"
              aria-label="Administrator login form"
              onSubmit={handleSignInSubmit}
            >
              <div>
                <label className="text-sm font-medium leading-none" htmlFor="admin-email">
                  Administrator Email
                </label>
                <input
                  id="admin-email"
                  className={inputCls}
                  required
                  type="email"
                  placeholder="admin@valtierfingroup.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div>
                <label className="text-sm font-medium leading-none" htmlFor="admin-password">
                  Password
                </label>
                <input
                  id="admin-password"
                  className={inputCls}
                  required
                  type="password"
                  placeholder="Enter administrator password"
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
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2 w-full disabled:opacity-50"
              >
                <Lock className="h-4 w-4" />
                {submitting ? 'Verifying Admin Credentials...' : 'Sign In to Admin Console'}
              </button>

              {hasAdminAccount === false && (
                <p className="text-center text-xs text-muted-foreground">
                  First time setting up Valtier Admin?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setMode('setup');
                    }}
                    className="text-emerald-600 hover:text-emerald-700 font-medium hover:underline"
                  >
                    Create first admin account
                  </button>
                </p>
              )}
            </form>
          )}

          <div className="mt-6 pt-4 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
            <a
              href="#/login"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('login');
              }}
              className="inline-flex items-center gap-1 font-medium hover:text-foreground transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Member Login
            </a>
            <span>Role-Verified Access</span>
          </div>
        </div>
      </main>
    </div>
  );
}
