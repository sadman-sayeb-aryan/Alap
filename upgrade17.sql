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
