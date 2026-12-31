
-- ===== supabase.sql =====
create table profiles(id uuid primary key references auth.users on delete cascade, username text unique not null);
create table conversations(id uuid primary key default gen_random_uuid(), title text);
create table members(conversation_id uuid references conversations on delete cascade, user_id uuid references profiles on delete cascade, last_read_at timestamptz default now(), primary key(conversation_id,user_id));
create table messages(id uuid primary key default gen_random_uuid(), conversation_id uuid not null references conversations on delete cascade,
 sender_id uuid not null default auth.uid() references profiles, body text, file_path text, file_name text, file_type text,
 reply_to uuid references messages on delete set null, edited boolean default false, created_at timestamptz default now());

create function new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into profiles values(new.id, lower(new.raw_user_meta_data->>'username')); return new; end $$;
create trigger on_signup after insert on auth.users for each row execute function new_user();

create function is_member(c uuid) returns boolean language sql security definer stable set search_path=public as
$$ select exists(select 1 from members where conversation_id=c and user_id=auth.uid()) $$;

create function create_chat(names text[], chat_title text) returns uuid language plpgsql security definer set search_path=public as $$
declare c uuid; ids uuid[];
begin
 if auth.uid() is null then raise exception 'Sign in first'; end if;
 select array_agg(id) into ids from profiles where username=any(names) and id<>auth.uid();
 if ids is null or cardinality(ids)<>cardinality(names) then raise exception 'Check the usernames'; end if;
 insert into conversations(title) values(nullif(chat_title,'')) returning id into c;
 insert into members(conversation_id,user_id) select c,unnest(ids||auth.uid());
 return c;
end $$;
revoke execute on function create_chat from public, anon; grant execute on function create_chat to authenticated;

alter table profiles enable row level security; alter table conversations enable row level security;
alter table members enable row level security; alter table messages enable row level security;
create policy p on profiles for select to authenticated using(true);
create policy c on conversations for select to authenticated using(is_member(id));
create policy ms on members for select to authenticated using(is_member(conversation_id));
create policy mu on members for update to authenticated using(user_id=auth.uid());
create policy s on messages for select to authenticated using(is_member(conversation_id));
create policy i on messages for insert to authenticated with check(sender_id=auth.uid() and is_member(conversation_id));
create policy u on messages for update to authenticated using(sender_id=auth.uid() and is_member(conversation_id));
create policy d on messages for delete to authenticated using(sender_id=auth.uid() and is_member(conversation_id));
revoke update on members, messages from anon, authenticated;
grant update(last_read_at) on members to authenticated;
grant update(body,edited) on messages to authenticated;

insert into storage.buckets(id,name,public,file_size_limit) values('media','media',false,26214400);
create policy media_read on storage.objects for select to authenticated using(bucket_id='media' and public.is_member(((storage.foldername(name))[1])::uuid));
create policy media_add on storage.objects for insert to authenticated with check(bucket_id='media' and public.is_member(((storage.foldername(name))[1])::uuid));
alter publication supabase_realtime add table messages, members;

grant select on profiles, conversations, members, messages to authenticated;
grant insert, delete on messages to authenticated;


-- ===== upgrade.sql =====
-- Run once, after supabase.sql
create table friends(user_id uuid references profiles on delete cascade, friend_id uuid references profiles on delete cascade, status text not null default 'pending', primary key(user_id,friend_id), check(user_id<>friend_id));
alter table friends enable row level security;
create policy fr on friends for select to authenticated using(user_id=auth.uid() or (friend_id=auth.uid() and status<>'blocked'));
create function friend(name text, act text) returns void language plpgsql security definer set search_path=public as $$
declare t uuid; me uuid := auth.uid();
begin
 select id into t from profiles where username=lower(name);
 if me is null or t is null or t=me then raise exception 'Check the username'; end if;
 if act='add' then
  if exists(select 1 from friends where status='blocked' and ((user_id=me and friend_id=t) or (user_id=t and friend_id=me))) then raise exception 'Cannot add this user'; end if;
  update friends set status='accepted' where user_id=t and friend_id=me;
  if not found then insert into friends(user_id,friend_id) values(me,t) on conflict do nothing; end if;
 elsif act in('remove','block') then
  delete from friends where (user_id=me and friend_id=t) or (user_id=t and friend_id=me and status<>'blocked');
  if act='block' then insert into friends values(me,t,'blocked'); end if;
 end if;
