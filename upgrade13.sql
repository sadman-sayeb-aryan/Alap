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
