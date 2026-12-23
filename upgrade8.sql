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
