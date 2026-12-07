'use client';
import Link from 'next/link';
import { useState } from 'react';
import { supabase } from '@/lib/supabase';

export default function PostCard({ post, user, onDeleted }) {
  const [liked, setLiked] = useState(post.liked);
  const [n, setN] = useState(post.likeCount);
  const mine = post.author_id === user.id;
  const isVideo = post.media_url && /\.(mp4|webm|mov)(\?|$)/i.test(post.media_url);

  async function like() {
    const was = liked; setLiked(!was); setN(n + (was ? -1 : 1));
    const r = was ? await supabase.from('likes').delete().match({ post_id: post.id, user_id: user.id })
                  : await supabase.from('likes').insert({ post_id: post.id, user_id: user.id });
    if (r.error) { setLiked(was); setN(n); }
  }
  async function report() {
    const reason = window.prompt('Why are you reporting this post?');
    if (!reason || reason.trim().length < 3) return;
    const { error } = await supabase.from('reports').insert({ reporter: user.id, post_id: post.id, reason: reason.trim().slice(0, 500) });
    alert(error ? 'Could not send the report.' : 'Thanks. A moderator will review it.');
  }
  async function del() {
    if (!confirm('Delete this post?')) return;
    const { error } = await supabase.from('posts').delete().eq('id', post.id);
    if (!error) onDeleted?.(post.id);
  }
  return (
    <article className="card space-y-3">
      <div className="flex justify-between text-sm">
        <Link href={`/u/${post.author?.username}`} className="font-semibold hover:underline">@{post.author?.username}</Link>
        <time className="text-stone-500" dateTime={post.created_at}>{new Date(post.created_at).toLocaleString()}</time>
      </div>
      {post.body && <p className="whitespace-pre-wrap break-words">{post.body}</p>}
      {post.media_url && (isVideo
        ? <video src={post.media_url} controls preload="metadata" className="w-full rounded-xl" />
        : <img src={post.media_url} alt="Post attachment" loading="lazy" className="w-full rounded-xl" />)}
      <div className="flex gap-4 text-sm">
        <button onClick={like} aria-pressed={liked} className={liked ? 'text-loop-coral font-semibold' : 'text-stone-500'}>{liked ? '♥' : '♡'} {n}</button>
        {!mine && <button onClick={report} className="text-stone-500">Report</button>}
        {mine && <button onClick={del} className="text-stone-500">Delete</button>}
      </div>
    </article>
  );
}
