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
