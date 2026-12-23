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
