'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import Logo from './Logo';

export default function Auth() {
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ email: '', password: '', username: '' });
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = k => e => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault(); setMsg(null);
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return setMsg({ err: 'Enter a valid email address.' });
    if (mode !== 'reset' && f.password.length < 8) return setMsg({ err: 'Password must be at least 8 characters.' });
    if (mode === 'signup' && !/^[a-z0-9_]{3,20}$/.test(f.username)) return setMsg({ err: 'Username: 3-20 lowercase letters, numbers or underscores.' });
    setBusy(true);
    let r;
    if (mode === 'login') r = await supabase.auth.signInWithPassword({ email: f.email, password: f.password });
    if (mode === 'signup') r = await supabase.auth.signUp({ email: f.email, password: f.password, options: { data: { username: f.username } } });
    if (mode === 'reset') r = await supabase.auth.resetPasswordForEmail(f.email, { redirectTo: location.origin + '/reset' });
    setBusy(false);
    if (r.error) return setMsg({ err: r.error.message });
    if (mode === 'signup' && !r.data.session) setMsg({ ok: 'Check your email to confirm your account, then log in.' });
    if (mode === 'reset') setMsg({ ok: 'If that email has an account, a reset link is on its way.' });
  }

  return (
    <main className="min-h-screen grid place-items-center p-4 bg-gradient-to-br from-loop-violet/15 to-loop-coral/15">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-4" noValidate>
        <div className="text-center"><Logo size={36} /><p className="text-sm text-stone-500 mt-1">Stay in the loop.</p></div>
        {mode === 'signup' && <input className="input" placeholder="username" value={f.username} onChange={set('username')} autoComplete="username" />}
        <input className="input" type="email" placeholder="Email" value={f.email} onChange={set('email')} autoComplete="email" />
        {mode !== 'reset' && <input className="input" type="password" placeholder="Password (8+ characters)" value={f.password} onChange={set('password')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />}
        {msg && <p role="status" className={msg.err ? 'text-sm text-red-500' : 'text-sm text-green-600'}>{msg.err || msg.ok}</p>}
        <button className="btn-main w-full" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Log in' : mode === 'signup' ? 'Create account' : 'Send reset link'}</button>
        <div className="flex justify-between text-sm text-stone-500">
          <button type="button" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setMsg(null); }}>{mode === 'login' ? 'Create an account' : 'I have an account'}</button>
          {mode === 'login' && <button type="button" onClick={() => { setMode('reset'); setMsg(null); }}>Forgot password?</button>}
        </div>
      </form>
    </main>
  );
}