end $$;
alter table conversations add is_group boolean not null default false;
update conversations c set is_group=true where title is not null or (select count(*) from members where conversation_id=c.id)>2;
create or replace function create_chat(names text[], chat_title text) returns uuid language plpgsql security definer set search_path=public as $$
declare c uuid; ids uuid[]; grp boolean;
begin
 if auth.uid() is null then raise exception 'Sign in first'; end if;
 select array_agg(id) into ids from profiles where username=any(names) and id<>auth.uid();
 if ids is null or cardinality(ids)<>cardinality(names) then raise exception 'Check the usernames'; end if;
 if exists(select 1 from friends where status='blocked' and ((user_id=auth.uid() and friend_id=any(ids)) or (friend_id=auth.uid() and user_id=any(ids)))) then raise exception 'Cannot chat with this user'; end if;
 grp := cardinality(ids)>1 or nullif(chat_title,'') is not null;
 if not grp then
  select x.id into c from conversations x where not x.is_group
   and (select count(*) from members m where m.conversation_id=x.id and m.user_id in(ids[1],auth.uid()))=2 limit 1;
  if c is not null then return c; end if;
 end if;
 insert into conversations(title,is_group) values(nullif(chat_title,''),grp) returning id into c;
 insert into members(conversation_id,user_id) select c,unnest(ids||auth.uid());
 return c;
end $$;
create function no_block(c uuid) returns boolean language sql security definer stable set search_path=public as $$
 select exists(select 1 from conversations where id=c and is_group) or not exists(select 1 from members m join friends f on f.status='blocked' and ((f.user_id=auth.uid() and f.friend_id=m.user_id) or (f.friend_id=auth.uid() and f.user_id=m.user_id)) where m.conversation_id=c) $$;
create policy nb on messages as restrictive for insert to authenticated with check(no_block(conversation_id));
create policy leave on members for delete to authenticated using(user_id=auth.uid());
create table reactions(message_id uuid references messages on delete cascade, user_id uuid default auth.uid() references profiles on delete cascade, emoji text check(char_length(emoji)<9), primary key(message_id,user_id));
alter table reactions enable row level security;
create policy rs on reactions for select to authenticated using(exists(select 1 from messages m where m.id=message_id));
create policy ri on reactions for insert to authenticated with check(user_id=auth.uid() and exists(select 1 from messages m where m.id=message_id));
create policy rd on reactions for delete to authenticated using(user_id=auth.uid());
create function username_free(name text) returns boolean language sql security definer stable set search_path=public as $$ select not exists(select 1 from profiles where username=name) $$;
create function inbox() returns table(id uuid, body text, at timestamptz, unread int) language sql stable as $$
 select m.conversation_id, coalesce(l.body,l.file_name), l.created_at,
  (select count(*)::int from messages x where x.conversation_id=m.conversation_id and x.sender_id<>auth.uid() and x.created_at>m.last_read_at)
 from members m left join lateral (select * from messages y where y.conversation_id=m.conversation_id order by y.created_at desc limit 1) l on true where m.user_id=auth.uid() $$;
create policy rt_read on realtime.messages for select to authenticated using(realtime.topic() like 'room:%' and public.is_member(substr(realtime.topic(),6)::uuid));
create policy rt_write on realtime.messages for insert to authenticated with check(realtime.topic() like 'room:%' and public.is_member(substr(realtime.topic(),6)::uuid));
grant select on friends to authenticated; grant select,insert,delete on reactions to authenticated; grant delete on members to authenticated;
alter publication supabase_realtime add table friends, reactions;


-- ===== upgrade2.sql =====
-- Run once, after upgrade.sql
alter table conversations add pinned uuid;
create function group_add(c uuid, name text) returns void language plpgsql security definer set search_path=public as $$
declare t uuid;
begin
 select id into t from profiles where username=name;
 if not is_member(c) or not exists(select 1 from conversations where id=c and is_group)
  or not exists(select 1 from friends where status='accepted' and ((user_id=auth.uid() and friend_id=t) or (friend_id=auth.uid() and user_id=t))) then raise exception 'Cannot add this person'; end if;
 insert into members(conversation_id,user_id) values(c,t) on conflict do nothing;
