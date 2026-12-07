'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import Logo from '@/components/Logo';

export default function Reset() {
  const [ready, setReady] = useState(false);
  const [pw, setPw] = useState('');
  const [msg, setMsg] = useState(null);
  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange(ev => { if (ev === 'PASSWORD_RECOVERY') setReady(true); });
    return () => sub.subscription.unsubscribe();
  }, []);
  async function save(e) {
    e.preventDefault();
    if (pw.length < 8) return setMsg({ err: 'Password must be at least 8 characters.' });
    const { error } = await supabase.auth.updateUser({ password: pw });
    setMsg(error ? { err: error.message } : { ok: 'Password updated. You can now go to the home page.' });
  }
  return (
    <main className="min-h-screen grid place-items-center p-4">
      <form onSubmit={save} className="card w-full max-w-sm space-y-4">
        <div className="text-center"><Logo size={32} /></div>
        {!ready ? <p className="text-sm text-stone-500">Open this page from the link in your reset email.</p> : <>
          <input className="input" type="password" placeholder="New password (8+ characters)" value={pw} onChange={e => setPw(e.target.value)} autoComplete="new-password" />
          <button className="btn-main w-full">Set new password</button></>}
        {msg && <p role="status" className={msg.err ? 'text-sm text-red-500' : 'text-sm text-green-600'}>{msg.err || msg.ok}</p>}
        <a href="/" className="block text-center text-sm text-stone-500">Back to LOOP</a>
      </form>
    </main>
  );
}
