'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { loadPosts } from '@/lib/posts';
import Logo from '@/components/Logo';
import PostCard from '@/components/PostCard';

export default function Profile() {
  const { username } = useParams();
  const [user, setUser] = useState(undefined);
  const [p, setP] = useState(undefined);
  const [rel, setRel] = useState(null);       // my follow row for this profile
  const [blocked, setBlocked] = useState(false);
  const [counts, setCounts] = useState({ followers: 0, following: 0 });
  const [posts, setPosts] = useState([]);
  const [bio, setBio] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => { supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null)); }, []);

  const load = useCallback(async () => {
    if (!user) return;
    const { data: prof } = await supabase.from('profiles').select('id,username,bio,is_private').eq('username', username).maybeSingle();
    setP(prof || null);
    if (!prof) return;
    setBio(prof.bio || '');
    const c = (col, id) => supabase.from('follows').select('*', { count: 'exact', head: true }).eq(col, id).eq('status', 'accepted');
    const [a, b, r, bl] = await Promise.all([
      c('followee', prof.id), c('follower', prof.id),
      supabase.from('follows').select('status').match({ follower: user.id, followee: prof.id }).maybeSingle(),
      supabase.from('blocks').select('blocked').match({ blocker: user.id, blocked: prof.id }).maybeSingle()
    ]);
    setCounts({ followers: a.count || 0, following: b.count || 0 });
    setRel(r.data); setBlocked(!!bl.data);
    try { setPosts(await loadPosts(user.id, [prof.id])); } catch { setPosts([]); }
  }, [user, username]);
  useEffect(() => { load(); }, [load]);

  if (user === undefined || p === undefined) return null;
  if (!user) return <main className="p-8 text-center"><Link href="/" className="underline">Log in to view profiles</Link></main>;
  if (!p) return <main className="p-8 text-center">User not found. <Link href="/" className="underline">Home</Link></main>;
  const me = p.id === user.id;

  async function follow() {
    if (rel) await supabase.from('follows').delete().match({ follower: user.id, followee: p.id });
    else await supabase.from('follows').insert({ follower: user.id, followee: p.id });
    load();
  }
  async function block() {
    if (blocked) await supabase.from('blocks').delete().match({ blocker: user.id, blocked: p.id });
    else if (confirm(`Block @${p.username}?`)) { await supabase.from('blocks').insert({ blocker: user.id, blocked: p.id }); await supabase.from('follows').delete().match({ follower: user.id, followee: p.id }); }
    load();
  }
  async function saveProfile(patch) {
    const { error } = await supabase.from('profiles').update(patch).eq('id', user.id);
    setNote(error ? error.message : 'Saved.'); load();
  }

  return (
    <div className="mx-auto max-w-xl px-4 pb-16">
      <header className="py-3 flex justify-between items-center"><Link href="/"><Logo /></Link><Link href="/" className="btn-ghost">Back to feed</Link></header>
      <section className="card space-y-3 mb-5">
        <div className="flex items-center gap-4">
          <div className="grid place-items-center h-16 w-16 rounded-full bg-gradient-to-br from-loop-violet to-loop-coral text-white text-2xl font-bold" aria-hidden="true">{p.username[0].toUpperCase()}</div>
          <div><h1 className="text-xl font-bold">@{p.username}</h1><p className="text-sm text-stone-500">{p.is_private ? 'Private account' : 'Public account'}</p></div>
        </div>
        {!me && p.bio && <p>{p.bio}</p>}
        <p className="text-sm"><b>{counts.followers}</b> followers · <b>{counts.following}</b> following · <b>{posts.length}</b> posts</p>
        {!me && <div className="flex gap-2">
          {!blocked && <button className={rel ? 'btn-ghost' : 'btn-main'} onClick={follow}>{rel ? (rel.status === 'pending' ? 'Requested' : 'Unfollow') : 'Follow'}</button>}
          <button className="btn-ghost" onClick={block}>{blocked ? 'Unblock' : 'Block'}</button>
        </div>}
        {me && <div className="space-y-2">
          <textarea className="input" rows={3} maxLength={160} value={bio} onChange={e => setBio(e.target.value)} placeholder="Your bio (160 characters)" aria-label="Bio" />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={p.is_private} onChange={e => saveProfile({ is_private: e.target.checked })} /> Private account (only approved followers see your posts)</label>
          <button className="btn-main" onClick={() => saveProfile({ bio: bio.trim() })}>Save bio</button>
          {note && <p role="status" className="text-sm text-stone-500">{note}</p>}
        </div>}
      </section>
      <div className="space-y-4">
        {!posts.length && <p className="text-stone-500">{p.is_private && !me && rel?.status !== 'accepted' ? 'This account is private. Follow to see their posts.' : 'No posts yet.'}</p>}
        {posts.map(x => <PostCard key={x.id} post={x} user={user} onDeleted={id => setPosts(posts.filter(y => y.id !== id))} />)}
      </div>
    </div>
  );
}
