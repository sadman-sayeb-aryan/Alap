-- Save the phone number typed on the sign-up page. Run once, after upgrade9.sql.
create function new_user_phone() returns trigger language plpgsql security definer set search_path=public as $$
declare n text := norm_phone(coalesce(new.raw_user_meta_data->>'phone',''));
begin
  if length(n) between 10 and 15 then insert into phones values(new.id,n) on conflict do nothing; end if;
  return new;
exception when others then return new; -- a bad number must never stop someone signing up
end $$;
-- the name sorts after on_signup, so the profile already exists
create trigger on_signup_phone after insert on auth.users for each row execute function new_user_phone();
