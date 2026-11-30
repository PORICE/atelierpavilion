import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, KeyRound, Lock, ShieldCheck, ShieldQuestion } from 'lucide-react';
import { useAdminAuth } from '../context/AdminAuthContext';
import {
  ADMIN_ROLES,
  ADMIN_ROLE_DESCRIPTIONS,
  ADMIN_ROLE_LABELS,
  type AdminRole,
} from '../shared/adminRbac';

const FONT_DISPLAY: React.CSSProperties = { fontFamily: '"Cormorant Garamond", Georgia, serif' };
const FONT_BODY: React.CSSProperties = {
  fontFamily: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
};
const FONT_MONO: React.CSSProperties = {
  fontFamily: '"IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
};

interface Props {
  onAuthenticated: () => void;
  onReturnToMarketplace: () => void;
}

export function AdminLoginPortal({ onAuthenticated, onReturnToMarketplace }: Props): React.JSX.Element {
  const {
    status,
    user,
    challenge,
    demoLoginEnabled,
    login,
    demoLogin,
    verifyMfa,
    cancelChallenge,
  } = useAdminAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (challenge) codeRef.current?.focus();
    else emailRef.current?.focus();
  }, [challenge]);

  useEffect(() => {
    if (status === 'authenticated' && user) onAuthenticated();
  }, [status, user, onAuthenticated]);

  const message = (err: unknown) =>
    err instanceof Error ? err.message : 'Sign-in could not be completed.';

  const handlePasswordLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setBusy('password');
    try {
      await login(email, password);
      setPassword('');
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(null);
    }
  };

  const handleDemo = async (role: AdminRole) => {
    setError(null);
    setBusy(role);
    try {
      await demoLogin(role);
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(null);
    }
  };

  const handleMfa = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setBusy('mfa');
    try {
      await verifyMfa(code);
      setCode('');
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div
      className="min-h-screen bg-[#F3F0EA] text-[#20232B] dark:bg-[#111318] dark:text-[#F4F5F7]"
      style={FONT_BODY}
    >
      <div className="mx-auto flex min-h-screen w-full max-w-[1280px] flex-col lg:flex-row">
        <section className="relative flex flex-col justify-between overflow-hidden bg-[#1E3A5F] px-7 py-9 text-white sm:px-12 lg:w-[46%] lg:py-14">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-32 -right-24 h-[520px] w-[520px] rounded-full border border-white/15"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-48 -left-24 h-[540px] w-[540px] rounded-full border border-white/10"
          />
          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/40">
                <span className="font-semibold" style={FONT_DISPLAY}>AP</span>
              </span>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/70">
                  Atelier Pavilion
                </p>
                <p className="text-sm font-medium">Administrative access</p>
              </div>
            </div>
            <h1 className="mt-14 max-w-lg text-4xl leading-[1.05] sm:text-5xl lg:text-6xl" style={FONT_DISPLAY}>
              The control room for considered operations.
            </h1>
            <p className="mt-6 max-w-md text-sm leading-relaxed text-white/75">
              Secure, role-bound access for platform finance, moderation, customer care and
              executive administration. Every administrative action is attributable.
            </p>
          </div>

          <div className="relative z-10 mt-12 grid grid-cols-2 gap-4 border-t border-white/20 pt-6 text-xs text-white/70">
            <div>
              <p className="font-semibold text-white">Encrypted session</p>
              <p className="mt-1">HttpOnly cookie · strict same-site</p>
            </div>
            <div>
              <p className="font-semibold text-white">Verified identity</p>
              <p className="mt-1">Multi-factor enforced for staff</p>
            </div>
          </div>
        </section>

        <section className="flex flex-1 items-center justify-center px-6 py-12 sm:px-12 lg:px-16">
          <div className="w-full max-w-[520px]">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#1E3A5F] dark:text-[#A8CCF5]">
                  Restricted area
                </p>
                <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl" style={FONT_DISPLAY}>
                  {challenge ? 'Verify your identity' : 'Sign in to the command centre'}
                </h2>
              </div>
              <ShieldCheck className="h-8 w-8 shrink-0 text-[#1E3A5F] dark:text-[#A8CCF5]" aria-hidden="true" />
            </div>

            {error && (
              <div
                role="alert"
                className="mt-6 rounded-xl border border-[#B42318]/35 bg-[#B42318]/8 px-4 py-3 text-sm text-[#991B1B] dark:text-[#FCA5A5]"
              >
                {error}
              </div>
            )}

            {challenge ? (
              <form onSubmit={handleMfa} className="mt-8 space-y-5">
                <p className="text-sm leading-relaxed text-[#525C6E] dark:text-[#9CA3AF]">
                  {challenge.enrollment
                    ? 'Add this administrator to your authenticator app, then enter the six-digit code to finish enrolment.'
                    : `Enter the six-digit code from the authenticator registered for ${challenge.email}.`}
                </p>
                {challenge.secret && (
                  <div className="rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#FCFBF8] dark:bg-[#181B22] p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#525C6E] dark:text-[#9CA3AF]">
                      Enrolment key
                    </p>
                    <code
                      className="mt-2 block break-all text-sm tracking-[0.12em] text-[#1E3A5F] dark:text-[#A8CCF5]"
                      style={FONT_MONO}
                    >
                      {challenge.secret}
                    </code>
                    {challenge.otpauthUri && (
                      <p className="mt-2 break-all text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
                        {challenge.otpauthUri}
                      </p>
                    )}
                  </div>
                )}
                <div>
                  <label htmlFor="admin-mfa-code" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#525C6E] dark:text-[#9CA3AF]">
                    Authenticator code
                  </label>
                  <input
                    ref={codeRef}
                    id="admin-mfa-code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={code}
                    onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="w-full rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#FCFBF8] dark:bg-[#181B22] px-4 py-3 text-lg tracking-[0.3em] focus:border-[#1E3A5F] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20"
                    style={FONT_MONO}
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy === 'mfa' || code.length !== 6}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#1E3A5F] px-5 text-sm font-semibold text-white hover:bg-[#162D4A] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  {busy === 'mfa' ? 'Verifying…' : 'Verify and continue'}
                </button>
                <button
                  type="button"
                  onClick={cancelChallenge}
                  className="min-h-[44px] w-full text-sm font-medium text-[#525C6E] hover:text-[#1E3A5F] dark:text-[#9CA3AF] dark:hover:text-white"
                >
                  Cancel and use another account
                </button>
              </form>
            ) : (
              <>
                <form onSubmit={handlePasswordLogin} className="mt-8 space-y-5">
                  <div>
                    <label htmlFor="admin-email" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#525C6E] dark:text-[#9CA3AF]">
                      Work email
                    </label>
                    <input
                      ref={emailRef}
                      id="admin-email"
                      type="email"
                      autoComplete="username"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      className="w-full rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#FCFBF8] dark:bg-[#181B22] px-4 py-3 text-sm focus:border-[#1E3A5F] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20"
                      placeholder="administrator@atelierpavilion.co.ke"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="admin-password" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#525C6E] dark:text-[#9CA3AF]">
                      Password
                    </label>
                    <input
                      id="admin-password"
                      type="password"
                      autoComplete="current-password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      className="w-full rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#FCFBF8] dark:bg-[#181B22] px-4 py-3 text-sm focus:border-[#1E3A5F] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20"
                      placeholder="Enter your password"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy === 'password' || status === 'loading'}
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#1E3A5F] px-5 text-sm font-semibold text-white hover:bg-[#162D4A] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Lock className="h-4 w-4" aria-hidden="true" />
                    {busy === 'password' ? 'Checking credentials…' : 'Continue securely'}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </form>

                {demoLoginEnabled && (
                  <div className="mt-8 border-t border-[#CBD2DE] dark:border-[#272B36] pt-6">
                    <div className="flex items-center gap-2">
                      <KeyRound className="h-4 w-4 text-[#1E3A5F] dark:text-[#A8CCF5]" aria-hidden="true" />
                      <p className="text-sm font-semibold">One-tap role preview</p>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#525C6E] dark:text-[#9CA3AF]">
                      Authenticated server-side demo accounts. Read-only: no payments, refunds,
                      payouts or staff changes are performed.
                    </p>
                    <div className="mt-4 grid gap-2.5">
                      {ADMIN_ROLES.map((role) => (
                        <button
                          key={role}
                          type="button"
                          disabled={busy !== null}
                          onClick={() => void handleDemo(role)}
                          className="group flex min-h-[58px] w-full items-center justify-between gap-3 rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#FCFBF8] dark:bg-[#181B22] px-4 py-3 text-left transition-colors hover:border-[#1E3A5F] hover:bg-[#F3F0EA] dark:hover:bg-[#1F242D] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <span>
                            <span className="block text-sm font-semibold text-[#20232B] dark:text-[#F4F5F7]">
                              {ADMIN_ROLE_LABELS[role]}
                            </span>
                            <span className="mt-0.5 block text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
                              {ADMIN_ROLE_DESCRIPTIONS[role]}
                            </span>
                          </span>
                          <span
                            className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-[#1E3A5F] dark:text-[#A8CCF5]"
                            style={FONT_MONO}
                          >
                            {busy === role ? 'Opening…' : role.replace('_', ' ')}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-7 flex items-center justify-between gap-3 border-t border-[#CBD2DE] dark:border-[#272B36] pt-5 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-[#525C6E] dark:text-[#9CA3AF]">
                    <ShieldQuestion className="h-3.5 w-3.5" aria-hidden="true" />
                    Authorised personnel only
                  </span>
                  <button
                    type="button"
                    onClick={onReturnToMarketplace}
                    className="font-semibold text-[#1E3A5F] hover:underline dark:text-[#A8CCF5]"
                  >
                    Return to marketplace
                  </button>
                </div>
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