end $$;
create function group_rename(c uuid, title text) returns void language sql security definer set search_path=public as $$
 update conversations x set title=left(group_rename.title,60) where x.id=c and x.is_group and is_member(c) $$;
create function pin(c uuid, m uuid) returns void language sql security definer set search_path=public as $$
 update conversations set pinned=m where id=c and is_member(c) and (m is null or exists(select 1 from messages where id=m and conversation_id=c)) $$;
alter publication supabase_realtime add table conversations;


-- ===== upgrade3.sql =====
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


-- ===== upgrade4.sql =====
create table chat_prefs(
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  conversation_id uuid not null references conversations on delete cascade,
  muted boolean not null default false, archived boolean not null default false, cleared_at timestamptz,
  primary key(user_id, conversation_id));
alter table chat_prefs enable row level security;
create policy own_prefs on chat_prefs for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid() and public.is_member(conversation_id));
grant select,insert,update on chat_prefs to authenticated;


-- ===== upgrade5.sql =====
update storage.buckets set file_size_limit=15728640 where id='avatars';


-- ===== upgrade6.sql =====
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


-- ===== upgrade8.sql =====
-- Disappearing messages and private nicknames. Run once, after upgrade6.sql (and upgrade7.sql if you have it).
alter table chat_prefs add nickname text check(char_length(nickname)<=40);
alter table conversations add disappear_seconds int not null default 0;
alter table messages add expires_at timestamptz;

create function set_expiry() returns trigger language plpgsql security definer set search_path=public as $$
declare s int;
begin
  select disappear_seconds into s from conversations where id=new.conversation_id;
  new.expires_at := case when s>0 then now()+make_interval(secs=>s) end;
  return new;
end $$;
create trigger expiry before insert on messages for each row execute function set_expiry();

create function set_disappear(c uuid, seconds int) returns void language plpgsql security definer set search_path=public as $$
begin
  if not is_member(c) or seconds not in (0,3600,86400,604800) then raise exception 'Not allowed'; end if;
  update conversations set disappear_seconds=seconds where id=c;
end $$;
revoke execute on function set_disappear from public, anon; grant execute on function set_disappear to authenticated;

-- expired messages are hidden at once ...
create policy not_expired on messages as restrictive for select to authenticated using(expires_at is null or expires_at>now());
-- ... and deleted from the database every 10 minutes
create extension if not exists pg_cron;
select cron.schedule('alap-expired','*/10 * * * *',$$delete from public.messages where expires_at<=now()$$);


-- ===== upgrade9.sql =====
-- Phone search and feedback. Run once, after upgrade8.sql.
create table phones(user_id uuid primary key references profiles on delete cascade, number text not null unique);
alter table phones enable row level security;
create policy own_phone on phones for select to authenticated using(user_id=auth.uid());
grant select on phones to authenticated;

-- 01712-345678, +880 1712 345678 and 008801712345678 all become 8801712345678
create function norm_phone(p text) returns text language sql immutable as $$
 select case when d like '00%' then substr(d,3) when d like '0%' then '880'||substr(d,2) else d end
 from (select regexp_replace(p,'\D','','g') d) x $$;

create function set_phone(p text) returns void language plpgsql security definer set search_path=public as $$
declare n text := norm_phone(p);
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if n='' then delete from phones where user_id=auth.uid(); return; end if;
  if length(n) not between 10 and 15 then raise exception 'Enter a valid phone number'; end if;
  insert into phones values(auth.uid(),n) on conflict(user_id) do update set number=excluded.number;
exception when unique_violation then raise exception 'That number is already on another account';
end $$;

-- exact match only, and never someone who blocked you
create function find_phone(p text) returns table(name text, display_name text) language sql security definer stable set search_path=public as $$
 select pr.username, pr.display_name from phones ph join profiles pr on pr.id=ph.user_id
 where ph.number=norm_phone(p) and ph.user_id<>auth.uid()
 and not exists(select 1 from friends f where f.status='blocked' and f.user_id=ph.user_id and f.friend_id=auth.uid()) $$;
