-- Run once in a dedicated Supabase project after provisioning the two confirmed users.
begin;
create table public.members (
 id uuid primary key references auth.users(id), kind text unique not null check(kind in ('learner','reader'))
);
insert into public.members select id,split_part(email,'@',1) from auth.users
where email in ('learner@wordmark.example.com','reader@wordmark.example.com') and email_confirmed_at is not null;
do $$ begin if (select count(*) from public.members)<>2 then raise exception 'Provision both confirmed accounts first'; end if; end $$;
create table public.progress (
 book text not null check(book in ('gk','cet4','cet6') or book ~ '^ix[1-5][12]$'), position integer not null check(position>=0),
 studied_on date not null, primary key (book,studied_on)
);
create table public.checkins (
 id uuid primary key, created_at timestamptz not null default now(), book text not null check(book in ('gk','cet4','cet6') or book ~ '^ix[1-5][12]$'),
 lo integer not null, hi integer not null, items jsonb not null check(jsonb_array_length(items)=20),
 note text not null default '' check(length(note)<=500)
);
create table public.replies (
 id uuid primary key default gen_random_uuid(), entry uuid references public.checkins(id) not null,
 created_at timestamptz not null default now(), body text not null check(length(trim(body)) between 1 and 500)
);
create table public.likes (entry uuid primary key references public.checkins(id));
alter table public.members enable row level security;
create policy own on public.members for select to authenticated using(id=auth.uid());
revoke all on public.members,public.progress,public.checkins,public.replies,public.likes from public,anon,authenticated;
grant select on public.members,public.progress,public.checkins,public.replies,public.likes to authenticated;
do $$ declare t text; begin
 foreach t in array array['progress','checkins','replies','likes'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('create policy visible on public.%I for select to authenticated using(exists(select 1 from public.members where id=auth.uid()))',t);
 end loop;
end $$;
grant insert,update on public.progress to authenticated;
grant insert(id,book,lo,hi,items,note),update(note) on public.checkins to authenticated;
grant insert(entry,body) on public.replies to authenticated;
grant insert,delete on public.likes to authenticated;
create policy positions on public.progress for all to authenticated using(exists(select 1 from public.members where kind='learner' and id=auth.uid()));
create policy submit on public.checkins for insert to authenticated with check(exists(select 1 from public.members where kind='learner' and id=auth.uid()));
create policy notes on public.checkins for update to authenticated using(exists(select 1 from public.members where kind='learner' and id=auth.uid()));
create policy comments on public.replies for insert to authenticated with check(exists(select 1 from public.members where kind='reader' and id=auth.uid()));
create policy hearts on public.likes for all to authenticated using(exists(select 1 from public.members where kind='reader' and id=auth.uid()));
commit;
