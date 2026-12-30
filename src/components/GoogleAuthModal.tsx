import { useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, ShieldCheck, X } from 'lucide-react';
import { signInWithPopup } from 'firebase/auth';
import type { AuthUser } from '../types/resume';
import type { CountryCode } from '../lib/pricing';
import { auth, googleProvider } from '../lib/firebase';
import { ensureUserProfileOnSignIn } from '../lib/firebaseData';

interface GoogleAuthModalProps {
  open: boolean;
  onClose: () => void;
  countryCode: CountryCode;
  billingCycle: 'monthly' | 'yearly';
  onAuthenticated: (result: {
    user: AuthUser;
    countryCode: CountryCode;
    isNewUser: boolean;
  }) => void;
}

function getFriendlyAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  if (code === 'auth/popup-closed-by-user') {
    return 'Google sign-in window was closed before completing. Click below to try again.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Your browser blocked the Google sign-in popup. Allow popups for this site and retry.';
  }
  if (code === 'auth/cancelled-popup-request') {
    return 'Another sign-in popup is already open. Please finish or close it first.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error reaching Google Sign-In. Check your connection and try again.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'This domain is not authorized for Google Sign-In in Firebase Authentication yet.';
  }
  if (err instanceof Error && err.message) {
    try {
      const parsed = JSON.parse(err.message) as { error?: string };
      if (parsed.error) return parsed.error;
    } catch {
      return err.message;
    }
  }
  return 'Could not complete Google Sign-In. Please try again.';
}

export function GoogleAuthModal({
  open,
  onClose,
  countryCode,
  billingCycle,
  onAuthenticated,
}: GoogleAuthModalProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleGoogleContinue = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      if (!credential.user.emailVerified) {
        setErrorMsg('Please verify your Google account email address before continuing.');
        return;
      }
      const result = await ensureUserProfileOnSignIn(credential.user, {
        countryCode,
        billingCycle,
      });
      onAuthenticated(result);
      onClose();
    } catch (err) {
      setErrorMsg(getFriendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Google Sign In and Sign Up"
    >
      <div className="view-fade w-full max-w-[430px] overflow-hidden rounded-2xl border border-white/12 bg-[#0B1126] text-slate-100 shadow-2xl shadow-black/60">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83Z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.11A12 12 0 0 0 12 24Z" />
              <path fill="#FBBC05" d="M5.28 14.29a7.2 7.2 0 0 1 0-4.58V6.6H1.29a12 12 0 0 0 0 10.8l3.99-3.11Z" />
              <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.6l3.99 3.11C6.23 6.86 8.88 4.75 12 4.75Z" />
            </svg>
            <span className="text-[14px] font-semibold text-white">
              Google Account
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign-in dialog"
            className="rounded-lg p-1 text-slate-400 hover:bg-white/[0.08] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-6">
          {/* Sign In / Sign Up Switcher */}
          <div className="mb-5 grid grid-cols-2 rounded-xl border border-white/10 bg-[#060A18] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setErrorMsg(null);
              }}
              className={`rounded-lg py-2 text-[12.5px] font-semibold transition-colors cursor-pointer ${
                mode === 'signin'
                  ? 'bg-[#2563EB] text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setErrorMsg(null);
              }}
              className={`rounded-lg py-2 text-[12.5px] font-semibold transition-colors cursor-pointer ${
                mode === 'signup'
                  ? 'bg-[#2563EB] text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>

          <h2 className="text-[19px] font-bold tracking-[-0.02em] text-white">
            {mode === 'signin' ? 'Welcome back to ResuAi' : 'Create your ResuAi account'}
          </h2>
          <p className="mt-1 text-[13px] text-slate-400">
            {mode === 'signin'
              ? 'Sign in securely with Google to access your cloud-saved resumes and preferences.'
              : 'Get started free in one click with your Google account — no password needed.'}
          </p>

          <ul className="mt-4 space-y-2 text-[12.5px] text-slate-300">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span>Save and sync resume versions across devices</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span>Keep your target JD, layout, and currency preferences</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span>Private owner-only storage protected by verified Google login</span>
            </li>
          </ul>

          {errorMsg && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-xl border border-rose-400/35 bg-rose-500/12 px-3.5 py-2.5 text-[12px] leading-snug text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleGoogleContinue()}
            className="mt-5 flex w-full items-center justify-center gap-2.5 rounded-xl bg-white px-4 py-3 text-[13.5px] font-semibold text-slate-900 shadow-lg transition-all hover:bg-slate-100 disabled:opacity-65 cursor-pointer"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin text-slate-700" />
            ) : (
              <svg className="h-4.5 w-4.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83Z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.11A12 12 0 0 0 12 24Z" />
                <path fill="#FBBC05" d="M5.28 14.29a7.2 7.2 0 0 1 0-4.58V6.6H1.29a12 12 0 0 0 0 10.8l3.99-3.11Z" />
                <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.6l3.99 3.11C6.23 6.86 8.88 4.75 12 4.75Z" />
              </svg>
            )}
            <span>
              {busy
                ? 'Connecting to Google...'
                : mode === 'signin'
                ? 'Continue with Google'
                : 'Sign up with Google'}
            </span>
          </button>

          <div className="mt-4 flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-[11.5px] text-slate-400">
            <ShieldCheck className="h-4 w-4 shrink-0 text-blue-400" />
            <span>
              Secured by Google OAuth via Firebase Authentication. We never see your password.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
