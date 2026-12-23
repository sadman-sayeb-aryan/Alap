-- View once messages. Run this once in Supabase > SQL Editor.
alter table messages add once boolean not null default false, add cover text, add opened_at timestamptz;

-- The secret is kept apart from the message. No policy = nobody can select it directly.
create table view_once(message_id uuid primary key references messages on delete cascade, body text, path text, opened_by uuid, opened_at timestamptz);
alter table view_once enable row level security;
revoke all on view_once from anon, authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('once','once',false,15728640,'{image/jpeg,image/png,image/webp,image/gif,image/heic}');
create policy once_add on storage.objects for insert to authenticated with check(bucket_id='once' and public.is_member(((storage.foldername(name))[1])::uuid));
create function once_readable(n text) returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from view_once where path=n and opened_by=auth.uid() and opened_at>now()-interval '60 seconds') $$;
create policy once_read on storage.objects for select to authenticated using(bucket_id='once' and public.once_readable(name));

create function send_once(c uuid, t text, p text, look text) returns void language plpgsql security definer set search_path=public as $$
declare m uuid;
begin
 if not is_member(c) or not no_block(c) or exists(select 1 from conversations where id=c and is_group) then raise exception 'Cannot send here'; end if;
 if coalesce(t,'')='' and p is null then raise exception 'Nothing to send'; end if;
 if p is not null and split_part(p,'/',1)<>c::text then raise exception 'Bad file'; end if;
 insert into messages(conversation_id,sender_id,body,once,cover) values(c,auth.uid(),'👁 View once message',true,look) returning id into m;
 insert into view_once(message_id,body,path) values(m,nullif(t,''),p);
end $$;

create function open_once(m uuid) returns json language plpgsql security definer set search_path=public as $$
declare r view_once; msg messages;
begin
 select * into msg from messages where id=m;
 if msg.id is null or not is_member(msg.conversation_id) or msg.sender_id=auth.uid() or msg.expires_at<=now() then raise exception 'Not available'; end if;
 select * into r from view_once where message_id=m for update;
 if r.message_id is null or r.opened_at is not null then raise exception 'Already opened'; end if;
 update view_once set opened_at=now(), opened_by=auth.uid(), body=null where message_id=m;
 update messages set opened_at=now() where id=m;
 return json_build_object('body',r.body,'path',r.path);
end $$;
