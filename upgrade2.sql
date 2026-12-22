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
