create table profiles(id uuid primary key references auth.users on delete cascade, username text unique not null);
create table conversations(id uuid primary key default gen_random_uuid(), title text);
create table members(conversation_id uuid references conversations on delete cascade, user_id uuid references profiles on delete cascade, last_read_at timestamptz default now(), primary key(conversation_id,user_id));
create table messages(id uuid primary key default gen_random_uuid(), conversation_id uuid not null references conversations on delete cascade,
 sender_id uuid not null default auth.uid() references profiles, body text, file_path text, file_name text, file_type text,
 reply_to uuid references messages on delete set null, edited boolean default false, created_at timestamptz default now());

create function new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into profiles values(new.id, lower(new.raw_user_meta_data->>'username')); return new; end $$;
create trigger on_signup after insert on auth.users for each row execute function new_user();

create function is_member(c uuid) returns boolean language sql security definer stable set search_path=public as
$$ select exists(select 1 from members where conversation_id=c and user_id=auth.uid()) $$;

create function create_chat(names text[], chat_title text) returns uuid language plpgsql security definer set search_path=public as $$
declare c uuid; ids uuid[];
begin
 if auth.uid() is null then raise exception 'Sign in first'; end if;
 select array_agg(id) into ids from profiles where username=any(names) and id<>auth.uid();
 if ids is null or cardinality(ids)<>cardinality(names) then raise exception 'Check the usernames'; end if;
 insert into conversations(title) values(nullif(chat_title,'')) returning id into c;
 insert into members(conversation_id,user_id) select c,unnest(ids||auth.uid());
 return c;
end $$;
revoke execute on function create_chat from public, anon; grant execute on function create_chat to authenticated;

alter table profiles enable row level security; alter table conversations enable row level security;
alter table members enable row level security; alter table messages enable row level security;
create policy p on profiles for select to authenticated using(true);
create policy c on conversations for select to authenticated using(is_member(id));
create policy ms on members for select to authenticated using(is_member(conversation_id));
create policy mu on members for update to authenticated using(user_id=auth.uid());
create policy s on messages for select to authenticated using(is_member(conversation_id));
create policy i on messages for insert to authenticated with check(sender_id=auth.uid() and is_member(conversation_id));
create policy u on messages for update to authenticated using(sender_id=auth.uid() and is_member(conversation_id));
create policy d on messages for delete to authenticated using(sender_id=auth.uid() and is_member(conversation_id));
revoke update on members, messages from anon, authenticated;
grant update(last_read_at) on members to authenticated;
grant update(body,edited) on messages to authenticated;

insert into storage.buckets(id,name,public,file_size_limit) values('media','media',false,26214400);
create policy media_read on storage.objects for select to authenticated using(bucket_id='media' and public.is_member(((storage.foldername(name))[1])::uuid));
create policy media_add on storage.objects for insert to authenticated with check(bucket_id='media' and public.is_member(((storage.foldername(name))[1])::uuid));
alter publication supabase_realtime add table messages, members;

grant select on profiles, conversations, members, messages to authenticated;
grant insert, delete on messages to authenticated;
