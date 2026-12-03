-- The inbox entry must commit with the reply, before PostgREST sends its response.
-- Idempotent replays do not insert a message and therefore do not fire this trigger.
create function public.record_client_reply_inbox() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  insert into public.notifications (ticket_id, message, is_read)
  select new.ticket_id, 'Client replied to ' || t.ticket_number || '.', false
  from public.tickets t where t.id = new.ticket_id;
  return new;
end;
$$;

revoke all on function public.record_client_reply_inbox() from public, anon, authenticated;
grant execute on function public.record_client_reply_inbox() to service_role;

create trigger record_client_reply_inbox
after insert on public.messages
for each row when (new.sender_type = 'client')
execute function public.record_client_reply_inbox();