revoke execute on function set_phone, find_phone from public, anon;
grant execute on function set_phone, find_phone to authenticated;

create table feedback(id bigint generated always as identity primary key, user_id uuid not null default auth.uid() references profiles on delete cascade,
  message text not null check(char_length(message) between 1 and 2000), created_at timestamptz not null default now());
alter table feedback enable row level security;
create policy send_feedback on feedback for insert to authenticated with check(user_id=auth.uid());
grant insert on feedback to authenticated;


-- ===== upgrade10.sql =====
-- Save the phone number typed on the sign-up page. Run once, after upgrade9.sql.
create function new_user_phone() returns trigger language plpgsql security definer set search_path=public as $$
declare n text := norm_phone(coalesce(new.raw_user_meta_data->>'phone',''));
begin
  if length(n) between 10 and 15 then insert into phones values(new.id,n) on conflict do nothing; end if;
  return new;
exception when others then return new; -- a bad number must never stop someone signing up
end $$;
-- the name sorts after on_signup, so the profile already exists
create trigger on_signup_phone after insert on auth.users for each row execute function new_user_phone();


-- ===== upgrade11.sql =====
-- Pinned chats, delivered ticks and group admins. Run once, after upgrade10.sql.
alter table chat_prefs add pinned boolean not null default false;
alter table members add last_delivered_at timestamptz, add is_admin boolean not null default false;

create function delivered() returns void language sql security definer set search_path=public as $$
 update members m set last_delivered_at=now() where m.user_id=auth.uid() and exists(select 1 from messages x
  where x.conversation_id=m.conversation_id and x.sender_id<>auth.uid() and x.created_at>coalesce(m.last_delivered_at,'-infinity')) $$;

-- groups that already exist have no recorded creator, so everyone in them starts as an admin
update members m set is_admin=true from conversations c where c.id=m.conversation_id and c.is_group;

-- in new groups, the person who creates it is the admin
create function first_admin() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if new.user_id=auth.uid() and not exists(select 1 from members where conversation_id=new.conversation_id and is_admin) then new.is_admin:=true; end if;
  return new;
end $$;
create trigger first_admin before insert on members for each row execute function first_admin();

-- if the last admin leaves, someone else takes over
create function next_admin() returns trigger language plpgsql security definer set search_path=public as $$
begin
  update members set is_admin=true where conversation_id=old.conversation_id
    and user_id=(select user_id from members where conversation_id=old.conversation_id limit 1)
    and not exists(select 1 from members where conversation_id=old.conversation_id and is_admin);
  return null;
end $$;
create trigger next_admin after delete on members for each row execute function next_admin();

create function is_admin(c uuid) returns boolean language sql security definer stable set search_path=public as
$$ select exists(select 1 from members where conversation_id=c and user_id=auth.uid() and is_admin) $$;

create or replace function group_add(c uuid, name text) returns void language plpgsql security definer set search_path=public as $$
declare t uuid;
begin
 select id into t from profiles where username=name;
 if not is_admin(c) or not exists(select 1 from conversations where id=c and is_group)
  or not exists(select 1 from friends where status='accepted' and ((user_id=auth.uid() and friend_id=t) or (friend_id=auth.uid() and user_id=t))) then raise exception 'Only an admin can add their friends'; end if;
 insert into members(conversation_id,user_id) values(c,t) on conflict do nothing;
end $$;

create function group_member(c uuid, who uuid, act text) returns void language plpgsql security definer set search_path=public as $$
begin
 if not is_admin(c) or who=auth.uid() or not exists(select 1 from conversations where id=c and is_group) then raise exception 'Only an admin can do that'; end if;
 if act='remove' then delete from members where conversation_id=c and user_id=who;
 elsif act='admin' then update members set is_admin=true where conversation_id=c and user_id=who;
 end if;
end $$;
revoke execute on function delivered, is_admin, group_member from public, anon;
grant execute on function delivered, is_admin, group_member to authenticated;


