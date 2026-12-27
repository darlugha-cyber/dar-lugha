-- Run once in Supabase SQL Editor to allow accounts without a recovery email.
alter table public.student_profiles alter column recovery_email drop not null;

create or replace function public.handle_new_student()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_username text;
begin
  requested_username := coalesce(new.raw_user_meta_data ->> 'username', '');
  if requested_username !~ '^[A-Za-z0-9_]{3,24}$' then
    raise exception 'Invalid username';
  end if;
  insert into public.student_profiles (user_id, username)
  values (new.id, requested_username);
  insert into public.student_progress (user_id, progress)
  values (new.id, '{}'::jsonb);
  return new;
end;
$$;