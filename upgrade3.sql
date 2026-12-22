-- Run once, after upgrade2.sql
create or replace function create_chat(names text[], chat_title text) returns uuid language plpgsql security definer set search_path=public as $$
declare c uuid; ids uuid[]; grp boolean;
begin
 if auth.uid() is null then raise exception 'Sign in first'; end if;
 select array_agg(id) into ids from profiles where username=any(names) and id<>auth.uid();
 if ids is null or cardinality(ids)<>cardinality(names) then raise exception 'Check the usernames'; end if;
 if exists(select 1 from unnest(ids) t where not exists(select 1 from friends where status='accepted' and ((user_id=auth.uid() and friend_id=t) or (friend_id=auth.uid() and user_id=t)))) then raise exception 'You can only chat with friends'; end if;
 grp := cardinality(ids)>1 or nullif(chat_title,'') is not null;
 if not grp then
  select x.id into c from conversations x where not x.is_group and (select count(*) from members m where m.conversation_id=x.id and m.user_id in(ids[1],auth.uid()))=2 limit 1;
  if c is not null then return c; end if;
 end if;
 insert into conversations(title,is_group) values(nullif(chat_title,''),grp) returning id into c;
 insert into members(conversation_id,user_id) select c,unnest(ids||auth.uid());
 return c;
end $$;

create policy media_del on storage.objects for delete to authenticated using(bucket_id='media' and owner_id=auth.uid()::text and public.is_member(((storage.foldername(name))[1])::uuid));

create index on messages(conversation_id,created_at);
create index on members(user_id);

create table votes(message_id uuid references messages on delete cascade, user_id uuid default auth.uid() references profiles on delete cascade, option int not null check(option>0), primary key(message_id,user_id));
alter table votes enable row level security;
create policy vs on votes for select to authenticated using(exists(select 1 from messages m where m.id=message_id));
create policy vi on votes for insert to authenticated with check(user_id=auth.uid() and exists(select 1 from messages m where m.id=message_id));
create policy vd on votes for delete to authenticated using(user_id=auth.uid());
grant select,insert,delete on votes to authenticated;
insert into votes select message_id,user_id,substr(emoji,2)::int from reactions where emoji ~ '^v[1-9][0-9]*$';
delete from reactions where emoji ~ '^v[1-9][0-9]*$';

alter table profiles add display_name text check(char_length(display_name)<=40), add status text check(char_length(status)<=100), add avatar text;
create policy pu on profiles for update to authenticated using(id=auth.uid()) with check(id=auth.uid());
revoke update on profiles from anon, authenticated;
grant update(display_name,status,avatar) on profiles to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('avatars','avatars',true,2097152,'{image/jpeg,image/png,image/webp}');
create policy av_all on storage.objects for all to authenticated using(bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text) with check(bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);

-- last seen: visible only to friends and people you share a chat with
create table presence(user_id uuid primary key references profiles on delete cascade, last_seen timestamptz not null);
alter table presence enable row level security;
create policy pr on presence for select to authenticated using(exists(select 1 from members m where m.user_id=presence.user_id and is_member(m.conversation_id)) or exists(select 1 from friends f where f.status='accepted' and presence.user_id in(f.user_id,f.friend_id)));
grant select on presence to authenticated;
create function touch() returns void language sql security definer set search_path=public as $$ insert into presence values(auth.uid(),now()) on conflict(user_id) do update set last_seen=now() $$;

create table push_subs(endpoint text primary key, user_id uuid not null references profiles on delete cascade, sub jsonb not null);
alter table push_subs enable row level security;
create function save_push(s jsonb) returns void language sql security definer set search_path=public as $$ insert into push_subs values(s->>'endpoint',auth.uid(),s) on conflict(endpoint) do update set user_id=auth.uid(), sub=s $$;
create function drop_push(e text) returns void language sql security definer set search_path=public as $$ delete from push_subs where endpoint=e and user_id=auth.uid() $$;
revoke execute on function touch, save_push, drop_push from public, anon; grant execute on function touch, save_push, drop_push to authenticated;
grant select,delete on push_subs to service_role; grant select on members,friends to service_role; grant select on profiles,conversations to service_role;
alter publication supabase_realtime add table votes, profiles;