-- ===== upgrade12.sql =====
-- View once messages. Run this once in Supabase > SQL Editor.
alter table messages add once boolean not null default false, add cover text, add opened_at timestamptz;

-- The secret is kept apart from the message. No policy = nobody can select it directly.
create table view_once(message_id uuid primary key references messages on delete cascade, body text, path text, opened_by uuid, opened_at timestamptz);
alter table view_once enable row level security;
revoke all on view_once from anon, authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('once','once',false,15728640,'{image/jpeg,image/png,image/webp,image/gif,image/heic}');
create policy once_add on storage.objects for insert to authenticated with check(bucket_id='once' and public.is_member(((storage.foldername(name))[1])::uuid));
create function once_readable(n text) returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from view_once where path=n and opened_by=auth.uid() and opened_at>now()-interval '60 seconds') $$;
create policy once_read on storage.objects for select to authenticated using(bucket_id='once' and public.once_readable(name));

create function send_once(c uuid, t text, p text, look text) returns void language plpgsql security definer set search_path=public as $$
declare m uuid;
begin
 if not is_member(c) or not no_block(c) or exists(select 1 from conversations where id=c and is_group) then raise exception 'Cannot send here'; end if;
 if coalesce(t,'')='' and p is null then raise exception 'Nothing to send'; end if;
 if p is not null and split_part(p,'/',1)<>c::text then raise exception 'Bad file'; end if;
 insert into messages(conversation_id,sender_id,body,once,cover) values(c,auth.uid(),'👁 View once message',true,look) returning id into m;
 insert into view_once(message_id,body,path) values(m,nullif(t,''),p);
end $$;

create function open_once(m uuid) returns json language plpgsql security definer set search_path=public as $$
declare r view_once; msg messages;
begin
 select * into msg from messages where id=m;
 if msg.id is null or not is_member(msg.conversation_id) or msg.sender_id=auth.uid() or msg.expires_at<=now() then raise exception 'Not available'; end if;
 select * into r from view_once where message_id=m for update;
 if r.message_id is null or r.opened_at is not null then raise exception 'Already opened'; end if;
 update view_once set opened_at=now(), opened_by=auth.uid(), body=null where message_id=m;
 update messages set opened_at=now() where id=m;
 return json_build_object('body',r.body,'path',r.path);
end $$;


-- ===== upgrade13.sql =====
-- View once: safe retry, and the photo is deleted once viewed.
-- Run in Supabase > SQL Editor, after upgrade12.sql. Safe to run more than once.
alter table view_once add column if not exists done boolean not null default false;
-- messages opened before this update stay closed
update view_once set done=true where opened_at is not null and not done;

create or replace function once_readable(n text) returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from view_once where path=n and not done and opened_by=auth.uid() and opened_at>now()-interval '5 minutes') $$;

-- lets the person viewing the photo delete it from storage
drop policy if exists once_del on storage.objects;
create policy once_del on storage.objects for delete to authenticated using(bucket_id='once' and public.once_readable(name));

create or replace function open_once(m uuid) returns json language plpgsql security definer set search_path=public as $$
declare r view_once; msg messages;
begin
 select * into msg from messages where id=m;
 if msg.id is null or not is_member(msg.conversation_id) or msg.sender_id=auth.uid() or msg.expires_at<=now() then raise exception 'Not available'; end if;
 select * into r from view_once where message_id=m for update;
 if r.message_id is null or r.done or (r.opened_at is not null and (r.opened_by<>auth.uid() or r.opened_at<now()-interval '5 minutes')) then raise exception 'Already opened'; end if;
 update view_once set opened_at=coalesce(opened_at,now()), opened_by=auth.uid() where message_id=m;
 return json_build_object('body',r.body,'path',r.path);
end $$;

create or replace function finish_once(m uuid) returns void language plpgsql security definer set search_path=public as $$
begin
 update view_once set done=true, body=null where message_id=m and opened_by=auth.uid() and not done;
 if found then update messages set opened_at=now() where id=m; end if;
end $$;
revoke execute on function finish_once from public, anon; grant execute on function finish_once to authenticated;


