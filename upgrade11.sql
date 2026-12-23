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
