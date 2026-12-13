import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Bug, Loader2, Lock, Mail, User, ShieldCheck, ArrowLeft } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { ApiError } from '@/services/api';
import { buildRestoredRegistrationInput } from '@/services/authRecovery';
import { loadOfflineSnapshot } from '@/services/offlineDb';

export function Auth() {
  const {
    login,
    register,
    verifyEmail,
    resendVerification,
    isAuthenticated,
  } = useApp();

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [isRegister, setIsRegister] = useState(
    searchParams.get('mode') === 'register',
  );

  const [verificationMode, setVerificationMode] = useState(false);
  const [verificationEmail, setVerificationEmail] = useState('');
  const [otpPurpose, setOtpPurpose] = useState<'register' | 'login'>('register');
  const [otpCode, setOtpCode] = useState('');
  const [previewOtp, setPreviewOtp] = useState<string | undefined>(undefined);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [institution, setInstitution] = useState('');
  const [role, setRole] = useState('Student');

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) return <Navigate to="/" replace />;

  function getErrorMessage(err: unknown, fallback: string) {
    return err instanceof Error && err.message ? err.message : fallback;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    const cleanEmail = email.trim();

    try {
      const result = isRegister
        ? await register({
            name: name.trim(),
            email: cleanEmail,
            password,
            institution: institution.trim(),
            role: role.trim(),
          })
        : await login(cleanEmail, password);

      if (result.verificationRequired) {
        setVerificationEmail(result.email || cleanEmail);
        setOtpPurpose(result.purpose || 'register');
        setPreviewOtp(result.previewOtp);
        setOtpCode('');
        setVerificationMode(true);
        setSuccess(
          result.message ||
            'A 6-digit verification code has been sent to your email.',
        );
        return;
      }

      navigate('/', { replace: true });
    } catch (err) {
      if (!isRegister && err instanceof ApiError && err.status === 404) {
        const offline = await loadOfflineSnapshot(cleanEmail);
        if (offline) {
          try {
            const restored = await register(
              buildRestoredRegistrationInput(cleanEmail, password, offline),
            );
            if (restored.verificationRequired) {
              setVerificationEmail(restored.email || cleanEmail);
              setOtpPurpose(restored.purpose || 'register');
              setPreviewOtp(restored.previewOtp);
              setOtpCode('');
              setVerificationMode(true);
              setSuccess(
                'Your local profile was found on this device. Enter the 6-digit verification OTP sent to your email to finish restoring your account and syncing your progress.',
              );
              return;
            }
            navigate('/', { replace: true });
            return;
          } catch (restoreErr) {
            setError(
              getErrorMessage(
                restoreErr,
                'Could not restore your account on this server.',
              ),
            );
            return;
          }
        }
      }
      setError(getErrorMessage(err, 'Authentication failed.'));
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      await verifyEmail(verificationEmail, otpCode);
      navigate('/', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Verification failed. Please check the code.'));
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
      setPreviewOtp(result.previewOtp);
      setSuccess(result.message || 'A new verification code has been sent.');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not resend verification code.'));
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
                  {otpPurpose === 'login' ? 'Enter login OTP' : 'Verify your email'}
                </h2>
                <p className="mt-2 text-sm text-slate-400">
                  Enter the 6-digit code sent to
                </p>
                <p className="mt-1 break-all text-sm font-medium text-cyan-400">
                  {verificationEmail}
                </p>
              </div>

              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-medium text-slate-300">
                    6-digit verification code
                  </span>
                  <input
                    className="input-field text-center font-mono text-lg tracking-[0.35em]"
                    value={otpCode}
                    onChange={(event) =>
                      setOtpCode(event.target.value.replace(/\D/g, '').slice(0, 6))
                    }
                    placeholder="000000"
                    inputMode="numeric"
                    maxLength={6}
                    required
                  />
                </label>

                {previewOtp && (
                  <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-300">
                    Preview OTP code: <span className="font-mono font-bold">{previewOtp}</span>
                  </p>
                )}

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

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary w-full"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {loading ? 'Verifying...' : 'Verify & continue'}
                </button>
              </form>

              <div className="mt-5 text-center">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void handleResend()}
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