-- ===== upgrade14.sql =====
-- Direct file transfer: lets two people who chat one-to-one find each other. The file itself never reaches Supabase.
-- Run in Supabase > SQL Editor, after upgrade6.sql. Safe to run more than once.
create or replace function beam_signal(other uuid, msg jsonb) returns void language plpgsql security definer set search_path=public as $$
begin
  if auth.uid() is null or not can_call(other) then raise exception 'You can only send files to people you chat with'; end if;
  if pg_column_size(msg)>60000 then raise exception 'Too large'; end if;
  -- the sender is set here, so nobody can pretend to be someone else
  perform realtime.send(msg || jsonb_build_object('from',auth.uid()), 'sig', 'beam:'||other, true);
end $$;
revoke execute on function beam_signal from public, anon; grant execute on function beam_signal to authenticated;

drop policy if exists beam_read on realtime.messages;
create policy beam_read on realtime.messages for select to authenticated using(realtime.topic()='beam:'||auth.uid()::text);


-- ===== upgrade15.sql =====
-- Security fixes. Run in Supabase > SQL Editor, after upgrade14.sql. Safe to run more than once.

-- 1. The app may only set these columns (no faked time, expiry or view-once fields)
revoke insert on messages from anon, authenticated;
grant insert(conversation_id,body,file_path,file_name,file_type,reply_to) on messages to authenticated;

-- 2. An attached file must belong to the same chat
drop policy if exists own_file on messages;
create policy own_file on messages as restrictive for insert to authenticated
  with check(file_path is null or starts_with(file_path, conversation_id::text||'/'));

-- 3. View-once placeholders can't be edited
drop policy if exists no_once_edit on messages;
create policy no_once_edit on messages as restrictive for update to authenticated using(not once);

-- 4. Call signals: read only your own, send only to people you can call
drop policy if exists call_sig_read on realtime.messages;
create policy call_sig_read on realtime.messages for select to authenticated
  using(realtime.topic()='call:'||auth.uid()::text);
drop policy if exists call_sig_write on realtime.messages;
create policy call_sig_write on realtime.messages for insert to authenticated
  with check(case when realtime.topic() like 'call:%' then public.can_call(substr(realtime.topic(),6)::uuid) else false end);

-- 5. Stop phone-number guessing: 20 searches an hour per account
create table if not exists phone_lookups(user_id uuid not null, at timestamptz not null default now());
alter table phone_lookups enable row level security;
revoke all on phone_lookups from anon, authenticated;
create or replace function find_phone(p text) returns table(name text, display_name text)
language plpgsql security definer volatile set search_path=public as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  delete from phone_lookups l where l.user_id=auth.uid() and l.at<now()-interval '1 hour';
  if (select count(*) from phone_lookups l where l.user_id=auth.uid())>=20 then raise exception 'Too many searches. Try again later.'; end if;
  insert into phone_lookups(user_id) values(auth.uid());
  return query select pr.username, pr.display_name from phones ph join profiles pr on pr.id=ph.user_id
    where ph.number=norm_phone(p) and ph.user_id<>auth.uid()
    and not exists(select 1 from friends f where f.status='blocked' and f.user_id=ph.user_id and f.friend_id=auth.uid());
end $$;

-- 6. Usernames and push addresses are checked by the database too
alter table profiles drop constraint if exists username_format;
alter table profiles add constraint username_format check(username ~ '^[a-z0-9_]{3,20}$') not valid;
alter table push_subs drop constraint if exists https_only;
alter table push_subs add constraint https_only check(endpoint like 'https://%') not valid;

-- 7. Replace the older, wider call rules (the two above take over)
drop policy if exists call_read on realtime.messages;
drop policy if exists call_write on realtime.messages;

-- 8. Signed-out visitors can't call these
revoke execute on function friend, group_add, group_rename, pin, send_once, open_once from public, anon;
grant execute on function friend, group_add, group_rename, pin, send_once, open_once to authenticated;

-- 9. Fix the search path on the last three functions
alter function inbox() set search_path=public;
alter function pending_call() set search_path=public;
alter function norm_phone(text) set search_path=public;


-- ===== upgrade16.sql =====
-- Admin panel and tidy-up. Run after upgrade15.sql. Safe to run more than once.
create or replace function is_site_admin() returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from auth.users where id=auth.uid() and lower(email)='sadmansayebaryan@gmail.com' and email_confirmed_at is not null) $$;

