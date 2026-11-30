import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, KeyRound, Lock, ShieldCheck, ShieldQuestion } from 'lucide-react';
import { useAdminAuth } from '../context/AdminAuthContext';
import {
  ADMIN_ROLES,
  ADMIN_ROLE_DESCRIPTIONS,
  ADMIN_ROLE_LABELS,
  type AdminRole,
} from '../shared/adminRbac';
import { ParallaxArchBackdrop } from './ParallaxArchBackdrop';

const FONT_DISPLAY: React.CSSProperties = {
  fontFamily: 'var(--font-display, "Geist", -apple-system, BlinkMacSystemFont, sans-serif)',
};
const FONT_BODY: React.CSSProperties = {
  fontFamily: 'var(--font-sans, "Geist", -apple-system, BlinkMacSystemFont, sans-serif)',
};
const FONT_MONO: React.CSSProperties = {
  fontFamily: 'var(--font-mono, "IBM Plex Mono", ui-monospace, monospace)',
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
    err instanceof Error ? err.message : 'Sign-in failed.';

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
      className="relative min-h-screen bg-[#F8FAFC] text-[#0F172A] dark:bg-[#090D16] dark:text-[#F8FAFC]"
      style={FONT_BODY}
    >
      <ParallaxArchBackdrop variant="subtle" />
      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-[1280px] flex-col lg:flex-row">
        <section className="relative flex flex-col justify-between overflow-hidden bg-[#0F766E] px-7 py-9 text-white sm:px-12 lg:w-[46%] lg:py-14">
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
              <span className="flex h-11 w-11 items-center justify-center rounded-[var(--ap-radius-md,8px)] border border-white/40 bg-white/10">
                <span className="font-semibold" style={FONT_DISPLAY}>AP</span>
              </span>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#CCFBF1]">
                  Atelier Pavilion
                </p>
                <p className="text-sm font-medium">Admin Portal</p>
              </div>
            </div>
            <h1 className="mt-14 max-w-lg text-4xl font-semibold tracking-tight leading-[1.08] sm:text-5xl" style={FONT_DISPLAY}>
              Operations Command
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-white/80">
              Role-bound access for finance, moderation, and customer care.
            </p>
          </div>

          <div className="relative z-10 mt-12 grid grid-cols-2 gap-4 border-t border-white/20 pt-6 text-xs text-white/75">
            <div>
              <p className="font-semibold text-white">Encrypted Session</p>
              <p className="mt-1">HttpOnly cookie</p>
            </div>
            <div>
              <p className="font-semibold text-white">MFA Enforced</p>
              <p className="mt-1">Server-verified</p>
            </div>
          </div>
        </section>

        <section className="flex flex-1 items-center justify-center px-6 py-12 sm:px-12 lg:px-16">
          <div className="w-full max-w-[520px]">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#0F766E] dark:text-[#2DD4BF]">
                  Restricted
                </p>
                <h2 className="mt-1.5 text-3xl font-semibold tracking-tight sm:text-4xl" style={FONT_DISPLAY}>
                  {challenge ? 'Verify Identity' : 'Admin Sign-In'}
                </h2>
              </div>
              <ShieldCheck className="h-8 w-8 shrink-0 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
            </div>

            {error && (
              <div
                role="alert"
                className="mt-6 rounded-[var(--ap-radius-md,8px)] border border-[#DC2626]/35 bg-[#FEF2F2] dark:bg-[#450A0A]/60 px-4 py-3 text-sm text-[#DC2626] dark:text-[#F87171]"
              >
                {error}
              </div>
            )}

            {challenge ? (
              <form onSubmit={handleMfa} className="mt-8 space-y-5">
                <p className="text-sm text-[#475569] dark:text-[#94A3B8]">
                  {challenge.enrollment
                    ? 'Scan key in authenticator, then enter 6-digit code.'
                    : `Enter 6-digit code for ${challenge.email}.`}
                </p>
                {challenge.secret && (
                  <div className="rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
                      Enrolment Key
                    </p>
                    <code
                      className="mt-2 block break-all text-sm tracking-[0.12em] text-[#0F766E] dark:text-[#2DD4BF]"
                      style={FONT_MONO}
                    >
                      {challenge.secret}
                    </code>
                    {challenge.otpauthUri && (
                      <p className="mt-2 break-all text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        {challenge.otpauthUri}
                      </p>
                    )}
                  </div>
                )}
                <div>
                  <label htmlFor="admin-mfa-code" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
                    6-Digit Code
                  </label>
                  <input
                    ref={codeRef}
                    id="admin-mfa-code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={code}
                    onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="w-full rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] px-4 py-3 text-lg tracking-[0.3em] focus:border-[var(--ap-primary,#0F766E)] focus:outline-none"
                    style={FONT_MONO}
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy === 'mfa' || code.length !== 6}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[var(--ap-radius-md,8px)] bg-[var(--ap-primary,#0F766E)] px-5 text-sm font-semibold text-white hover:bg-[var(--ap-primary-hover,#115E59)] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  {busy === 'mfa' ? 'Verifying…' : 'Verify'}
                </button>
                <button
                  type="button"
                  onClick={cancelChallenge}
                  className="min-h-[40px] w-full text-sm font-medium text-[#475569] hover:text-[#0F766E] dark:text-[#94A3B8] dark:hover:text-white cursor-pointer"
                >
                  Use another account
                </button>
              </form>
            ) : (
              <>
                <form onSubmit={handlePasswordLogin} className="mt-8 space-y-5">
                  <div>
                    <label htmlFor="admin-email" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
                      Work Email
                    </label>
                    <input
                      ref={emailRef}
                      id="admin-email"
                      type="email"
                      autoComplete="username"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      className="w-full rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] px-4 py-3 text-sm focus:border-[var(--ap-primary,#0F766E)] focus:outline-none"
                      placeholder="administrator@atelierpavilion.co.ke"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="admin-password" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
                      Password
                    </label>
                    <input
                      id="admin-password"
                      type="password"
                      autoComplete="current-password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      className="w-full rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] px-4 py-3 text-sm focus:border-[var(--ap-primary,#0F766E)] focus:outline-none"
                      placeholder="Password"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy === 'password' || status === 'loading'}
                    className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[var(--ap-radius-md,8px)] bg-[var(--ap-primary,#0F766E)] px-5 text-sm font-semibold text-white hover:bg-[var(--ap-primary-hover,#115E59)] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                  >
                    <Lock className="h-4 w-4" aria-hidden="true" />
                    {busy === 'password' ? 'Signing in…' : 'Sign In'}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </form>

                {demoLoginEnabled && (
                  <div className="mt-8 border-t border-[#E2E8F0] dark:border-[#1F2937] pt-6">
                    <div className="flex items-center gap-2">
                      <KeyRound className="h-4 w-4 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
                      <p className="text-sm font-semibold">One-tap role preview</p>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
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
                          className="group flex min-h-[58px] w-full items-center justify-between gap-3 rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] px-4 py-3 text-left transition-colors hover:border-[var(--ap-primary,#0F766E)] hover:bg-[#F8FAFC] dark:hover:bg-[#1F2937] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                        >
                          <span>
                            <span className="block text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                              {ADMIN_ROLE_LABELS[role]}
                            </span>
                            <span className="mt-0.5 block text-[11px] text-[#475569] dark:text-[#94A3B8]">
                              {ADMIN_ROLE_DESCRIPTIONS[role]}
                            </span>
                          </span>
                          <span
                            className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-[#0F766E] dark:text-[#2DD4BF]"
                            style={FONT_MONO}
                          >
                            {busy === role ? 'Opening…' : role.replaceAll('_', ' ')}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-7 flex items-center justify-between gap-3 border-t border-[#E2E8F0] dark:border-[#1F2937] pt-5 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-[#475569] dark:text-[#94A3B8]">
                    <ShieldQuestion className="h-3.5 w-3.5" aria-hidden="true" />
                    Staff only
                  </span>
                  <button
                    type="button"
                    onClick={onReturnToMarketplace}
                    className="font-semibold text-[#0F766E] hover:underline dark:text-[#2DD4BF] cursor-pointer"
                  >
                    Marketplace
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
