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
