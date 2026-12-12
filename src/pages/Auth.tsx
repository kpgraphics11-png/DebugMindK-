import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Bug, Loader2, Lock, Mail, User, ShieldCheck, ArrowLeft } from 'lucide-react';
import { ApiError } from '@/services/api';
import { useApp } from '@/context/AppContext';

export function Auth() {
  const {
    login,
    register,
    verifyEmail,
    resendVerification,
    isAuthenticated,
    mockMode,
  } = useApp();

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [isRegister, setIsRegister] = useState(
    searchParams.get('mode') === 'register',
  );

  const [verificationMode, setVerificationMode] = useState(false);
  const [verificationPurpose, setVerificationPurpose] = useState<'register' | 'login'>('register');
  const [verificationEmail, setVerificationEmail] = useState('');
  const [previewOtp, setPreviewOtp] = useState<string | null>(null);
  const [otp, setOtp] = useState('');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [institution, setInstitution] = useState('');
  const [role, setRole] = useState('Student');

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) return <Navigate to="/" replace />;

  if (mockMode) {
    return (
      <div className="grid min-h-screen place-items-center p-6 text-center">
        <div className="card max-w-md p-8">
          <Bug className="mx-auto mb-4 h-10 w-10 text-cyan-400" />
          <h1 className="text-xl font-bold text-white">Backend not configured</h1>
          <p className="mt-3 text-sm text-slate-400">
            Account authentication requires the backend. Configure
            VITE_API_BASE_URL before signing in.
          </p>
        </div>
      </div>
    );
  }

  function getErrorMessage(err: unknown, fallback: string) {
    const apiError = err instanceof ApiError ? err : null;
    const detail =
      apiError?.detail &&
      typeof apiError.detail === 'object' &&
      'detail' in apiError.detail
        ? String((apiError.detail as { detail: unknown }).detail)
        : null;

    return detail || apiError?.message || (err instanceof Error ? err.message : null) || fallback;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSuccess('');
    setPreviewOtp(null);
    setLoading(true);

    try {
      const result = isRegister
        ? await register({
            name: name.trim(),
            email: email.trim(),
            password,
            institution: institution.trim(),
            role: role.trim(),
          })
        : await login(email.trim(), password);

      if (result.verificationRequired) {
        setVerificationEmail(result.email || email.trim());
        setVerificationPurpose(result.purpose ?? (isRegister ? 'register' : 'login'));
        setPreviewOtp(result.previewOtp ?? null);
        setVerificationMode(true);
        setOtp('');
        setSuccess(
          result.message ||
            (isRegister
              ? 'A 6-digit verification OTP has been sent to your email address.'
              : 'A 6-digit login OTP has been sent to your email address.'),
        );
        return;
      }

      navigate('/', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Authentication failed.'));
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      await verifyEmail(verificationEmail, otp.trim());
      navigate('/', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Email verification failed.'));
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const result = await resendVerification(verificationEmail);
      setPreviewOtp(result.previewOtp ?? null);
      setSuccess(result.message || 'A new verification code has been sent.');
      setOtp('');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not resend the verification code.'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-navy-950 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl border border-cyan-500/30 bg-cyan-500/10">
            <Bug className="h-7 w-7 text-cyan-400" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-white">DebugMind</h1>
          <p className="mt-2 text-sm text-slate-400">
            Your personalized C++ diagnostic tutor
          </p>
        </div>

        <section className="card p-6 sm:p-8">
          {verificationMode ? (
            <>
              <div className="mb-5 text-center">
                <ShieldCheck className="mx-auto mb-3 h-10 w-10 text-cyan-400" />
                <h2 className="text-xl font-semibold text-white">
                  {verificationPurpose === 'login'
                    ? 'Verify your login OTP'
                    : 'Verify your email'}
                </h2>
                <p className="mt-2 text-sm text-slate-400">
                  Enter the six-digit code sent to
                </p>
                <p className="mt-1 break-all text-sm font-medium text-cyan-400">
                  {verificationEmail}
                </p>
              </div>

              <form onSubmit={handleVerify} className="space-y-4">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-medium text-slate-300">
                    Verification code
                  </span>
                  <input
                    className="input-field text-center text-xl tracking-[0.5em]"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={otp}
                    onChange={(event) =>
                      setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))
                    }
                    placeholder="000000"
                    minLength={6}
                    maxLength={6}
                    required
                  />
                </label>

                {error && (
                  <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
                    {error}
                  </p>
                )}

                {success && (
                  <p role="status" className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 p-3 text-sm text-cyan-300">
                    {success}
                  </p>
                )}

                {previewOtp && (
                  <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-200">
                    <p className="font-semibold text-amber-300">
                      SMTP not configured yet — preview OTP: <span data-testid="preview-otp" className="font-mono text-sm tracking-widest text-white">{previewOtp}</span>
                    </p>
                    <p className="mt-1 text-amber-200/80">
                      Add <code className="font-mono">SMTP_EMAIL</code> and <code className="font-mono">SMTP_APP_PASSWORD</code> in Secrets to send real emails from your inbox.
                    </p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || otp.length !== 6}
                  className="btn-primary w-full"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {loading
                    ? 'Verifying...'
                    : verificationPurpose === 'login'
                      ? 'Verify & Sign in'
                      : 'Verify email'}
                </button>
              </form>

              <div className="mt-5 text-center">
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleResend}
                  className="text-sm font-semibold text-cyan-400 hover:text-cyan-300 disabled:opacity-50"
                >
                  Resend verification code
                </button>
              </div>

              <div className="mt-5 border-t border-navy-700 pt-5 text-center">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setVerificationMode(false);
                    setPreviewOtp(null);
                    setOtp('');
                    setError('');
                    setSuccess('');
                  }}
                  className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to sign in
                </button>
              </div>
            </>
          ) : (
            <>
              <h2 className="text-xl font-semibold text-white">
                {isRegister ? 'Create your account' : 'Welcome back'}
              </h2>

              <p className="mt-1 text-sm text-slate-400">
                {isRegister
                  ? 'Register to start tracking your learning progress.'
                  : 'Sign in to continue learning.'}
              </p>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                {isRegister && (
                  <>
                    <label className="block">
                      <span className="mb-1.5 block text-xs font-medium text-slate-300">
                        Full name
                      </span>
                      <span className="relative block">
                        <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                        <input
                          className="input-field pl-10"
                          value={name}
                          onChange={(event) => setName(event.target.value)}
                          placeholder="Your name"
                          minLength={2}
                          maxLength={100}
                          required
                        />
                      </span>
                    </label>

                    <label className="block">
                      <span className="mb-1.5 block text-xs font-medium text-slate-300">
                        Institution
                      </span>
                      <input
                        className="input-field"
                        value={institution}
                        onChange={(event) => setInstitution(event.target.value)}
                        placeholder="Your institution"
                        maxLength={150}
                      />
                    </label>

                    <label className="block">
                      <span className="mb-1.5 block text-xs font-medium text-slate-300">
                        Role
                      </span>
                      <input
                        className="input-field"
                        value={role}
                        onChange={(event) => setRole(event.target.value)}
                        placeholder="Student"
                        maxLength={150}
                      />
                    </label>
                  </>
                )}

                <label className="block">
                  <span className="mb-1.5 block text-xs font-medium text-slate-300">
                    Email address
                  </span>
                  <span className="relative block">
                    <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                    <input
                      className="input-field pl-10"
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      required
                    />
                  </span>
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-medium text-slate-300">
                    Password
                  </span>
                  <span className="relative block">
                    <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                    <input
                      className="input-field pl-10"
                      type="password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="At least 8 characters"
                      minLength={isRegister ? 8 : 1}
                      maxLength={128}
                      autoComplete={isRegister ? 'new-password' : 'current-password'}
                      required
                    />
                  </span>
                </label>

                {error && (
                  <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary w-full"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {loading
                    ? 'Please wait...'
                    : isRegister
                      ? 'Create account'
                      : 'Sign in'}
                </button>
              </form>

              <div className="mt-6 border-t border-navy-700 pt-5 text-center text-sm text-slate-400">
                {isRegister ? 'Already have an account?' : "Don't have an account?"}
                <button
                  type="button"
                  className="ml-1 font-semibold text-cyan-400 hover:text-cyan-300"
                  onClick={() => {
                    setIsRegister((previous) => !previous);
                    setError('');
                    setSuccess('');
                  }}
                >
                  {isRegister ? 'Sign in' : 'Register'}
                </button>
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
