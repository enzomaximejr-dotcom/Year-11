'use client';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { loadPosts } from '@/lib/posts';
import Logo from './Logo';
import PostCard from './PostCard';

const MAX_MB = 20;
export default function Feed({ user }) {
  const [me, setMe] = useState(null);
  const [tab, setTab] = useState('all');
  const [posts, setPosts] = useState(null);
  const [body, setBody] = useState('');
  const [file, setFile] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef();

  const refresh = useCallback(async () => {
    try {
      let ids;
      if (tab === 'following') {
        const { data } = await supabase.from('follows').select('followee').eq('follower', user.id).eq('status', 'accepted');
        ids = (data || []).map(x => x.followee);
      }
      setPosts(await loadPosts(user.id, ids));
    } catch (e) { setErr('Could not load posts.'); setPosts([]); }
  }, [tab, user.id]);

  useEffect(() => { supabase.from('profiles').select('username').eq('id', user.id).maybeSingle().then(({ data }) => setMe(data)); }, [user.id]);
  useEffect(() => { refresh(); }, [refresh]);

  async function publish(e) {
    e.preventDefault(); setErr('');
    const text = body.trim();
    if (!text && !file) return setErr('Write something or add a photo or video.');
    if (text.length > 500) return setErr('Posts can be up to 500 characters.');
    if (file && !/^(image|video)\//.test(file.type)) return setErr('Only photos and videos are allowed.');
    if (file && file.size > MAX_MB * 1024 * 1024) return setErr(`Files must be under ${MAX_MB} MB.`);
    setBusy(true);
    let media_url = null;
    if (file) {
      const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
      const path = `${user.id}/${Date.now()}.${ext}`;
      const up = await supabase.storage.from('media').upload(path, file, { contentType: file.type });
      if (up.error) { setBusy(false); return setErr('Upload failed: ' + up.error.message); }
      media_url = supabase.storage.from('media').getPublicUrl(path).data.publicUrl;
    }
    const { error } = await supabase.from('posts').insert({ author_id: user.id, body: text || null, media_url });
    setBusy(false);
    if (error) return setErr(error.message);
    setBody(''); setFile(null); if (fileRef.current) fileRef.current.value = '';
    refresh();
  }

  return (
    <div className="mx-auto max-w-xl px-4 pb-16">
      <header className="sticky top-0 z-10 flex items-center justify-between py-3 bg-stone-50/90 dark:bg-[#0E0D14]/90 backdrop-blur">
        <Logo />
        <nav className="flex items-center gap-2 text-sm">
          {me && <Link className="btn-ghost" href={`/u/${me.username}`}>Profile</Link>}
          <button className="btn-ghost" onClick={() => supabase.auth.signOut()}>Log out</button>
        </nav>
      </header>
      <form onSubmit={publish} className="card space-y-3 mb-5">
        <textarea className="input" rows={3} maxLength={500} placeholder="What’s happening in your loop?" value={body} onChange={e => setBody(e.target.value)} aria-label="Post text" />
        <div className="flex items-center justify-between gap-3">
          <input ref={fileRef} type="file" accept="image/*,video/*" onChange={e => setFile(e.target.files[0] || null)} className="text-sm" aria-label="Attach photo or video" />
          <button className="btn-main" disabled={busy}>{busy ? 'Posting…' : 'Post'}</button>
        </div>
        {err && <p role="alert" className="text-sm text-red-500">{err}</p>}
      </form>
      <div className="flex gap-2 mb-4" role="tablist">
        {['all', 'following'].map(t => <button key={t} role="tab" aria-selected={tab === t} onClick={() => { setPosts(null); setTab(t); }} className={tab === t ? 'btn-main' : 'btn-ghost'}>{t === 'all' ? 'Everyone' : 'Following'}</button>)}
      </div>
      <div className="space-y-4">
        {posts === null && <p className="text-stone-500">Loading…</p>}
        {posts && !posts.length && <p className="text-stone-500">Nothing here yet. Post something or follow people.</p>}
        {posts && posts.map(p => <PostCard key={p.id} post={p} user={user} onDeleted={id => setPosts(posts.filter(x => x.id !== id))} />)}
      </div>
    </div>
  );
}
