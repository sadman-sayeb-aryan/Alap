create table chat_prefs(
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  conversation_id uuid not null references conversations on delete cascade,
  muted boolean not null default false, archived boolean not null default false, cleared_at timestamptz,
  primary key(user_id, conversation_id));
alter table chat_prefs enable row level security;
create policy own_prefs on chat_prefs for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid() and public.is_member(conversation_id));
grant select,insert,update on chat_prefs to authenticated;
