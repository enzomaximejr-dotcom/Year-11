import { supabase } from './supabase';
// Loads posts the current user is allowed to see (Row Level Security enforces privacy and blocks).
export async function loadPosts(userId, authorIds) {
  let q = supabase.from('posts')
    .select('id,author_id,body,media_url,created_at,author:profiles(username),likes(count)')
    .order('created_at', { ascending: false }).limit(50);
  if (authorIds) { if (!authorIds.length) return []; q = q.in('author_id', authorIds); }
  const { data, error } = await q;
  if (error) throw error;
  const ids = data.map(p => p.id);
  let mine = new Set();
  if (ids.length) {
    const { data: l } = await supabase.from('likes').select('post_id').eq('user_id', userId).in('post_id', ids);
    mine = new Set((l || []).map(x => x.post_id));
  }
  return data.map(p => ({ ...p, likeCount: p.likes?.[0]?.count ?? 0, liked: mine.has(p.id) }));
}
