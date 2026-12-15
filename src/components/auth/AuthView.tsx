import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Database, KeyRound, Loader2, LogIn, UserPlus } from 'lucide-react';
import { getSupabaseClient, isSupabaseConfigured } from '../../lib/supabase';

export const AuthView: React.FC = () => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [role, setRole] = useState('Sales Director');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!isSupabaseConfigured) {
      setErrorMsg('Supabase environment variables are missing.');
      return;
    }

    setLoading(true);
    try {
      const client = getSupabaseClient();
      if (mode === 'signin') {
        const { error } = await client.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
      } else {
        const { data, error } = await client.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              name: name.trim() || email.split('@')[0],
              role: role.trim() || 'Sales Director',
            },
          },
        });
        if (error) throw error;
        if (!data.session) {
          setInfoMsg(
            'Account created. Check your email inbox to confirm your address before signing in.'
          );
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-[#F4F1DE] px-4 py-10 text-[#0D1B2A]">
      <div className="w-full max-w-md space-y-6">
        {/* App Emblem & Name (unchanged) */}
        <div className="flex flex-col items-center text-center">
          <span
            aria-hidden="true"
            className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#D4C4A8]/50 bg-[#0D1B2A] text-sm font-bold text-[#F4F1DE] shadow-md"
          >
            CR
          </span>
          <h1 className="mt-3 text-xl font-bold tracking-tight text-[#0D1B2A]">
            Customer Relationship Manager
          </h1>
          <p className="mt-1 text-xs text-[#415A77]">
            Supabase PostgreSQL workspace · Indian Rupee (₹) CRM
          </p>
        </div>

        {!isSupabaseConfigured ? (
          <section className="crm-dark-card rounded-2xl p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#415A77] text-white">
                <Database className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white">
                  Supabase Configuration Required
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#D4C4A8]">
                  Add your Supabase project credentials to a local <code className="rounded bg-[#0D1B2A] px-1 py-0.5 text-[#F4F1DE]">.env</code> file to connect PostgreSQL authentication and database tables.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[#415A77] bg-[#0D1B2A] p-3.5 text-[11px] font-mono text-[#F4F1DE] space-y-1">
              <div>VITE_SUPABASE_URL=https://your-project-ref.supabase.co</div>
              <div>VITE_SUPABASE_ANON_KEY=your-supabase-anon-public-key</div>
            </div>

            <div className="rounded-xl border border-[#415A77]/50 bg-[#1B263B] p-3.5 text-xs text-[#F4F1DE]/90 space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-[#D4C4A8]">
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Setup Checklist</span>
              </div>
              <ol className="list-decimal space-y-1 pl-4 text-[11px] text-[#F4F1DE]/85">
                <li>Run <code className="text-[#D4C4A8]">supabase/migrations/202612150001_initial_crm_schema.sql</code> in Supabase SQL Editor.</li>
                <li>Copy <code className="text-[#D4C4A8]">.env.example</code> to <code className="text-[#D4C4A8]">.env</code> with your Project URL &amp; Anon Key.</li>
                <li>Restart the dev server (<code className="text-[#D4C4A8]">npm run dev</code>).</li>
              </ol>
            </div>
          </section>
        ) : (
          <section className="crm-card rounded-2xl p-6 shadow-md">
            {/* Mode Switcher */}
            <div className="mb-5 grid grid-cols-2 rounded-xl border border-[#D4C4A8] bg-[#EDE6D3] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all ${
                  mode === 'signin'
                    ? 'bg-[#0D1B2A] text-[#F4F1DE] shadow-xs'
                    : 'text-[#415A77] hover:text-[#0D1B2A]'
                }`}
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all ${
                  mode === 'signup'
                    ? 'bg-[#0D1B2A] text-[#F4F1DE] shadow-xs'
                    : 'text-[#415A77] hover:text-[#0D1B2A]'
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                Create Account
              </button>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2 rounded-xl border border-[#1B263B] bg-[#1B263B] px-3.5 py-2.5 text-xs font-medium text-[#F4F1DE]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D4C4A8]" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}

            {infoMsg && (
              <div
                role="status"
                className="mb-4 flex items-start gap-2 rounded-xl border border-[#778D7A] bg-[#778D7A]/20 px-3.5 py-2.5 text-xs font-semibold text-[#0D1B2A]"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#415A77]" aria-hidden="true" />
                <span>{infoMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="auth-name"
                      className="mb-1 block text-xs font-semibold text-[#0D1B2A]"
                    >
                      Full Name *
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Aarav Sharma"
                      className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] placeholder:text-[#415A77] focus:border-[#415A77] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="auth-role"
                      className="mb-1 block text-xs font-semibold text-[#0D1B2A]"
                    >
                      Role
                    </label>
                    <input
                      id="auth-role"
                      type="text"
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      placeholder="Sales Director"
                      className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] placeholder:text-[#415A77] focus:border-[#415A77] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="mb-1 block text-xs font-semibold text-[#0D1B2A]"
                >
                  Work Email *
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.in"
                  className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] placeholder:text-[#415A77] focus:border-[#415A77] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="mb-1 block text-xs font-semibold text-[#0D1B2A]"
                >
                  Password *
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] placeholder:text-[#415A77] focus:border-[#415A77] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#415A77] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-all hover:bg-[#1B263B] active:scale-[0.99] disabled:opacity-60"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>{mode === 'signin' ? 'Sign In to CRM' : 'Create CRM Account'}</span>
              </button>
            </form>
          </section>
        )}
      </div>
    </div>
  );
};
