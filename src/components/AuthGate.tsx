import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { getSupabaseClient } from '../lib/supabaseClient';
import { Button, Input, Label } from './ui';

/** Cloud-only authentication gate; demo mode never renders this component. */
export function AuthGate({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let client: ReturnType<typeof getSupabaseClient>;
    try {
      client = getSupabaseClient();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to configure Supabase.');
      setLoading(false);
      return;
    }

    let active = true;
    void client.auth
      .getSession()
      .then(({ data, error: sessionError }) => {
        if (!active) return;
        if (sessionError) setError(sessionError.message);
        setSession(data.session);
        setLoading(false);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setError(cause instanceof Error ? cause.message : 'Unable to load the cloud session.');
        setLoading(false);
      });
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setLoading(false);
      setError(null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const signIn = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    try {
      const { error: signInError } = await getSupabaseClient().auth.signInWithPassword({
        email,
        password,
      });
      if (signInError) setError(signInError.message);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to sign in.');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-full items-center justify-center bg-brand-50 p-6 text-sm text-slate-600" role="status">
        Loading SmileSlot cloud session…
      </div>
    );
  }

  if (!session) {
    return (
      <main className="flex min-h-full items-center justify-center bg-brand-50 p-4">
        <form onSubmit={signIn} className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <div>
            <h1 className="text-xl font-extrabold text-slate-800">🦷 SmileSlot Cloud</h1>
            <p className="mt-1 text-sm text-slate-500">Sign in with your clinic staff account.</p>
          </div>
          <div>
            <Label>Email</Label>
            <Input aria-label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div>
            <Label>Password</Label>
            <Input aria-label="Password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          {error && <p role="alert" className="text-sm font-medium text-rose-600">{error}</p>}
          <Button type="submit" className="w-full">Sign in</Button>
        </form>
      </main>
    );
  }

  return (
    <>
      <div className="flex items-center justify-between gap-3 bg-slate-900 px-4 py-2 text-xs text-white">
        <span>Cloud mode · {session.user.email}</span>
        <button
          type="button"
          className="font-semibold text-brand-100 hover:text-white"
          onClick={() => void getSupabaseClient().auth.signOut()}
        >
          Sign out
        </button>
      </div>
      {children}
    </>
  );
}
