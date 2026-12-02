-- Acquire the lock needed by the parent UPDATE before inserting a message.
-- FOR SHARE would let concurrent replies both acquire a lock and then deadlock upgrading it.
create or replace function public.require_open_ticket_on_reply() returns trigger
language plpgsql set search_path = '' as $$
declare
  current_status public.ticket_status;
begin
  select status into current_status from public.tickets where id = new.ticket_id for no key update;
  if not found then
    raise exception using errcode = 'VR404', message = 'Ticket not found';
  elsif current_status = 'closed' then
    raise exception using errcode = 'VR400', message = 'Ticket is closed.';
  end if;
  return new;
end;
$$;

create or replace function public.create_client_ticket_reply(p_ticket_number text, p_email text, p_body text)
returns table(id uuid, ticket_id uuid, body text, created_at timestamptz)
language sql security invoker set search_path = '' as $$
  with owned_ticket as (
    select t.id from public.tickets t
    where t.ticket_number = p_ticket_number and lower(t.email) = lower(p_email)
    for no key update
  )
  insert into public.messages as m (ticket_id, sender_type, body)
  select t.id, 'client', p_body from owned_ticket t
  returning m.id, m.ticket_id, m.body, m.created_at;
$$;

create function public.touch_ticket_on_reply() returns trigger
language plpgsql set search_path = '' as $$
begin
  update public.tickets set updated_at = now() where id = new.ticket_id;
  return new;
end;
$$;

revoke all on function public.touch_ticket_on_reply() from public, anon, authenticated;

create trigger touch_ticket_on_reply after insert on public.messages
for each row execute function public.touch_ticket_on_reply();
