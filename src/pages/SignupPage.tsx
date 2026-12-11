import { FormEvent, useState } from 'react';
import { AuthHeader } from '../components/AuthHeader';
import { PageId } from '../types/routes';

export interface SignupPayload {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  password: string;
}

interface SignupPageProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onNavigate: (page: PageId) => void;
  onSignupSuccess: (payload: SignupPayload) => Promise<string | null> | void;
}

export function SignupPage({
  isDark,
  onToggleTheme,
  onNavigate,
  onSignupSuccess,
}: SignupPageProps) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim() || !username.trim() || !email.trim()) {
      setError('Please complete all required fields.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const result = await onSignupSuccess({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        username: username.trim(),
        email: email.trim(),
        password,
      });
      if (typeof result === 'string' && result) {
        setError(result);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <AuthHeader
        isDark={isDark}
        onToggleTheme={onToggleTheme}
        onNavigate={onNavigate}
      />

      <main className="container mx-auto px-4 py-6">
        <div className="w-full max-w-md mx-auto mt-8 p-8 bg-card text-card-foreground rounded-xl shadow-sm border border-border">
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

          <h2 className="text-2xl font-bold mb-2 text-center">Create Your Account</h2>
          <p className="mb-6 text-center text-sm text-muted-foreground">
            Join Valtier Financial Group and get started with secure digital banking.
          </p>

          <form className="space-y-4" aria-label="Signup form" onSubmit={handleSubmit}>
            <div>
              <label className="text-sm font-medium leading-none" htmlFor="firstName">
                First Name
              </label>
              <input
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:text-sm mt-1"
                id="firstName"
                required
                placeholder="Enter your first name"
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
            </div>

            <div>
              <label className="text-sm font-medium leading-none" htmlFor="lastName">
                Last Name
              </label>
              <input
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:text-sm mt-1"
                id="lastName"
                required
                placeholder="Enter your last name"
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>

            <div>
              <label className="text-sm font-medium leading-none" htmlFor="username">
                Username
              </label>
              <input
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:text-sm mt-1"
                id="username"
                required
                placeholder="Enter your username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>

            <div>
              <label className="text-sm font-medium leading-none" htmlFor="signup-email">
                Email
              </label>
              <input
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:text-sm mt-1"
                id="signup-email"
                required
                placeholder="Enter your email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div>
              <label className="text-sm font-medium leading-none" htmlFor="signup-password">
                Password
              </label>
              <input
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:text-sm mt-1"
                id="signup-password"
                required
                placeholder="Enter your password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <div>
              <label className="text-sm font-medium leading-none" htmlFor="confirmPassword">
                Confirm Password
              </label>
              <input
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:text-sm mt-1"
                id="confirmPassword"
                required
                placeholder="Confirm your password"
                type="password"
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
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2 w-full disabled:opacity-50"
              type="submit"
              disabled={submitting}
              aria-label="Sign Up"
            >
              {submitting ? 'Creating Account...' : 'Sign Up'}
            </button>
          </form>

          <p className="mt-4 text-sm text-center text-muted-foreground">
            Already have an account?{' '}
            <a
              className="text-emerald-600 hover:text-emerald-700 font-medium"
              href="#/login"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('login');
              }}
            >
              Login
            </a>
          </p>
        </div>
      </main>
    </div>
  );
}
