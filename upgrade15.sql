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
