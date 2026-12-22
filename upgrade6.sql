create table calls(
  id uuid primary key, caller uuid not null default auth.uid() references profiles on delete cascade,
  callee uuid not null references profiles on delete cascade, sdp text not null,
  status text not null default 'ringing' check(status in ('ringing','answered','declined','ended')),
  created_at timestamptz not null default now());
create function can_call(other uuid) returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from members a join members b using(conversation_id) join conversations c on c.id=a.conversation_id
    where a.user_id=auth.uid() and b.user_id=other and other<>auth.uid() and not c.is_group)
  and not exists(select 1 from friends where status='blocked' and ((user_id=auth.uid() and friend_id=other) or (friend_id=auth.uid() and user_id=other))) $$;
alter table calls enable row level security;
create policy call_read on calls for select to authenticated using(auth.uid() in (caller,callee));
create policy call_add on calls for insert to authenticated with check(caller=auth.uid() and public.can_call(callee));
create policy call_set on calls for update to authenticated using(auth.uid() in (caller,callee));
revoke all on calls from anon, authenticated;
grant select on calls to authenticated; grant insert(id,callee,sdp) on calls to authenticated; grant update(status) on calls to authenticated;
create function pending_call() returns setof calls language sql stable as $$
  select * from calls where callee=auth.uid() and status='ringing' and created_at>now()-interval '45 seconds' order by created_at desc limit 1 $$;
