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
