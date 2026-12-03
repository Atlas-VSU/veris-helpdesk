-- Run with psql -v ON_ERROR_STOP=1 against a migrated disposable database.
begin;
do $$
declare
  ticket public.tickets;
  first_reply record;
  retried record;
  request_id uuid := gen_random_uuid();
begin
  insert into public.tickets (email, full_name, user_type, service, subject, description, priority)
  values ('retry@example.invalid', 'Retry Test', 'student', 'Billing', 'Retry', 'Fixture', 'low')
  returning * into ticket;
  select * into strict first_reply from public.create_client_ticket_reply(ticket.ticket_number, ticket.email, 'Reply', request_id);
  -- Even if this RPC result never reaches the API, the inbox row already exists.
  if (select count(*) from public.notifications where ticket_id = ticket.id
    and message = 'Client replied to ' || ticket.ticket_number || '.') <> 1 then
    raise exception 'Reply was saved without its inbox entry';
  end if;
  update public.tickets set status = 'closed' where id = ticket.id;
  select * into strict retried from public.create_client_ticket_reply(ticket.ticket_number, upper(ticket.email), 'Reply', request_id);
  if first_reply.replayed or not retried.replayed or first_reply.id <> retried.id
    or (select count(*) from public.messages where ticket_id = ticket.id) <> 1 then
    raise exception 'Retry did not return the original reply';
  end if;
  if (select count(*) from public.notifications where ticket_id = ticket.id) <> 1 then
    raise exception 'Replay duplicated the inbox entry';
  end if;
  if exists(select from public.create_client_ticket_reply(ticket.ticket_number, 'other@example.invalid', 'Reply', request_id)) then
    raise exception 'Replay bypassed ownership';
  end if;
  begin
    perform public.create_client_ticket_reply(ticket.ticket_number, ticket.email, 'Different', request_id);
    raise exception 'Mismatched body accepted';
  exception when sqlstate 'VR409' then null;
  end;
end;
$$;
rollback;