create or replace function admin_data() returns json language plpgsql security definer set search_path=public as $$
begin
 if not is_site_admin() then raise exception 'Not allowed'; end if;
 return json_build_object(
  'stats', json_build_object('Users',(select count(*) from profiles),'Chats',(select count(*) from conversations),
    'Messages',(select count(*) from messages),'Active today',(select count(*) from presence where last_seen>now()-interval '1 day')),
  'users', (select coalesce(json_agg(x),'[]') from (select u.id,p.username,u.email,u.created_at,coalesce(u.banned_until>now(),false) banned
    from auth.users u join profiles p on p.id=u.id order by u.created_at desc limit 200) x),
  'feedback', (select coalesce(json_agg(x),'[]') from (select f.id,p.username,f.message,f.created_at
    from feedback f join profiles p on p.id=f.user_id order by f.created_at desc limit 100) x));
end $$;

create or replace function admin_ban(who uuid, ban boolean) returns void language plpgsql security definer set search_path=public as $$
begin
 if not is_site_admin() or who=auth.uid() then raise exception 'Not allowed'; end if;
 update auth.users set banned_until=case when ban then now()+interval '100 years' end where id=who;
 if ban then delete from auth.sessions where user_id=who; delete from push_subs where user_id=who; end if;
end $$;

create or replace function admin_delete_feedback(f bigint) returns void language plpgsql security definer set search_path=public as $$
begin
 if not is_site_admin() then raise exception 'Not allowed'; end if;
 delete from feedback where id=f;
end $$;

revoke execute on function is_site_admin, admin_data, admin_ban, admin_delete_feedback from public, anon;
grant execute on function is_site_admin, admin_data, admin_ban, admin_delete_feedback to authenticated;

create index if not exists messages_sender on messages(sender_id);
create index if not exists messages_reply on messages(reply_to);
create index if not exists calls_callee on calls(callee);
create index if not exists phone_lookups_user on phone_lookups(user_id,at);

comment on table profiles is 'Accounts: username, name, status, photo';
comment on table phones is 'Phone numbers for search';
comment on table friends is 'Friend requests and blocks';
comment on table conversations is 'One-to-one chats and groups';
comment on table members is 'Who is in each chat';
comment on table chat_prefs is 'Each user''s settings per chat';
comment on table messages is 'Chat messages';
comment on table view_once is 'Hidden content of view-once messages';
comment on table reactions is 'Emoji reactions';
comment on table votes is 'Poll votes';
comment on table calls is 'Voice calls';
comment on table presence is 'Last seen';
comment on table push_subs is 'Notification devices';
comment on table feedback is 'Help and feedback';
comment on table phone_lookups is 'Phone search rate limit';


-- ===== upgrade17.sql =====
-- Fuller admin panel. Run after upgrade16.sql. Safe to run more than once.
create or replace function admin_details() returns json language plpgsql security definer set search_path=public as $$
begin
 if not is_site_admin() then raise exception 'Not allowed'; end if;
 return json_build_object(
  'users', (select coalesce(json_object_agg(p.id, concat_ws(' · ',
     'Phone: '||coalesce((select number from phones where user_id=p.id),'none'),
     'Last seen: '||coalesce((select to_char(last_seen at time zone 'Asia/Dhaka','DD Mon HH24:MI') from presence where user_id=p.id),'never'),
     'Friends: '||(select count(*) from friends where status='accepted' and p.id in(user_id,friend_id)),
     'Chats: '||(select count(*) from members where user_id=p.id),
     'Messages sent: '||(select count(*) from messages where sender_id=p.id))),'{}') from profiles p),
  'chats', (select coalesce(json_agg(x),'[]') from (select c.id, coalesce(c.title,'One-to-one') title,
     (select string_agg(p.username,', ') from members m join profiles p on p.id=m.user_id where m.conversation_id=c.id) people,
     (select count(*) from messages where conversation_id=c.id) messages
     from conversations c order by 4 desc limit 200) x));
end $$;
revoke execute on function admin_details from public, anon; grant execute on function admin_details to authenticated;
