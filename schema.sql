-- LOOP database schema + security rules. Run once in Supabase: SQL Editor > New query > paste > Run.
-- Row Level Security (RLS) enforces privacy, blocking and ownership in the database itself.

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (username ~ '^[a-z0-9_]{3,20}$'),
  bio text check (char_length(bio) <= 160),
  avatar_url text,
  is_private boolean not null default false,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.follows (
  follower uuid not null references public.profiles(id) on delete cascade,
  followee uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'accepted' check (status in ('pending','accepted')),
  created_at timestamptz not null default now(),
  primary key (follower, followee), check (follower <> followee)
);
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text check (char_length(body) <= 500),
  media_url text,
  created_at timestamptz not null default now(),
  check (body is not null or media_url is not null)
);
create table public.likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  primary key (post_id, user_id)
);
create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 300),
  created_at timestamptz not null default now()
);
create table public.blocks (
  blocker uuid not null references public.profiles(id) on delete cascade,
  blocked uuid not null references public.profiles(id) on delete cascade,
  primary key (blocker, blocked), check (blocker <> blocked)
);
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter uuid not null references public.profiles(id) on delete cascade,
  post_id uuid references public.posts(id) on delete cascade,
  reported_user uuid references public.profiles(id) on delete cascade,
  reason text not null check (char_length(reason) between 3 and 500),
  status text not null default 'open' check (status in ('open','reviewed','dismissed')),
  created_at timestamptz not null default now(),
  check (post_id is not null or reported_user is not null)
);
create index on public.posts (author_id, created_at desc);
create index on public.posts (created_at desc);

-- Helpers
create function public.is_admin() returns boolean language sql security definer set search_path = public stable
as $$ select coalesce((select is_admin from public.profiles where id = auth.uid()), false) $$;

create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public
as $$ begin
  insert into public.profiles (id, username) values (new.id, lower(new.raw_user_meta_data->>'username'));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Follow requests to private accounts start as 'pending' (the client cannot choose the status).
create function public.set_follow_status() returns trigger language plpgsql security definer set search_path = public
as $$ begin
  new.status := case when (select is_private from public.profiles where id = new.followee) then 'pending' else 'accepted' end;
  return new;
end $$;
create trigger follow_status before insert on public.follows for each row execute function public.set_follow_status();

-- Users cannot make themselves admins.
create function public.protect_admin() returns trigger language plpgsql
as $$ begin
  if new.is_admin is distinct from old.is_admin and auth.uid() is not null then raise exception 'Not allowed'; end if;
  return new;
end $$;
create trigger protect_admin before update on public.profiles for each row execute function public.protect_admin();

-- Spam protection: max 30 posts per hour per user.
create function public.limit_posts() returns trigger language plpgsql
as $$ begin
  if (select count(*) from public.posts where author_id = new.author_id and created_at > now() - interval '1 hour') >= 30 then
    raise exception 'Rate limit: too many posts, try again later';
  end if;
  return new;
end $$;
create trigger limit_posts before insert on public.posts for each row execute function public.limit_posts();

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.follows  enable row level security;
alter table public.posts    enable row level security;
alter table public.likes    enable row level security;
alter table public.comments enable row level security;
alter table public.blocks   enable row level security;
alter table public.reports  enable row level security;

create policy "profiles readable by signed-in users" on public.profiles for select to authenticated using (true);
create policy "edit own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "follows readable" on public.follows for select to authenticated using (status = 'accepted' or follower = auth.uid() or followee = auth.uid());
create policy "follow as yourself" on public.follows for insert to authenticated with check (follower = auth.uid());
create policy "approve requests" on public.follows for update to authenticated using (followee = auth.uid()) with check (followee = auth.uid());
create policy "unfollow or remove follower" on public.follows for delete to authenticated using (follower = auth.uid() or followee = auth.uid());

create policy "see allowed posts" on public.posts for select to authenticated using (
  author_id = auth.uid() or public.is_admin() or (
    not exists (select 1 from public.blocks b where (b.blocker = auth.uid() and b.blocked = author_id) or (b.blocker = author_id and b.blocked = auth.uid()))
    and (
      exists (select 1 from public.profiles p where p.id = author_id and not p.is_private)
      or exists (select 1 from public.follows f where f.follower = auth.uid() and f.followee = author_id and f.status = 'accepted')
    )));
create policy "post as yourself" on public.posts for insert to authenticated with check (author_id = auth.uid());
create policy "delete own post or admin" on public.posts for delete to authenticated using (author_id = auth.uid() or public.is_admin());

create policy "see likes on visible posts" on public.likes for select to authenticated using (exists (select 1 from public.posts p where p.id = post_id));
create policy "like as yourself" on public.likes for insert to authenticated with check (user_id = auth.uid() and exists (select 1 from public.posts p where p.id = post_id));
create policy "unlike" on public.likes for delete to authenticated using (user_id = auth.uid());

create policy "see comments on visible posts" on public.comments for select to authenticated using (exists (select 1 from public.posts p where p.id = post_id));
create policy "comment as yourself" on public.comments for insert to authenticated with check (author_id = auth.uid() and exists (select 1 from public.posts p where p.id = post_id));
create policy "delete own comment or admin" on public.comments for delete to authenticated using (author_id = auth.uid() or public.is_admin());

create policy "own blocks" on public.blocks for all to authenticated using (blocker = auth.uid()) with check (blocker = auth.uid());

create policy "send report" on public.reports for insert to authenticated with check (reporter = auth.uid());
create policy "admins read reports" on public.reports for select to authenticated using (public.is_admin());
create policy "admins update reports" on public.reports for update to authenticated using (public.is_admin());

-- Storage bucket for photos/videos: anyone can view, users can only write inside their own folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 20971520, array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm'])
on conflict (id) do nothing;
create policy "upload to own folder" on storage.objects for insert to authenticated with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "delete own media" on storage.objects for delete to authenticated using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
